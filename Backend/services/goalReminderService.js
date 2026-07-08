import Goal from "../models/Goal.js";
import User from "../models/User.js";
import { transporter } from "../config/mailer.js";

// Check goals that are near to end (ending within 3 days) and not completed
export const checkGoalDeadlines = async () => {
  try {
    const now = new Date();
    const threeDaysFromNow = new Date();
    threeDaysFromNow.setDate(now.getDate() + 3);

    console.log(`⏱️ Running Goal Deadline Reminder Check at ${now.toISOString()}...`);

    // Find goals that have deadlines within the next 3 days, have not been met, and reminder not sent
    // We also support the case where deadline might have just passed (e.g. within last 12 hours) to avoid missing checks
    const deadlineLowerLimit = new Date();
    deadlineLowerLimit.setHours(now.getHours() - 12);

    const goals = await Goal.find({
      reminderSent: { $ne: true },
      deadline: { $gte: deadlineLowerLimit, $lte: threeDaysFromNow },
      $expr: { $lt: ["$current", "$target"] } // current target less than target
    }).populate("userId");

    if (goals.length === 0) {
      console.log("ℹ️ No goals found requiring reminders at this time.");
      return;
    }

    console.log(`🎯 Found ${goals.length} goal(s) ending soon. Processing...`);

    for (const goal of goals) {
      const user = goal.userId;
      if (!user) continue;

      // Skip if user disabled notifications
      if (user.notifications === false) {
        console.log(`⏭️ Skipping reminder for user ${user.email} (notifications disabled)`);
        continue;
      }

      const daysRemaining = Math.max(0, Math.ceil((new Date(goal.deadline) - now) / (1000 * 60 * 60 * 24)));
      const progressPercent = Math.min(100, Math.round((goal.current / goal.target) * 100));

      const mailOptions = {
        from: `BudgetPro <${process.env.EMAIL_USER}>`,
        to: user.email,
        subject: `⏰ Reminder: Your BudgetPro Goal "${goal.name}" is ending soon!`,
        html: `
          <div style="background-color: #f8fafc; padding: 40px 10px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
            <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 580px; background-color: #ffffff; border: 1px solid #f1f5f9; border-radius: 16px; box-shadow: 0 10px 15px -3px rgba(15, 23, 42, 0.05); overflow: hidden; border-spacing: 0; margin: auto;">
              <!-- Top Header Banner -->
              <tr>
                <td style="background: linear-gradient(135deg, #1e40af, #3b82f6); padding: 32px 24px; text-align: center;">
                  <table align="center" border="0" cellpadding="0" cellspacing="0" style="margin: 0 auto;">
                    <tr>
                      <td style="color: #ffffff; font-size: 28px; font-weight: 800; letter-spacing: -0.5px; font-family: sans-serif;">BudgetPro</td>
                    </tr>
                    <tr>
                      <td style="color: #bfdbfe; font-size: 14px; font-weight: 500; padding-top: 4px; text-transform: uppercase; letter-spacing: 1px; font-family: sans-serif;">Goal Deadline Alert</td>
                    </tr>
                  </table>
                </td>
              </tr>
              <!-- Main Content -->
              <tr>
                <td style="padding: 32px 32px 16px 32px;">
                  <h2 style="color: #0f172a; font-size: 20px; font-weight: 700; margin: 0 0 16px 0; line-height: 1.4; font-family: sans-serif;">Hello ${user.name},</h2>
                  <p style="color: #475569; font-size: 16px; line-height: 1.6; margin: 0 0 24px 0; font-family: sans-serif;">
                    This is a friendly reminder that one of your active savings goals is approaching its target deadline. You have <strong>${daysRemaining} day${daysRemaining === 1 ? '' : 's'}</strong> remaining to complete it!
                  </p>
                  
                  <!-- Goal Details Card -->
                  <div style="border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; background-color: #f8fafc; margin-bottom: 24px;">
                    <h3 style="color: #1e3a8a; font-size: 18px; font-weight: 700; margin: 0 0 16px 0; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px; font-family: sans-serif;">
                      🎯 ${goal.name}
                    </h3>
                    
                    <table width="100%" cellpadding="0" cellspacing="0" style="font-size: 14px; color: #475569; font-family: sans-serif;">
                      <tr>
                        <td style="padding: 6px 0; font-weight: 600; width: 40%; color: #64748b;">Category</td>
                        <td style="padding: 6px 0; color: #0f172a; font-weight: 600;">${goal.category}</td>
                      </tr>
                      <tr>
                        <td style="padding: 6px 0; font-weight: 600; color: #64748b;">Target Date</td>
                        <td style="padding: 6px 0; color: #0f172a; font-weight: 600;">${new Date(goal.deadline).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}</td>
                      </tr>
                      <tr>
                        <td style="padding: 6px 0; font-weight: 600; color: #64748b;">Target Amount</td>
                        <td style="padding: 6px 0; color: #10b981; font-weight: 700; font-size: 15px;">$${goal.target.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                      </tr>
                      <tr>
                        <td style="padding: 6px 0; font-weight: 600; color: #64748b;">Current Saved</td>
                        <td style="padding: 6px 0; color: #3b82f6; font-weight: 700; font-size: 15px;">$${goal.current.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                      </tr>
                    </table>

                    <!-- Progress Section -->
                    <div style="margin-top: 20px;">
                      <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 6px; font-size: 12px; font-weight: 700; color: #475569; font-family: sans-serif;">
                        <tr>
                          <td>PROGRESS</td>
                          <td align="right" style="color: #1e3a8a;">${progressPercent}%</td>
                        </tr>
                      </table>
                      <!-- Progress Bar -->
                      <div style="background-color: #cbd5e1; border-radius: 9999px; height: 10px; overflow: hidden; width: 100%;">
                        <div style="background-color: #3b82f6; height: 100%; border-radius: 9999px; width: ${progressPercent}%;"></div>
                      </div>
                    </div>
                  </div>

                  <p style="color: #475569; font-size: 16px; line-height: 1.6; margin: 0 0 28px 0; font-family: sans-serif;">
                    Keep putting money aside to make this goal a reality! You can view detailed analytics and adjust your savings allocations in your dashboard.
                  </p>
                </td>
              </tr>
              <!-- Action Button -->
              <tr>
                <td align="center" style="padding: 0 32px 32px 32px;">
                  <a href="${process.env.CLIENT_URL || 'http://localhost:8080'}/goals" style="display: inline-block; padding: 14px 32px; background: linear-gradient(135deg, #1e40af, #3b82f6); color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: 700; font-size: 15px; text-align: center; box-shadow: 0 4px 6px -1px rgba(59, 130, 246, 0.3); font-family: sans-serif;">
                    Go to Goals Dashboard
                  </a>
                </td>
              </tr>
              <!-- Footer -->
              <tr>
                <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 24px 32px; text-align: center;">
                  <p style="margin: 0 0 6px 0; color: #94a3b8; font-size: 12px; font-weight: 500; font-family: sans-serif;">
                    This is an automated notification from BudgetPro.
                  </p>
                  <p style="margin: 0; color: #94a3b8; font-size: 12px; font-family: sans-serif;">
                    You can toggle notification alerts in your <a href="${process.env.CLIENT_URL || 'http://localhost:8080'}/profile" style="color: #3b82f6; text-decoration: none; font-weight: 600;">Profile Settings</a>.
                  </p>
                  <p style="margin: 16px 0 0 0; color: #cbd5e1; font-size: 11px; font-family: sans-serif;">
                    &copy; ${new Date().getFullYear()} BudgetPro. All rights reserved.
                  </p>
                </td>
              </tr>
            </table>
          </div>
        `
      };

      try {
        await transporter.sendMail(mailOptions);
        console.log(`✉️ Reminder email sent successfully to ${user.email} for goal "${goal.name}"`);

        // Mark as sent
        goal.reminderSent = true;
        await goal.save();
      } catch (err) {
        console.error(`❌ Failed to send email to ${user.email}:`, err);
      }
    }
  } catch (error) {
    console.error("❌ Error in checkGoalDeadlines service:", error);
  }
};

