import { useState, useEffect } from "react";
import Navbar from "../components/Navbar";
import { logout, getMe, getLeaderboard } from "../lib/api";
import assetMap from "../story/cloudinaryAssetMap.json";

const hoLogo = assetMap["assets/ho_logo.png"] || assetMap["ho_logo.png"];
const backgroundVideo =
  assetMap["assets/home-page-bg.mp4"] ||
  assetMap["assets/homefinal.mp4"] ||
  assetMap["homefinal.mp4"];

const concaveMask = (() => {
  const r = "clamp(10px, 3vmin, 24px)";
  const g = (pos) =>
    `radial-gradient(circle ${r} at ${pos}, transparent ${r}, black calc(${r} + 1px))`;
  const image = [g("0 0"), g("100% 0"), g("0 100%"), g("100% 100%")].join(",");
  const position = "top left, top right, bottom left, bottom right";
  return {
    WebkitMaskImage: image,
    WebkitMaskPosition: position,
    WebkitMaskSize: "51% 51%",
    WebkitMaskRepeat: "no-repeat",
    maskImage: image,
    maskPosition: position,
    maskSize: "51% 51%",
    maskRepeat: "no-repeat",
  };
})();

function Field({ label, value }) {
  return (
    <div className="min-w-0">
      <label className="block text-[clamp(0.7rem,2vmin,1.5rem)] portrait:text-[clamp(0.9rem,2.4vh,1.875rem)] text-[#331F11] mb-[2px] font-bold leading-tight">
        {label}
      </label>
      <div
        className="w-full min-w-0 bg-[#e3dac7] h-[clamp(24px,5vmin,48px)] portrait:h-[clamp(34px,5.5vh,56px)] px-[clamp(8px,2vmin,24px)] flex items-center rounded-md text-[#331F11] shadow-inner text-[clamp(0.7rem,2vmin,1.25rem)] portrait:text-[clamp(0.9rem,2.2vh,1.5rem)] overflow-hidden whitespace-nowrap text-ellipsis"
        title={value}
      >
        {value}
      </div>
    </div>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="border border-[#331F11] rounded-xl p-[clamp(6px,2vmin,24px)] flex flex-col items-center justify-center relative bg-[#f3ebdc] min-w-0">
      <div className="absolute top-1/2 -translate-y-1/2 -left-[clamp(6px,2vmin,16px)] text-[clamp(0.75rem,2vmin,1.25rem)] text-[#331F11] bg-[#f3ebdc] py-1">
        ✥
      </div>
      <div className="absolute top-1/2 -translate-y-1/2 -right-[clamp(6px,2vmin,16px)] text-[clamp(0.75rem,2vmin,1.25rem)] text-[#331F11] bg-[#f3ebdc] py-1">
        ✥
      </div>
      <h3 className="text-[clamp(0.75rem,2.2vmin,1.5rem)] portrait:text-[clamp(0.95rem,2.6vh,1.875rem)] text-[#331F11] mb-1 font-['Cinzel'] font-bold leading-tight truncate w-full text-center">
        {label}
      </h3>
      <p className="text-[clamp(1.2rem,5vmin,3rem)] portrait:text-[clamp(1.6rem,5.5vh,3.75rem)] font-bold text-[#331F11] leading-none truncate w-full text-center">
        {value}
      </p>
    </div>
  );
}

