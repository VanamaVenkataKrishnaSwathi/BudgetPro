import User from "../models/User.js";
import jwt from "jsonwebtoken";
import crypto from "crypto";

// Generate token
const generateToken = (_id) => jwt.sign({ _id }, process.env.JWT_SECRET || "fallback_secret_key_for_budgetpro", { expiresIn: "30d" });

// Register user
export const registerUser = async (req, res) => {
  const { name, email, password } = req.body;
  try {
    if (!email) return res.status(400).json({ message: "Email is required" });
    const normalizedEmail = email.toLowerCase();
    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) return res.status(400).json({ message: "User already exists" });

    const user = await User.create({ name, email: normalizedEmail, password });
    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      theme: user.theme,
      token: generateToken(user._id),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Login user
export const loginUser = async (req, res) => {
  const { email, password } = req.body;
  if (!email) return res.status(400).json({ message: "Email is required" });
  const user = await User.findOne({ email: email.toLowerCase() });

  if (user && (await user.matchPassword(password))) {
    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      theme: user.theme,
      token: generateToken(user._id),
    });
  } else {
    res.status(401).json({ message: "Invalid email or password" });
  }
};

// Get profile
export const getProfile = async (req, res) => {
  const user = await User.findById(req.user._id);
  if (user) {
    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      theme: user.theme,
      notifications: user.notifications,
    });
  } else {
    res.status(404).json({ message: "User not found" });
  }
};

// Update profile (including dark/bright mode)
export const updateProfile = async (req, res) => {
  const user = await User.findById(req.user._id);
  if (user) {
    user.name = req.body.name || user.name;
    user.email = req.body.email || user.email;
    // allow avatar updates (base64 data URL or remote URL)
    user.avatar = req.body.avatar ?? user.avatar;
    user.theme = req.body.theme || user.theme;
    user.notifications = req.body.notifications ?? user.notifications;

    // If client requests a password change, require the current password and verify it
    if (req.body.password) {
      const { currentPassword } = req.body;
      if (!currentPassword) {
        return res.status(400).json({ message: "Current password is required to change password" });
      }

      const isMatch = await user.matchPassword(currentPassword);
      if (!isMatch) {
        return res.status(401).json({ message: "Current password is incorrect" });
      }

      user.password = req.body.password;
    }

    const updatedUser = await user.save();
    res.json({
      _id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      avatar: updatedUser.avatar,
      theme: updatedUser.theme,
      notifications: updatedUser.notifications,
      token: generateToken(updatedUser._id),
    });
  } else {
    res.status(404).json({ message: "User not found" });
  }
};

import { transporter } from '../config/mailer.js';

// Request password reset (forgot password)
// Request password reset (forgot password)
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email is required" });

    // Case-insensitive lookup (using lowercase email)
    const user = await User.findOne({ email: email.toLowerCase() });

    // Always return success to avoid account enumeration
    if (!user) {
      console.log(`Forgot Password: User not found for email ${email}`);
      return res.status(200).json({ message: "If this email exists, a reset link was sent" });
    }

    const token = crypto.randomBytes(20).toString("hex");
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");
    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = Date.now() + 3600000; // 1 hour
    await user.save();

    const resetUrl = `${process.env.CLIENT_URL || "http://localhost:8080"}/reset-password?token=${token}&email=${encodeURIComponent(user.email)}`;

    const mailOptions = {
      from: `BudgetPro <${process.env.EMAIL_USER}>`,
      to: user.email,
      subject: 'BudgetPro Password Reset Request',
      html: `
        <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #ddd; border-radius: 10px;">
          <h2 style="color: #2563eb; text-align: center;">Reset Your Password</h2>
          <p style="color: #555;">Hello,</p>
          <p style="color: #555;">We received a request to reset the password for your <b>BudgetPro</b> account (${user.email}). If you made this request, please click the button below:</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}" style="display: inline-block; padding: 12px 24px; background-color: #2563eb; color: #fff; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 16px;">Reset Password</a>
          </div>
          <p style="color: #555;">This link will expire in 1 hour.</p>
          <p style="color: #777; font-size: 12px;">If you did not request a password reset, you can safely ignore this email.</p>
          <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;">
          <p style="text-align: center; font-size: 12px; color: #aaa;">&copy; ${new Date().getFullYear()} BudgetPro. All rights reserved.</p>
        </div>
      `
    };

    console.log(`Using Email User: ${process.env.EMAIL_USER ? 'Set' : 'Not Set'}`); // Debug log
    await transporter.sendMail(mailOptions);

    return res.status(200).json({
      message: "If this email exists, a reset link was sent",
      resetLink: resetUrl // Return link for dev/testing convenience
    });
  } catch (err) {
    console.error('Forgot password error:', err);
    return res.status(500).json({ message: "Error sending email: " + err.message });
  }
};

// Reset password using token
export const resetPassword = async (req, res) => {
  const { token } = req.params;
  const { password } = req.body;

  if (!token) return res.status(400).json({ message: "Invalid reset token" });
  if (!password) return res.status(400).json({ message: "Password is required" });

  console.log("Resetting password with token:", token);
  const hashedToken = crypto.createHash("sha256").update(token).digest("hex");
  console.log("Hashed token seeking:", hashedToken);

  // 1. Find user by token ONLY first (to check if token exists at all)
  const user = await User.findOne({
    resetPasswordToken: hashedToken,
  });

  if (!user) {
    console.log("❌ No user found with this reset token.");
    return res.status(400).json({ message: "Reset token is invalid (orphaned or typo)" });
  }

  // 2. Check if expired
  if (user.resetPasswordExpires < Date.now()) {
    console.log("❌ Token found but expired. Expires:", user.resetPasswordExpires, "Now:", Date.now());
    return res.status(400).json({ message: "Reset token has expired. Please request a new one." });
  }

  console.log("✅ Valid token found for user:", user.email);

  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  const updatedUser = await user.save();

  // return refreshed auth token
  res.json({
    _id: updatedUser._id,
    name: updatedUser.name,
    email: updatedUser.email,
    theme: updatedUser.theme,
    token: jwt.sign({ _id: updatedUser._id }, process.env.JWT_SECRET || "fallback_secret_key_for_budgetpro", { expiresIn: "30d" }),
  });
};
