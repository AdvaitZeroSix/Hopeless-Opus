import { Suspense } from "react";
import { componentForRoute } from "./minigames/registry.js";
import Home from "./pages/Home.jsx";
import AboutUs from "./pages/AboutUs.jsx";
import ContactUs from "./pages/contactus.jsx";
import Rules from "./pages/Rules.jsx";
import Leaderboard from "./pages/Leaderboard.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import Profile from "./pages/Profile.jsx";

// There is no router: the path is fixed for the lifetime of the page, so both
// lookups resolve once at module load.
const path = window.location.pathname.toLowerCase();
const Minigame = componentForRoute(path === "/poem" ? "/m2" : path);

function App() {
  if (Minigame) {
    return (
      <Suspense fallback={null}>
        <Minigame />
      </Suspense>
    );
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

  return <Home />;
}

export default App;
