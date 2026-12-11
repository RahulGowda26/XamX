import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  Activity, Bell, Building2, ChevronDown, ClipboardCheck, FileClock, FilePlus2,
  FlaskConical, History, LayoutDashboard, LockKeyhole, Menu, ScrollText,
  LogOut, Search, Settings, ShieldAlert, ShieldCheck, Users, X,
} from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Modal } from '@/components/ui/Modal'
import { DemoControlDrawer } from '@/features/demo/DemoControlDrawer'
import { LiveConnectionStatus } from '@/components/shared/LiveConnectionStatus'
import { liveLogout } from '@/services/live/auth'
import { cn } from '@/lib/cn'
import { canAccessRoute, ROLE_REGISTRY } from '@/security/permissions/registry'
import { getRuntimeConfig } from '@/services/config'
import { getServices } from '@/services/factory'
import { useAegisStore } from '@/stores/aegisStore'

interface NavItem {
  label: string
  path: string
  group: string
  icon: typeof LayoutDashboard
}

const ROLE_NAV_ITEMS: Record<string, NavItem[]> = {
  exam_authority: [
    { label: 'Overview', path: '/command', group: 'Workspace', icon: LayoutDashboard },
    { label: 'Examinations', path: '/examinations', group: 'Workspace', icon: ClipboardCheck },
    { label: 'GhostForge', path: '/ghostforge', group: 'Prepare', icon: FilePlus2 },
    { label: 'Fairness', path: '/fairness', group: 'Prepare', icon: Activity },
    { label: 'Centres', path: '/centres', group: 'Deliver', icon: Building2 },
    { label: 'Secure Release', path: '/release', group: 'Deliver', icon: LockKeyhole },
    { label: 'GhostLedger', path: '/ghostledger', group: 'Review', icon: ScrollText },
    { label: 'Incidents', path: '/incidents', group: 'Review', icon: ShieldAlert },
    { label: 'Compliance', path: '/compliance', group: 'Review', icon: ShieldCheck },
  ],
  trustee: [
    { label: 'Overview', path: '/trustee', group: 'Workspace', icon: LayoutDashboard },
    { label: 'Release Authorization', path: '/trustee/authorize', group: 'Release', icon: LockKeyhole },
    { label: 'Trustee Status', path: '/trustee/status', group: 'Release', icon: ShieldCheck },
    { label: 'Approval History', path: '/trustee/history', group: 'Records', icon: History },
  ],
  centre_admin: [
    { label: 'Overview', path: '/centres', group: 'Workspace', icon: LayoutDashboard },
    { label: 'Paper Selection', path: '/centre/selection', group: 'Exam setup', icon: ClipboardCheck },
    { label: 'Packages', path: '/centre/packages', group: 'Exam setup', icon: FileClock },
    { label: 'Secure Release', path: '/release', group: 'Exam day', icon: LockKeyhole },
    { label: 'Candidates', path: '/centre/candidates', group: 'Exam day', icon: Users },
    { label: 'Offline Operations', path: '/centre/offline', group: 'Exam day', icon: Activity },
    { label: 'Audit', path: '/audit', group: 'Records', icon: ScrollText },
  ],
  paper_setter: [
    { label: 'Overview', path: '/setter', group: 'Workspace', icon: LayoutDashboard },
    { label: 'Create Question', path: '/setter/new', group: 'Question bank', icon: FilePlus2 },
    { label: 'My Questions', path: '/setter/questions', group: 'Question bank', icon: ClipboardCheck },
    { label: 'Submission Review', path: '/setter/review', group: 'Question bank', icon: FileClock },
  ],
  security_ops: [
    { label: 'Overview', path: '/investigator', group: 'Workspace', icon: LayoutDashboard },
    { label: 'Evidence Vault', path: '/investigator/evidence', group: 'Investigations', icon: LockKeyhole },
    { label: 'GhostTrace', path: '/ghosttrace', group: 'Investigations', icon: Activity },
    { label: 'GhostBrain', path: '/incidents', group: 'Investigations', icon: ShieldAlert },
    { label: 'GhostResponse', path: '/investigator/response', group: 'Investigations', icon: ShieldCheck },
    { label: 'Integrity', path: '/ghostledger', group: 'Records', icon: ScrollText },
  ],
  super_admin: [
    { label: 'Maintenance', path: '/maintenance/admin', group: 'Administration', icon: Settings },
    { label: 'Users', path: '/admin/users', group: 'Administration', icon: Users },
    { label: 'Audit', path: '/audit', group: 'Governance', icon: ScrollText },
    { label: 'Compliance', path: '/compliance', group: 'Governance', icon: ShieldCheck },
    { label: 'System Health', path: '/diagnostics', group: 'Governance', icon: Activity },
  ],
  candidate: [],
}

