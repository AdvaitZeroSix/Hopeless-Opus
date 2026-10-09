import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Search, Download, Users, Flag, KeyRound, ShieldBan, Trash2, Pause, Play, Clock3, BarChart3, Layers, Sparkles } from 'lucide-react'
import { exportPlayers } from './api.js'
import { useAdminData, useDebounced } from './useAdminData.jsx'
import { Panel, Badge, QueryState, EmptyState, Pagination } from './Shared.jsx'
import { buttonClass, inputClass, memberLabel, dateLabel, errorLabel, durationLabel } from './ui.js'

function Metric({ label, value, detail, icon: Icon }) {
  return <Panel className="admin-stat"><div className="admin-stat-top"><p>{label}</p><Icon size={17} strokeWidth={1.5} /></div><p className="admin-stat-value">{value}</p><p className="admin-stat-detail">{detail}</p></Panel>
}

function CheckpointChart({ checkpoints, compact = false }) {
  const rows = checkpoints.slice(0, compact ? 7 : 12)
  const maximum = Math.max(1, ...rows.map((row) => row.count))
  if (!rows.length) return <EmptyState title="The story has yet to begin" detail="Registered teams will appear here at their saved checkpoint." />
  return <div className="grid gap-4 py-3">{rows.map((row) => <div key={row.id} className="grid grid-cols-[75px_1fr_30px] items-center gap-4"><span className="font-mono text-xs text-admin-muted">{row.id || 'Unknown'}</span><svg viewBox="0 0 300 12" preserveAspectRatio="none" className="h-3 w-full" role="img" aria-label={`${row.id}: ${row.count} teams`}><rect width="300" height="12" rx="3" className="fill-admin-bg" /><rect width={Math.max(2, row.count / maximum * 300)} height="12" rx="3" className="fill-admin-accent" /></svg><span className="text-right text-sm font-semibold">{row.count}</span></div>)}</div>
}

function FutureMetrics() {
  const items = [
    { title: 'Phase funnel', icon: Layers, text: 'Reached → started → completed, counted once per team. Phase boundaries need to be defined.' },
    { title: 'Scoring & ranking', icon: Sparkles, text: 'Server-verified points, penalties and adjustments, with a traceable calculation for every team.' },
    { title: 'Hints & attempts', icon: BarChart3, text: 'Hints requested, retry counts and outcomes per game. Collect events through shared minigame hooks.' },
    { title: 'Active play time', icon: Clock3, text: 'Track start, pause, resume and finish events. Keep active time separate from idle time.' },
  ]
  return <div className="grid gap-4 md:grid-cols-2">{items.map(({ title, icon: Icon, text }) => <Panel key={title} className="border-dashed p-6"><div className="mb-3 flex items-center justify-between"><div className="flex items-center gap-2"><Icon size={18} className="text-admin-muted" /><h3 className="text-sm font-semibold">{title}</h3></div><Badge tone="warning">Not implemented</Badge></div><p className="text-sm leading-6 text-admin-muted">{text}</p></Panel>)}</div>
}

export function OverviewPanel(props) {
  const query = useAdminData('analytics', {}, { refetchInterval: 30000 })
  const data = query.data
  return <div className="grid gap-8"><QueryState query={query}>{data && <div className="admin-stats-grid"><Metric label="Registered players" value={data.players} detail="Both team members included" icon={Users} /><Metric label="Registered teams" value={data.teams} detail="One shared password per team" icon={Layers} /><Metric label="Teams progressing" value={data.startedTeams} detail="Past the opening checkpoint" icon={Layers} /><Metric label="Open incident flags" value={data.openFlags} detail={`${data.blacklistedPlayers} players currently blocked`} icon={Flag} /></div>}</QueryState>
    <div><div className="admin-directory-heading"><div><p className="admin-eyebrow">The registration ledger</p><h2>Teams & players</h2></div><p>Account details & recovery</p></div><TeamsPanel {...props} /></div>
  </div>
}

