import phase1 from '../../../../server/story/storyreal.json'
import phase2 from '../../../../server/story/storyphase2.json'
import phase3 from '../../../../server/story/storyphase3.json'

// This module is loaded only by the development preview, never a production build.
// All records are synthetic. Reloading the page restores these starting fixtures.
const pairs = [
  ['Maya Rao', 'Kabir Shah'], ['Aarav Mehta', 'Isha Nair'],
  ['Riya Das', 'Arjun Bose'], ['Dev Kapoor', 'Ananya Sen'],
  ['Nikhil Jain', 'Tara Iyer'], ['Sara Khan', 'Vihaan Roy'],
  ['Neha Patel', 'Rohan Gupta'], ['Aditi Sinha', 'Aryan Menon'],
  ['Zoya Ali', 'Advik Rao'], ['Krish Shah', 'Diya Nair'],
  ['Reva Das', 'Kian Bose'], ['Ayaan Sen', 'Meera Iyer'],
]
const checkpoints = ['55', '55', '2_1001', 'MG1A', 'MG1A', '01a', '0201', 'MG4B', '01b', 'MG5', 'MG2', '01a']
const id = (number) => String(number).padStart(24, '0')
const member = (name, team, second) => ({
  name, email: 'team' + team + (second ? '.player2' : '.leader') + '@preview.example.test',
  delegateId: 'DL-' + String(team * 2 - (second ? 0 : 1)).padStart(4, '0'),
  phone: '900000' + String(team * 2 - (second ? 0 : 1)).padStart(4, '0'),
  registrationNumber: 'REG-' + (team * 2 - (second ? 0 : 1)), institute: 'Sample Institute',
})
const teams = pairs.map(([leader, second], index) => ({
  _id: id(index + 1), teamId: 'OP-' + String(index + 1).padStart(3, '0'),
  teamLeader: member(leader, index + 1, false), player2: member(second, index + 1, true),
  currentStoryId: checkpoints[index], mustChangePassword: false,
  phaseAccess: { 2: index === 2, 3: false }, phaseAccessRevision: 0, phaseCompletion: index === 2 ? { 1: new Date().toISOString() } : {},
  blacklist: { team: { active: index === 7, reason: index === 7 ? 'Sample team restriction' : '' }, teamLeader: { active: false }, player2: { active: false } },
}))
const flags = [1, 3].map((teamIndex, index) => ({
  _id: id(501 + index), user: teams[teamIndex]._id, target: index ? 'teamLeader' : 'team',
  reason: 'Sample incident awaiting review', status: 'open', createdAt: new Date().toISOString(),
}))
const audit = []
const passwords = new Map()
let nextFlagId = 501 + flags.length
const control = { testingAllPhasesOpen: false, paused: false, notice: '', revision: 0, phases: { 1: { open: true }, 2: { open: false }, 3: { open: false } } }
const nodes = [...phase1, ...phase2, ...phase3].map((node) => ({ storyId: node.storyID, label: node.text?.[0] || node.storyID }))
const isGame = (storyId) => /^(?:2_)?MG/i.test(storyId) || storyId.startsWith('M')

