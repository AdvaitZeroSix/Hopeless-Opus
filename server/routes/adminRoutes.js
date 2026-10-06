import express from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { protect, restrictTo } from "../middlewares/protect.js";
import { validate } from "../middlewares/validate.js";
import asyncHandler from "../utils/asyncHandler.js";
import * as admin from "../controllers/adminController.js";

const router = express.Router();
router.use(protect, restrictTo("admin"));
router.use(rateLimit({ windowMs: 60000, limit: 180, standardHeaders: true, legacyHeaders: false, message: { message: "Too many admin requests. Please wait a minute." } }));

const pagination = { page: z.coerce.number().int().min(1).max(100000).default(1), limit: z.coerce.number().int().min(1).max(100).default(20) };
const teamQuery = z.object({ ...pagination, search: z.string().trim().max(100).default(""), status: z.enum(["all", "flagged", "blacklisted"]).default("all") }).strict();
const reason = z.string().trim().min(3, "Add a reason of at least 3 characters").max(1000);
const target = z.enum(["team", "teamLeader", "player2"]);
const id = z.object({ id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid record ID") }).strict();
const revision = z.number().int().min(0);
const confirmation = z.string().min(1).max(100);

router.get("/analytics", asyncHandler(admin.analytics));
router.get("/teams", validate(teamQuery, "query"), asyncHandler(admin.listTeams));
router.get("/teams/export", validate(teamQuery, "query"), asyncHandler(admin.exportTeams));
router.get("/teams/:id", validate(id, "params"), asyncHandler(admin.teamDetail));
router.post("/teams/:id/password", validate(id, "params"), validate(z.object({ confirmedTeamId: confirmation, reason }).strict()), asyncHandler(admin.resetPassword));
router.delete("/teams/:id", validate(id, "params"), validate(z.object({ confirmedTeamId: confirmation, reason }).strict()), asyncHandler(admin.deleteTeam));
router.patch("/teams/:id/story", validate(id, "params"), validate(z.object({ storyId: z.string().min(1).max(50), expectedStoryId: z.string().min(1).max(50), confirmedTeamId: confirmation, reason }).strict()), asyncHandler(admin.changeStory));
router.post("/teams/:id/flags", validate(id, "params"), validate(z.object({ target, reason }).strict()), asyncHandler(admin.addFlag));
router.patch("/teams/:id/blacklist", validate(id, "params"), validate(z.object({ target, active: z.boolean(), confirmedTeamId: confirmation, reason }).strict()), asyncHandler(admin.blacklist));
router.get("/flags", validate(z.object({ ...pagination, status: z.enum(["all", "open", "resolved"]).default("open") }).strict(), "query"), asyncHandler(admin.listFlags));
router.patch("/flags/:id/resolve", validate(id, "params"), validate(z.object({ reason }).strict()), asyncHandler(admin.resolveFlag));
router.get("/audit", validate(z.object(pagination).strict(), "query"), asyncHandler(admin.listAudit));
router.get("/nodes", asyncHandler(admin.nodeCatalog));
router.patch("/event", validate(z.object({ paused: z.boolean(), notice: z.string().trim().max(240), revision, reason }).strict()), asyncHandler(admin.updateEvent));
export default router;
