import PageShell, { glassBox } from "../components/PageShell.jsx";

// Each rule reads "Title – detail"; the title is lifted into a gold heading.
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
].map((rule) => {
  const [title, ...rest] = rule.split(" – ");
  return { title, detail: rest.join(" – ") };
});

export default function RulesAndRegulations() {
  return (
    <PageShell
      kicker="The code of the Opus"
      title="Rules and regulations"
      intro="Every seeker who enters the Opus swears to keep these. Play fair, respect the others who walk beside you, and the labyrinth will do the rest."
    >
      <ol className="m-0 mt-10 grid list-none grid-cols-2 gap-5 p-0 max-[860px]:grid-cols-1">
        {rules.map((rule, index) => (
          <li
            key={rule.title}
            className={`${glassBox} flex items-start gap-5 px-6 py-5 transition-[background-color,border-color,translate] duration-200 hover:-translate-y-0.5 hover:border-[#e8c877] hover:bg-[#0d0703]/75`}
          >
            <span className="w-12 shrink-0 text-[40px] font-bold leading-none text-[#e8c877]/80 [font-variant-numeric:tabular-nums] [text-shadow:0_2px_0_rgb(0_0_0/0.55)]" aria-hidden="true">
              {String(index + 1).padStart(2, "0")}
            </span>
            <div className="min-w-0">
              <h2 className="m-0 text-[clamp(17px,1.5vw,21px)] font-bold leading-[1.25] text-[#ecd08a]">{rule.title}</h2>
              {rule.detail && (
                <p className="m-0 mt-2 font-serif text-[clamp(15px,1.3vw,17px)] leading-[1.6] text-[#ece2d1]">{rule.detail}</p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </PageShell>
  );
}