export function StoryGamePanel(props) {
  const progress = useAdminData('analytics', {}, { refetchInterval: 30000 })
  const nodes = useAdminData('nodes', {}, { refetchInterval: 30000 })
  return <div className="grid gap-8">
    <QueryState query={nodes}>{nodes.data && <Panel className="flex flex-wrap items-center justify-between gap-4 p-6"><div><h2 className="font-semibold">{nodes.data.control.paused ? 'Event paused' : 'Progression open'}</h2><p className="mt-1 text-sm text-admin-muted">Pause blocks story progression for all teams. Minigame timers continue.</p></div><button className={buttonClass} onClick={() => props.onAction({ kind: 'event', payload: { paused: !nodes.data.control.paused, notice: nodes.data.control.notice || 'The event is temporarily paused. Please wait for an administrator.', revision: nodes.data.control.revision } })}>{nodes.data.control.paused ? <Play size={16} /> : <Pause size={16} />}{nodes.data.control.paused ? 'Resume event' : 'Pause event'}</button></Panel>}</QueryState>
    <QueryState query={progress}>{progress.data && <Panel className="p-6"><div className="mb-5 flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold">Current checkpoint distribution</h2><p className="mt-2 text-sm text-admin-muted">{progress.data.teams} teams registered · {progress.data.startedTeams} past the opening checkpoint. Saved positions show where teams are now.</p></div><Badge>Checkpoint snapshot</Badge></div><CheckpointChart checkpoints={progress.data.checkpoints} compact /></Panel>}</QueryState>
    <div><h2 className="mb-2 text-lg font-semibold">Team progress</h2><p className="mb-4 text-sm text-admin-muted">See each team's current story or game section. Change node moves only the selected team's saved checkpoint.</p><TeamsPanel {...props} mode="story" storyNodes={nodes.data?.nodes || []} /></div>
  </div>
}

