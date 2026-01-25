import express from "express";
import Transaction from "../models/Transaction.js";

const router = express.Router();

/**
 * @route   GET /api/reports/summary
 * @desc    Get financial summary (income, expenses, savings, charts)
 * @access  Private (requires authentication ideally)
 */
router.get("/summary", async (req, res) => {
  try {
    // In production, you'd use req.user.id from authentication
    // For now, you can filter by a dummy userId or remove it
  const userId = req.query.userId || "USER_ID_HERE";

  // Query by `user` field on Transaction model
  const transactions = await Transaction.find({ user: userId });

    if (!transactions.length) {
      return res.status(200).json({
        monthlyData: [],
        categoryBreakdown: [],
        incomeSourcesData: [],
        totalIncome: 0,
        totalExpenses: 0,
        totalSavings: 0,
        totals: {
          totalIncome: 0,
          totalExpenses: 0,
          totalSavings: 0,
        },
      });
    }

    // ---- Grouping and Calculations ----
    const monthlyMap = {};
    const categoryMap = {};
    const incomeSources = {};

    let totalIncome = 0;
    let totalExpenses = 0;

    transactions.forEach((t) => {
      const date = new Date(t.date);
      const month = date.toLocaleString("default", { month: "short" });

      if (!monthlyMap[month]) {
        monthlyMap[month] = { month, income: 0, expenses: 0, savings: 0 };
      }

      if (t.type === "income") {
        monthlyMap[month].income += t.amount;
        totalIncome += t.amount;

        // Track income sources
        incomeSources[t.category] = (incomeSources[t.category] || 0) + t.amount;
      } else if (t.type === "expense") {
        monthlyMap[month].expenses += t.amount;
        totalExpenses += t.amount;

        // Track expense categories
        categoryMap[t.category] = (categoryMap[t.category] || 0) + t.amount;
      }
    });

    // Compute savings for each month
    Object.values(monthlyMap).forEach((m) => {
      m.savings = m.income - m.expenses;
    });

    const totalSavings = totalIncome - totalExpenses;

    // ---- Prepare Response Data ----
    const monthlyData = Object.values(monthlyMap);
    const categoryBreakdown = Object.entries(categoryMap).map(([name, value]) => ({
      name,
      value,
    }));
    const incomeSourcesData = Object.entries(incomeSources).map(([name, value]) => ({
      name,
      value,
    }));

    res.status(200).json({
      monthlyData,
      categoryBreakdown,
      incomeSourcesData,
      totalIncome,
      totalExpenses,
      totalSavings,
      totals: {
        totalIncome,
        totalExpenses,
        totalSavings,
      },
    });
  } catch (error) {
    console.error("Error generating report:", error);
    res.status(500).json({ message: "Failed to fetch financial reports" });
  }
});

export default router;
