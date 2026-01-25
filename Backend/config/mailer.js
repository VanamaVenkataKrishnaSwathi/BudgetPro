import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

export const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 587,
  secure: false, // use false for STARTTLS; true for 465
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
  debug: true, // show debug output
  logger: true, // log information in console
});

transporter.verify((error, success) => {
  if (error) {
    console.error("❌ Email transport error:", error);
  } else {
    console.log("✅ Server is ready to take our messages");
  }
});