export function TeamsPanel({ onAction, onDetail, announce, mode = 'overview', storyNodes = [] }) {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState(mode === 'blacklist' ? 'blacklisted' : 'all')
  const [page, setPage] = useState(1)
  const debounced = useDebounced(search)
  const params = { search: debounced, status, page, limit: 15 }
  const query = useAdminData('teams', params, { refetchInterval: 30000 })
  const exporting = useMutation({ mutationFn: () => exportPlayers(params), onError: (error) => announce(errorLabel(error), true) })
  const isStory = mode === 'story'
  const nodeMap = new Map(storyNodes.map((node) => [node.storyId, node]))
  const headers = isStory
    ? ['Team ID', 'Players', 'Saved node', 'Current section', 'Section type', 'Actions']
    : ['Team ID', 'Players / IDs', 'Contact', 'Registration details', 'Status', 'Actions']

  return <div className="grid gap-6">
    {mode === 'blacklist' && <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-admin-warn">Blacklists restrict account access. Records and progress are retained. Leaderboard exclusion awaits the scoring system.</div>}
    <Panel>
      <div className="admin-table-toolbar flex flex-col items-stretch justify-between gap-4 border-b border-admin-line p-6 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 flex-wrap gap-3">
          <label className="relative min-w-0 max-w-md flex-1 sm:min-w-[220px]">
            <Search size={17} className="absolute top-3 left-3 text-admin-muted" />
            <input aria-label="Search teams and players" className={inputClass + ' pl-10'} placeholder="Search name, team, delegate ID or email…" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} />
          </label>
          {mode !== 'blacklist' && <select aria-label="Filter teams" className={inputClass.replace('w-full', 'w-full sm:w-auto')} value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }}><option value="all">All teams</option><option value="flagged">Open flags</option><option value="blacklisted">Blacklisted</option></select>}
        </div>
        {!isStory && <button className={buttonClass} disabled={exporting.isPending || !query.data?.total} onClick={() => exporting.mutate()}><Download size={16} />{exporting.isPending ? 'Exporting…' : 'Export CSV'}</button>}
      </div>
      <QueryState query={query}>{query.data && <>
        {query.data.teams.length ? <div className="admin-directory-scroll overflow-x-auto">
          <table className={'admin-directory-table w-full text-left text-sm ' + (isStory ? 'min-w-[720px]' : 'min-w-[800px]')}>
            <caption className="sr-only">{isStory ? 'Saved story and game progress by team' : 'Team registration directory'}</caption>
            <thead className="border-b border-admin-line bg-admin-bg/60 text-[11px] font-medium uppercase tracking-wider text-admin-muted"><tr>{headers.map((label) => <th key={label} scope="col" className="px-5 py-4">{label}</th>)}</tr></thead>
            <tbody className="divide-y divide-admin-line">{query.data.teams.map((team) => {
              const members = ['teamLeader', 'player2'].filter((key) => team[key]?.email)
              const blocked = ['team', 'teamLeader', 'player2'].some((key) => team.blacklist?.[key]?.active)
              const node = nodeMap.get(team.currentStoryId)
              const teamCell = <td className="px-5 py-5"><button className="admin-team-id" onClick={() => onDetail(team._id)}>{team.teamId}</button></td>
              if (isStory) return <tr key={team._id} className="hover:bg-admin-bg/40">
                {teamCell}
                <td className="px-5 py-5">{members.map((key) => <p key={key} className="my-2 whitespace-nowrap">{team[key].name || 'Unnamed'}</p>)}</td>
                <td className="px-5 py-5 font-mono text-xs">{team.currentStoryId || 'Not recorded'}</td>
                <td className="max-w-sm px-5 py-5 text-sm text-admin-muted"><p className="line-clamp-2">{node?.label || 'Section details unavailable'}</p></td>
                <td className="px-5 py-5"><Badge>{node ? (/^(?:2_)?MG/i.test(node.storyId) ? 'Minigame' : 'Story') : 'Unknown section'}</Badge></td>
                <td className="px-5 py-5"><button className={buttonClass} aria-label={'Change story node for ' + team.teamId} disabled={!storyNodes.length} onClick={() => onAction({ kind: 'story', team })}><Layers size={14} />Change node</button></td>
              </tr>
              return <tr key={team._id} className="hover:bg-admin-bg/40">
                {teamCell}
                <td className="px-5 py-5">{members.map((key) => <div key={key} className="admin-member-line"><p>{team[key].name || 'Unnamed'} <span className="text-[10px] text-admin-muted">{key === 'teamLeader' ? 'LEAD' : 'P2'}</span></p><p className="mt-1 font-mono text-xs text-admin-muted">{team[key].delegateId || '—'}</p></div>)}</td>
                <td className="px-5 py-5 text-xs text-admin-muted">{members.map((key) => <div key={key} className="admin-member-line"><p>{team[key].email}</p><p className="mt-1">{team[key].phone || '—'}</p></div>)}</td>
                <td className="px-5 py-5 text-xs text-admin-muted">{members.map((key) => <div key={key} className="admin-member-line"><p>{team[key].institute || '—'}</p><p className="mt-1 font-mono">{team[key].registrationNumber || '—'}</p></div>)}</td>
                <td className="px-5 py-5"><div className="flex flex-wrap gap-1">{blocked && <Badge tone="danger">{team.blacklist?.team?.active ? 'Team blocked' : 'Member blocked'}</Badge>}{team.openFlags > 0 && <Badge tone="warning">{team.openFlags} flag{team.openFlags > 1 ? 's' : ''}</Badge>}{!blocked && !team.openFlags && <Badge tone="success">Clear</Badge>}{team.mustChangePassword && <Badge>Reset pending</Badge>}</div></td>
                <td className="px-5 py-5"><div className="admin-row-actions">
                  {mode === 'blacklist' ? <button className={buttonClass} onClick={() => onAction({ kind: 'blacklist', team })}>Manage access</button> : <>
                    <button className={buttonClass + ' admin-reset-button'} aria-label={'Reset password for ' + team.teamId} onClick={() => onAction({ kind: 'password', team })}><KeyRound size={14} />Reset password</button>
                    <button className={buttonClass + ' admin-delete-button text-admin-danger hover:bg-red-50'} aria-label={'Delete ' + team.teamId} onClick={() => onAction({ kind: 'delete', team })}><Trash2 size={14} />Delete</button>
                    <div className="admin-secondary-actions"><button className="rounded-md p-2 text-admin-muted hover:bg-admin-soft hover:text-admin-accent" title={'Flag ' + team.teamId} aria-label={'Flag ' + team.teamId} onClick={() => onAction({ kind: 'flag', team })}><Flag size={16} /></button><button className="rounded-md p-2 text-admin-muted hover:bg-red-50 hover:text-admin-danger" title={'Manage blacklist for ' + team.teamId} aria-label={'Manage blacklist for ' + team.teamId} onClick={() => onAction({ kind: 'blacklist', team })}><ShieldBan size={16} /></button></div>
                  </>}
                </div></td>
              </tr>
            })}</tbody>
          </table>
        </div> : <EmptyState title={isStory ? 'No team progress found' : mode === 'blacklist' ? 'No blacklisted teams or members' : 'No teams found'} detail="Try a different search or filter. New registrations will appear here." />}
        <Pagination {...query.data} onPage={setPage} />
      </>}</QueryState>
    </Panel>
  </div>
}

