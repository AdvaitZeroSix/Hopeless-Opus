import Navbar from "../components/Navbar.jsx";
import assetMap from "../story/cloudinaryAssetMap.json";

const backgroundVideo = assetMap['assets/home-page-bg.mp4'];
const quillManuscript = assetMap['assets/rules/quill-manuscript.png'];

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
    <div className="relative isolate min-h-screen w-full overflow-hidden bg-[#17100b] font-serif">
      <video
        className="absolute inset-0 z-[-3] h-full w-full object-cover object-center"
        autoPlay
        muted
        loop
        playsInline
        aria-hidden="true"
      >
        <source src={backgroundVideo} type="video/mp4" />
      </video>
      <div
        className="pointer-events-none absolute inset-0 z-[-2] h-full w-full bg-[linear-gradient(90deg,rgba(17,9,5,0.56)_0%,rgba(28,15,7,0.11)_48%,rgba(14,8,4,0.38)_100%),linear-gradient(0deg,rgba(19,10,5,0.28),transparent_38%)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-[2px] z-[-1] border border-[#bb8736]/[0.78] shadow-[inset_0_0_0_3px_rgba(38,19,8,0.48),inset_0_0_0_4px_rgba(205,153,67,0.35)]"
        aria-hidden="true"
      />
      <Navbar />
      <div className="flex items-center justify-center p-8">

      <div className="relative w-full max-w-[680px] bg-[#e5d3a9] rounded-md px-16 pb-[245px] pt-24 text-[#17120d] font-serif shadow-[0_8px_25px_rgba(0,0,0,0.5)]">

        {/* Framed parchment border */}
        <div className="pointer-events-none absolute inset-6 border border-[#4b3b27]" />
        <div className="pointer-events-none absolute inset-7 border border-[#4b3b27]" />

        {/* Open corner brackets keep the frame from reading as a plain box */}
        <span className="pointer-events-none absolute left-6 top-6 h-10 w-20 border-l-[3px] border-t-[3px] border-[#4b3b27]" />
        <span className="pointer-events-none absolute right-6 top-6 h-10 w-20 border-r-[3px] border-t-[3px] border-[#4b3b27]" />
        <span className="pointer-events-none absolute bottom-6 left-6 h-10 w-20 border-b-[3px] border-l-[3px] border-[#4b3b27]" />
        <span className="pointer-events-none absolute bottom-6 right-6 h-10 w-20 border-b-[3px] border-r-[3px] border-[#4b3b27]" />

        {/* Top decoration */}
        <div className="absolute top-5 left-1/2 z-10 w-72 -translate-x-1/2 bg-[#e5d3a9] px-3">
          <svg viewBox="0 0 300 30" className="h-7 w-full fill-none stroke-[#4b3b27] stroke-[2.5]" aria-hidden="true">
            <path d="M0 15c18-18 36 18 54 0s36-18 54 0 36 18 54 0 36-18 54 0 36 18 54 0 36-18 54 0" />
            <path d="M112 9c12 10 25 10 38 0 13 10 26 10 38 0" />
            <path d="M150 4v21m-6-15 6-6 6 6m-6 15-5-5m5 5 5-5" />
          </svg>
        </div>

        {/* Bottom decoration */}
        <div className="absolute bottom-5 left-1/2 z-10 w-72 -translate-x-1/2 bg-[#e5d3a9] px-3">
          <svg viewBox="0 0 300 30" className="h-7 w-full fill-none stroke-[#4b3b27] stroke-[2.5]" aria-hidden="true">
            <path d="M0 15c18-18 36 18 54 0s36-18 54 0 36 18 54 0 36-18 54 0 36 18 54 0 36-18 54 0" />
            <path d="M112 9c12 10 25 10 38 0 13 10 26 10 38 0" />
            <path d="M150 4v21m-6-15 6-6 6 6m-6 15-5-5m5 5 5-5" />
          </svg>
        </div>

        {/* Left decoration */}
        <div className="absolute left-3 top-36 text-4xl leading-[0.7] text-[#4b3b27] opacity-80">
          <div className="rotate-90">〰</div>
          <div className="rotate-90">〰</div>
          <div className="rotate-90">〰</div>
        </div>

        {/* Right decoration */}
        <div className="absolute right-3 top-36 text-4xl leading-[0.7] text-[#4b3b27] opacity-80">
          <div className="-rotate-90">〰</div>
          <div className="-rotate-90">〰</div>
          <div className="-rotate-90">〰</div>
        </div>

        {/* Heading */}
        <h1 className="relative m-0 text-center font-cinzel text-[clamp(24px,3.2vw,34px)] font-bold tracking-[.1em] text-[#2b1d10] [text-shadow:0_1px_0_rgb(255_240_200/0.5)]">
          RULES AND REGULATIONS
        </h1>
        <p className="relative mb-2 mt-2 text-center text-[13px] italic text-[#5a4630]">
          The code every seeker of the Opus swears to keep
        </p>
        <svg viewBox="0 0 240 24" className="relative mx-auto mb-6 block h-6 w-[240px] max-w-full text-[#8a5a1c]" aria-hidden="true">
          <path d="M4 12 H96" fill="none" stroke="currentColor" strokeWidth="1" />
          <path d="M144 12 H236" fill="none" stroke="currentColor" strokeWidth="1" />
          <path d="M120 2 L130 12 L120 22 L110 12 Z" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="120" cy="12" r="2.6" fill="currentColor" />
          <circle cx="102" cy="12" r="1.6" fill="currentColor" />
          <circle cx="138" cy="12" r="1.6" fill="currentColor" />
        </svg>

        {/* Rules */}
        <ol className="relative m-0 grid list-none gap-2 p-0 pl-2 pr-4 text-[14px] leading-[1.4]">
          {rules.map((rule, index) => (
            <li key={index} className="flex items-start gap-3 rounded-[4px] px-2 py-1 transition-colors duration-200 hover:bg-[#4b3b27]/10">
              <span className="mt-[1px] grid h-6 w-6 shrink-0 place-items-center rounded-full border border-[#4b3b27] bg-[#4b3b27] font-cinzel text-[11px] font-bold text-[#e5d3a9]" aria-hidden="true">
                {index + 1}
              </span>
              <span>{rule}</span>
            </li>
          ))}
        </ol>

        {/* Quill, manuscript, and ink decoration */}
        <img
          src={quillManuscript}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute bottom-12 right-14 w-[220px] opacity-85"
        />
      </div>
      </div>
    </div>
  );
}
