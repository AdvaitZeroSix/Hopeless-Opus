import { useEffect, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { X, ChevronLeft, ChevronRight, AlertCircle, CheckCircle2, Shield, KeyRound } from 'lucide-react'
import { adminWrite } from './api.js'
import { useAdminData } from './useAdminData.jsx'
import { buttonClass, primaryClass, inputClass, memberLabel, dateLabel, errorLabel } from './ui.js'

export function Panel({ children, className = '' }) { return <section className={`min-w-0 rounded-xl border border-admin-line bg-white ${className}`}>{children}</section> }
export function Badge({ children, tone = 'neutral' }) {
  const tones = { neutral: 'bg-admin-bg text-admin-muted', success: 'bg-admin-soft text-admin-accent', warning: 'bg-amber-50 text-admin-warn', danger: 'bg-red-50 text-admin-danger' }
  return <span className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold ${tones[tone]}`}>{children}</span>
}
export function QueryState({ query, children }) {
  if (query.isPending) return <Panel className="p-12 text-center text-sm text-admin-muted"><p role="status">Loading live records…</p></Panel>
  if (query.isError) return <Panel className="p-8"><p role="alert" className="mb-4 text-sm text-admin-danger">{errorLabel(query.error)}</p><button className={buttonClass} onClick={() => query.refetch()}>Try again</button></Panel>
  return children
}
export function EmptyState({ title, detail }) { return <div className="px-6 py-16 text-center"><Shield size={28} className="mx-auto mb-4 text-admin-muted" /><h3 className="font-semibold">{title}</h3><p className="mt-2 text-sm text-admin-muted">{detail}</p></div> }
export function Pagination({ page, limit, total, onPage }) {
  const last = Math.max(1, Math.ceil(total / limit))
  return <div className="flex flex-wrap items-center justify-between gap-3 border-t border-admin-line px-5 py-4 text-sm text-admin-muted"><span>{total ? `${(page - 1) * limit + 1}–${Math.min(page * limit, total)} of ${total}` : '0 results'}</span><div className="flex items-center gap-3"><button aria-label="Previous page" className={buttonClass} disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft size={15} /></button><span>Page {page} of {last}</span><button aria-label="Next page" className={buttonClass} disabled={page >= last} onClick={() => onPage(page + 1)}><ChevronRight size={15} /></button></div></div>
}
export function NativeDialog({ title, subtitle, children, onClose, wide = false }) {
  const ref = useRef(null)
  useEffect(() => { const dialog = ref.current; if (!dialog.open) dialog.showModal(); return () => dialog.close() }, [])
  return <dialog ref={ref} onCancel={(event) => { event.preventDefault(); onClose() }} onClick={(event) => { if (event.target === ref.current) onClose() }} className={`fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-2xl border border-admin-line bg-white p-0 text-admin-ink shadow-2xl backdrop:bg-admin-sidebar/60 ${wide ? 'max-w-3xl' : 'max-w-lg'}`} aria-labelledby="dialog-title">
    <div className="flex items-start justify-between gap-5 border-b border-admin-line px-6 py-5"><div><p className="mb-1 text-xs text-admin-muted">{subtitle}</p><h2 id="dialog-title" className="text-xl font-semibold">{title}</h2></div><button type="button" className={buttonClass} aria-label="Close dialog" onClick={onClose}><X size={18} /></button></div>
    {children}
  </dialog>
}

export function ActionDialog({ action, onClose, announce }) {
  const queryClient = useQueryClient()
  const [target, setTarget] = useState(action.target || 'team')
  const [confirmation, setConfirmation] = useState('')
  const { kind, team, payload, flag } = action
  const nodes = useAdminData('nodes', {}, { enabled: kind === 'story' })
  const [storyId, setStoryId] = useState(team?.currentStoryId || '')
  const currentlyBlocked = Boolean(team?.blacklist?.[target]?.active)
  const title = { flag: 'Create an incident flag', blacklist: currentlyBlocked ? 'Lift a blacklist' : 'Apply a blacklist', password: 'Reset & email shared password', delete: 'Delete team permanently', story: 'Change team story node', resolve: 'Resolve this flag', event: payload?.paused ? 'Pause the event' : 'Resume the event' }[kind]
  const expected = ['password', 'blacklist', 'delete', 'story'].includes(kind) ? team.teamId : kind === 'event' ? (payload.paused ? 'PAUSE' : 'RESUME') : ''
  const mutation = useMutation({ mutationFn: adminWrite, onSuccess: async (data) => { await queryClient.invalidateQueries({ queryKey: ['admin'] }); announce(data.message || 'Admin action recorded.', Boolean(data.warning)); onClose() } })
  function submit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const reason = String(form.get('reason') || '').trim()
    const config = { path: '', body: { reason } }
    if (kind === 'flag') { config.path = `teams/${team._id}/flags`; config.body.target = target }
    if (kind === 'blacklist') { config.path = `teams/${team._id}/blacklist`; config.method = 'patch'; Object.assign(config.body, { target, active: !currentlyBlocked, confirmedTeamId: confirmation }) }
    if (kind === 'password') { config.path = `teams/${team._id}/password`; config.body.confirmedTeamId = confirmation }
    if (kind === 'delete') { config.path = `teams/${team._id}`; config.method = 'delete'; config.body.confirmedTeamId = confirmation }
    if (kind === 'story') { config.path = `teams/${team._id}/story`; config.method = 'patch'; Object.assign(config.body, { storyId, expectedStoryId: team.currentStoryId, confirmedTeamId: confirmation }) }
    if (kind === 'resolve') config.path = `flags/${flag._id}/resolve`, config.method = 'patch'
    if (kind === 'event') { config.path = 'event'; config.method = 'patch'; Object.assign(config.body, payload) }
    mutation.mutate(config)
  }
  return <NativeDialog title={title} subtitle={team?.teamId || 'Event administration'} onClose={onClose}>
    <form onSubmit={submit} className="grid gap-5 p-6">
      {['flag', 'blacklist'].includes(kind) && <label className="grid gap-2 text-sm font-medium">Apply to<select className={inputClass} value={target} onChange={(event) => setTarget(event.target.value)}><option value="team">Whole team</option>{['teamLeader', 'player2'].filter((key) => team[key]?.email).map((key) => <option key={key} value={key}>{memberLabel(key)} · {team[key].name}</option>)}</select></label>}
      {kind === 'password' && <div className="rounded-lg bg-admin-soft p-4 text-sm leading-6"><KeyRound className="mb-2 text-admin-accent" size={20} />Confirming generates one new password for <strong>both members</strong>, replaces the stored password hash and ends existing sessions. Each registered email receives the same temporary password. A new shared password is required at the next sign-in.<div className="mt-2 break-all text-xs text-admin-muted">{[team.teamLeader?.email, team.player2?.email].filter(Boolean).join(' · ')}</div></div>}
      {kind === 'delete' && <div className="rounded-lg bg-red-50 p-4 text-sm leading-6 text-admin-danger"><strong>This deletion is permanent.</strong> It removes this team, both player registrations, saved progress, flags and game sessions. Both members lose access. The admin audit entry is retained.<p className="mt-2">{[team.teamLeader?.name, team.player2?.name].filter(Boolean).join(' · ')}</p></div>}
      {kind === 'story' && <><p className="rounded-lg bg-admin-bg p-4 text-sm leading-6">Current node: <strong className="font-mono">{team.currentStoryId}</strong>. This moves only this team's saved checkpoint. Points and inventory are preserved; both members must sign in again.</p><QueryState query={nodes}>{nodes.data && <label className="grid gap-2 text-sm font-medium">New story node<select aria-label="New story node" className={inputClass} value={storyId} onChange={(event) => setStoryId(event.target.value)}>{nodes.data.nodes.map((node) => <option key={node.storyId} value={node.storyId}>{node.storyId} · {node.label.slice(0, 75)}</option>)}</select></label>}</QueryState></>}
      {kind === 'blacklist' && <p className="rounded-lg bg-red-50 p-4 text-sm leading-6 text-admin-danger">{currentlyBlocked ? 'This restores access for the selected target. Other active blacklists will still apply.' : target === 'team' ? 'Both members will lose access. Existing sessions end. Registration, progress and incident history are retained.' : 'This member’s email sign-in will be blocked. Team ID sign-in will also be blocked; the other member can still use their own email. Existing shared sessions end.'}</p>}
      {kind === 'flag' && <p className="text-sm text-admin-muted">Flags document incidents for review. This action does not block access or change scores.</p>}
      {kind === 'resolve' && <p className="rounded-lg bg-admin-bg p-4 text-sm">{flag.reason}</p>}
      {kind === 'event' && <p className="rounded-lg bg-admin-bg p-4 text-sm leading-6">{payload.paused ? 'Story progression will stop for all teams. Open play pages show a pause notice within 5 seconds. In-game timers are not frozen in this version.' : 'All teams can continue from their saved checkpoints.'}</p>}
      <label className="grid gap-2 text-sm font-medium">{kind === 'resolve' ? 'Resolution notes' : 'Reason / incident details'}<textarea name="reason" className={inputClass} rows={3} required minLength={3} maxLength={1000} placeholder="Explain this action for the audit log" /></label>
      {expected && <label className="grid gap-2 text-sm font-medium">Type <span className="font-mono">{expected}</span> to confirm<input aria-label={`Type ${expected} to confirm`} className={inputClass} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} autoComplete="off" required /></label>}
      {mutation.error && <p role="alert" className="text-sm text-admin-danger">{errorLabel(mutation.error)}</p>}
      <div className="flex justify-end gap-3 border-t border-admin-line pt-5"><button className={buttonClass} type="button" onClick={onClose} disabled={mutation.isPending}>Cancel</button><button className={primaryClass} disabled={mutation.isPending || Boolean(expected && expected !== confirmation) || (kind === 'story' && (!nodes.data || storyId === team.currentStoryId))}>{mutation.isPending ? 'Applying…' : title}</button></div>
    </form>
  </NativeDialog>
}

export function TeamDetail({ teamId, onClose, onAction }) {
  const query = useAdminData(`teams/${teamId}`)
  const data = query.data
  return <NativeDialog title={data?.team.teamId || 'Team details'} subtitle="Registration & incident history" onClose={onClose} wide>
    <div className="p-6"><QueryState query={query}>{data && <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><Badge>Checkpoint · {data.team.currentStoryId}</Badge><div className="flex flex-wrap gap-2"><button className={buttonClass} onClick={() => { onClose(); onAction({ kind: 'flag', team: data.team }) }}>Flag</button><button className={buttonClass} onClick={() => { onClose(); onAction({ kind: 'blacklist', team: data.team }) }}>Blacklist / reinstate</button><button className={buttonClass} onClick={() => { onClose(); onAction({ kind: 'password', team: data.team }) }}>Reset password</button><button className={buttonClass} onClick={() => { onClose(); onAction({ kind: 'story', team: data.team }) }}>Change node</button><button className={`${buttonClass} text-admin-danger`} onClick={() => { onClose(); onAction({ kind: 'delete', team: data.team }) }}>Delete team</button></div></div>
      <div className="grid gap-4 sm:grid-cols-2">{['teamLeader', 'player2'].map((key) => <Panel key={key} className="p-5"><p className="mb-2 text-xs font-semibold uppercase tracking-wider text-admin-muted">{memberLabel(key)}</p><h3 className="mb-4 text-lg font-semibold">{data.team[key]?.name || 'Not registered'}</h3>{data.team[key]?.email && <dl className="grid gap-3 text-sm">{[['delegateId', 'Delegate ID'], ['email', 'Email'], ['phone', 'Phone'], ['institute', 'Institute'], ['registrationNumber', 'Registration number']].map(([field, label]) => <div key={field}><dt className="text-xs text-admin-muted">{label}</dt><dd className="mt-0.5 break-words">{data.team[key][field] || '—'}</dd></div>)}</dl>}{(data.team.blacklist?.team?.active || data.team.blacklist?.[key]?.active) && <div className="mt-4"><Badge tone="danger">Blacklisted</Badge><p className="mt-2 text-xs text-admin-muted">{data.team.blacklist.team.active ? data.team.blacklist.team.reason : data.team.blacklist[key].reason}</p></div>}</Panel>)}</div>
      <h3 className="mt-7 mb-3 font-semibold">Incident history</h3>{data.flags.length ? <ul className="divide-y divide-admin-line">{data.flags.map((flag) => <li key={flag._id} className="flex items-start justify-between gap-3 py-4"><div><p className="text-sm">{flag.reason}</p><p className="mt-1 text-xs text-admin-muted">{memberLabel(flag.target)} · {dateLabel(flag.createdAt)}</p>{flag.resolution && <p className="mt-2 text-sm text-admin-muted">Resolution: {flag.resolution}</p>}</div><Badge tone={flag.status === 'open' ? 'warning' : 'success'}>{flag.status}</Badge></li>)}</ul> : <p className="text-sm text-admin-muted">No flags recorded for this team.</p>}
    </>}</QueryState></div>
  </NativeDialog>
}
export function Notice({ notice, onDismiss }) { return notice && <div role={notice.error ? 'alert' : 'status'} className={`mb-6 flex items-center justify-between gap-4 rounded-lg border p-4 text-sm ${notice.error ? 'border-red-200 bg-red-50 text-admin-danger' : 'border-emerald-200 bg-admin-soft text-admin-accent'}`}><div className="flex items-center gap-3">{notice.error ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}{notice.message}</div><button onClick={onDismiss} aria-label="Dismiss notification"><X size={16} /></button></div> }
