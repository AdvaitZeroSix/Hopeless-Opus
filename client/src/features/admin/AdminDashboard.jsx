import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Compass, LayoutDashboard, ChartNoAxesCombined, Flag, ShieldBan, ScrollText, ArrowUpRight, RefreshCw, LogOut, Menu, X, BookOpen, Trophy, LockKeyhole } from 'lucide-react'
import useAuth from '../../context/useAuth.jsx'
import { logout } from '../../lib/api.js'
import { OverviewPanel, StoryGamePanel, TeamsPanel, TeamScoringPanel, AnalyticsPanel, FlagsPanel, AuditPanel } from './Panels.jsx'
import { ActionDialog, TeamDetail, Notice, Badge } from './Shared.jsx'
import { buttonClass } from './ui.js'
import { adminPreviewEnabled } from './previewMode.js'
import './admin-theme.css'
import PhaseAccessPanel from './PhaseAccessPanel.jsx'

const tabs = [
  { id: 'overview', title: 'Overview', icon: LayoutDashboard, subtitle: 'Every team, player and recovery action in one place.' },
  { id: 'story', title: 'Story/Game', icon: BookOpen, subtitle: 'View team progress and manage saved story checkpoints.' },
  { id: 'phases', title: 'Phase access', icon: LockKeyhole, subtitle: 'Open phases, shift waiting teams in and review their saved progress.' },
  { id: 'analytics', title: 'Analytics', icon: ChartNoAxesCombined, subtitle: 'Understand progress and see what needs attention.' },
  { id: 'scoring', title: 'Teams scoring', icon: Trophy, subtitle: 'Live leaderboard rankings, total points and recorded game statistics.' },
  { id: 'flags', title: 'Incident flags', icon: Flag, subtitle: 'Document incidents at team or member level.' },
  { id: 'blacklist', title: 'Blacklist', icon: ShieldBan, subtitle: 'Manage restrictions and reinstate access.' },
  { id: 'audit', title: 'Audit log', icon: ScrollText, subtitle: 'A record of every dashboard action.' },
]

