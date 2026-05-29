import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const NAV = [
  { to: '/', label: 'Dashboard', icon: '⬡', exact: true },
  { to: '/tasks', label: 'Tasks', icon: '◈' },
  { to: '/projects', label: 'Projects', icon: '◫' },
  { to: '/analytics', label: 'Analytics', icon: '◎', roles: ['ADMIN', 'MANAGER'] },
  { to: '/users', label: 'Users', icon: '◉', roles: ['ADMIN'] },
];

const ROLE_COLORS = { ADMIN: '#6366f1', MANAGER: '#f59e0b', MEMBER: '#22c55e' };

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out');
    navigate('/login');
  };

  const visibleNav = NAV.filter(n => !n.roles || n.roles.includes(user?.role));

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <style>{`
        .sidebar {
          width: ${collapsed ? '64px' : '220px'};
          background: var(--bg-surface);
          border-right: 1px solid var(--border);
          display: flex; flex-direction: column;
          transition: width 0.2s ease;
          flex-shrink: 0;
          position: sticky; top: 0; height: 100vh; overflow: hidden;
        }
        .sidebar-logo {
          padding: ${collapsed ? '20px 0' : '20px 20px'};
          display: flex; align-items: center; gap: 10px;
          border-bottom: 1px solid var(--border);
          justify-content: ${collapsed ? 'center' : 'flex-start'};
          min-height: 64px;
        }
        .logo-icon {
          width: 32px; height: 32px; background: var(--accent);
          border-radius: 8px; display: flex; align-items: center;
          justify-content: center; font-size: 16px; flex-shrink: 0;
          font-weight: 700; color: white;
        }
        .logo-text { font-weight: 700; font-size: 16px; white-space: nowrap; overflow: hidden; }
        .sidebar-nav { flex: 1; padding: 12px 8px; display: flex; flex-direction: column; gap: 2px; }
        .nav-link {
          display: flex; align-items: center; gap: 10px;
          padding: 9px 12px; border-radius: var(--radius-sm);
          color: var(--text-secondary); font-size: 14px; font-weight: 500;
          transition: all 0.15s; white-space: nowrap; overflow: hidden;
          justify-content: ${collapsed ? 'center' : 'flex-start'};
        }
        .nav-link:hover { background: var(--bg-elevated); color: var(--text-primary); }
        .nav-link.active { background: var(--accent-dim); color: var(--accent-hover); }
        .nav-icon { font-size: 18px; flex-shrink: 0; }
        .sidebar-footer {
          padding: 12px 8px; border-top: 1px solid var(--border);
        }
        .user-card {
          display: flex; align-items: center; gap: 10px;
          padding: 8px 12px; border-radius: var(--radius-sm);
          justify-content: ${collapsed ? 'center' : 'flex-start'};
        }
        .avatar {
          width: 32px; height: 32px; border-radius: 50%; flex-shrink: 0;
          display: flex; align-items: center; justify-content: center;
          font-weight: 700; font-size: 13px; color: white;
        }
        .user-info { overflow: hidden; }
        .user-name { font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .user-role { font-size: 11px; font-weight: 500; }
        .collapse-btn {
          width: 100%; padding: 8px; background: none; border: none;
          color: var(--text-muted); font-size: 16px; border-radius: var(--radius-sm);
          transition: all 0.15s; margin-top: 4px;
        }
        .collapse-btn:hover { background: var(--bg-elevated); color: var(--text-secondary); }
        .logout-btn {
          width: 100%; padding: 8px 12px; background: none; border: none;
          color: var(--text-secondary); font-size: 13px; border-radius: var(--radius-sm);
          display: flex; align-items: center; gap: 8px;
          transition: all 0.15s; margin-top: 4px;
          justify-content: ${collapsed ? 'center' : 'flex-start'};
        }
        .logout-btn:hover { background: rgba(239,68,68,0.1); color: var(--danger); }
        .main-content { flex: 1; min-height: 100vh; overflow-x: hidden; }
        .top-bar {
          height: 64px; background: var(--bg-surface); border-bottom: 1px solid var(--border);
          display: flex; align-items: center; padding: 0 24px;
          position: sticky; top: 0; z-index: 10;
        }
        .top-bar-title { font-size: 16px; font-weight: 600; }
        .page-content { padding: 24px; }
      `}</style>

      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="logo-icon">T</div>
          {!collapsed && <span className="logo-text">TaskFlow</span>}
        </div>

        <nav className="sidebar-nav">
          {visibleNav.map(({ to, label, icon, exact }) => (
            <NavLink
              key={to}
              to={to}
              end={exact}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              title={collapsed ? label : undefined}
            >
              <span className="nav-icon">{icon}</span>
              {!collapsed && label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-card">
            <div className="avatar" style={{ background: ROLE_COLORS[user?.role] }}>
              {user?.name?.[0]?.toUpperCase()}
            </div>
            {!collapsed && (
              <div className="user-info">
                <div className="user-name">{user?.name}</div>
                <div className="user-role" style={{ color: ROLE_COLORS[user?.role] }}>{user?.role}</div>
              </div>
            )}
          </div>
          <button className="logout-btn" onClick={handleLogout} title={collapsed ? 'Sign out' : undefined}>
            <span>↩</span>
            {!collapsed && 'Sign out'}
          </button>
          <button className="collapse-btn" onClick={() => setCollapsed(c => !c)}>
            {collapsed ? '→' : '←'}
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="main-content">
        <div className="page-content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