function fail(message) { throw new Error(message) }
function teamById(teamId) {
  const team = teams.find((entry) => entry._id === teamId)
  return team || fail('Sample team not found. Refresh the dashboard.')
}
function withFlags(team) { return { ...team, openFlags: flags.filter((flag) => flag.user === team._id && flag.status === 'open').length } }
function filteredTeams({ search = '', status = 'all' } = {}) {
  const term = search.toLowerCase()
  return teams.filter((team) => {
    const fields = [team.teamId, ...Object.values(team.teamLeader), ...Object.values(team.player2)]
    const blocked = Object.values(team.blacklist).some((entry) => entry.active)
    return fields.some((value) => String(value).toLowerCase().includes(term))
      && (status !== 'blacklisted' || blocked)
      && (status !== 'flagged' || withFlags(team).openFlags > 0)
  })
}
function paginate(items, { page = 1, limit = 20 } = {}) {
  return { items: items.slice((page - 1) * limit, page * limit), total: items.length, page, limit }
}
function analytics() {
  const counts = new Map()
  teams.forEach((team) => counts.set(team.currentStoryId, (counts.get(team.currentStoryId) || 0) + 1))
  return {
    teams: teams.length, players: teams.length * 2,
    startedTeams: teams.filter((team) => team.currentStoryId !== nodes[0].storyId).length,
    blacklistedTeams: teams.filter((team) => team.blacklist.team.active).length,
    blacklistedPlayers: teams.reduce((sum, team) => sum + ['teamLeader', 'player2'].filter((target) => team.blacklist.team.active || team.blacklist[target].active).length, 0),
    openFlags: flags.filter((flag) => flag.status === 'open').length,
    checkpoints: [...counts].map(([nodeId, count]) => ({ id: nodeId, count })).sort((a, b) => b.count - a.count),
    games: nodes.filter((node) => isGame(node.storyId)).map((node) => ({
      id: node.storyId, currentlyHere: counts.get(node.storyId) || 0, recordedSessions: 0, teamsRecorded: 0, completed: null, medianWallSeconds: null, totalHints: null, totalScore: null, storyIds: [node.storyId],
    })),
    paused: control.paused, availability: { phaseFunnel: false, scoring: false, hints: false, activeTime: false, attempts: false },
    generatedAt: new Date().toISOString(),
  }
}
const phaseEnds = { 1: '55', 2: '2_519a' }
const phaseFiles = [phase1, phase2, phase3]
const phaseOfNode = new Map(phaseFiles.flatMap((story, index) => story.map((node) => [node.storyID, index + 1])))
const atPhaseEnding = (team, phase) => phase === 1 ? team.currentStoryId === '55' : phaseFiles[phase - 1].some((node) => node.storyID === team.currentStoryId && node.nextID.length === 0)
const eligibleFor = (team, phase) => Boolean(team.phaseCompletion[phase - 1] || team.currentStoryId === phaseEnds[phase - 1])
function phaseTeam(team, phase) {
  const selected = control.testingAllPhasesOpen || Boolean(team.phaseAccess[phase])
  const open = control.testingAllPhasesOpen || control.phases[phase].open
  const contentAvailable = true
  const reason = !contentAvailable ? 'content_unavailable' : !selected ? 'not_selected' : !open ? 'phase_closed' : null
  const currentPhase = team.currentStoryId.startsWith('3_') ? 3 : team.currentStoryId.startsWith('2_') ? 2 : 1
  return { ...team, access: { currentPhase, atBoundary: team.currentStoryId === phaseEnds[currentPhase], eligible: eligibleFor(team, phase), selected, open, contentAvailable, allowed: !reason, reason } }
}
export function readPreview(path, params = {}, signal) {
  signal?.throwIfAborted()
  let data
  if (path === 'leaderboard') {
    const ranked = teams.map((team, index) => ({ ...team, rank: index + 1, points: 0, hintsUsed: 0, gamesCompleted: 0, top30: index < 30 }))
    const matched = ranked.filter((team) => JSON.stringify([team.teamId, team.teamLeader.name, team.teamLeader.delegateId, team.player2.name, team.player2.delegateId]).toLowerCase().includes((params.search || '').toLowerCase()))
    const page = params.page || 1, limit = params.limit || 20
    data = { teams: matched.slice((page - 1) * limit, page * limit), total: matched.length, page, limit }
  } else if (path === 'phases') {
    data = { revision: control.revision, paused: control.paused, testingAllPhasesOpen: control.testingAllPhasesOpen, phase3Shift: { ready: teams.filter((team) => team.currentStoryId.startsWith('2_') && eligibleFor(team, 3) && atPhaseEnding(team, 2)).slice(0, 30).length, losing: Math.max(0, teams.filter((team) => team.currentStoryId.startsWith('2_')).length - teams.filter((team) => team.currentStoryId.startsWith('2_') && eligibleFor(team, 3) && atPhaseEnding(team, 2)).slice(0, 30).length) }, phases: [1, 2, 3].map((phase) => ({ phase, day: phase, eligible: phase === 1 ? teams.length : teams.filter((team) => eligibleFor(team, phase)).length, waiting: phase === 1 ? 0 : phase === 2 ? teams.filter((team) => phaseOfNode.get(team.currentStoryId) === 1).length : teams.filter((team) => team.currentStoryId === phaseEnds[phase - 1]).length, contentAvailable: true, open: control.testingAllPhasesOpen || control.phases[phase].open, selected: control.testingAllPhasesOpen || phase === 1 ? teams.length : teams.filter((team) => team.phaseAccess[phase]).length, finished: teams.filter((team) => team.currentStoryId === phaseEnds[phase] || team.phaseCompletion[phase]).length, inProgress: teams.filter((team) => phaseOfNode.get(team.currentStoryId) === phase && !atPhaseEnding(team, phase)).length, atEnding: teams.filter((team) => phaseOfNode.get(team.currentStoryId) === phase && atPhaseEnding(team, phase)).length, teamsHere: teams.filter((team) => (team.currentStoryId.startsWith('3_') ? 3 : team.currentStoryId.startsWith('2_') ? 2 : 1) === phase).length })) }
  } else if (path === 'phases/teams') {
    const items = filteredTeams(params).map((team) => phaseTeam(team, Number(params.phase))).filter((team) => params.filter !== 'ready' || team.access.eligible).filter((team) => params.filter !== 'selected' || team.access.selected)
    const result = paginate(items, params)
    data = { teams: result.items, total: result.total, page: result.page, limit: result.limit }
  } else if (path === 'teams') {
    const result = paginate(filteredTeams(params).map(withFlags), params)
    data = { teams: result.items, total: result.total, page: result.page, limit: result.limit }
  } else if (path.startsWith('teams/')) {
    const team = teamById(path.split('/')[1])
    data = { team: withFlags(team), flags: flags.filter((flag) => flag.user === team._id), sessions: [] }
  } else if (path.startsWith('analytics/games/')) data = { gameId: path.split('/').at(-1), teams: [], total: 0, page: Number(params.page) || 1, limit: Number(params.limit) || 20 }
  else if (path === 'analytics') data = analytics()
  else if (path === 'nodes') data = { nodes, control }
  else if (path === 'flags') {
    const items = flags.filter((flag) => !params.status || params.status === 'all' || flag.status === params.status).map((flag) => ({ ...flag, user: withFlags(teamById(flag.user)) }))
    const result = paginate(items, params)
    data = { flags: result.items, total: result.total, page: result.page, limit: result.limit }
  } else if (path === 'audit') {
    const result = paginate([...audit].reverse(), params)
    data = { entries: result.items, total: result.total, page: result.page, limit: result.limit }
  } else fail('This view is not available in the testing preview.')
  return structuredClone(data)
}
function record(action, target, reason) {
  audit.push({ _id: id(1001 + audit.length), actorName: 'Preview administrator', actorEmail: 'admin@preview.example.test', action, target, reason, status: 'completed', createdAt: new Date().toISOString() })
}
export function writePreview({ path, body = {}, method = 'post' }) {
  const reason = String(body.reason || '').trim()
  if (reason.length < 3) fail('Add a reason for this preview action.')
  const [area, targetId, action] = path.split('/')
  let result
  if (path === 'phases/testing') {
    if (body.revision !== control.revision) fail('Phase settings changed. Refresh and try again.')
    control.testingAllPhasesOpen = body.enabled
    control.revision++
    record('phase.testing-mode', 'global', reason)
    result = { message: body.enabled ? 'Testing preview: all three phases are open for all sample teams.' : 'Testing preview: normal phase access restored.', testingAllPhasesOpen: body.enabled, revision: control.revision }
  } else if (area === 'phases') {
    if (body.revision !== control.revision) fail('Phase availability changed. Refresh and try again.')
    if (body.open && (body.phase === 2 || body.phase === 3)) {
      if (control.testingAllPhasesOpen) fail('Restore normal phase access before opening this phase.')
      if (control.paused) fail('Resume the event before opening this phase.')
      // Only one phase is ever open at a time; opening Phase 2/3 moves the qualifying cohort in.
      const candidates = body.phase === 3 ? teams.slice(0, 30).filter((team) => team.currentStoryId.startsWith('2_') && eligibleFor(team, 3) && atPhaseEnding(team, 2)) : teams.filter((team) => phaseOfNode.get(team.currentStoryId) === 1)
      control.phases[1].open = false
      control.phases[2].open = body.phase === 2
      control.phases[3].open = body.phase === 3
      control.revision++
      for (const team of candidates) {
        team.phaseAccess[body.phase] = true
        team.phaseAccessRevision++
        team.currentStoryId = body.phase === 3 ? phase3[0].storyID : '2_1001'
        team.phaseCompletion[body.phase - 1] ||= new Date().toISOString()
      }
      record('phase.release', 'global/phase-' + body.phase, reason)
      result = { message: 'Testing preview: Phase ' + body.phase + ' opened. ' + candidates.length + ' team(s) moved in.', changed: candidates.length, skipped: 0, interrupted: false }
    } else if (body.open) {
      // Opening Phase 1 closes the other two; no cohort move.
      control.phases[1].open = true
      control.phases[2].open = false
      control.phases[3].open = false
      control.revision++
      record('phase.release', 'global/phase-' + body.phase, reason)
      result = { message: 'Testing preview: Phase ' + body.phase + ' opened.' }
    } else {
      control.phases[body.phase].open = false
      control.revision++
      record('phase.release', 'global/phase-' + body.phase, reason)
      result = { message: 'Testing preview: Phase ' + body.phase + ' closed.' }
    }
  } else if (area === 'event') {
    if (body.revision !== control.revision) fail('Preview availability changed. Refresh and try again.')
    Object.assign(control, { paused: body.paused, notice: body.notice, revision: control.revision + 1 })
    record('event.update', 'Preview event', reason)
    result = { control, message: 'Testing preview: sample event availability updated.' }
  } else if (area === 'flags' && action === 'resolve') {
    const flag = flags.find((entry) => entry._id === targetId)
    if (!flag || flag.status !== 'open') fail('This sample flag is no longer open.')
    Object.assign(flag, { status: 'resolved', resolution: reason })
    record('flag.resolve', targetId, reason)
    result = { flag, message: 'Testing preview: sample flag resolved.' }
  } else if (area === 'teams') {
    const team = teamById(targetId)
    if (action !== 'flags' && body.confirmedTeamId !== team.teamId) fail('Type the exact sample Team ID to confirm.')
    if (action === 'phase') {
      if (body.revision !== team.phaseAccessRevision) fail('Team selection changed. Refresh and try again.')
      if (body.selected && (!eligibleFor(team, body.phase) || body.phase === 3)) fail('Team must finish the previous phase and story content must be available.')
      team.phaseAccess[body.phase] = body.selected
      team.phaseAccessRevision++
      record('phase.team-selection', team.teamId + '/phase-' + body.phase, reason)
      result = { message: 'Testing preview: team phase selection saved.' }
    } else if (action === 'story') {
      if (!nodes.some((node) => node.storyId === body.storyId)) fail('Choose an existing story node.')
      if (team.currentStoryId !== body.expectedStoryId) fail('Sample checkpoint changed. Refresh and try again.')
      team.currentStoryId = body.storyId
      record('story.move', team.teamId, reason)
      result = { message: 'Testing preview: sample team moved to ' + body.storyId + '.' }
    } else if (action === 'password') {
      team.mustChangePassword = true
      if (method === 'patch') {
        if (passwords.get(team._id) !== body.currentPassword) fail('Sample reset password changed. Generate a new one before editing.')
        if (typeof body.newPassword !== 'string' || body.newPassword.length < 8 || new TextEncoder().encode(body.newPassword).length > 72) fail('Use at least 8 characters and at most 72 UTF-8 bytes.')
        passwords.set(team._id, body.newPassword)
        record('password.set.preview', team.teamId, reason)
        result = { message: 'Testing preview: edited sample password saved. Real accounts are unchanged.', passwordChanged: true }
      } else {
        record('password.reset.preview', team.teamId, reason)
        const bytes = crypto.getRandomValues(new Uint8Array(18))
        const temporaryPassword = 'Sample-' + btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_')
        passwords.set(team._id, temporaryPassword)
        result = { message: 'Testing preview: sample password generated. MongoDB and real accounts are unchanged.', temporaryPassword }
      }
    } else if (action === 'flags') {
      if (!['team', 'teamLeader', 'player2'].includes(body.target)) fail('Choose a registered sample member or the whole team.')
      const flag = { _id: id(nextFlagId++), user: team._id, target: body.target, reason, status: 'open', createdAt: new Date().toISOString() }
      flags.push(flag)
      record('flag.create', team.teamId, reason)
      result = { flag, message: 'Testing preview: sample incident flag created.' }
    } else if (action === 'blacklist') {
      if (!team.blacklist[body.target]) fail('Choose a registered sample member or the whole team.')
      team.blacklist[body.target] = { active: body.active, reason, updatedAt: new Date().toISOString() }
      record(body.active ? 'blacklist.add' : 'blacklist.remove', team.teamId, reason)
      result = { message: 'Testing preview: sample access status updated.' }
    } else if (!action && method === 'delete') {
      teams.splice(teams.indexOf(team), 1)
      for (let index = flags.length - 1; index >= 0; index--) if (flags[index].user === team._id) flags.splice(index, 1)
      record('team.delete', team.teamId, reason)
      result = { message: 'Testing preview: sample team removed. Reload to restore the sample data.' }
    } else fail('This action is not available in the testing preview.')
  } else fail('This action is not available in the testing preview.')
  return structuredClone(result)
}
export function previewCsv(params) {
  const rows = [['Team ID', 'Member', 'Name', 'Delegate ID', 'Email', 'Phone', 'Institute', 'Registration number', 'Checkpoint', 'Blacklisted']]
  for (const team of filteredTeams(params)) for (const target of ['teamLeader', 'player2']) {
    const player = team[target]
    rows.push([team.teamId, target, player.name, player.delegateId, player.email, player.phone, player.institute, player.registrationNumber, team.currentStoryId, team.blacklist.team.active || team.blacklist[target].active])
  }
  const cell = (value) => {
    const raw = String(value ?? '')
    const safe = /^[\s]*[=+\-@\t\r]/.test(raw) ? "'" + raw : raw
    return '"' + safe.replaceAll('"', '""') + '"'
  }
  return new Blob([rows.map((row) => row.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' })
}
