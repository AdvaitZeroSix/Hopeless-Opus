const challenges = [
  { icon: "♟", title: "Strategy Games", text: "Plan. Predict. Outthink your opponents." },
  { icon: "🧩", title: "Puzzle Solving", text: "Solve. Decode. Break the pattern." },
  { icon: "▱", title: "Interactive Stories", text: "Read. Decide. Shape the outcome." },
];

const teamSlots = Array.from({ length: 8 }, (_, index) => index + 1);

function ScrollPanel({ title, children, reverse = false }) {
  return (
    <section className={`grid items-center max-[620px]:grid-cols-1 ${reverse ? "grid-cols-[74%_26%]" : "grid-cols-[26%_74%]"}`}>
      <div
        className={`min-h-[354px] bg-[#403022] bg-[repeating-linear-gradient(135deg,rgba(20,12,7,0.22)_0px,rgba(20,12,7,0.22)_1px,transparent_1px,transparent_8px)] ${reverse ? "order-2 max-[620px]:order-none" : ""}`}
      />
      <div className="relative min-h-[354px] bg-[linear-gradient(90deg,#c28b46,#f5dda0_8%,#f8e6af_50%,#f1d38c_92%,#b67937)] px-[90px] py-[88px] text-[#171008] shadow-[0_4px_9px_rgba(0,0,0,0.35)] max-[620px]:min-h-[250px] max-[620px]:px-8 max-[620px]:py-12">
        <span aria-hidden="true" className={`absolute -bottom-4 -top-4 z-10 w-[66px] rounded-[45%] bg-[linear-gradient(90deg,#5d280a,#b66f2c_20%,#e1ad61_52%,#914814_82%,#542006)] shadow-[inset_4px_0_5px_rgba(47,16,3,.65),inset_-4px_0_5px_rgba(47,16,3,.65),0_4px_5px_rgba(0,0,0,.4)] ${reverse ? "left-[-21px]" : "right-[-21px]"}`} />
        <h2 className="relative m-0 mb-7 text-center text-[42px] leading-none font-medium max-[620px]:text-[25px]">{title}</h2>
        <div className="relative text-[20px] leading-[1.55] max-[620px]:text-[12px]">{children}</div>
      </div>
    </section>
  );
}

