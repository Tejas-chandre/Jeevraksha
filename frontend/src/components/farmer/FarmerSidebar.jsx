import React, { useState } from 'react';
import { BarChart3, Beef, Siren, ClipboardList, ScrollText, Pill, Milk, Syringe, Stethoscope, LogOut } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import PersistentProfilePhoto from '../profile/PersistentProfilePhoto';
import '../../styles/roles/FarmerAccessible.css';

const menuItems = [
  { label: 'Dashboard', path: '/farmer/dashboard', icon: BarChart3, key: 'dashboard.navDashboard' },
  { label: 'My Livestock', path: '/farmer/livestock', icon: Beef, key: 'dashboard.navMyLivestock' },
  { label: 'Report Health Issue', path: '/farmer/report-health-issue', icon: Siren, key: 'dashboard.navReportIssue' },
  { label: 'Mortality Report', path: '/farmer/mortality-report', icon: ClipboardList, key: 'dashboard.navMortality' },
  { label: 'Health Records', path: '/farmer/health-records', icon: ScrollText, key: 'dashboard.navHealthRecords' },
  { label: 'AMU Assessment', path: '/farmer/amu', icon: Pill, key: 'dashboard.navAmu' },
  { label: 'MRL / Milk Safety', path: '/farmer/mrl', icon: Milk, key: 'dashboard.navMrl' },
  { label: 'Vaccination', path: '/farmer/vaccination', icon: Syringe, key: 'dashboard.navVaccination' },
  { label: 'Veterinary Assistance', path: '/farmer/veterinary-assistance', icon: Stethoscope, key: 'dashboard.navVetAssistance' },
];

const FarmerSidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, getDashboardPath } = useAuth();
  const { t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleLogoClick = (e) => {
    e.preventDefault();
    if (user) {
      navigate(getDashboardPath(user.role));
    } else {
      navigate('/login');
    }
  };

  return (
    <>
      {/* Mobile Hamburger Header Bar */}
      <div className="farmer-mobile-topbar">
        <button
          className="farmer-hamburger-btn"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle Sidebar Menu"
        >
          ☰
        </button>
        <div className="farmer-mobile-brand" onClick={handleLogoClick} style={{ cursor: 'pointer' }}>
          <img src="/logo.png" alt="JeevRaksha" className="farmer-logo-img" />
          <span className="farmer-brand-name">JeevRaksha</span>
        </div>
      </div>

      {/* Backdrop overlay for mobile drawer */}
      {mobileOpen && (
        <div
          className="farmer-sidebar-backdrop"
          onClick={() => setMobileOpen(false)}
        ></div>
      )}

      {/* Main Left Sidebar */}
      <aside className={`farmer-sidebar ${mobileOpen ? 'mobile-expanded' : ''}`}>
        <div className="farmer-sidebar-header">
          <div onClick={handleLogoClick} className="farmer-brand-link" style={{ cursor: 'pointer' }}>
            <img src="/logo.png" alt="JeevRaksha Logo" className="farmer-logo-img" />
            <span className="farmer-brand-name">JeevRaksha</span>
          </div>
        </div>

        <div className="farmer-user-info-card">
          <button type="button" className="farmer-avatar-icon jr-profile-icon-button" onClick={() => navigate('/farmer/profile')} aria-label="Open profile and settings"><PersistentProfilePhoto name={user?.fullName || user?.name || 'Farmer'} editable={false} size={38} /></button>
          <div className="farmer-user-text">
            <span className="farmer-user-name">{user?.fullName || user?.name || user?.mobile || 'Farmer'}</span>
            <span className="farmer-role-tag">Farmer</span>
          </div>
        </div>

        <nav className="farmer-nav-list">
          {menuItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`farmer-nav-item ${isActive ? 'active' : ''}`}
                onClick={() => setMobileOpen(false)}
              >
                <span className="farmer-nav-icon"><item.icon size={19} strokeWidth={2.15} /></span>
                <span className="farmer-nav-label">{t(item.key, item.label)}</span>
              </Link>
            );
          })}
        </nav>

        <div className="farmer-sidebar-footer">
          <button className="farmer-logout-button" onClick={handleLogout}>
            <LogOut size={18} strokeWidth={2.1} /> {t('dashboard.logout', 'Logout')}
          </button>
        </div>
      </aside>
    </>
  );
};

export default FarmerSidebar;
