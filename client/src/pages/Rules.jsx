import React from "react";

export default function RulesAndRegulations() {
  const rules = [
    "Respect all players – no harassment, hate speech, or discrimination.",
    "No cheating or exploiting – avoid hacks, bots, or unfair advantages.",
    "Play fair – follow the intended game mechanics.",
    "Keep content appropriate – no offensive usernames, avatars, or messages.",
    "Respect moderators and admins – their decisions help keep the community safe.",
    "One account per person – no multiple or fake accounts.",
    "Do not share your login – protect your account and progress.",
    "Report suspicious activity – help prevent scams and abuse.",
    "Be polite in chat/forums – avoid spamming, trolling, or flooding.",
    "Stay on topic – no unrelated advertising or self-promotion.",
    "Constructive criticism only – respect developers and other players’ efforts.",
    "Follow game-specific rules – each game may have its own guidelines.",
    "No griefing – don’t intentionally ruin the experience for others.",
    "Respect team play – cooperate in multiplayer modes.",
  ];

  return (
    <div className="min-h-screen bg-[#2b190b] flex items-center justify-center p-8">

      <div className="relative w-full max-w-[520px] bg-[#e5d3a9] rounded-md px-12 py-20 text-[#17120d] font-serif shadow-[0_8px_25px_rgba(0,0,0,0.5)]">

        {/* Home Button */}
        <a
          href="/"
          className="
            absolute top-4 left-4 z-10
            border border-[#795b35]
            bg-[#d8c394]
            px-3 py-1
            text-sm font-bold
            text-[#332515]
            no-underline
            shadow-[0_2px_5px_rgba(0,0,0,0.25)]
            transition-all duration-200
            hover:bg-[#eee0b8]
            hover:-translate-y-px
          "
        >
          HOME
        </a>

        {/* Outer border */}
        <div className="absolute inset-6 border-2 border-[#4b3b27] pointer-events-none" />

        {/* Inner border */}
        <div className="absolute inset-7 border border-[#4b3b27] pointer-events-none" />

        {/* Top decoration */}
        <div className="absolute top-3 left-1/2 -translate-x-1/2 w-72">
          <div className="flex items-center justify-center">
            <span className="text-3xl">〰</span>
            <span className="text-xl -mx-2">♕</span>
            <span className="text-3xl">〰</span>
          </div>

          <div className="h-px bg-[#4b3b27] mx-8" />
        </div>

        {/* Bottom decoration */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-72">
          <div className="h-px bg-[#4b3b27] mx-8 mb-1" />

          <div className="flex items-center justify-center">
            <span className="text-3xl">〰</span>
            <span className="text-xl -mx-2">♕</span>
            <span className="text-3xl">〰</span>
          </div>
        </div>

        {/* Left decoration */}
        <div className="absolute left-3 top-36 text-4xl leading-[0.7] opacity-80">
          <div className="rotate-90">〰</div>
          <div className="rotate-90">〰</div>
          <div className="rotate-90">〰</div>
        </div>

        {/* Right decoration */}
        <div className="absolute right-3 top-36 text-4xl leading-[0.7] opacity-80">
          <div className="-rotate-90">〰</div>
          <div className="-rotate-90">〰</div>
          <div className="-rotate-90">〰</div>
        </div>

        {/* Heading */}
        <h1 className="relative text-center text-2xl font-normal tracking-wide mb-5">
          RULES AND REGULATIONS
        </h1>

        {/* Rules */}
        <ol className="relative list-decimal pl-7 pr-1 text-[13px] leading-[1.28]">
          {rules.map((rule, index) => (
            <li key={index} className="pl-1 mb-[2px]">
              {rule}
            </li>
          ))}
        </ol>

        {/* Scroll / Feather decoration */}
        <div className="absolute bottom-8 right-10 flex items-end opacity-80">
          <span className="text-6xl -rotate-[25deg]">🪶</span>
          <span className="text-4xl -ml-5">📜</span>
        </div>
      </div>
    </div>
  );
}