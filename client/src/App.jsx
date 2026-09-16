import GameSlide from "./components/GameSlide.jsx";
import M1A from "./minigames/M1A.jsx";
import M1b from "./minigames/M1b.jsx";
import M3 from "./minigames/M3.jsx";
import M4c from "./minigames/M4c.jsx";
import M5 from "./minigames/M5.jsx";
import M4B from "./minigames/M4B.jsx";
import M4A from "./minigames/M4A.jsx";
import Home from "./pages/Home.jsx";
import AboutUs from "./pages/AboutUs.jsx";
import ContactUs from "./pages/contactus.jsx";
import Rules from "./pages/Rules.jsx";
import Leaderboard from "./pages/Leaderboard.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import M2 from "./minigames/M2.jsx";
import Profile from "./pages/Profile.jsx";

function App() {
  const path = window.location.pathname.toLowerCase();

  // Public visual novel story route (zero auth dependency)
  if (path === "/play" || path === "/story") return <GameSlide />;

  if (path === "/m1a") return <M1A />;
  if (path === "/m1b") return <M1b />;
  if (path === "/m2" || path === "/poem") return <M2 />;
  if (path === "/m3") return <M3 />;
  if (path === "/m4c") return <M4c />;
  if (path === "/m5") return <M5 />;
  if (path === "/m4a") return <M4A />;
  if (path === "/rules") return <Rules />;
  if (path === "/about") return <AboutUs />;
  if (path === "/contact") return <ContactUs />;
  if (path === "/leaderboard") return <Leaderboard />;
  if (path === "/whirlpool") return <M4B />;
  if (path === "/profile") return <Profile/>;
  if (path === "/login" || path === "/signin") {
    return <AuthPage initialMode="login" />;
  }
  if (path === "/signup" || path === "/register") {
    return <AuthPage initialMode="signup" />;
  }

  return <Home />;
}

export default App;
