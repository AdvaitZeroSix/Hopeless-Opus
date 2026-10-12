import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { adminWrite } from './api.js'
import { NativeDialog } from './Shared.jsx'
import { buttonClass, primaryClass, inputClass, errorLabel } from './ui.js'

export default function PhaseShiftDialog({ change, onClose, announce }) {
  const toPhase3 = change.transition === '2_to_3'
  const [reason, setReason] = useState('')
  const client = useQueryClient()
  const mutation = useMutation({
    mutationFn: () => adminWrite({ path: 'phases/shift', body: { transition: change.transition, revision: change.revision, reason } }),
    onSuccess: (data) => { void client.invalidateQueries({ queryKey: ['admin'] }); announce(data.message, Boolean(data.skipped || data.interrupted)); if (!data.skipped && !data.interrupted) onClose() },
  })
  return <NativeDialog title={toPhase3 ? "Shift Phase 2 → Phase 3" : "Shift Phase 1 → Phase 2"} subtitle={toPhase3 ? "Top 30 teams at Phase 2’s final node" : "Move all teams at the Phase 1 ending"} onClose={() => { if (!mutation.isPending) onClose() }} dismissOnBackdrop={!mutation.isPending}>
    <form className="grid gap-5 p-7" onSubmit={(event) => { event.preventDefault(); mutation.mutate() }}>
      <div className="rounded-lg bg-admin-bg p-4 text-sm"><p className="font-semibold">{change.count} teams currently waiting</p><p className="mt-2 leading-6 text-admin-muted">{toPhase3 ? 'The server reads ranks 1–30 again at confirmation. Teams that completed Phase 2 and are currently at its final node move to Phase 3’s starting node, 3_1. Unfinished teams and teams already in Phase 3 stay in place; no lower-ranked replacements are selected.' : 'The server checks every team at confirmation, across all pages and searches. Every team saved at node 55 moves to Phase 2’s starting node, 2_1001.'}</p></div>
      <p className="text-sm leading-6 text-admin-muted">This opens Phase {toPhase3 ? 3 : 2} and moves both players together. Scores, inventory and sessions are preserved. Teams already in the destination phase stay at their current node.</p>
      {toPhase3 && <details className="rounded-lg border border-admin-line p-4"><summary className="cursor-pointer text-sm font-semibold">Current top 30 · {change.teams.length} teams</summary><ul className="mt-3 max-h-56 space-y-2 overflow-y-auto text-xs text-admin-muted">{change.teams.map((team) => <li key={team.teamId}><strong>#{team.rank} {team.teamId}</strong> · {team.points} points · {team.ready ? 'Ready to move' : team.state === 'already_in_phase_3' ? 'Already in Phase 3' : team.state === 'outside_phase_2' ? 'Outside Phase 2' : team.state === 'not_at_phase_2_ending' ? 'Not at Phase 2’s final node' : 'Phase 2 incomplete'}</li>)}</ul></details>}
      {mutation.isSuccess ? <div role="status" className="grid gap-3 text-sm"><p>{mutation.data.message}</p><p className="text-admin-muted">Review the affected teams in the audit log before retrying.</p></div> : <label className="grid gap-2 text-sm font-medium">Reason<textarea className={inputClass} rows={3} required minLength={3} maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Explain this phase shift…" /></label>}
      <p className="text-xs text-admin-muted">Your admin email and affected teams are recorded in the audit log.</p>
      {mutation.isError && <p role="alert" className="text-sm text-admin-danger">{errorLabel(mutation.error)}</p>}
      <div className="flex justify-end gap-3"><button type="button" className={buttonClass} disabled={mutation.isPending} onClick={onClose}>{mutation.isSuccess ? 'Close' : 'Cancel'}</button>{!mutation.isSuccess && <button className={primaryClass} disabled={mutation.isPending || reason.trim().length < 3}>{mutation.isPending ? 'Shifting teams…' : 'Confirm shift'}</button>}</div>
    </form>
  </NativeDialog>
}
