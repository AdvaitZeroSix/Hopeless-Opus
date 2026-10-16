import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Search, LockKeyhole, UnlockKeyhole } from 'lucide-react'
import { adminWrite } from './api.js'
import { useAdminData, useDebounced } from './useAdminData.jsx'
import { Panel, Badge, QueryState, EmptyState, Pagination, NativeDialog } from './Shared.jsx'
import { buttonClass, primaryClass, inputClass, errorLabel } from './ui.js'

function PhaseChangeDialog({ change, onClose, announce }) {
  const [reason, setReason] = useState('')
  const client = useQueryClient()
  const testingChange = change.kind === 'testing'
  const enabled = testingChange ? change.enabled : change.open
  const mutation = useMutation({
    mutationFn: () => adminWrite({ method: 'patch', path: testingChange ? 'phases/testing' : 'phases', body: testingChange ? { enabled, revision: change.revision, reason } : { phase: change.phase, open: change.open, revision: change.revision, reason } }),
    onSuccess: (data) => { void client.invalidateQueries({ queryKey: ['admin'] }); announce(data.message); onClose() },
  })
  const title = testingChange ? enabled ? 'Open all phases for testing' : 'Restore normal phase access' : `${enabled ? 'Open' : 'Close'} Phase ${change.phase}`
  return <NativeDialog title={title} subtitle={testingChange ? 'Access for all player teams' : `Phase ${change.phase} · Day ${change.phase}`} onClose={() => { if (!mutation.isPending) onClose() }} dismissOnBackdrop={!mutation.isPending}>
    <form className="grid gap-5 p-7" onSubmit={(event) => { event.preventDefault(); mutation.mutate() }}>
      <p className="text-sm leading-6 text-admin-muted">{testingChange ? enabled ? 'All three phases, including Phase 3, become available to every player team and new registration. Teams do not need selection or prior completion. Saved checkpoints stay in place. Event pause and account restrictions still apply.' : 'Normal phase opening and team-selection rules will apply again. Existing phase settings, team selections and saved checkpoints are retained.' : enabled ? change.phase === 1 ? 'All registered teams will be able to play Phase 1. The other phases close — any team still in them loses access until their phase reopens.' : change.phase === 2 ? "This also moves every team currently anywhere in Phase 1 straight to Phase 2's starting node, and closes Phases 1 and 3." : "This also moves the top 31 teams among those that finished Phase 2 (ranked by points) straight to Phase 3's starting node, sends every other team still in Phase 2 to the losing branch (3_L1), and closes Phases 1 and 2. Unfinished teams don't take a top-31 slot." : 'Progression in this phase will be blocked, including for teams that have already entered it. Their saved progress is retained.'}</p>
      <label className="grid gap-2 text-sm font-medium">Reason<textarea className={inputClass} rows={3} required minLength={3} maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Explain this phase access change…" /></label>
      <p className="text-xs text-admin-muted">The audit log records this change and your admin email.</p>
      {mutation.isError && <p role="alert" className="text-sm text-admin-danger">{errorLabel(mutation.error)}</p>}
      <div className="flex justify-end gap-3"><button type="button" className={buttonClass} disabled={mutation.isPending} onClick={onClose}>Cancel</button><button className={primaryClass} disabled={mutation.isPending || reason.trim().length < 3}>{mutation.isPending ? 'Saving…' : 'Confirm change'}</button></div>
    </form>
  </NativeDialog>
}

