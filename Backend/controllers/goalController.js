import Goal from "../models/Goal.js";
import { transporter } from "../config/mailer.js";

// Helper to map DB goal (schema: name,target,current,deadline,userId) to frontend shape
const mapGoalToFrontend = (g) => {
  if (!g) return g;
  const obj = g.toObject ? g.toObject() : { ...g };
  return {
    _id: obj._id,
    title: obj.name,
    targetAmount: obj.target,
    currentAmount: obj.current,
    targetDate: obj.deadline,
    category: obj.category,
    user: obj.userId,
    status: obj.status,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
};

// Get all goals for authenticated user
export const getGoals = async (req, res) => {
  try {
    // model uses `userId` field
    const goals = await Goal.find({ userId: req.user._id }).sort({ createdAt: -1 });
    // map to frontend-friendly shape
    const mapped = goals.map(mapGoalToFrontend);
    res.json(mapped);
  } catch (error) {
    console.error('Error fetching goals:', error);
    res.status(500).json({ message: "Error fetching goals" });
  }
};

// Add a new goal
export const addGoal = async (req, res) => {
  try {
    // Accept frontend fields but map them to the schema's names
    const { title, targetAmount, currentAmount, targetDate, category } = req.body;

    if (!title || !targetAmount || !targetDate) {
      return res.status(400).json({
        message: "Please provide title, target amount, and target date"
      });
    }

    // Normalize category to match enum values (case-insensitive)
    const normalizeCategory = (c) => {
      if (!c) return 'Other';
      const lower = String(c).toLowerCase();
      if (lower.includes('saving')) return 'Savings';
      if (lower.includes('budget')) return 'Budget';
      if (lower.includes('invest')) return 'Investment';
      return 'Other';
    };

    const goal = new Goal({
      userId: req.user._id,
      name: title,
      target: Number(targetAmount),
      current: Number(currentAmount) || 0,
      deadline: targetDate,
      category: normalizeCategory(category),
    });

    await goal.save();
    // return mapped shape
    res.status(201).json(mapGoalToFrontend(goal));
  } catch (error) {
    console.error('Error creating goal:', error);
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: "Error creating goal" });
  }
};

// Update a goal
export const updateGoal = async (req, res) => {
  try {
    const goal = await Goal.findById(req.params.id);
    if (!goal) {
      return res.status(404).json({ message: "Goal not found" });
    }
    // Check if the goal belongs to the authenticated user (schema uses userId)
    if (goal.userId.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: "Not authorized to update this goal" });
    }
    const updates = { ...req.body };
    if (updates.title) updates.name = updates.title;
    if (updates.targetAmount) updates.target = Number(updates.targetAmount);
    if (updates.currentAmount) updates.current = Number(updates.currentAmount);
    if (updates.targetDate) updates.deadline = updates.targetDate;
    if (updates.category) {
      const lower = String(updates.category).toLowerCase();
      if (lower.includes('saving')) updates.category = 'Savings';
      else if (lower.includes('budget')) updates.category = 'Budget';
      else if (lower.includes('invest')) updates.category = 'Investment';
      else updates.category = 'Other';
    }

    const updatedGoal = await Goal.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    );

    res.json(mapGoalToFrontend(updatedGoal));
  } catch (error) {
    console.error('Error updating goal:', error);
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: "Error updating goal" });
  }
};

// Delete a goal
export const deleteGoal = async (req, res) => {
  try {
    const goal = await Goal.findById(req.params.id);
    if (!goal) {
      return res.status(404).json({ message: "Goal not found" });
    }

    // Check if the goal belongs to the authenticated user (schema uses userId)
    if (goal.userId.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: "Not authorized to delete this goal" });
    }

    await goal.deleteOne();
    res.json({ message: "Goal deleted successfully" });
  } catch (error) {
    console.error('Error deleting goal:', error);
    res.status(500).json({ message: "Error deleting goal" });
  }
};

// Complete a goal
export const completeGoal = async (req, res) => {
  try {
    const goal = await Goal.findById(req.params.id).populate("userId");
    if (!goal) {
      return res.status(404).json({ message: "Goal not found" });
    }

    // Check if the goal belongs to the authenticated user
    if (goal.userId._id.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: "Not authorized to complete this goal" });
    }

    // Mark as completed
    goal.status = "completed";
    if (goal.current < goal.target) {
      goal.current = goal.target;
    }
    await goal.save();

    const user = goal.userId;
    if (user && user.email && user.notifications !== false) {
      const mailOptions = {
        from: `BudgetPro <${process.env.EMAIL_USER}>`,
        to: user.email,
        subject: `🎉 Goal Completed: Congratulations on reaching your target!`,
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e1e8ed; border-radius: 12px; background-color: #ffffff;">
            <div style="text-align: center; padding: 20px 0; border-bottom: 2px solid #10b981;">
              <h2 style="color: #065f46; margin: 0; font-family: sans-serif;">🎉 Goal Achieved!</h2>
              <p style="color: #6b7280; font-size: 14px; margin-top: 4px; font-family: sans-serif;">BudgetPro Milestone Reached</p>
            </div>
            <div style="padding: 24px 0;">
              <p style="color: #374151; font-size: 16px; line-height: 1.6; font-family: sans-serif;">Hello <b>${user.name}</b>,</p>
              <p style="color: #374151; font-size: 16px; line-height: 1.6; font-family: sans-serif;">
                Congratulations! You have successfully completed your financial goal: <b>${goal.name}</b>.
              </p>
              
              <div style="border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; background-color: #f9fafb; margin: 20px 0;">
                <table style="width: 100%; border-collapse: collapse; font-size: 15px; color: #4b5563; font-family: sans-serif;">
                  <tr>
                    <td style="padding: 6px 0; font-weight: bold;">Goal Name:</td>
                    <td style="padding: 6px 0; text-align: right; color: #111827;">${goal.name}</td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; font-weight: bold;">Target Amount:</td>
                    <td style="padding: 6px 0; text-align: right; color: #059669; font-weight: bold;">$${goal.target.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; font-weight: bold;">Target Date:</td>
                    <td style="padding: 6px 0; text-align: right; color: #111827;">${new Date(goal.deadline).toLocaleDateString()}</td>
                  </tr>
                </table>
              </div>
              
              <p style="color: #374151; font-size: 16px; line-height: 1.6; font-family: sans-serif;">
                Taking control of your finances is a key step toward security and freedom. Keep up the excellent work!
              </p>
            </div>
            <div style="text-align: center; padding-top: 10px;">
              <a href="${process.env.CLIENT_URL || 'http://localhost:8080'}/goals" style="display: inline-block; padding: 12px 24px; background: linear-gradient(135deg, #059669, #10b981); color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: 700; font-size: 15px; font-family: sans-serif;">
                View Dashboard
              </a>
            </div>
            <hr style="border: 0; border-top: 1px solid #f3f4f6; margin: 24px 0;">
            <p style="text-align: center; font-size: 12px; color: #9ca3af; margin: 0; font-family: sans-serif;">This is an automated notification from BudgetPro.</p>
          </div>
        `
      };
      try {
        await transporter.sendMail(mailOptions);
        console.log(`✉️ Goal completion email sent successfully to ${user.email} for goal "${goal.name}"`);
      } catch (err) {
        console.error("❌ Failed to send goal completion email:", err);
      }
    }

    res.json(mapGoalToFrontend(goal));
  } catch (error) {
    console.error('Error completing goal:', error);
    res.status(500).json({ message: "Error completing goal" });
  }
};
