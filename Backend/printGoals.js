import "dotenv/config";
import mongoose from "mongoose";
import Goal from "./models/Goal.js";
import User from "./models/User.js";

const run = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        const goals = await Goal.find({});
        console.log(JSON.stringify(goals.map(x => ({
            _id: x._id,
            name: x.name,
            target: x.target,
            current: x.current,
            deadline: x.deadline,
            status: x.status,
            reminderSent: x.reminderSent
        })), null, 2));
        process.exit(0);
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
};

run();
