import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import storyRoutes from "./routes/storyRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import minigameRoutes from "./routes/minigameRoutes.js";

import adminRoutes from "./routes/adminRoutes.js";
import errorHandler from "./middlewares/errorHandler.js";
const app = express();

app.set("trust proxy", 1);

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
    hsts: false,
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

app.use("/api/admin", adminRoutes);
app.use(errorHandler);

export default app;
