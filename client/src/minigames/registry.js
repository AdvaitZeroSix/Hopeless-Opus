import { lazy } from "react";

/**
 * Every `MG*` story node and the minigame it hands off to.
 *
 * `Component` is mounted inside the story page and gets `onComplete(success)`;
 * `route` is the same game reachable on its own for testing. A node with a null
 * Component has no game yet — the story advances straight through it.
 */
export const MINIGAMES = {
  MG1A: { route: '/m1a', Component: lazy(() => import('./M1A.jsx')) },
  MG1B: { route: '/m1b', Component: lazy(() => import('./M1b.jsx')) },
  MG1BD: { route: '/m1b', Component: lazy(() => import('./M1b.jsx')) },
  MG2: { route: '/m2', Component: lazy(() => import('./M2.jsx')) },
  MG3: { route: '/m3', Component: lazy(() => import('./M3.jsx')) },
  MG4A: { route: '/m4a', Component: lazy(() => import('./M4A.jsx')) },
  MG4B: { route: '/m4b', Component: lazy(() => import('./M4B.jsx')) },
  MG4C: { route: '/m4c', Component: lazy(() => import('./M4c.jsx')) },
  MG5: { route: '/m5', Component: lazy(() => import('./M5.jsx')) },
  MG6: { route: '/m6', Component: lazy(() => import('./M6.jsx')) },
  MG8: { route: '/m8', Component: lazy(() => import('./M8.jsx')) },
  MG7: { route: '/m7', Component: lazy(() => import('./M7.jsx')) },
  MG9E: { route: '/m9e', Component: lazy(() => import('./M9E.jsx')) },
  M9A: { route: '/m9a', Component: lazy(() => import('./M9a.jsx')) },
  MG9A: { route: '/m9a', Component: lazy(() => import('./M9a.jsx')) },
  MG9B: { route: '/m9b', Component: lazy(() => import('./M9b.jsx')) },
  MG9D: { route: '/m9d', Component: lazy(() => import('./M9D.jsx')) },
  MG12: { route: '/m12', Component: lazy(() => import('./M12.jsx')) },
  MG11: { route: '/m11', Component: lazy(() => import('./M11.jsx')) },
  MG9F: { route: '/m9f', Component: lazy(() => import('./M9F.jsx')) },
  MG10: { route: '/m10', Component: lazy(() => import('./M10.jsx')) },
  MG9C: { route: '/m9c', Component: lazy(() => import('./M9C.jsx')) },
  MG13: { route: '/m13', Component: lazy(() => import('./M13.jsx')) },
  M13: { route: '/m13', Component: lazy(() => import('./M13.jsx')) },
  MG14: { route: '/m14', Component: lazy(() => import('./M14.jsx')) },
  M14: { route: '/m14', Component: lazy(() => import('./M14.jsx')) },
  MG15: { route: '/m15', Component: lazy(() => import('./M15.jsx')) },
  M15: { route: '/m15', Component: lazy(() => import('./M15.jsx')) },
  MG16: { route: '/m16', Component: lazy(() => import('./M16.jsx')) },
  M16: { route: '/m16', Component: lazy(() => import('./M16.jsx')) },
  MG17A: { route: '/m17a', Component: lazy(() => import('./M17A.jsx')) },
  M17A: { route: '/m17a', Component: lazy(() => import('./M17A.jsx')) },
  MG17B: { route: '/m17b', Component: lazy(() => import('./M17B.jsx')) },
  M17B: { route: '/m17b', Component: lazy(() => import('./M17B.jsx')) },
  MG18: { route: '/m18', Component: lazy(() => import('./M18.jsx')) },
  M18: { route: '/m18', Component: lazy(() => import('./M18.jsx')) },
  MG19: { route: '/m19', Component: lazy(() => import('./M19.jsx')) },
  M19: { route: '/m19', Component: lazy(() => import('./M19.jsx')) },
};

export const NEXT_MINIGAME_ROUTES = {
  MG1A: "/m1b",
  MG1B: "/m2",
  MG1BD: "/m2",
  MG2: "/m3",
  MG3: "/m4a",
  MG4A: "/m4b",
  MG4B: "/m4c",
  MG4C: "/m5",
  MG5: "/m6",
  MG6: "/m7",
  MG7: "/m8",
  MG8: "/m9a",
  M9A: "/m9b",
  MG9A: "/m9b",
  MG9B: "/m9c",
  MG9C: "/m9d",
  MG9D: "/m9e",
  MG9E: "/m9f",
  MG9F: "/m10",
  MG10: "/m11",
  MG11: "/m12",
  MG12: "/m13",
  MG13: "/play",
  M13: "/play",
  MG14: "/m15",
  M14: "/m15",
  MG15: "/m16",
  M15: "/m16",
  MG16: "/m17a",
  M16: "/m17a",
  MG17A: "/m17b",
  M17A: "/m17b",
  MG17B: "/m18",
  M17B: "/m18",
  MG18: "/m19",
  M18: "/m19",
  MG19: "/play",
  M19: "/play",
};

export const minigameFor = (storyId) => {
  const clean = (storyId || "").toUpperCase().replace(/^[23]_/, "");
  return MINIGAMES[clean] || (clean === "MG9A" ? MINIGAMES.M9A : null);
};

/** Direct-play key lookup: "/m1a" -> "MG1A" */
export const keyForRoute = (path) => {
  const raw = (path || '').toLowerCase().trim()
  if (!raw) return null
  if (raw === '/whirlpool' || raw === '/m4b') return 'MG4B'
  if (raw === '/poem') return 'MG2'
  if (raw === '/m1bd') return 'MG1BD'
  if (raw === '/mg13' || raw === '/m13') return 'MG13'

  // Strip leading /minigames/ or /minigame/ if present (e.g. /minigame/m1a -> /m1a)
  const norm = raw.replace(/^\/minigames?\//, '/')

  const entry = Object.entries(MINIGAMES).find(([key, game]) => {
    const keyPath = '/' + key.toLowerCase()
    const altRoute = game.route ? game.route.replace(/^\/m(\d)/, '/mg$1') : ''
    return game.route === norm || keyPath === norm || altRoute === norm
  })
  if (entry) return entry[0]

  const slug = norm.replace(/^\//, '')
  const upper = slug.toUpperCase()
  const candidate = upper.startsWith('MG')
    ? upper
    : upper.startsWith('M')
    ? `MG${upper.slice(1)}`
    : `MG${upper}`
  if (MINIGAMES[candidate]) return candidate

  return null
}

/** Direct-play lookup: "/m1a" -> the component, for App.jsx's path switch. */
export const componentForRoute = (path) => {
  const key = keyForRoute(path);
  return key ? MINIGAMES[key]?.Component : null;
};