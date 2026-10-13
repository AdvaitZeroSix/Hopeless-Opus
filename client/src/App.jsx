import { lazy, Suspense } from "react";
import GameSlide from "./components/GameSlide.jsx";
import MinigameLoader from "./components/MinigameLoader.jsx";
import { keyForRoute, NEXT_MINIGAME_ROUTES } from "./minigames/registry.js";
import Home from "./pages/Home.jsx";
import AboutUs from "./pages/AboutUs.jsx";
import ContactUs from "./pages/contactus.jsx";
import Rules from "./pages/Rules.jsx";
import Leaderboard from "./pages/Leaderboard.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import ResetPassword from "./pages/ResetPassword.jsx";
import Profile from "./pages/Profile.jsx";
import { api } from "./lib/api.js";
import { DeviceGate } from "./pages/DeviceCheck.jsx";
import ProtectedRoute from "./routes/ProtectedRoute.jsx";
import ChangePassword from "./pages/ChangePassword.jsx";
const AdminPage = lazy(() => import("./pages/AdminPage.jsx"));
const M13Instructions = lazy(() =>
  import("./minigames/M13.jsx").then((m) => ({ default: m.M13Instructions })),
);

// There is no router: the path is fixed for the lifetime of the page, so both
// lookups resolve once at module load.
const path = window.location.pathname.toLowerCase();

// Minigames can be opened directly at their own routes for testing.
// Passing onComplete ensures finishing a game advances to the next minigame.
const directKey = keyForRoute(path === "/poem" ? "/m2" : path);

function App() {
  if (path === "/m13-instructions") {
    return (
      <Suspense fallback={<p role="status">Loading instructions…</p>}>
        <M13Instructions
          onStart={() => { window.location.href = "/m13"; }}
          startLabel="Continue to M13"
        />
      </Suspense>
    );
  }

  // Minigames report progress back to the team's story, so require a team
  // the same way /play does rather than allowing anonymous play.
  if (directKey) {
    if (!localStorage.getItem("token")) {
      window.location.replace("/login");
      return null;
    }
    const handleDirectComplete = async (outcome) => {
      try {
        await api.post('/minigames/complete', {
          minigameId: directKey,
          won: Boolean(outcome?.success ?? outcome?.won),
          skipped: Boolean(outcome?.skipped),
          retries: outcome?.retries ?? 0,
          hintsUsed: outcome?.hintsUsed ?? 0,
          timeTakenSeconds: outcome?.timeTakenSeconds,
        });
      } catch (error) {
        console.error('Direct minigame completion report failed:', error);
      }
      const next = NEXT_MINIGAME_ROUTES[directKey] || "/play";
      window.location.href = next;
    };
    return (
      <DeviceGate>
        <MinigameLoader id={directKey} onComplete={handleDirectComplete} />
      </DeviceGate>
    );
  }

  // The story needs a team to save progress against.
  if (path === "/play") {
    return (
      <ProtectedRoute>
        <DeviceGate>
          <GameSlide />
        </DeviceGate>
      </ProtectedRoute>
    );
  }
  if (path === "/admin") return <Suspense fallback={<p role="status">Loading dashboard…</p>}><AdminPage /></Suspense>;
  if (path === "/change-password") return <ChangePassword />;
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
