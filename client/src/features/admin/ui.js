export const buttonClass = 'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-admin-line bg-admin-paper px-4 py-3 text-sm font-medium text-admin-ink shadow-sm transition hover:bg-admin-bg focus-visible:outline-admin-accent disabled:cursor-not-allowed disabled:opacity-40'
export const primaryClass = 'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-admin-accent px-4 py-3 text-sm font-medium text-white transition hover:brightness-110 focus-visible:outline-admin-accent disabled:cursor-not-allowed disabled:opacity-40'
export const inputClass = 'w-full rounded-lg border border-admin-line bg-admin-paper px-3 py-3 text-sm text-admin-ink outline-admin-accent placeholder:text-admin-muted'
export const memberLabel = (target) => ({ team: 'Whole team', teamLeader: 'Team leader', player2: 'Player 2' })[target] || target
export const dateLabel = (value) => value ? new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }) : '—'
export const errorLabel = (error) => error?.response?.data?.message || error?.message || 'This action could not be completed.'
export const durationLabel = (seconds) => seconds === null ? 'Not tracked' : `${Math.floor(seconds / 60)}m ${Math.round(seconds % 60)}s`
