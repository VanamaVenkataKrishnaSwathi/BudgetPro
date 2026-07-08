import "dotenv/config";
import mongoose from "mongoose";
import Goal from "./models/Goal.js";
import User from "./models/User.js"; // Import User schema to register it

const run = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        const goals = await Goal.find({}).populate("userId");
        console.log("=== ALL GOALS IN DB ===");
        for (const g of goals) {
            console.log({
                _id: g._id,
                name: g.name,
                target: g.target,
                current: g.current,
                deadline: g.deadline,
                status: g.status,
                reminderSent: g.reminderSent,
                userEmail: g.userId ? g.userId.email : "NO_USER"
            });
        }
        process.exit(0);
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
};

run();
