import "dotenv/config";
import express from "express";
import cors from "cors";
import connectDB from "./config/db.config.js";
import storyRoutes from "./routes/storyRoutes.js";
import userRoutes from "./routes/userRoutes.js";

const app = express();

app.use(cors());
app.use(express.json());

// Initialize database connection & one-time story seeding
connectDB();

app.get("/api/health", (_req, res) => res.json({ ok: true }));

// Mount auth and story routes
app.use("/api/users", userRoutes);
app.use("/api/auth", userRoutes);
app.use("/api/story", storyRoutes);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
