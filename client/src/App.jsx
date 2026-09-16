import M1A from "./minigames/M1A.jsx";
import M1b from "./minigames/M1b.jsx";
import M3 from "./minigames/M3.jsx";
import M4c from "./minigames/M4c.jsx";
import M5 from "./minigames/M5.jsx";
import WhirlpoolGame from "./minigames/WhirlpoolGame.jsx";
import M4A from "./minigames/M4A.jsx";
import M9f from "./minigames/M9f.jsx";
import Home from "./pages/Home.jsx";
import AboutUs from "./pages/AboutUs.jsx";
import ContactUs from "./pages/contactus.jsx";
import Rules from "./pages/Rules.jsx";
import Leaderboard from "./pages/Leaderboard.jsx";

function App() {
  const path = window.location.pathname.toLowerCase();

  if (path === "/m1a") return <M1A />;
  if (path === "/m1b") return <M1b />;
  if (path === "/m3") return <M3 />;
  if (path === "/m4c") return <M4c />;
  if (path === "/m5") return <M5 />;
  if (path === "/m4a") return <M4A />;
  if (path === "/m9f") return <M9f />;
  if (path === "/sanctuary") return <M4A />;

  if (path === "/rules") return <Rules />;
  if (path === "/about") return <AboutUs />;
  if (path === "/contact") return <ContactUs />;
  if (path === "/leaderboard") return <Leaderboard />;
  if (path === "/whirlpool") return <WhirlpoolGame />;

  return <Home />;
}

export default App;
