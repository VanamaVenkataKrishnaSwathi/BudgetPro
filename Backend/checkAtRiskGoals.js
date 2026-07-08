import "dotenv/config";
import mongoose from "mongoose";
import Goal from "./models/Goal.js";

const run = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        const goals = await Goal.find({});
        console.log("COUNT:", goals.length);
        goals.forEach(g => {
            console.log("NAME:", g.name);
            console.log("STATUS:", g.status);
            console.log("DEADLINE:", g.deadline.toISOString());
            console.log("SENT:", g.reminderSent);
            console.log("---");
        });
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};
run();
