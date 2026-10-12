import User from "../models/user.js";
import { MINIGAME_RULES, normalizeMinigameId } from "../config/minigameRules.js";
import { scoreMinigameCompletion } from "../services/minigameScoring.js";

// normalizeMinigameId() already folds story-branch aliases (e.g. MG1BD -> MG1B)
// onto a single canonical id, so a plain normalized comparison is enough here.
const isUserAtMinigame = (userStoryId, requestedId) => {
  if (!userStoryId || !requestedId) return false;
  return normalizeMinigameId(userStoryId) === normalizeMinigameId(requestedId);
};

/**
 * POST /api/minigames/start
 * Body: { minigameId }
 */
export const startMinigame = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const { minigameId: rawId } = req.body || {};
    if (!rawId) {
      return res.status(400).json({ message: "minigameId is required" });
    }

    const minigameId = normalizeMinigameId(rawId);
    const rules = MINIGAME_RULES[minigameId] || {
      baseScore: 100,
      timerSeconds: 300,
      maxLives: 3,
      maxHints: 0,
      allowSkip: false,
      trackResets: false,
    };

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (!isUserAtMinigame(user.currentStoryId, minigameId)) {
      return res.status(403).json({
        message: "Forbidden: You have not reached this minigame in story progression.",
        currentStoryId: user.currentStoryId,
      });
    }

    const matchingGames = user.minigames.filter((g) => g.minigameId === minigameId);
    let game = matchingGames.find((g) => g.completed) || matchingGames[0];

    // Older builds could create a session both while advancing the story and
    // while mounting the game. Collapse those duplicates to one canonical row.
    if (matchingGames.length > 1) {
      const completedGame = matchingGames.find((g) => g.completed);
      const canonicalGame = {
        ...(completedGame || game).toObject(),
        retries: Math.max(...matchingGames.map((g) => g.retries || 0)),
        hintsUsed: Math.max(...matchingGames.map((g) => g.hintsUsed || 0)),
        livesLeft: Math.min(...matchingGames.map((g) => g.livesLeft ?? rules.maxLives ?? 3)),
      };
      user.minigames = user.minigames.filter((g) => g.minigameId !== minigameId);
      user.minigames.push(canonicalGame);
      user.markModified("minigames");
      await user.save();
      game = user.minigames.find((g) => g.minigameId === minigameId);
    }

    // Create the session with a conditional single-document update so concurrent
    // starts cannot both append a row for the same minigame.
    if (!game) {
      const newGame = {
        minigameId,
        startedAt: new Date(),
        timerSeconds: rules.timerSeconds,
        livesLeft: rules.maxLives ?? 3,
        hintsUsed: 0,
        retries: 0,
        completed: false,
        skipped: false,
        won: false,
        score: 0,
      };
      const updatedUser = await User.findOneAndUpdate(
        {
          _id: userId,
          minigames: { $not: { $elemMatch: { minigameId } } },
        },
        { $push: { minigames: newGame } },
        { new: true },
      );
      const currentUser = updatedUser || await User.findById(userId);
      game = currentUser?.minigames.find((g) => g.minigameId === minigameId);
      if (!game) {
        return res.status(409).json({ message: "Could not initialize minigame session" });
      }
    }

    return res.status(200).json({
      message: "Minigame session active",
      game,
      rules,
    });
  } catch (err) {
    console.error("Error in startMinigame:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

/**
 * POST /api/minigames/begin
 * Body: { minigameId }
 *
 * Marks the moment the player actually starts playing (e.g. presses Start after
 * reading the instructions). The first call moves startedAt to now, so the
 * elapsed-time score no longer counts time spent on the instructions; later
 * calls change nothing, so the clock can't be pushed back repeatedly.
 */
export const beginMinigame = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const { minigameId: rawId } = req.body || {};
    if (!rawId) {
      return res.status(400).json({ message: "minigameId is required" });
    }

    const minigameId = normalizeMinigameId(rawId);
    const now = new Date();

    // Conditional single-document update: only an unfinished session that hasn't
    // begun yet is touched, so repeated or concurrent calls are no-ops.
    const updatedUser = await User.findOneAndUpdate(
      {
        _id: userId,
        minigames: { $elemMatch: { minigameId, completed: false, begunAt: null } },
      },
      { $set: { "minigames.$.startedAt": now, "minigames.$.begunAt": now } },
      { returnDocument: "after" },
    );

    const user = updatedUser || await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const game = user.minigames.find((g) => g.minigameId === minigameId);
    if (!game) {
      return res.status(400).json({ message: "Minigame has not been started yet" });
    }

    return res.status(200).json({
      message: updatedUser ? "Minigame begun" : "Minigame already begun",
      game,
      rules: MINIGAME_RULES[minigameId] || null,
    });
  } catch (err) {
    console.error("Error in beginMinigame:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

/**
 * POST /api/minigames/hint
 * Body: { minigameId }
 */
export const unlockHint = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const { minigameId: rawId } = req.body || {};
    if (!rawId) {
      return res.status(400).json({ message: "minigameId is required" });
    }

    const minigameId = normalizeMinigameId(rawId);
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const game = user.minigames.find((g) => g.minigameId === minigameId);
    if (!game) {
      return res.status(400).json({ message: "Minigame has not been started yet" });
    }

    if (game.completed) {
      return res.status(400).json({ message: "Minigame is already completed" });
    }

    const rules = MINIGAME_RULES[minigameId] || {};
    if (rules.maxHints && game.hintsUsed >= rules.maxHints) {
      return res.status(400).json({ message: `Max hints (${rules.maxHints}) already unlocked` });
    }

    game.hintsUsed += 1;
    user.markModified("minigames");
    await user.save();

    return res.status(200).json({
      message: "Hint unlocked successfully",
      hintsUsed: game.hintsUsed,
      maxHints: rules.maxHints || 0,
    });
  } catch (err) {
    console.error("Error in unlockHint:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

/**
 * POST /api/minigames/retry-reset
 * Body: { minigameId, deductLife }
 */
export const recordRetryOrReset = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const { minigameId: rawId, deductLife } = req.body || {};
    if (!rawId) {
      return res.status(400).json({ message: "minigameId is required" });
    }

    const minigameId = normalizeMinigameId(rawId);
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const game = user.minigames.find((g) => g.minigameId === minigameId);
    if (!game) {
      return res.status(400).json({ message: "Minigame has not been started yet" });
    }

    if (game.completed) {
      return res.status(400).json({ message: "Minigame is already completed" });
    }

    game.retries += 1;
    if (deductLife && game.livesLeft > 0) {
      game.livesLeft -= 1;
    }

    user.markModified("minigames");
    await user.save();

    return res.status(200).json({
      message: "Retry/reset recorded",
      retries: game.retries,
      livesLeft: game.livesLeft,
    });
  } catch (err) {
    console.error("Error in recordRetryOrReset:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

/**
 * POST /api/minigames/skip
 * Body: { minigameId }
 */
export const skipMinigame = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const { minigameId: rawId } = req.body || {};
    if (!rawId) {
      return res.status(400).json({ message: "minigameId is required" });
    }

    const minigameId = normalizeMinigameId(rawId);
    const rules = MINIGAME_RULES[minigameId] || {};

    if (!rules.allowSkip) {
      return res.status(400).json({ message: "Skipping is not permitted for this minigame" });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (!isUserAtMinigame(user.currentStoryId, minigameId)) {
      return res.status(403).json({
        message: "Forbidden: You have not reached this minigame in story progression.",
        currentStoryId: user.currentStoryId,
      });
    }

    let game = user.minigames.find((g) => g.minigameId === minigameId);
    if (!game) {
      game = {
        minigameId,
        startedAt: new Date(),
        timerSeconds: rules.timerSeconds || 300,
        hintsUsed: 0,
        retries: 0,
      };
      user.minigames.push(game);
    }

    if (game.completed) {
      return res.status(400).json({ message: "Minigame is already completed" });
    }

    const skipPenalty = -5;
    game.completed = true;
    game.completedAt = new Date();
    game.skipped = true;
    game.won = false;
    game.score = skipPenalty;

    user.points = (user.points || 0) + skipPenalty;
    user.markModified("minigames");
    await user.save();

    return res.status(200).json({
      message: "Minigame skipped with -5 penalty",
      score: skipPenalty,
      totalPoints: user.points,
      game,
    });
  } catch (err) {
    console.error("Error in skipMinigame:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

/**
 * POST /api/minigames/complete
 * Body: { minigameId, won, skipped?, retries?, hintsUsed?, timeTakenSeconds? }
 */
export const completeMinigame = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const { minigameId: rawId, won, skipped = false } = req.body || {};
    if (!rawId) {
      return res.status(400).json({ message: "minigameId is required" });
    }

    const minigameId = normalizeMinigameId(rawId);
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (!isUserAtMinigame(user.currentStoryId, minigameId)) {
      return res.status(403).json({
        message: "Forbidden: You have not reached this minigame in story progression.",
        currentStoryId: user.currentStoryId,
      });
    }

    if (!user.minigames.find((g) => g.minigameId === minigameId)) {
      return res.status(400).json({ message: "Minigame was not started" });
    }

    // hints/retries/elapsed time are never taken from the request body here —
    // they come only from server-tracked session state (see minigameScoring.js).
    const { score, game, alreadyCompleted } = scoreMinigameCompletion(user, minigameId, { won, skipped });
    if (!alreadyCompleted) await user.save();

    return res.status(200).json({
      message: alreadyCompleted
        ? "Minigame was already completed"
        : game.won ? "Minigame completed successfully!" : "Minigame ended (Loss)",
      score,
      totalPoints: user.points,
      game,
    });
  } catch (err) {
    console.error("Error in completeMinigame:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

/**
 * GET /api/minigames/status/:minigameId
 */
export const getMinigameStatus = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const minigameId = normalizeMinigameId(req.params.minigameId);

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const game = user.minigames.find((g) => g.minigameId === minigameId);

    return res.status(200).json({
      game: game || null,
      rules: MINIGAME_RULES[minigameId] || null,
    });
  } catch (err) {
    console.error("Error in getMinigameStatus:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};
