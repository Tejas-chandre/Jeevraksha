import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import PersistentProfilePhoto from '../profile/PersistentProfilePhoto';

export const PARAVET_NAV_ITEMS = [
  { label: 'Dashboard', path: '/paraveterinary/dashboard', icon: '📊', key: 'dashboard.navDashboard' },
  { label: 'Assigned Cases', path: '/paraveterinary/cases', icon: '📋', key: 'dashboard.navAssignedCases' },
  { label: 'Field Visits', path: '/paraveterinary/visits', icon: '🚙', key: 'dashboard.navFieldVisits' },
  { label: 'Health Assessment', path: '/paraveterinary/assessments', icon: '🩺', key: 'dashboard.navHealthAssessment' },
  { label: 'Sample Collection', path: '/paraveterinary/samples', icon: '🧪', key: 'dashboard.navSampleCollection' },
  { label: 'Vaccination Activities', path: '/paraveterinary/vaccinations', icon: '💉', key: 'dashboard.navVaccinationActivities' },
  { label: 'Mortality Reports', path: '/paraveterinary/mortality', icon: '🕊️', key: 'dashboard.navMortalityReports' },
  { label: 'Follow-ups', path: '/paraveterinary/follow-ups', icon: '🔄', key: 'dashboard.navFollowups' },
];

const ParaveterinarySidebar = () => {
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
      {/* Mobile Hamburger Topbar */}
      <div className="farmer-mobile-topbar">
        <button
          className="farmer-hamburger-btn"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle Navigation Menu"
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
          <button type="button" className="farmer-avatar-icon jr-profile-icon-button" onClick={() => navigate('/paraveterinary/profile')} aria-label="Open profile and settings">
            <PersistentProfilePhoto name={user?.fullName || user?.name || 'Para-veterinary Worker'} editable={false} size={38} />
          </button>
          <div className="farmer-user-text">
            <span className="farmer-user-name">{user?.fullName || user?.name || 'Para-veterinary Worker'}</span>
            <span className="farmer-role-tag">PARA-VET</span>
          </div>
        </div>

        <nav className="farmer-nav-list">
          {PARAVET_NAV_ITEMS.map((item) => {
            const isActive = location.pathname === item.path || (item.path !== '/paraveterinary/dashboard' && location.pathname.startsWith(item.path));
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`farmer-nav-item ${isActive ? 'active' : ''}`}
                onClick={() => setMobileOpen(false)}
              >
                <span className="farmer-nav-icon">{item.icon}</span>
                <span className="farmer-nav-label">{t(item.key, item.label)}</span>
              </Link>
            );
          })}
        </nav>

        <div className="farmer-sidebar-footer">
          <button className="farmer-logout-button" onClick={handleLogout}>
            <span>🚪</span> {t('dashboard.logout', 'Logout')}
          </button>
        </div>
      </aside>
    </>
  );
};

export default ParaveterinarySidebar;