export function TeamScoringPanel({ onDetail }) {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const debounced = useDebounced(search)
  const query = useAdminData('teams', { search: debounced, status: 'all', page, limit: 15 }, { refetchInterval: 30000 })
  return <div className="grid gap-8">
    <Panel className="p-6"><div className="mb-3 flex flex-wrap items-center gap-3"><h2 className="font-semibold">Team scorecard</h2><Badge tone="warning">Scoring not implemented</Badge></div><p className="text-sm leading-6 text-admin-muted">Each team shares one score across both players. The directory is live; total scores, hint penalties and ranks await server-verified scoring. Default database zeros are not treated as earned scores.</p></Panel>
    <Panel>
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-admin-line p-6">
        <label className="relative w-full max-w-md"><Search size={17} className="absolute top-3 left-3 text-admin-muted" /><input aria-label="Search team scores" className={inputClass + ' pl-10'} placeholder="Search team, player or delegate ID…" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} /></label>
        <p className="text-xs text-admin-muted">{query.data ? `${query.data.total} matching teams` : 'Loading teams…'}</p>
      </div>
      <QueryState query={query}>{query.data && <>
        {query.data.teams.length ? <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm">
          <caption className="sr-only">Team scoring directory; scoring fields are not implemented yet</caption>
          <thead className="border-b border-admin-line bg-admin-bg/60 text-[11px] uppercase tracking-wider text-admin-muted"><tr>{['Team ID', 'Players / IDs', 'Total score', 'Hint penalties', 'Rank'].map((label) => <th key={label} scope="col" className="px-5 py-4">{label}</th>)}</tr></thead>
          <tbody className="divide-y divide-admin-line">{query.data.teams.map((team) => <tr key={team._id} className="hover:bg-admin-bg/40">
            <td className="px-5 py-5"><button className="admin-team-id" onClick={() => onDetail(team._id)}>{team.teamId}</button></td>
            <td className="px-5 py-5">{['teamLeader', 'player2'].filter((key) => team[key]?.email).map((key) => <div key={key} className="my-2"><p>{team[key].name || 'Unnamed'}</p><p className="mt-1 font-mono text-xs text-admin-muted">{team[key].delegateId || '—'}</p></div>)}</td>
            {['score', 'penalties', 'rank'].map((field) => <td key={field} className="px-5 py-5 text-xs text-admin-muted">Not implemented</td>)}
          </tr>)}</tbody>
        </table></div> : <EmptyState title="No teams found" detail="Try a different search. New registrations will appear here." />}
        <Pagination {...query.data} onPage={setPage} />
      </>}</QueryState>
    </Panel>
    <Panel className="border-dashed p-6"><h3 className="mb-2 font-semibold">Planned score breakdown</h3><p className="text-sm leading-6 text-admin-muted">Show each minigame's awarded points, hint costs, penalties and audited adjustments, followed by the team's final score and rank. The backend will provide the totals and ranking once scoring rules and tracking are in place.</p></Panel>
  </div>
}

export function AnalyticsPanel() {
  const query = useAdminData('analytics', {}, { refetchInterval: 30000 })
  const data = query.data
  return <QueryState query={query}>{data && <div className="grid gap-8"><div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-admin-line bg-admin-paper p-4 text-sm"><p><span className="font-semibold">Snapshot, not a completion funnel.</span> <span className="text-admin-muted">Checkpoint positions show where teams are now.</span></p><Badge>Updated {dateLabel(data.generatedAt)}</Badge></div><div className="grid gap-5 sm:grid-cols-3"><Metric label="Teams past the opening" value={data.startedTeams} detail={`${data.teams} teams registered`} icon={Layers} /><Metric label="Registered players" value={data.players} detail="Progress belongs to the team" icon={Users} /><Metric label="Game-session coverage" value={data.games.filter((game) => game.recordedSessions > 0).length + ' / ' + data.games.length} detail="Games with stored session records" icon={BarChart3} /></div>
    <Panel className="p-6"><h3 className="font-semibold">Current checkpoint distribution</h3><p className="mt-1 mb-5 text-sm text-admin-muted">Most populated sections first. Each team is counted once.</p><CheckpointChart checkpoints={data.checkpoints} /></Panel>
    <Panel><div className="border-b border-admin-line p-6"><h3 className="font-semibold">Minigame breakdown</h3><p className="mt-2 text-sm leading-6 text-admin-muted">Time is the median start-to-finish wall time from stored sessions, including idle time. Empty session data remains “Not tracked”. Scores and hints await reliable tracking.</p></div><div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-admin-bg text-[11px] uppercase tracking-wider text-admin-muted"><tr>{['Game', 'Teams here now', 'Stored sessions', 'Stored completions', 'Median wall time', 'Score / hints'].map((label) => <th key={label} className="px-5 py-4">{label}</th>)}</tr></thead><tbody className="divide-y divide-admin-line">{data.games.map((game) => <tr key={game.id}><td className="px-5 py-4 font-mono font-semibold">{game.id}</td><td className="px-5 py-4">{game.currentlyHere}</td><td className="px-5 py-4">{game.recordedSessions || <span className="text-xs text-admin-muted">Not tracked</span>}</td><td className="px-5 py-4">{game.completed ?? <span className="text-xs text-admin-muted">Not tracked</span>}</td><td className="px-5 py-4 text-xs text-admin-muted">{durationLabel(game.medianWallSeconds)}</td><td className="px-5 py-4"><Badge tone="warning">Not implemented</Badge></td></tr>)}</tbody></table></div></Panel>
    <div><h3 className="mb-2 text-lg font-semibold">The next layer of analytics</h3><p className="mb-5 text-sm text-admin-muted">These are integration placeholders. They contain no invented player data.</p><FutureMetrics /></div>
  </div>}</QueryState>
}

