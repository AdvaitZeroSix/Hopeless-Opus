import { lazy } from 'react'

export const minigames = {
  M02: {
    id: 'M02',
    title: 'The Locked Volume',
    component: lazy(() => import('./M02/App.jsx')),
  },
}