export default function Profile() {
  const [profileData, setProfileData] = useState(() => {
    try {
      const storedUser = localStorage.getItem("user");
      return storedUser ? JSON.parse(storedUser) : null;
    } catch (error) {
      console.error("Failed to load user:", error);
      return null;
    }
  });

  const [rank, setRank] = useState(null);

  useEffect(() => {
    if (!profileData) {
      window.location.href = "/login";
      return;
    }

    let isMounted = true;

    // Refresh user profile to fetch updated points from database
    getMe()
      .then((data) => {
        if (isMounted && data?.user) {
          setProfileData(data.user);
        }
      })
      .catch((err) => {
        console.error("Failed to refresh user:", err);
      });

    // Fetch live leaderboard to calculate team rank
    getLeaderboard()
      .then((data) => {
        if (isMounted && data?.leaderboard) {
          const myEntry = data.leaderboard.find(
            (item) => item.teamId === profileData.teamId
          );
          if (myEntry) {
            setRank(myEntry.rank);
          }
        }
      })
      .catch((err) => {
        console.error("Failed to fetch rank:", err);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  async function handleLogout() {
    await logout();
    window.location.href = "/";
  }

  if (!profileData) {
    return (
      <div className="h-[100dvh] w-full bg-[#331F11] flex items-center justify-center font-serif text-[#f3ebdc] overflow-hidden">
        <p className="text-[clamp(0.9rem,3vw,1.25rem)] tracking-widest animate-pulse px-4 text-center">
          Loading parchment...
        </p>
      </div>
    );
  }

  const teamLeader = profileData.teamLeader || {};

  return (
    <div className="relative isolate h-[100dvh] w-full flex flex-col bg-[#17100b] overflow-hidden">
      {/* BACKGROUND VIDEO + overlay + gold border */}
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

      <div className="relative z-30">
        <Navbar />
      </div>

      <div className="flex-1 min-h-0 w-full overflow-hidden font-serif p-[clamp(6px,2vmin,24px)] relative flex justify-center items-center">
        <div className="w-full h-full max-w-6xl flex flex-col justify-center items-center min-w-0 min-h-0 drop-shadow-[0_0_3px_#1a0f08] drop-shadow-[0_4px_10px_rgba(0,0,0,0.5)]">
          <div
            className="w-full max-h-full bg-[#f3ebdc] p-[clamp(3px,1vmin,6px)] relative shrink min-h-0 flex"
            style={concaveMask}
          >
            {/* STATIC FRAME */}
            <div className="border border-[#331F11] outline outline-[1px] outline-offset-[4px] outline-[#331F11] rounded-xl relative m-[clamp(6px,1.5vmin,12px)] bg-[#f3ebdc] w-full min-h-0 flex flex-col overflow-hidden">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[clamp(1rem,3vmin,1.875rem)] text-[#331F11] bg-[#f3ebdc] px-2 z-10">
                ⚜
              </div>
              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 text-[clamp(1rem,3vmin,1.875rem)] text-[#331F11] bg-[#f3ebdc] px-2 z-10">
                ⚜
              </div>

              {/* Logout Button */}
              <button
                onClick={handleLogout}
                className="absolute top-[clamp(6px,2vmin,16px)] right-[clamp(6px,2vmin,16px)] px-[clamp(8px,1.5vmin,24px)] py-[clamp(4px,1vmin,12px)] bg-[#331F11] text-[#f3ebdc] text-[clamp(0.75rem,1.5vmin,1.125rem)] font-bold rounded-lg border-2 border-[#c5a059] hover:bg-[#4a2d1a] hover:scale-105 transition-all duration-200 shadow-lg z-20"
              >
                Logout
              </button>

              {/* CONTENT */}
              <div className="flex-1 min-h-0 overflow-hidden p-[clamp(10px,3vmin,40px)] flex flex-col justify-evenly gap-[clamp(6px,2vmin,28px)] portrait:gap-[clamp(10px,2.5vh,40px)]">
                <div className="text-center md:text-left md:w-1/2 min-w-0">
                  <h1
                    className="text-[clamp(1rem,5vmin,3.25rem)] portrait:text-[clamp(1.4rem,5.5vh,3.75rem)] font-bold text-[#331F11] uppercase font-['Cinzel'] tracking-wider leading-tight truncate"
                    title={profileData.teamId}
                  >
                    {profileData.teamId}
                  </h1>
                  <div className="flex items-center justify-center md:justify-start gap-2 mt-[clamp(2px,0.8vmin,12px)] text-[#c5a059]">
                    <span className="text-[clamp(0.85rem,2vmin,1.25rem)] shrink-0">
                      ⤙
                    </span>
                    <div className="h-[2px] bg-[#c5a059] w-[clamp(60px,30vmin,256px)] min-w-0"></div>
                    <span className="text-[clamp(0.85rem,2vmin,1.25rem)] shrink-0">
                      ⤚
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-[1fr_1.2fr] gap-[clamp(10px,3vmin,40px)] items-center min-w-0">
                  <div className="flex justify-center items-center relative min-w-0 translate-y-[clamp(6px,1.5vmin,12px)]">
                    <div className="w-[clamp(70px,22vmin,260px)] h-[clamp(70px,22vmin,260px)] portrait:w-[clamp(110px,16vh,288px)] portrait:h-[clamp(110px,16vh,288px)] shrink-0 rounded-full border-[3px] border-[#c5a059] p-[clamp(3px,1vmin,12px)] relative flex items-center justify-center bg-[#e3dac7] shadow-inner drop-shadow-md">
                      <div className="absolute inset-[clamp(3px,1vmin,12px)] rounded-full border-2 border-dashed border-[#c5a059]/70"></div>
                      <img
                        src={hoLogo}
                        alt="Team Logo"
                        className="w-[clamp(54px,17vmin,200px)] h-[clamp(54px,17vmin,200px)] portrait:w-[clamp(84px,12vh,224px)] portrait:h-[clamp(84px,12vh,224px)] object-contain z-10 drop-shadow-lg"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-[clamp(4px,1.4vmin,16px)] min-w-0">
                    <Field
                      label="Full Name"
                      value={teamLeader.name || ""}
                    />
                    <Field
                      label="Email"
                      value={teamLeader.email || ""}
                    />
                    <Field
                      label="Registration Id"
                      value={teamLeader.registrationNumber || ""}
                    />
                    <Field
                      label="Phone No"
                      value={teamLeader.phone || ""}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-[clamp(8px,3vmin,32px)] min-w-0">
                  <StatCard
                    label="Rank"
                    value={`#${rank !== null ? rank : "N/A"}`}
                  />
                  <StatCard label="Points" value={profileData.points ?? 0} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
