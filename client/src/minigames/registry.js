import { lazy } from 'react'

/**
 * Every minigame and the route it's reachable at. Centralizing the imports
 * here (lazy-loaded) means App.jsx doesn't need a direct `import` + `if
 * (path === ...)` line per minigame — it just looks the current path up via
 * `componentForRoute`.
 */
export const MINIGAMES = {
  MG1A: { route: '/m1a', Component: lazy(() => import('./M1A.jsx')) },
  MG1B: { route: '/m1b', Component: lazy(() => import('./M1b.jsx')) },
  MG2: { route: '/m2', Component: lazy(() => import('./M2.jsx')) },
  MG3: { route: '/m3', Component: lazy(() => import('./M3.jsx')) },
  MG4A: { route: '/m4a', Component: lazy(() => import('./M4A.jsx')) },
  MG4B: { route: '/whirlpool', Component: lazy(() => import('./M4B.jsx')) },
  MG4C: { route: '/m4c', Component: lazy(() => import('./M4c.jsx')) },
  MG5: { route: '/m5', Component: lazy(() => import('./M5.jsx')) },
  MG12: { route: '/m12', Component: lazy(() => import('./M12.jsx')) },
}

/** Route lookup: "/m1a" -> the component, for App.jsx's path switch. */
export const componentForRoute = (path) =>
  Object.values(MINIGAMES).find((game) => game.route === path)?.Component || null