// Check for expired goals (deadline has passed and they're not completed)
// Send expiry email and automatically delete the goal.
export const checkExpiredGoals = async () => {
  try {
    const now = new Date();
    console.log(`⏱️ Running Expired Goals Check at ${now.toISOString()}...`);

    // Find goals where deadline has passed and status is not "completed"
    const expiredGoals = await Goal.find({
      deadline: { $lt: now },
      status: { $ne: "completed" }
    }).populate("userId");

    if (expiredGoals.length === 0) {
      console.log("ℹ️ No expired goals found at this time.");
      return;
    }

    console.log(`🎯 Found ${expiredGoals.length} expired goal(s). Processing...`);

    for (const goal of expiredGoals) {
      const user = goal.userId;

      if (user && user.email && user.notifications !== false) {
        const mailOptions = {
          from: `BudgetPro <${process.env.EMAIL_USER}>`,
          to: user.email,
          subject: `Update on your BudgetPro Goal: "${goal.name}"`,
          html: `
                      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e1e8ed; border-radius: 12px; background-color: #ffffff;">
                        <div style="text-align: center; padding: 20px 0; border-bottom: 2px solid #ef4444;">
                          <h2 style="color: #991b1b; margin: 0; font-family: sans-serif;">Goal Deadline Reached</h2>
                          <p style="color: #6b7280; font-size: 14px; margin-top: 4px; font-family: sans-serif;">BudgetPro Notification</p>
                        </div>
                        <div style="padding: 24px 0;">
                          <p style="color: #374151; font-size: 16px; line-height: 1.6; font-family: sans-serif;">Hello <b>${user.name}</b>,</p>
                          <p style="color: #374151; font-size: 16px; line-height: 1.6; font-family: sans-serif;">
                            We are reaching out to let you know that the deadline for your savings goal, <b>${goal.name}</b>, was reached on <b>${new Date(goal.deadline).toLocaleDateString()}</b>.
                          </p>
                          <p style="color: #374151; font-size: 16px; line-height: 1.6; font-family: sans-serif;">
                            As this goal was not marked as completed before the target date, it has been automatically removed from your active goals section to help keep your dashboard organized.
                          </p>
                          
                          <div style="border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; background-color: #f9fafb; margin: 20px 0;">
                            <table style="width: 100%; border-collapse: collapse; font-size: 15px; color: #4b5563; font-family: sans-serif;">
                              <tr>
                                <td style="padding: 6px 0; font-weight: bold;">Goal Name:</td>
                                <td style="padding: 6px 0; text-align: right; color: #111827;">${goal.name}</td>
                              </tr>
                              <tr>
                                <td style="padding: 6px 0; font-weight: bold;">Target Amount:</td>
                                <td style="padding: 6px 0; text-align: right; color: #111827;">$${goal.target.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                              </tr>
                              <tr>
                                <td style="padding: 6px 0; font-weight: bold;">Amount Saved:</td>
                                <td style="padding: 6px 0; text-align: right; color: #3b82f6; font-weight: bold;">$${goal.current.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                              </tr>
                              <tr>
                                <td style="padding: 6px 0; font-weight: bold;">Deadline:</td>
                                <td style="padding: 6px 0; text-align: right; color: #b91c1c;">${new Date(goal.deadline).toLocaleDateString()}</td>
                              </tr>
                            </table>
                          </div>
                          
                          <p style="color: #374151; font-size: 16px; line-height: 1.6; font-family: sans-serif;">
                            It's completely natural for financial schedules or budgets to adjust over time. We invite you to set up a new goal with a timeline and target that matches your current plan.
                          </p>
                        </div>
                        <div style="text-align: center; padding-top: 10px;">
                          <a href="${process.env.CLIENT_URL || 'http://localhost:8080'}/goals/add" style="display: inline-block; padding: 12px 24px; background: linear-gradient(135deg, #1e40af, #3b82f6); color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: 700; font-size: 15px; font-family: sans-serif;">
                            Create New Goal
                          </a>
                        </div>
                        <hr style="border: 0; border-top: 1px solid #f3f4f6; margin: 24px 0;">
                        <p style="text-align: center; font-size: 12px; color: #9ca3af; margin: 0; font-family: sans-serif;">This is an automated notification from BudgetPro.</p>
                      </div>
                    `
        };
        try {
          await transporter.sendMail(mailOptions);
          console.log(`✉️ Deadline expiry email sent successfully to ${user.email} for goal "${goal.name}"`);
        } catch (err) {
          console.error(`❌ Failed to send expiry email to ${user.email}:`, err);
        }
      }

      // Remove/delete goal
      await goal.deleteOne();
      console.log(`🗑️ Removed expired goal: "${goal.name}" (ID: ${goal._id})`);
    }
  } catch (error) {
    console.error("❌ Error in checkExpiredGoals service:", error);
  }
};

// Scheduler setup
export const initGoalReminderScheduler = () => {
  // Run on startup after db connection is settled (5 seconds delay)
  setTimeout(() => {
    checkGoalDeadlines();
    checkExpiredGoals();
  }, 5000);

  // Run periodic check every 1 hour (3600000 ms)
  const interval = 1 * 60 * 60 * 1000;
  setInterval(() => {
    checkGoalDeadlines();
    checkExpiredGoals();
  }, interval);

  console.log("⏰ Goal deadline reminder scheduler initialized (Checks every 1 hour)");
};
