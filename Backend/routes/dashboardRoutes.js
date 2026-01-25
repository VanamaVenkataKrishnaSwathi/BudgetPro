import express from "express";
import Transaction from "../models/Transaction.js";
import User from "../models/User.js";

const router = express.Router();

// GET /api/dashboard/:userId
router.get("/:userId", async (req, res) => {
  try {
    const { userId } = req.params;

    // Get user info
    const user = await User.findById(userId).select("name email");
    if (!user) return res.status(404).json({ message: "User not found" });

    // Monthly Income & Expenses for last 6 months
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5); // last 6 months

    // Query by `user` field (Transaction schema uses `user`)
    const transactions = await Transaction.find({
      user: userId,
      date: { $gte: sixMonthsAgo },
    });

    // Prepare monthly aggregation
    const monthlyData = Array.from({ length: 6 }, (_, i) => {
      const monthDate = new Date();
      monthDate.setMonth(sixMonthsAgo.getMonth() + i);
      const month = monthDate.toLocaleString("default", { month: "short" });

      const income = transactions
        .filter((t) => t.type === "income" && t.date.getMonth() === monthDate.getMonth())
        .reduce((sum, t) => sum + t.amount, 0);

      const expenses = transactions
        .filter((t) => t.type === "expense" && t.date.getMonth() === monthDate.getMonth())
        .reduce((sum, t) => sum + t.amount, 0);

      return { month, income, expenses };
    });

    // Spending by category
    const categoryData = {};
    transactions
      .filter((t) => t.type === "expense")
      .forEach((t) => {
        if (!categoryData[t.category]) categoryData[t.category] = 0;
        categoryData[t.category] += t.amount;
      });

    const categoryArray = Object.entries(categoryData).map(([name, value]) => ({ name, value }));

    // Recent 5 transactions
    const recentTransactions = await Transaction.find({ user: userId })
      .sort({ date: -1 })
      .limit(5);

    res.json({
      user,
      monthlyData,
      categoryData: categoryArray,
      recentTransactions,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;