export default function AdminDashboard() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [tab, setTab] = useState(() => tabs.some((item) => item.id === window.location.hash.slice(1)) ? window.location.hash.slice(1) : 'overview')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [action, setAction] = useState(null)
  const [detail, setDetail] = useState(null)
  const [notice, setNotice] = useState(null)
  const [refreshing, setRefreshing] = useState(false)
  const current = tabs.find((item) => item.id === tab) || tabs[0]
  const announce = (message, error = false) => setNotice({ message, error })
  function navigate(id) { setTab(id); setMobileOpen(false); setNotice(null); window.history.replaceState(null, '', `#${id}`); window.scrollTo({ top: 0, behavior: 'instant' }) }
  async function refresh() { setRefreshing(true); try { await queryClient.invalidateQueries({ queryKey: ['admin'] }) } finally { setRefreshing(false) } }
  async function signOut() { await logout(); queryClient.clear(); window.location.href = '/login' }
  const props = { onAction: setAction, onDetail: setDetail, announce }
  const today = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' })
  return <div className="admin-workspace min-h-screen bg-admin-bg font-sans text-admin-ink">
    {mobileOpen && <button aria-label="Close navigation backdrop" className="fixed inset-0 z-30 bg-admin-sidebar/60 lg:hidden" onClick={() => setMobileOpen(false)} />}
    <aside className={`admin-rail fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col transition-transform lg:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
      <a href="/admin" className="admin-brand"><span className="admin-seal"><Compass size={29} strokeWidth={1.2} /></span><span><span className="block font-cinzel text-sm font-bold tracking-wider">HOPELESS<br />OPUS</span><span className="mt-2 block text-[9px] uppercase tracking-[0.2em] text-admin-muted">Administration</span></span></a>
      <button className="absolute top-5 right-4 p-2 lg:hidden" aria-label="Close navigation" onClick={() => setMobileOpen(false)}><X size={18} /></button>
      <nav aria-label="Admin sections" className="admin-nav">{tabs.map(({ id, title, icon: Icon }, index) => <div key={id}>
        {(index === 0 || index === 5) && <p className="admin-nav-label">{index === 0 ? 'Event workspace' : 'Oversight'}</p>}
        <button onClick={() => navigate(id)} aria-current={current.id === id ? 'page' : undefined} className={`admin-nav-item ${current.id === id ? 'is-active' : ''}`}><Icon size={18} strokeWidth={1.5} /><span>{title}</span><span className="admin-nav-number">{String(index + 1).padStart(2, '0')}</span></button>
      </div>)}</nav>
      <div className="admin-rail-footer"><a href="/" className="admin-game-link">Back to the game <ArrowUpRight size={16} /></a><div className="admin-identity"><span className="admin-avatar">{user.teamLeader?.name?.slice(0, 1) || 'A'}</span><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{user.teamLeader?.name || 'Administrator'}</p><p className="mt-1 text-[10px] text-admin-muted">{adminPreviewEnabled ? 'Sample workspace' : 'Administrator'}</p></div>{!adminPreviewEnabled && <button onClick={signOut} aria-label="Sign out" className="p-2 text-admin-muted hover:text-admin-ink"><LogOut size={17} /></button>}</div></div>
    </aside>
    <div className="lg:ml-[248px]">
      <header className="admin-topbar"><div className="flex min-w-0 items-center gap-3"><button className={buttonClass + ' lg:hidden'} aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Menu size={18} /></button><p className="truncate text-xs text-admin-muted">Workspace <span className="mx-3 opacity-40">/</span><span className="font-semibold text-admin-ink">{current.title}</span></p></div><div className="flex items-center gap-4"><span className="hidden text-xs text-admin-muted sm:block">{today}</span>{adminPreviewEnabled && <Badge tone="warning">Preview</Badge>}<button className={buttonClass} onClick={refresh} disabled={refreshing} aria-label="Refresh dashboard"><RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} /><span className="hidden sm:inline">Refresh</span></button></div></header>
      <main className="admin-main">
        {current.id === 'overview' ? <div className="admin-hero"><div className="admin-hero-copy"><p className="admin-eyebrow">Hopeless Opus · Event operations</p><h1>Overview<span className="admin-heading-dot">.</span></h1><p className="admin-hero-description">Every team, every player.<br className="hidden sm:block" /> Everything you need to run the event.</p><div className="admin-hero-actions"><button onClick={() => navigate('story')}>View team progress <ArrowUpRight size={16} /></button><button onClick={() => navigate('analytics')}>Review analytics <ChartNoAxesCombined size={16} /></button></div></div><div className="admin-hero-art" aria-hidden="true"><div className="admin-emblem"><Compass size={106} strokeWidth={0.6} /></div><p>THE CONTROL ROOM</p><span>EST. 2026</span></div></div> : <div className="admin-section-heading"><p className="admin-eyebrow">Event operations / {String(tabs.indexOf(current) + 1).padStart(2, '0')}</p><h1>{current.title}<span className="admin-heading-dot">.</span></h1><p>{current.subtitle}</p></div>}
        {adminPreviewEnabled && <div className="admin-preview-note"><strong>Preview workspace</strong><span>Sample data only. Changes reset on reload.</span></div>}
        <Notice notice={notice} onDismiss={() => setNotice(null)} />
        {current.id === 'overview' && <OverviewPanel {...props} />}{current.id === 'story' && <StoryGamePanel {...props} />}{current.id === 'phases' && <PhaseAccessPanel {...props} />}{current.id === 'blacklist' && <TeamsPanel {...props} mode="blacklist" />}{current.id === 'analytics' && <AnalyticsPanel />}{current.id === 'scoring' && <TeamScoringPanel onDetail={setDetail} />}{current.id === 'flags' && <FlagsPanel {...props} />}{current.id === 'audit' && <AuditPanel />}
        <footer className="admin-footer"><span className="font-cinzel">Hopeless Opus</span><span>Administration · 2026 edition</span></footer>
      </main>
    </div>
    {action && <ActionDialog action={action} onClose={() => setAction(null)} announce={announce} />}{detail && <TeamDetail teamId={detail} onClose={() => setDetail(null)} onAction={setAction} />}
  </div>
}
