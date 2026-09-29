import React, { useEffect, useRef, useState } from 'react';
import { Bell, BarChart3, Building2, ClipboardList, FlaskConical, HeartPulse, LineChart, Map, Megaphone, ShieldAlert, Syringe, UsersRound, LogOut, UserRound, ChevronDown, UserCircle } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import HeaderProfileDropdown from '../../../components/common/HeaderProfileDropdown';
import './government.css';

const items = [
  ['dashboard','Command Dashboard',BarChart3,'/government/dashboard'],
  ['district','District Intelligence',Building2,'/government/district'],
  ['surveillance','Disease Surveillance',ShieldAlert,'/government/surveillance'],
  ['risk-map','Risk Map & Heat Map',Map,'/government/risk-map'],
  ['vaccinations','Vaccination Programs',Syringe,'/government/vaccinations'],
  ['treatments','Treatment & Outcomes',HeartPulse,'/government/treatments'],
  ['laboratory','Laboratory Intelligence',FlaskConical,'/government/laboratory'],
  ['field-operations','Field Operations',UsersRound,'/government/field-operations'],
  ['mortality','Mortality & Productivity',LineChart,'/government/mortality'],
  ['advisories','Alerts & Advisories',Megaphone,'/government/advisories'],
  ['reports','Reports & Planning',ClipboardList,'/government/reports'],
  ['data-quality','Data Sources & Quality',ShieldAlert,'/government/data-quality'],
];

const getUserName = (user) => user?.fullName || user?.name || 'Government Authority';
const getUserRole = () => 'Veterinary Authority';

export default function GovernmentLayout({ title, subtitle, children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [headerProfileOpen, setHeaderProfileOpen] = useState(false);
  const [sidebarProfileOpen, setSidebarProfileOpen] = useState(false);
  const headerProfileMenuRef = useRef(null);
  const sidebarProfileMenuRef = useRef(null);
  const active = items.find(([, , , path]) => location.pathname === path)?.[0];
  const userName = getUserName(user);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (headerProfileMenuRef.current && !headerProfileMenuRef.current.contains(event.target)) {
        setHeaderProfileOpen(false);
      }
      if (sidebarProfileMenuRef.current && !sidebarProfileMenuRef.current.contains(event.target)) {
        setSidebarProfileOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setHeaderProfileOpen(false);
        setSidebarProfileOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const openProfile = () => {
    setHeaderProfileOpen(false);
    setSidebarProfileOpen(false);
    navigate('/government/profile');
  };

  const handleLogout = async () => {
    setHeaderProfileOpen(false);
    setSidebarProfileOpen(false);
    await logout();
    navigate('/login');
  };

  return (
    <div className="gov-shell">
      <aside className="gov-sidebar">
        <button type="button" className="gov-brand" onClick={() => navigate('/government/dashboard')}>
          <img src="/logo.png" alt="JeevRaksha" className="gov-logo" />
          <span className="gov-brand-name">Jeev<span>Raksha</span></span>
        </button>

        <nav className="gov-nav" aria-label="Government navigation">
          {items.map(([id, label, Icon, path]) => (
            <button
              type="button"
              key={id}
              className={`gov-nav-item ${active === id ? 'active' : ''}`}
              onClick={() => navigate(path)}
            >
              <Icon size={18} strokeWidth={2} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="gov-sidebar-footer">
          <button type="button" className="gov-logout" onClick={handleLogout}>
            <LogOut size={17} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <main className="gov-main">
        <header className="gov-header">
          <div className="gov-header-copy">
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <div className="gov-header-actions">
            <button
              type="button"
              className="gov-icon-btn"
              aria-label="Open alerts and advisories"
              onClick={() => navigate('/government/advisories')}
            >
              <Bell size={19} />
            </button>

            <HeaderProfileDropdown />
          </div>
        </header>

        <section className="gov-content">{children}</section>
      </main>
    </div>
  );
}
