import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { useTheme } from '../hooks/useTheme.js';
import { GlobalSearch } from './GlobalSearch.jsx';
import { NotificationsBell } from './NotificationsBell.jsx';
import { initials } from '../utils/format.js';

const NAV = [
  { to: '/', label: 'Dashboard', icon: '◱' },
  { to: '/invoices', label: 'Invoices', icon: '▤' },
  { to: '/mismatches', label: 'Mismatches', icon: '⚠' },
  { to: '/claims', label: 'Claims', icon: '◈' },
  { to: '/customers', label: 'Customers', icon: '◍' },
  { to: '/data', label: 'Data & Jobs', icon: '⇄' },
  { to: '/settings', label: 'Settings', icon: '⚙' },
  { to: '/audit-log', label: 'Audit Log', icon: '▦' },
];

export function Layout() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">Recon<span>Flow</span></div>
        <nav>
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}>
              <span>{item.icon}</span>{item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <GlobalSearch />
          <div className="topbar-actions">
            <NotificationsBell />
            <button className="icon-btn" onClick={toggle} aria-label="Toggle theme" title="Toggle theme">
              {theme === 'dark' ? '☾' : '☀'}
            </button>
            <div className="user-menu">
              <div className="user-avatar">{initials(user?.name)}</div>
              <span className="user-name">{user?.name}</span>
              <button className="btn btn-sm btn-ghost" onClick={logout}>Log out</button>
            </div>
          </div>
        </header>
        <main>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
