import express from "express";
import {
  getGoals,
  addGoal,
  updateGoal,
  deleteGoal,
  completeGoal
} from "../controllers/goalController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Protected Routes
router.use(protect); // Apply authentication to all goal routes

router.get("/", getGoals);           // Get all goals for authenticated user
router.post("/", addGoal);           // Add new goal
router.put("/:id", updateGoal);      // Update goal
router.put("/:id/complete", completeGoal); // Mark goal as completed
router.delete("/:id", deleteGoal);   // Delete goal

export default router;
