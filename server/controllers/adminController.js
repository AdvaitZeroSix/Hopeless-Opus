import { adminLeaderboard } from "../services/leaderboardService.js";
import { gameTeamAnalytics } from "../services/adminAnalytics.js";
import * as service from "../services/adminService.js";
const actor = (req) => ({ _id: req.user._id, name: req.user[req.member]?.name || req.user.teamLeader.name, email: req.user[req.member]?.email || req.user.teamLeader.email });

export const listTeams = async (req, res) => res.json(await service.listTeams(req.validatedQuery));
export const teamDetail = async (req, res) => res.json(await service.teamDetail(req.params.id));
export const gameAnalytics = async (req, res) => res.set("Cache-Control", "no-store").json(await gameTeamAnalytics(req.params.gameId, req.validatedQuery));
export const analytics = async (_req, res) => res.json(await service.analytics());
export const listFlags = async (req, res) => res.json(await service.listFlags(req.validatedQuery));
export const listAudit = async (req, res) => res.json(await service.listAudit(req.validatedQuery));
export const nodeCatalog = async (_req, res) => res.json(await service.nodeCatalog());
export const resetPassword = async (req, res) => {
  res.set("Cache-Control", "no-store");
  return res.json(await service.resetTeamPassword(actor(req), req.params.id, req.body));
};
export const setPassword = async (req, res) => {
  res.set("Cache-Control", "no-store");
  return res.json(await service.setTeamPassword(actor(req), req.params.id, req.body));
};
export const addFlag = async (req, res) => res.status(201).json(await service.addFlag(actor(req), req.params.id, req.body));
export const resolveFlag = async (req, res) => res.json(await service.resolveFlag(actor(req), req.params.id, req.body));
export const blacklist = async (req, res) => res.json(await service.blacklistTeam(actor(req), req.params.id, req.body));
export const updateEvent = async (req, res) => res.json(await service.updateEvent(actor(req), req.body));
export const exportTeams = async (req, res) => res.type("text/csv").attachment("hopeless-opus-players.csv").send(await service.exportTeams(req.validatedQuery));

export const deleteTeam = async (req, res) => res.json(await service.deleteTeam(actor(req), req.params.id, req.body));
export const changeStory = async (req, res) => res.json(await service.changeTeamStory(actor(req), req.params.id, req.body));
export const phases = async (_req, res) => res.json(await service.phaseOverview());
export const phaseTeams = async (req, res) => res.json(await service.phaseTeams(req.validatedQuery));
export const selectPhase = async (req, res) => res.json(await service.selectTeamPhase(actor(req), req.params.id, req.body));
export const releasePhase = async (req, res) => res.json(await service.releasePhase(actor(req), req.body));
export const shiftPhase = async (req, res) => res.json(await service.shiftPhase(actor(req), req.body));

export const phaseTestingMode = async (req, res) => res.json(await service.setPhaseTestingMode(actor(req), req.body));

export const leaderboard = async (req, res) => res.set("Cache-Control", "no-store").json(await adminLeaderboard(req.validatedQuery));