function formatUtcHeader(date: Date): string {
  const day = date.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', timeZone: 'UTC' })
  const time = date.toISOString().slice(11, 19)
  return `${day} · ${time} UTC`
}

export function AppShell({ children }: { children: ReactNode }) {
  const session = useAegisStore((s) => s.session)
  const incidents = useAegisStore((s) => s.incidents)
  const toasts = useAegisStore((s) => s.toasts)
  const dismissToast = useAegisStore((s) => s.dismissToast)
  const notifications = useAegisStore((s) => s.notifications)
  const clearNotifications = useAegisStore((s) => s.clearNotifications)

  const location = useLocation()
  const navigate = useNavigate()
  const runtime = getRuntimeConfig()

  const [utcNow, setUtcNow] = useState(() => new Date())
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)
  const [cmdOpen, setCmdOpen] = useState(false)
  const [cmdQuery, setCmdQuery] = useState('')
  const [demoOpen, setDemoOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  useEffect(() => {
    const id = window.setInterval(() => setUtcNow(new Date()), 1000)
    return () => window.clearInterval(id)
  }, [])

  const allowedNav = useMemo(() => {
    if (!session) return []
    const items = ROLE_NAV_ITEMS[session.user.role] ?? []
    return items.filter((item) => canAccessRoute(session.user.role, item.path))
  }, [session])

  const filteredCmdNav = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase()
    if (!q) return allowedNav
    return allowedNav.filter((i) => i.label.toLowerCase().includes(q))
  }, [allowedNav, cmdQuery])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCmdOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  if (!session) return null
  const roleDef = ROLE_REGISTRY[session.user.role]
  const openIncidentsCount = incidents.filter((i) => i.status === 'open').length

  async function handleLogout() {
    setAccountMenuOpen(false)
    if (runtime.dataMode === 'live') {
      await liveLogout()
      useAegisStore.getState().setSession(null)
    } else {
      await getServices().auth.logout(session)
    }
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Persistent XamX workspace header */}
      <header className="sticky top-0 z-30 border-b border-white/15 bg-black/95 backdrop-blur-md">
        {/* Row 1: Brand + Context + Time + User Menu */}
        <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6">
          <div className="flex min-w-0 shrink items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open workspace navigation"
              aria-expanded={mobileNavOpen}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-white/20 text-white hover:border-[#FFD60A]/70 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <Link to={roleDef.landingRoute} className="font-condensed truncate text-base font-bold tracking-[0.12em] uppercase whitespace-nowrap sm:text-lg">
              <span className="text-[#FFD60A]">X</span><span className="text-white">amX</span>
            </Link>
            <span className="hidden h-4 w-px bg-white/25 sm:inline-block" aria-hidden="true" />
            <span className="hidden font-mono-tech text-[11px] uppercase tracking-[0.14em] text-[#A1A1AA] md:inline">
              SECURE EXAM OPERATIONS
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            <span className="hidden font-mono-tech text-xs text-[#E3E5E8] lg:inline">
              {formatUtcHeader(utcNow)}
            </span>

            <span className="hidden border border-[#FFD60A]/60 px-2 py-0.5 font-mono-tech text-[10px] uppercase tracking-[0.08em] text-[#FFD60A] sm:inline">
              {runtime.dataMode === 'live' ? 'LIVE' : 'MOCK'}
            </span>

            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              aria-label="Open command search"
              className="hidden items-center gap-1.5 rounded-[8px] border border-white/20 bg-[#080809] px-2.5 py-1 text-xs text-[#A1A1AA] hover:border-white/40 hover:text-white xl:inline-flex cursor-pointer"
            >
              <Search className="h-3.5 w-3.5" />
              <kbd className="font-mono-tech text-[10px]">⌘K</kbd>
            </button>

            {runtime.dataMode === 'live' && (
              <span className="hidden lg:inline-flex">
                <LiveConnectionStatus />
              </span>
            )}
            {runtime.dataMode !== 'live' && (<button
              type="button"
              onClick={() => setDemoOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-white/20 bg-[#080809] px-2.5 py-1 text-xs text-[#E3E5E8] hover:border-white/40 hover:text-white cursor-pointer"
            >
              <FlaskConical className="h-3.5 w-3.5 text-[#FFD60A]" />
              <span className="hidden sm:inline">Demo Panel</span>
            </button>)}

            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              aria-label="Notifications"
              className="relative inline-flex items-center gap-1 rounded-[8px] border border-white/20 bg-[#080809] px-2.5 py-1 text-xs text-[#E3E5E8] hover:border-white/40 cursor-pointer"
            >
              <Bell className="h-3.5 w-3.5" />
              {(notifications.length > 0 || openIncidentsCount > 0) && (
                <span className="font-mono-tech text-[10px] font-semibold text-[#FFD60A]">
                  {notifications.length + openIncidentsCount}
                </span>
              )}
            </button>

            {/* Account Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 rounded-[8px] border border-white/20 bg-[#080809] px-2.5 py-1 text-xs text-white hover:border-white/40 cursor-pointer"
              >
                <span className="hidden font-mono-tech text-[#A1A1AA] md:inline">
                  {roleDef.shortLabel} ·
                </span>
                <span className="max-w-[84px] truncate font-medium sm:max-w-[140px]">{session.user.displayName}</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#A1A1AA]" />
              </button>

              {accountMenuOpen && (
                <div className="glass-panel absolute right-0 mt-2 w-52 p-2 z-50">
                  <div className="border-b border-white/15 px-2.5 pb-2 mb-1.5 text-xs">
                    <p className="font-semibold text-white truncate">{session.user.displayName}</p>
                    <p className="font-mono-tech text-[11px] text-[#A1A1AA]">{session.user.username}</p>
                  </div>
                  <Link
                    to="/settings"
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-xs text-[#E3E5E8] hover:bg-white/10"
                  >
                    <Settings className="h-3.5 w-3.5" />
                    Settings
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    aria-label="Sign out"
                    className="mt-0.5 flex w-full items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-left text-xs text-white hover:bg-white/10 cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5 text-[#FFD60A]" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

      </header>

      <div className="mx-auto flex w-full max-w-[1800px]">
        <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-60 shrink-0 flex-col border-r border-white/10 bg-[#080809] px-3 py-5 lg:flex">
          <div className="mb-5 px-2">
            <p className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#A1A1AA]">Your workspace</p>
            <p className="mt-1 truncate text-sm font-semibold text-white">{roleDef.shortLabel}</p>
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#A1A1AA]">{roleDef.description}</p>
          </div>
          <nav aria-label="Role navigation" className="min-h-0 flex-1 space-y-5 overflow-y-auto">
            {[...new Set(allowedNav.map((item) => item.group))].map((group) => (
              <div key={group}>
                <p className="mb-1 px-2 font-mono-tech text-[10px] uppercase tracking-[0.12em] text-[#71717A]">{group}</p>
                <div className="space-y-0.5">
                  {allowedNav.filter((item) => item.group === group).map((item) => {
                    const active = location.pathname === item.path || (item.path === '/investigator' && location.pathname === '/security-ops')
                    const Icon = item.icon
                    return <Link key={`${item.path}:${item.label}`} to={item.path} onClick={() => setMobileNavOpen(false)} aria-current={active ? 'page' : undefined} className={cn('flex items-center gap-3 rounded-[8px] border px-2.5 py-2 text-[13px] transition-colors', active ? 'border-[#FFD60A]/30 bg-[#FFD60A]/10 text-white' : 'border-transparent text-[#A1A1AA] hover:border-white/10 hover:bg-white/[0.04] hover:text-white')}>
                      <Icon className={cn('h-4 w-4 shrink-0', active ? 'text-[#FFD60A]' : 'text-[#71717A]')} />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  })}
                </div>
              </div>
            ))}
          </nav>
          <div className="mt-4 border-t border-white/10 px-2 pt-3">
            <p className="font-mono-tech text-[10px] uppercase tracking-[0.12em] text-[#71717A]">Session mode</p>
            <p className="mt-1 flex items-center gap-2 text-xs text-[#E3E5E8]"><span className="h-1.5 w-1.5 rounded-full bg-[#FFD60A]" />{runtime.dataMode === 'live' ? 'Live environment' : 'Demo environment'}</p>
          </div>
        </aside>
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Workspace navigation">
          <button type="button" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} className="absolute inset-0 bg-black/75" />
          <aside className="relative flex h-full w-[min(20rem,88vw)] flex-col border-r border-white/15 bg-[#080809] px-4 py-4 shadow-2xl">
            <div className="mb-5 flex items-center justify-between border-b border-white/10 pb-4">
              <div><p className="font-condensed text-lg font-bold tracking-[0.12em] text-white"><span className="text-[#FFD60A]">X</span>amX</p><p className="mt-1 text-xs text-[#A1A1AA]">{roleDef.shortLabel} workspace</p></div>
              <button type="button" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} className="rounded-[8px] border border-white/20 p-2 text-[#A1A1AA] hover:text-white"><X className="h-4 w-4" /></button>
            </div>
            <nav aria-label="Role navigation" className="flex-1 space-y-5 overflow-y-auto">
              {[...new Set(allowedNav.map((item) => item.group))].map((group) => <div key={group}><p className="mb-1 px-2 font-mono-tech text-[10px] uppercase tracking-[0.12em] text-[#71717A]">{group}</p><div className="space-y-0.5">{allowedNav.filter((item) => item.group === group).map((item) => { const Icon = item.icon; const active = location.pathname === item.path; return <Link key={`${item.path}:${item.label}`} to={item.path} onClick={() => setMobileNavOpen(false)} aria-current={active ? 'page' : undefined} className={cn('flex items-center gap-3 rounded-[8px] border px-2.5 py-2.5 text-sm', active ? 'border-[#FFD60A]/30 bg-[#FFD60A]/10 text-white' : 'border-transparent text-[#A1A1AA] hover:bg-white/[0.04] hover:text-white')}><Icon className={cn('h-4 w-4', active ? 'text-[#FFD60A]' : 'text-[#71717A]')} />{item.label}</Link> })}</div></div>)}
            </nav>
            <p className="border-t border-white/10 pt-3 text-xs text-[#A1A1AA]">{roleDef.description}</p>
          </aside>
        </div>
      )}

      {/* Subtle Transient Toast */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-4 right-4 z-40 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2"
        >
          {toasts.slice(-1).map((t) => (
            <div
              key={t.id}
              className="glass-panel flex items-start justify-between gap-2 px-4 py-3 text-xs"
            >
              <div>
                <p className="font-semibold text-white">{t.title}</p>
                {t.description && <p className="mt-0.5 text-[#A1A1AA]">{t.description}</p>}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="text-xs text-[#A1A1AA] hover:text-white cursor-pointer"
                aria-label="Dismiss notification"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Command Search Modal */}
      <Modal
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        title="Command Navigation"
        subtitle={`Permitted routes for ${roleDef.label}`}
      >
        <div className="space-y-3">
          <input
            type="text"
            value={cmdQuery}
            onChange={(e) => setCmdQuery(e.target.value)}
            placeholder="Filter accessible views..."
            className="h-10 w-full rounded-[8px] border border-white/25 bg-[#080809] px-3 text-sm text-white focus:border-[#FFD60A] focus:outline-none"
          />
          <div className="max-h-72 space-y-1 overflow-y-auto">
            {filteredCmdNav.map((item) => (
              <button
                key={`${item.path}:${item.label}`}
                type="button"
                onClick={() => {
                  navigate(item.path)
                  setCmdOpen(false)
                  setCmdQuery('')
                }}
                className="flex w-full items-center justify-between rounded-[8px] px-3 py-2 text-left text-sm text-white hover:bg-white/10 cursor-pointer"
              >
                <span>{item.label}</span>
                <span className="font-mono-tech text-xs text-[#A1A1AA]">{item.path}</span>
              </button>
            ))}
          </div>
        </div>
      </Modal>

      {/* Notification Inbox */}
      <Modal
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        title="Notification Inbox"
        subtitle={`${notifications.length} event(s) in current session`}
      >
        <div className="space-y-2.5 text-xs">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={clearNotifications}
              className="font-mono-tech text-xs text-[#FFD60A] hover:underline cursor-pointer"
            >
              Clear inbox
            </button>
          </div>
          {notifications.length === 0 ? (
            <p className="text-[#A1A1AA]">No session notifications recorded yet.</p>
          ) : (
            <div className="max-h-72 space-y-2 overflow-y-auto">
              {notifications.map((n) => (
                <div key={n.id} className="rounded-[8px] border border-white/15 bg-[#080809] p-3">
                  <p className="font-semibold text-white">{n.title}</p>
                  {n.description && <p className="mt-0.5 text-[#A1A1AA]">{n.description}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>

      {runtime.dataMode !== 'live' && <DemoControlDrawer open={demoOpen} onClose={() => setDemoOpen(false)} />}
    </div>
  )
}