export default function PhaseAccessPanel({ announce, onDetail }) {
  const [phase, setPhase] = useState(2)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [change, setChange] = useState(null)
  const debounced = useDebounced(search)
  const overview = useAdminData('phases', {}, { refetchInterval: 10000 })
  const directory = useAdminData('phases/teams', { phase, search: debounced, filter, page, limit: 15 }, { refetchInterval: 10000 })
  return <div className="grid gap-8">
    <QueryState query={overview}>{overview.data && <Panel className="p-6"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><p className="admin-eyebrow mb-2">Phase access mode</p><h2 className="font-cinzel text-xl">Open phases for testing</h2></div><Badge tone={overview.data.testingAllPhasesOpen ? 'warning' : 'neutral'}>{overview.data.testingAllPhasesOpen ? 'All phases open · Testing' : 'Normal event access'}</Badge></div><p className="mb-5 max-w-3xl text-sm leading-6 text-admin-muted">Testing mode opens Phases 1, 2 and 3 for every player team, including new registrations. Progress stays at the saved checkpoint. Restore normal access when testing is finished.</p><label className="grid max-w-xl gap-2 text-sm font-semibold">Access mode<select aria-label="Phase access mode" className={inputClass} value={overview.data.testingAllPhasesOpen ? 'testing' : 'normal'} onChange={(event) => setChange({ kind: 'testing', enabled: event.target.value === 'testing', revision: overview.data.revision })}><option value="normal">Normal — phase opening and selected teams</option><option value="testing">Testing — all three phases open for all players</option></select></label>{overview.data.paused && <p className="mt-4 text-sm text-admin-warn">The event is paused. Resume it in Story/Game to play.</p>}</Panel>}</QueryState>
    <Panel className="p-6"><h2 className="mb-2 font-semibold">Only one phase is open at a time</h2><p className="max-w-3xl text-sm leading-6 text-admin-muted">Opening a phase closes the other two. Opening Phase 2 moves every team currently anywhere in Phase 1 straight to Phase 2's start. Opening Phase 3 moves the top 31 teams among those that finished Phase 2 straight to Phase 3's start and every other team still in Phase 2 to the losing branch; unfinished teams don't take a slot.</p></Panel>
    <QueryState query={overview}>{overview.data && <div className="grid gap-5 xl:grid-cols-3">{overview.data.phases.map((entry) => <Panel key={entry.phase} className="p-6">
      <div className="mb-5 flex items-center justify-between gap-3"><p className="admin-eyebrow">Day {entry.day}</p>{entry.open ? <UnlockKeyhole size={19} className="text-admin-accent" /> : <LockKeyhole size={19} className="text-admin-muted" />}</div>
      <div className="mb-5 flex flex-wrap items-center gap-3"><h2 className="font-cinzel text-xl">Phase {entry.phase}</h2><Badge tone={!entry.contentAvailable ? 'warning' : entry.open ? 'success' : 'neutral'}>{!entry.contentAvailable ? 'Release unavailable' : entry.open ? 'Open' : 'Closed'}</Badge></div>
      <p className="mb-1 text-sm"><strong>{entry.selected}</strong> {overview.data.testingAllPhasesOpen || entry.phase === 1 ? 'registered teams' : 'selected teams'}</p><div className="mb-6 grid gap-2 text-xs text-admin-muted"><p><strong className="text-admin-text">{entry.inProgress}</strong> teams playing Phase {entry.phase}</p><p><strong className="text-admin-text">{entry.atEnding}</strong> teams at Phase {entry.phase}’s final node</p>
        {!entry.open && entry.phase > 1 && <p><strong className="text-admin-text">{entry.phase === 3 ? overview.data.phase3Shift?.ready ?? 0 : entry.waiting}</strong> team{(entry.phase === 3 ? overview.data.phase3Shift?.ready : entry.waiting) === 1 ? '' : 's'} will move in{entry.phase === 3 ? ' (top 31 among Phase 2 finishers)' : ' (anywhere in Phase 1)'} when opened</p>}
        {!entry.open && entry.phase === 3 && <p><strong className="text-admin-text">{overview.data.phase3Shift?.losing ?? 0}</strong> other Phase 2 team{overview.data.phase3Shift?.losing === 1 ? '' : 's'} will go to the losing branch</p>}
      </div>
      <div className="grid gap-2 text-xs font-semibold text-admin-muted"><span>Phase availability</span><div className="flex items-center gap-3"><button type="button" role="switch" aria-checked={entry.open} aria-label={`Phase ${entry.phase} availability`} className="admin-toggle" disabled={!entry.contentAvailable || overview.data.testingAllPhasesOpen || (overview.data.paused && entry.phase > 1)} onClick={() => setChange({ kind: 'release', phase: entry.phase, open: !entry.open, revision: overview.data.revision })}><span className="admin-toggle-thumb" /></button><span className="text-sm font-medium text-admin-ink">{entry.open ? `Open — ${overview.data.testingAllPhasesOpen || entry.phase === 1 ? 'all teams' : 'selected teams'}` : 'Closed — wait for admin'}</span></div></div>
      {!entry.contentAvailable && <p className="mt-3 text-xs leading-5 text-admin-muted">Story content is unavailable for this phase.</p>}
      {overview.data.paused && entry.phase > 1 && <p className="mt-3 text-xs leading-5 text-admin-warn">The event is paused. Resume it in Story/Game to open this phase.</p>}
    </Panel>)}</div>}</QueryState>
    <Panel><div className="grid gap-5 border-b border-admin-line p-6"><div className="flex flex-wrap items-center justify-between gap-4"><div><h2 className="font-semibold">Team phase progress</h2><p className="mt-2 text-sm text-admin-muted">View saved nodes, completion and access.</p></div><label className="flex items-center gap-3 text-xs font-semibold text-admin-muted">View phase<select aria-label="Select progress phase" className={inputClass.replace('w-full', 'w-auto')} value={phase} onChange={(event) => { setPhase(Number(event.target.value)); setPage(1) }}><option value={2}>Phase 2 · Day 2</option><option value={3}>Phase 3 · Day 3</option></select></label></div>
      <div className="flex flex-wrap gap-3"><label className="relative min-w-0 max-w-md flex-1"><Search size={17} className="absolute top-3 left-3 text-admin-muted" /><input aria-label="Search phase teams" className={inputClass + ' pl-10'} placeholder="Search team, player or delegate ID…" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} /></label><select aria-label="Filter phase teams" className={inputClass.replace('w-full', 'w-full sm:w-auto')} value={filter} onChange={(event) => { setFilter(event.target.value); setPage(1) }}><option value="all">All teams</option><option value="ready">Finished preceding phase</option><option value="selected">Selected teams</option></select></div>
    </div><QueryState query={directory}>{directory.data && <>{directory.data.teams.length ? <div className="overflow-x-auto"><table className="admin-directory-table w-full min-w-[720px] text-left text-sm"><caption className="sr-only">Team qualification and Phase {phase} access</caption><thead className="border-b border-admin-line bg-admin-bg/60 text-[11px] uppercase tracking-wider text-admin-muted"><tr>{['Team ID', 'Players / IDs', 'Saved node', 'Completion', 'Access'].map((label) => <th key={label} scope="col" className="px-5 py-4">{label}</th>)}</tr></thead><tbody className="divide-y divide-admin-line">{directory.data.teams.map((team) => <tr key={team._id}>
      <td className="px-5 py-5"><button className="admin-team-id" onClick={() => onDetail(team._id)}>{team.teamId}</button></td><td className="px-5 py-5">{['teamLeader', 'player2'].filter((key) => team[key]?.email).map((key) => <div key={key} className="my-2"><p>{team[key].name}</p><p className="mt-1 font-mono text-xs text-admin-muted">{team[key].delegateId}</p></div>)}</td><td className="px-5 py-5 font-mono text-xs">{team.currentStoryId}</td><td className="px-5 py-5"><Badge tone={team.access.eligible ? 'success' : 'neutral'}>{team.access.eligible ? `Phase ${phase - 1} finished` : `Phase ${phase - 1} incomplete`}</Badge></td>
      <td className="px-5 py-5"><Badge tone={team.access.allowed ? 'success' : 'neutral'}>{team.access.allowed ? 'Available' : team.access.reason === 'not_selected' ? 'Awaiting shift' : team.access.reason === 'phase_closed' ? 'Phase closed' : 'Release unavailable'}</Badge></td>
    </tr>)}</tbody></table></div> : <EmptyState title="No teams in this view" detail="Try a different search or qualification filter." />}<Pagination {...directory.data} onPage={setPage} /></>}</QueryState></Panel>
    {change && <PhaseChangeDialog change={change} onClose={() => setChange(null)} announce={announce} />}

  </div>
}
