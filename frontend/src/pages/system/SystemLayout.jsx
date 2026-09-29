import React, { useEffect, useRef, useState } from 'react';
import { Bell, ChevronDown, CircleUserRound, LayoutDashboard, UsersRound, KeyRound, Activity, ClipboardList, Settings, LogOut, ShieldCheck } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import HeaderProfileDropdown from '../../components/common/HeaderProfileDropdown';
import './System.css';

const navItems = [
  ['dashboard', 'System Dashboard', LayoutDashboard, '/system/dashboard'],
  ['users', 'User Management', UsersRound, '/system/users'],
  ['roles', 'Roles & Permissions', KeyRound, '/system/roles'],
  ['monitoring', 'System Monitoring', Activity, '/system/monitoring'],
  ['audit', 'Audit Logs', ClipboardList, '/system/audit'],
  ['settings', 'System Settings', Settings, '/system/settings'],
];

const getUserName = (user) => user?.fullName || user?.name || user?.email || 'System Administrator';
const getUserRole = () => 'System Administrator';

export default function SystemLayout({ title, subtitle, eyebrow = 'SYSTEM ADMINISTRATION', children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);
  const userName = getUserName(user);
  const active = navItems.find(([, , , path]) => location.pathname === path)?.[0];

  useEffect(() => {
    const onClick = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    const onKey = (e) => { if (e.key === 'Escape') setProfileOpen(false); };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onClick); document.removeEventListener('keydown', onKey); };
  }, []);

  const openProfile = () => {
    setProfileOpen(false);
    navigate('/system/profile');
  };

  const handleLogout = async () => {
    setProfileOpen(false);
    await logout();
    navigate('/login');
  };

  return (
    <div className="sys-shell">
      <aside className="sys-sidebar">
        <button className="sys-brand" type="button" onClick={() => navigate('/system/dashboard')}>
          <img src="/logo.png" alt="JeevRaksha" />
          <span>Jeev<span>Raksha</span></span>
        </button>

        <nav className="sys-nav" aria-label="System administration navigation">
          {navItems.map(([id, label, Icon, path]) => (
            <button key={id} type="button" className={`sys-nav-item ${active === id ? 'active' : ''}`} onClick={() => navigate(path)}>
              <Icon size={18} strokeWidth={2} /><span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="sys-sidebar-footer">
          <div className="sys-access-note"><ShieldCheck size={16} /><span>Administrative access<br /><small>Actions are subject to audit.</small></span></div>
          <button className="sys-logout" type="button" onClick={handleLogout}><LogOut size={17} /><span>Logout</span></button>
        </div>
      </aside>

      <main className="sys-main">
        <header className="sys-header">
          <div className="sys-header-copy">
            <div className="sys-eyebrow"><span />{eyebrow}</div>
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <div className="sys-header-actions">
            <button type="button" className="sys-icon-btn" aria-label="Notifications"><Bell size={19} /></button>
            <HeaderProfileDropdown />
          </div>
        </header>
        <section className="sys-content">{children}</section>
      </main>
    </div>
  );
}