export function FlagsPanel({ onAction, onDetail }) {
  const [status, setStatus] = useState('open')
  const [page, setPage] = useState(1)
  const query = useAdminData('flags', { status, page, limit: 20 })
  return <Panel><div className="flex flex-wrap items-center justify-between gap-4 border-b border-admin-line p-6"><p className="text-sm text-admin-muted">Document, investigate and resolve incidents.</p><select className={inputClass.replace('w-full', 'w-full sm:w-auto')} aria-label="Flag status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }}><option value="open">Open flags</option><option value="resolved">Resolved flags</option><option value="all">All flags</option></select></div><QueryState query={query}>{query.data && <>{query.data.flags.length ? <ul className="divide-y divide-admin-line">{query.data.flags.map((flag) => <li key={flag._id} className="flex flex-wrap items-start justify-between gap-4 p-6"><div className="min-w-0 flex-1"><div className="mb-3 flex flex-wrap items-center gap-3"><button className="font-semibold text-admin-accent" onClick={() => flag.user && onDetail(flag.user._id)}>{flag.user?.teamId || 'Deleted team'}</button><Badge>{memberLabel(flag.target)}{flag.target !== 'team' && flag.user?.[flag.target]?.name ? ` · ${flag.user[flag.target].name}` : ''}</Badge><Badge tone={flag.status === 'open' ? 'warning' : 'success'}>{flag.status}</Badge></div><p className="text-sm leading-6">{flag.reason}</p><p className="mt-2 text-xs text-admin-muted">Created {dateLabel(flag.createdAt)}</p>{flag.resolution && <p className="mt-3 text-sm text-admin-muted">Resolution: {flag.resolution}</p>}</div>{flag.status === 'open' && <button className={buttonClass} onClick={() => onAction({ kind: 'resolve', flag })}>Resolve flag</button>}</li>)}</ul> : <EmptyState title="No flags in this view" detail="Create a team or member flag from the player directory." />}<Pagination {...query.data} onPage={setPage} /></>}</QueryState></Panel>
}

export function AuditPanel() {
  const [page, setPage] = useState(1)
  const query = useAdminData('audit', { page, limit: 20 })
  return <Panel><div className="border-b border-admin-line p-6"><p className="text-sm text-admin-muted">Who acted, what changed, and why. Password values are never recorded. A pending entry may need investigation after an interrupted request.</p></div><QueryState query={query}>{query.data && <>{query.data.entries.length ? <div className="overflow-x-auto"><table className="w-full min-w-[800px] text-left text-sm"><thead className="bg-admin-bg text-[11px] uppercase tracking-wider text-admin-muted"><tr>{['Time (IST)', 'Admin', 'Admin email', 'Action', 'Target', 'Reason', 'Status'].map((label) => <th key={label} className="px-5 py-4">{label}</th>)}</tr></thead><tbody className="divide-y divide-admin-line">{query.data.entries.map((entry) => <tr key={entry._id}><td className="whitespace-nowrap px-5 py-4 text-xs text-admin-muted">{dateLabel(entry.createdAt)}</td><td className="px-5 py-4">{entry.actorName}</td><td className="px-5 py-4 text-xs text-admin-muted">{entry.actorEmail || 'Not recorded'}</td><td className="px-5 py-4 font-mono text-xs">{entry.action}</td><td className="px-5 py-4 text-xs">{entry.target}</td><td className="max-w-sm px-5 py-4 text-xs leading-5 text-admin-muted">{entry.reason}</td><td className="px-5 py-4"><Badge tone={entry.status === 'completed' ? 'success' : entry.status === 'failed' ? 'danger' : 'warning'}>{entry.status}</Badge></td></tr>)}</tbody></table></div> : <EmptyState title="No admin actions yet" detail="All dashboard mutations create audit entries." />}<Pagination {...query.data} onPage={setPage} /></>}</QueryState></Panel>
}
