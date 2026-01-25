import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true, // Ensures every transaction is linked to a valid user
    },
    type: {
      type: String,
      enum: ["income", "expense"], // Restricts to valid transaction types
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: [0, "Amount cannot be negative"],
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      trim: true,
    },
    date: {
      type: Date,
      default: Date.now,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [200, "Description cannot exceed 200 characters"],
    },
  },
  {
    timestamps: true, // adds createdAt and updatedAt
  }
);

// Create a model named 'Transaction' (Mongo will create a 'transactions' collection)
const Transaction = mongoose.model("Transaction", transactionSchema);

export default Transaction;
