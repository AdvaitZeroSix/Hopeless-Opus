import { Suspense } from "react";
import GameSlide from "./components/GameSlide.jsx";
import MinigameLoader from "./components/MinigameLoader.jsx";
import { keyForRoute } from "./minigames/registry.js";
import Home from "./pages/Home.jsx";
import AboutUs from "./pages/AboutUs.jsx";
import ContactUs from "./pages/contactus.jsx";
import Rules from "./pages/Rules.jsx";
import Leaderboard from "./pages/Leaderboard.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import ResetPassword from "./pages/ResetPassword.jsx";
import Profile from "./pages/Profile.jsx";

// There is no router: the path is fixed for the lifetime of the page, so both
// lookups resolve once at module load.
const path = window.location.pathname.toLowerCase();

// Minigames normally play inside /play; these routes open one on its own for
// testing. Without an onComplete they simply stop on their end screen.
const directKey = keyForRoute(path === "/poem" ? "/m2" : path);

function App() {
  if (directKey) {
    return <MinigameLoader id={directKey} />;
  }

  // The story needs a team to save progress against.
  if (path === "/play") {
    if (!localStorage.getItem("token")) {
      window.location.replace("/login");
      return null;
    }
    return <GameSlide />;
  }
  if (path === "/rules") return <Rules />;
  if (path === "/about") return <AboutUs />;
  if (path === "/contact") return <ContactUs />;
  if (path === "/leaderboard") return <Leaderboard />;
  if (path === "/profile") return <Profile />;
  if (path === "/login" || path === "/signin") {
    return <AuthPage initialMode="login" />;
  }
  if (path === "/signup" || path === "/register") {
    return <AuthPage initialMode="signup" />;
  }
  if (path.startsWith('/reset-password/')) return <ResetPassword />;

  return <Home />;
}

export default App;
