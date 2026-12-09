'use client';

import {
  Activity,
  ArrowLeftRight,
  Banknote,
  Bell,
  Bot,
  Gamepad2,
  LayoutDashboard,
  LogOut,
  Megaphone,
  RefreshCw,
  Search,
  Settings2,
  ShieldAlert,
  ShieldUser,
  Users,
  Wallet,
} from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useAuth } from '@/context/auth';
import { useAdminLive } from '@/context/live';
import type { AdminPermission } from '@/types/admin';

const navItems: { label: string; href: string; icon: typeof LayoutDashboard; permission?: AdminPermission; superAdminOnly?: boolean }[] = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, permission: 'dashboard' },
  { label: 'Players', href: '/players', icon: Users, permission: 'players:read' },
  { label: 'Admin', href: '/admin', icon: ShieldUser, superAdminOnly: true },
  { label: 'Games', href: '/games', icon: Gamepad2, permission: 'games:read' },
  { label: 'Transactions', href: '/transactions', icon: ArrowLeftRight, permission: 'transactions:read' },
  { label: 'Withdrawals', href: '/withdrawals', icon: Wallet, permission: 'payments:read' },
  { label: 'Deposits', href: '/deposits', icon: Banknote, permission: 'payments:read' },
  { label: 'Security & Audit', href: '/security', icon: ShieldAlert, permission: 'security:read' },
  { label: 'Bot Management', href: '/bot-management', icon: Bot, permission: 'settings:read' },
  { label: 'Notifications', href: '/notifications', icon: Bell, permission: 'notifications:read' },
  { label: 'Ads', href: '/ads', icon: Megaphone, permission: 'ads:read' },
  { label: 'Settings', href: '/settings', icon: Settings2, permission: 'settings:read' },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, can, logout } = useAuth();
  const { connected, realtimeAvailable } = useAdminLive();
  const [search, setSearch] = useState('');
  const [signingOut, setSigningOut] = useState(false);
  const currentPage = navItems.find((item) => item.href === pathname)?.label || 'Dashboard';

  const refreshPage = () => window.dispatchEvent(new Event('admin:refresh'));
  const searchPlayers = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    router.push(`/players?search=${encodeURIComponent(search.trim())}`);
  };
  const signOut = async () => {
    setSigningOut(true);
    await logout();
    router.replace('/login');
  };

  return (
    <div className="admin-frame">
      <aside className="sidebar">
        <div className="brand-lockup">
          <div className="brand-mark">B</div>
          <div><strong>GOOD BINGO</strong><small>CONTROL CENTER</small></div>
        </div>
        <div className="sidebar-label">OPERATIONS</div>
        <nav className="side-nav" aria-label="Admin navigation">
          {navItems.filter((item) =>
            (!item.permission || can(item.permission)) &&
            (!item.superAdminOnly || user?.role === 'SUPER_ADMIN'),
          ).map(({ label, href, icon: Icon }) => (
            <button
              key={href}
              type="button"
              onClick={() => router.push(href)}
              className={`nav-link ${pathname === href ? 'active' : ''}`}
            >
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-support"><Activity size={17} /><span>Connected to backend</span></div>
          <button type="button" className="nav-link logout-link" disabled={signingOut} onClick={() => void signOut()}>
            <LogOut size={18} /><span>{signingOut ? 'Signing out…' : 'Logout'}</span>
          </button>
        </div>
      </aside>

      <div className="main-frame">
        <header className="topbar">
          <div className="breadcrumb"><span>GOOD BINGO</span><i>/</i><strong>{currentPage}</strong></div>
          <div className="topbar-actions">
            <form className="global-search" onSubmit={searchPlayers}>
              <Search size={16} />
              <input aria-label="Search players" placeholder="Search players…" value={search} onChange={(event) => setSearch(event.target.value)} />
            </form>
            <button type="button" className="icon-button" aria-label="Refresh current page" onClick={refreshPage}><RefreshCw size={17} /></button>
            <div className="connection-indicator">
              <span className={`status-dot ${connected ? 'green' : 'amber'}`} />
              <span>{realtimeAvailable ? connected ? 'Live' : 'Reconnecting' : 'Snapshot'}</span>
            </div>
            <div className="account-chip">
              <div className="avatar">{user?.username.slice(0, 1).toUpperCase()}</div>
              <div><strong>{user?.username}</strong><small>{user?.role === 'SUPER_ADMIN' ? 'Super Admin' : 'Admin'}</small></div>
            </div>
          </div>
        </header>
        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
