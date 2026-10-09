import { PHASES, STORY_PHASE } from "./storyContent.js";
import AppError from "../utils/AppError.js";

export function phaseFinished(team, phase) {
  return Boolean(team.phaseCompletion?.[phase] || team.currentStoryId === PHASES[phase - 1]?.endNode);
}

export function phaseSettings(control) {
  return PHASES.map((phase) => ({ ...phase, open: control.phases?.[phase.phase]?.open ?? (phase.phase === 1) }));
}

export function phaseStatus(team, control, target) {
  const currentPhase = STORY_PHASE.get(team.currentStoryId) || 1;
  const atBoundary = team.currentStoryId === PHASES[currentPhase - 1]?.endNode;
  const phase = target || (atBoundary && currentPhase < 3 ? currentPhase + 1 : currentPhase);
  const settings = phaseSettings(control).find((entry) => entry.phase === phase);
  const selected = phase === 1 || Boolean(team.phaseAccess?.[phase]);
  const eligible = phase === 1 || phaseFinished(team, phase - 1);
  // Continued play in an already-entered phase does not depend on a past
  // checkpoint. Admission at a boundary still requires completion.
  const reason = !settings.contentAvailable ? "content_unavailable"
    : !selected ? "not_selected" : !settings.open ? "phase_closed"
      : (atBoundary && phase > currentPhase && !eligible) ? "previous_phase_incomplete" : null;
  const messages = {
    content_unavailable: `Phase ${phase} story content has not been added yet. Your progress is saved.`,
    not_selected: `Your team is waiting for an administrator to select it for Phase ${phase}.`,
    phase_closed: `Phase ${phase} has not been opened by an administrator. Your progress is saved.`,
    previous_phase_incomplete: "Finish the current phase before entering the next one.",
  };
  return { currentPhase, phase, atBoundary, selected, eligible, open: settings.open, contentAvailable: settings.contentAvailable, allowed: !reason, reason, message: messages[reason] || `Phase ${phase} is available for your team.`, currentStoryId: team.currentStoryId };
}

export function assertPhaseAccess(team, control, target) {
  const status = phaseStatus(team, control, target);
  if (!status.allowed) throw new AppError(423, status.message, "PHASE_LOCKED");
  return status;
}

export function phaseRevisionFilter(team) {
  // Existing documents have no revision until their first admin selection.
  return !team.phaseAccessRevision
    ? { phaseAccessRevision: { $in: [0, null] } }
    : { phaseAccessRevision: team.phaseAccessRevision };
}
