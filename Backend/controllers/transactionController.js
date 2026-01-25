import Transaction from "../models/Transaction.js";

// @desc Get all transactions for logged-in user
export const getTransactions = async (req, res) => {
  try {
  const transactions = await Transaction.find({ user: req.user._id }).sort({ date: -1 });
    res.status(200).json(transactions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc Add new transaction
export const addTransaction = async (req, res) => {
  try {
    const { date, description, category, amount, type } = req.body;

    // Input validation
    if (!description || !category || amount === undefined || !type) {
      return res.status(400).json({ 
        message: "Please provide description, category, amount, and type" 
      });
    }

    if (type !== 'income' && type !== 'expense') {
      return res.status(400).json({ 
        message: "Transaction type must be either 'income' or 'expense'" 
      });
    }

    if (isNaN(Number(amount))) {
      return res.status(400).json({
        message: "Amount must be a valid number"
      });
    }

    // Always use the authenticated user's ID for security
    const transaction = await Transaction.create({
      user: req.user._id, // Use authenticated user's ID from middleware
      date: date || new Date(),
      description: description.trim(),
      category: category.trim(),
      amount: Number(amount),
      type,
    });

    res.status(201).json(transaction);
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: "Server error while creating transaction" });
  }
};

// @desc Update a transaction
export const updateTransaction = async (req, res) => {
  try {
    if (!req.params.id) {
      return res.status(400).json({ message: "Transaction ID is required" });
    }

    const { amount, type } = req.body;
    if (amount !== undefined && isNaN(Number(amount))) {
      return res.status(400).json({ message: "Amount must be a number" });
    }

    if (type && !['income', 'expense'].includes(type)) {
      return res.status(400).json({ 
        message: "Transaction type must be either 'income' or 'expense'" 
      });
    }

    const transaction = await Transaction.findById(req.params.id);
    console.log(`Delete request for transaction ${req.params.id} by user ${req.user._id}`);
    if (!transaction) {
      return res.status(404).json({ message: "Transaction not found" });
    }

    if (transaction.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: "Not authorized" });
    }

    const updatedTransaction = await Transaction.findByIdAndUpdate(
      req.params.id,
      { ...req.body, amount: amount ? Number(amount) : undefined },
      { new: true, runValidators: true }
    );

    res.status(200).json(updatedTransaction);
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    if (error.name === 'CastError') {
      return res.status(400).json({ message: "Invalid transaction ID format" });
    }
    res.status(500).json({ message: "Server error while updating transaction" });
  }
};

// @desc Get single transaction by id
export const getTransactionById = async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id);
    if (!transaction) return res.status(404).json({ message: "Transaction not found" });

    if (transaction.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: "Not authorized" });
    }

    res.status(200).json(transaction);
  } catch (error) {
    if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid transaction ID' });
    res.status(500).json({ message: error.message });
  }
};

// @desc Delete a transaction
export const deleteTransaction = async (req, res) => {
  try {
    console.log(`Delete attempt - txId: ${req.params.id}, requester: ${req.user?._id}`);
    const transaction = await Transaction.findById(req.params.id);

    if (!transaction) {
      return res.status(404).json({ message: "Transaction not found" });
    }

    // Compare as strings to avoid mismatches between ObjectId and string
    if (transaction.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: "Not authorized" });
    }

    await transaction.deleteOne();
    res.status(200).json({ message: "Transaction removed" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
