import React, { useState, useEffect } from "react";
import { Terminal, ShieldAlert, CheckCircle2, XCircle, Clock, Key } from "lucide-react";

/**
 * Task 9 - M1 Minigame Stub
 * An interactive terminal-hacking bypass puzzle that calls onComplete(true/false).
 */
export default function M1({ onComplete }) {
  const TARGET_CODE = "7429";
  const [inputCode, setInputCode] = useState("");
  const [timeLeft, setTimeLeft] = useState(45);
  const [attemptsLeft, setAttemptsLeft] = useState(3);
  const [gameStatus, setGameStatus] = useState("playing"); // "playing" | "won" | "lost"
  const [feedback, setFeedback] = useState("ENTER 4-DIGIT OVERRIDE KEY (HINT: 7 - 4 - 2 - 9)");

  // Countdown timer
  useEffect(() => {
    if (gameStatus !== "playing") return;

    if (timeLeft <= 0) {
      handleLoss("TIME EXPIRED: Terminal lockdown triggered.");
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, gameStatus]);

  const handleKeyPress = (digit) => {
    if (gameStatus !== "playing") return;
    if (inputCode.length < 4) {
      setInputCode((prev) => prev + digit);
    }
  };

  const handleClear = () => {
    if (gameStatus !== "playing") return;
    setInputCode("");
  };

  const handleSubmit = () => {
    if (gameStatus !== "playing") return;

    if (inputCode.length !== 4) {
      setFeedback("ERROR: Input must be exactly 4 digits.");
      return;
    }

    if (inputCode === TARGET_CODE) {
      setGameStatus("won");
      setFeedback("OVERRIDE ACCEPTED: Security protocol disabled.");
      setTimeout(() => {
        if (onComplete) onComplete(true);
      }, 1500);
    } else {
      const nextAttempts = attemptsLeft - 1;
      setAttemptsLeft(nextAttempts);
      setInputCode("");

      if (nextAttempts <= 0) {
        handleLoss("MAX ATTEMPTS EXCEEDED: Countermeasures activated.");
      } else {
        setFeedback(`ACCESS DENIED: Invalid sequence. ${nextAttempts} attempt(s) remaining.`);
      }
    }
  };

  const handleLoss = (reason) => {
    setGameStatus("lost");
    setFeedback(reason);
    setTimeout(() => {
      if (onComplete) onComplete(false);
    }, 1500);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[550px] w-full max-w-xl mx-auto p-6 bg-gray-950/90 backdrop-blur-xl border border-cyan-500/40 rounded-2xl shadow-[0_0_30px_rgba(6,182,212,0.2)] text-cyan-400 font-mono">
      {/* Header */}
      <div className="flex items-center justify-between w-full border-b border-cyan-500/30 pb-3 mb-6">
        <div className="flex items-center gap-2">
          <Terminal className="w-5 h-5 text-cyan-400 animate-pulse" />
          <span className="font-bold text-sm tracking-wider uppercase">
            Protocol M1 // Terminal Breach
          </span>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-1 text-amber-400">
            <Clock className="w-4 h-4" />
            <span>{timeLeft}s</span>
          </div>
          <div className="flex items-center gap-1 text-red-400">
            <ShieldAlert className="w-4 h-4" />
            <span>Attempts: {attemptsLeft}</span>
          </div>
        </div>
      </div>

      {/* Screen / Keypad Display */}
      <div className="w-full bg-black/70 border border-cyan-500/50 rounded-xl p-4 mb-4 text-center">
        <p className="text-xs text-cyan-300/70 mb-2">{feedback}</p>
        <div className="text-3xl tracking-[0.5em] font-bold h-10 flex items-center justify-center text-cyan-300">
          {inputCode.padEnd(4, "_")}
        </div>
      </div>

      {/* Keypad Grid */}
      <div className="grid grid-cols-3 gap-3 w-full max-w-xs mb-6">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
          <button
            key={num}
            type="button"
            onClick={() => handleKeyPress(num.toString())}
            disabled={gameStatus !== "playing"}
            className="h-12 bg-cyan-950/40 hover:bg-cyan-900/60 active:scale-95 border border-cyan-500/30 hover:border-cyan-400 rounded-lg text-lg font-bold transition-all text-cyan-200 disabled:opacity-50"
          >
            {num}
          </button>
        ))}
        <button
          type="button"
          onClick={handleClear}
          disabled={gameStatus !== "playing"}
          className="h-12 bg-red-950/40 hover:bg-red-900/60 active:scale-95 border border-red-500/30 hover:border-red-400 rounded-lg text-xs font-bold transition-all text-red-300 disabled:opacity-50"
        >
          CLEAR
        </button>
        <button
          type="button"
          onClick={() => handleKeyPress("0")}
          disabled={gameStatus !== "playing"}
          className="h-12 bg-cyan-950/40 hover:bg-cyan-900/60 active:scale-95 border border-cyan-500/30 hover:border-cyan-400 rounded-lg text-lg font-bold transition-all text-cyan-200 disabled:opacity-50"
        >
          0
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={gameStatus !== "playing" || inputCode.length !== 4}
          className="h-12 bg-emerald-950/40 hover:bg-emerald-900/60 active:scale-95 border border-emerald-500/30 hover:border-emerald-400 rounded-lg text-xs font-bold transition-all text-emerald-300 disabled:opacity-50"
        >
          ENTER
        </button>
      </div>

      {/* Status Overlay if finished */}
      {gameStatus === "won" && (
        <div className="flex items-center gap-2 text-emerald-400 text-sm font-bold animate-bounce">
          <CheckCircle2 className="w-5 h-5" />
          <span>PUZZLE SOLVED // ADVANCING TO WIN NODE...</span>
        </div>
      )}
      {gameStatus === "lost" && (
        <div className="flex items-center gap-2 text-red-400 text-sm font-bold animate-pulse">
          <XCircle className="w-5 h-5" />
          <span>SYSTEM LOCKOUT // ADVANCING TO FAIL NODE...</span>
        </div>
      )}

      {/* Quick Test / Debug Controls */}
      <div className="mt-4 pt-3 border-t border-cyan-500/20 w-full flex justify-between items-center text-[10px] text-gray-400">
        <span>DEV OVERRIDE:</span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onComplete && onComplete(true)}
            className="px-2 py-1 bg-emerald-900/30 hover:bg-emerald-900/60 border border-emerald-500/40 rounded text-emerald-300"
          >
            Force Win
          </button>
          <button
            type="button"
            onClick={() => onComplete && onComplete(false)}
            className="px-2 py-1 bg-red-900/30 hover:bg-red-900/60 border border-red-500/40 rounded text-red-300"
          >
            Force Fail
          </button>
        </div>
      </div>
    </div>
  );
}
