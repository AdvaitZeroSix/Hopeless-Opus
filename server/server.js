// Must run before anything touches libuv's threadpool (DB connect, first
// bcrypt hash): the default is 4 threads, so under concurrent registration
// load (bcrypt.hash per request) most requests queue behind just 4 slots,
// producing multi-second latency that has nothing to do with CPU or DB
// capacity. Raising it lets far more hashes run in parallel. Respects an
// operator-set value if one already exists.
if (!process.env.UV_THREADPOOL_SIZE) {
  process.env.UV_THREADPOOL_SIZE = "128";
}

import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { connectDB } from "./db/db.js";
import storyRoutes from "./routes/storyRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import minigameRoutes from "./routes/minigameRoutes.js";

const app = express();

const corsOrigins = process.env.CORS_ORIGINS?.split(",").map((o) => o.trim()) || ["http://localhost:5173"];

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        imgSrc: ["'self'", "data:", "blob:", "https://res.cloudinary.com"],
        mediaSrc: ["'self'", "data:", "blob:", "https://res.cloudinary.com"],
        connectSrc: ["'self'", "https://res.cloudinary.com"],
      },
    },
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);
app.use(cors({ origin: corsOrigins, credentials: true }));
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

app.get("/api/health", (_req, res) => res.json({ ok: true }));

// Mount auth and story routes
app.use("/api/users", userRoutes);
app.use("/api/story", storyRoutes);
app.use("/api/minigames", minigameRoutes);

const PORT = process.env.PORT || 5000;

// Initialize database connection & one-time story seeding, then start listening
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
});
