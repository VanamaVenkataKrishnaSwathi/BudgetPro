import Goal from "../models/Goal.js";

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
