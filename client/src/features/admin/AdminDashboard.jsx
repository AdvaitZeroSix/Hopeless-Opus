import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Compass, LayoutDashboard, ChartNoAxesCombined, Flag, ShieldBan, ScrollText, ArrowUpRight, RefreshCw, LogOut, Menu, X } from 'lucide-react'
import useAuth from '../../context/useAuth.jsx'
import { logout } from '../../lib/api.js'
import { OverviewPanel, TeamsPanel, AnalyticsPanel, FlagsPanel, AuditPanel } from './Panels.jsx'
import { ActionDialog, TeamDetail, Notice, Badge } from './Shared.jsx'
import { buttonClass } from './ui.js'

const tabs = [
  { id: 'overview', title: 'Overview', icon: LayoutDashboard, subtitle: 'Every team, player and recovery action in one place.' },
  { id: 'analytics', title: 'Analytics', icon: ChartNoAxesCombined, subtitle: 'Understand progress and see what needs attention.' },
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
  return <div className="min-h-screen bg-admin-bg font-sans text-admin-ink">
    {mobileOpen && <button aria-label="Close navigation backdrop" className="fixed inset-0 z-30 bg-admin-sidebar/60 lg:hidden" onClick={() => setMobileOpen(false)} />}
    <aside className={`fixed inset-y-0 left-0 z-40 flex w-[246px] flex-col bg-admin-sidebar text-white transition-transform lg:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}><div className="flex items-center gap-3 px-7 pt-8 pb-7"><div className="grid h-10 w-10 place-items-center rounded-xl border border-emerald-200/30 text-emerald-200"><Compass size={25} strokeWidth={1.4} /></div><div><p className="font-cinzel text-sm font-bold tracking-wider">HOPELESS OPUS</p><p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-slate-400">Control room</p></div><button className="ml-auto lg:hidden" aria-label="Close navigation" onClick={() => setMobileOpen(false)}><X size={18} /></button></div>
      <p className="px-7 pt-3 pb-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">Workspace</p><nav aria-label="Admin sections" className="grid gap-1 px-4">{tabs.map(({ id, title, icon: Icon }) => <button key={id} onClick={() => navigate(id)} aria-current={current.id === id ? 'page' : undefined} className={`flex items-center gap-3 rounded-lg px-4 py-3 text-left text-[13px] transition ${current.id === id ? 'bg-emerald-300/10 font-semibold text-emerald-200' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}><Icon size={18} strokeWidth={1.6} />{title}</button>)}</nav>
      <div className="mt-auto p-5"><a href="/" className="mb-5 flex items-center justify-between rounded-lg border border-white/10 p-3 text-xs text-slate-300">Open game site <ArrowUpRight size={15} /></a><div className="flex items-center gap-3 border-t border-white/10 pt-5"><div className="grid h-9 w-9 place-items-center rounded-full bg-emerald-200/15 text-sm font-semibold text-emerald-200">{user.teamLeader?.name?.slice(0, 1) || 'A'}</div><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{user.teamLeader?.name}</p><p className="mt-1 text-[10px] text-slate-400">Administrator</p></div><button onClick={signOut} aria-label="Sign out" className="p-2 text-slate-400 hover:text-white"><LogOut size={17} /></button></div></div>
    </aside>
    <div className="lg:ml-[246px]"><header className="flex h-[72px] items-center justify-between gap-4 border-b border-admin-line bg-white px-5 sm:px-8"><div className="flex items-center gap-3"><button className={buttonClass + ' lg:hidden'} aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Menu size={18} /></button><p className="text-xs text-admin-muted">Admin workspace <span className="mx-3 text-admin-line">/</span><span className="font-medium text-admin-ink">{current.title}</span></p></div><div className="flex items-center gap-3">{import.meta.env.VITE_ADMIN_PREVIEW === 'true' && <Badge tone="warning">Local sample data</Badge>}<span className="hidden rounded-full border border-admin-line px-3 py-1.5 text-[11px] text-admin-muted sm:block">2026 EDITION</span><button className={buttonClass} onClick={refresh} disabled={refreshing} aria-label="Refresh dashboard"><RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} /></button></div></header>
      <main className="mx-auto max-w-[1500px] px-5 py-7 sm:px-8 sm:py-9"><div className="mb-7"><p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-admin-accent">Event management</p><h1 className="text-[28px] font-semibold tracking-tight sm:text-[32px]">{current.title}</h1><p className="mt-2 text-sm text-admin-muted">{current.subtitle}</p></div><Notice notice={notice} onDismiss={() => setNotice(null)} />
      {current.id === 'overview' && <OverviewPanel {...props} />}{current.id === 'blacklist' && <TeamsPanel {...props} mode="blacklist" />}{current.id === 'analytics' && <AnalyticsPanel />}{current.id === 'flags' && <FlagsPanel {...props} />}{current.id === 'audit' && <AuditPanel />}
      <footer className="mt-9 flex flex-wrap justify-between gap-2 border-t border-admin-line pt-5 text-[11px] text-admin-muted"><span>Hopeless Opus · Administration</span><span>Team-based progress · audited actions · times in IST</span></footer></main>
    </div>
    {action && <ActionDialog action={action} onClose={() => setAction(null)} announce={announce} />}{detail && <TeamDetail teamId={detail} onClose={() => setDetail(null)} onAction={setAction} />}
  </div>
}