export default function AboutUs() {
  return (
    <main className="min-h-screen bg-[#301a08] px-10 py-20 font-serif text-[#f4ddbe] max-[620px]:px-4 max-[620px]:py-10">
      <div className="mx-auto max-w-[1380px]">
        <h1 className="m-0 mb-20 text-center text-[68px] font-normal leading-none max-[620px]:mb-8 max-[620px]:text-[31px]">About Us</h1>

        <div className="space-y-20 max-[620px]:space-y-10">
          <ScrollPanel title="WHAT IS ACUMEN?">
            Techtatva 2026 Acumen where Strategy, Puzzles, and Possibilities Unite! Step into Techtatva 2025&apos;s most exhilarating challenge: Acumen. A clash of intellect and strategy, featuring two thrilling journeys — Tesseract and Hopeless Opus.
          </ScrollPanel>

          <ScrollPanel title="WHAT IS HOPELESS OPUS?" reverse>
            Hopeless Opus is back and more thrilling than ever! Step into an immersive online experience where every decision shapes your story! In this interactive storytelling event, your choices hold the power to unlock new paths and outcomes as you tackle mini-games at stops.
          </ScrollPanel>
        </div>

        <section className="mx-auto mt-24 max-w-[1260px] rounded-[28px] border border-[#725b3d] bg-[#403020] px-[90px] py-[72px] text-center shadow-[inset_0_0_25px_rgba(236,192,105,.06)] max-[620px]:mt-12 max-[620px]:rounded-[18px] max-[620px]:px-6 max-[620px]:py-8">
          <h2 className="m-0 text-[55px] font-normal leading-none max-[620px]:text-[26px]">Our Challenges</h2>
          <p className="mx-auto mb-14 mt-8 max-w-[800px] text-[26px] leading-[1.18] text-[#ead6b9] max-[620px]:mb-7 max-[620px]:mt-3 max-[620px]:text-[14px]">
            Experience diverse challenges that test different aspects of intellectual prowess, strategic thinking, and problem-solving abilities.
          </p>

          <div className="grid grid-cols-3 gap-4 max-[620px]:gap-2">
            {challenges.map((challenge, index) => (
              <div key={challenge.title} className="relative">
                <div className="mx-auto flex h-[170px] w-[170px] items-center justify-center rounded-full border-2 border-[#f7d56b] text-[82px] text-[#f8d770] max-[620px]:h-16 max-[620px]:w-16 max-[620px]:border max-[620px]:text-[32px]">
                  {challenge.icon}
                </div>
                {index < challenges.length - 1 && <span aria-hidden="true" className="absolute right-[-42px] top-[85px] hidden w-[84px] border-t border-dashed border-[#f7d56b] min-[621px]:block" />}
                <h3 className="mb-4 mt-9 text-[34px] font-normal text-[#e4c495] max-[620px]:mb-2 max-[620px]:mt-4 max-[620px]:text-[14px]">{challenge.title}</h3>
                <p className="m-0 text-[21px] leading-[1.15] text-[#c9aa7c] max-[620px]:text-[10px]">{challenge.text}</p>
              </div>
            ))}
          </div>

          <div className="my-14 border-t border-[#735b3d] max-[620px]:my-5" />
          <div className="grid grid-cols-4 gap-16 max-[620px]:gap-2">
            {[
              ["24K+", "PRIZE POOL"],
              ["1000+", "PARTICIPANTS"],
              ["3", "PHASES"],
              ["40", "ORGANIZERS"],
            ].map(([stat, label]) => (
              <div key={label} className="rounded-[9px] border-2 border-[#160d05] bg-[#f2debf] px-2 py-10 text-[#171008] shadow-[0_2px_3px_rgba(0,0,0,.35)] max-[620px]:rounded-[5px] max-[620px]:border max-[620px]:py-3">
                <strong className="block text-[52px] leading-none max-[620px]:text-[20px]">{stat}</strong>
                <span className="mt-3 block text-[16px] max-[620px]:mt-1 max-[620px]:text-[7px]">{label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-24 pb-12 text-center max-[620px]:mt-16">
          <div className="relative mx-auto flex h-[108px] w-[700px] max-w-full items-center justify-center bg-[linear-gradient(90deg,#c18a45,#f2d78f_10%,#f8e4a5_50%,#f2d78f_90%,#c18a45)] text-[#161008] shadow-[0_3px_6px_rgba(0,0,0,.4)] [clip-path:polygon(4%_0,96%_0,100%_15%,96%_100%,4%_100%,0_85%)] max-[620px]:h-[54px] max-[620px]:w-[340px]">
            <span aria-hidden="true" className="absolute inset-y-0 left-2 w-[6px] rounded-full bg-[#7c4319]" />
            <span aria-hidden="true" className="absolute inset-y-0 right-2 w-[6px] rounded-full bg-[#7c4319]" />
            <h2 className="m-0 text-[48px] font-medium max-[620px]:text-[21px]">MEET OUR CORE TEAM</h2>
          </div>
          <p className="mx-auto mb-16 mt-12 max-w-[700px] text-[26px] leading-[1.15] text-[#e8d6bd] max-[620px]:mb-8 max-[620px]:mt-7 max-[620px]:max-w-[390px] max-[620px]:text-[15px]">
            Our dedicated team works tirelessly to create unforgettable experiences and challenging adventures for all participants.
          </p>
          <div className="grid grid-cols-4 gap-x-[105px] gap-y-[82px] px-7 max-[620px]:gap-x-5 max-[620px]:gap-y-10 max-[620px]:px-0 max-[430px]:grid-cols-2">
            {teamSlots.map((slot) => (
              <div key={slot} className="flex aspect-[.94] items-center justify-center rounded-[9px] bg-[#acd0f5] text-[18px] text-[#18293a] max-[620px]:rounded-[6px] max-[620px]:text-[11px]">
                {slot}
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
