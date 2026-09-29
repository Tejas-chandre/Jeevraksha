import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { hydrateVetData } from '../../services/vetDataService';
import { useLanguage } from '../../context/LanguageContext';
import PersistentProfilePhoto from '../profile/PersistentProfilePhoto';

export const VET_NAV_ITEMS = [
  { label: 'Dashboard', path: '/veterinarian/dashboard', icon: '📊', key: 'dashboard.navDashboard' },
  { label: 'Health Cases', path: '/veterinarian/health-cases', icon: '🩺', key: 'dashboard.navHealthCases' },
  { label: 'Animal / Herd Health', path: '/veterinarian/animal-herd-health', icon: '🐄', key: 'dashboard.navAnimalHerdHealth' },
  { label: 'Diagnosis & Prescriptions', path: '/veterinarian/diagnosis-treatment', icon: '📋', key: 'dashboard.navDiagnosisTreatment' },
  { label: 'AMU Assessment', path: '/veterinarian/amu', icon: '💊', key: 'dashboard.navAmuAssessment' },
  { label: 'Lab Samples', path: '/veterinarian/laboratory-samples', icon: '🧪', key: 'dashboard.navLabSamples' },
  { label: 'Vaccination', path: '/veterinarian/vaccination', icon: '💉', key: 'dashboard.navVaccination' },
  { label: 'Mortality Report', path: '/veterinarian/mortality', icon: '🕊️', key: 'dashboard.navMortality' },
  { label: 'Disease Surveillance', path: '/veterinarian/disease-surveillance', icon: '🛰️', key: 'dashboard.navDiseaseSurveillance' },
  { label: 'Follow-ups', path: '/veterinarian/follow-ups', icon: '🔄', key: 'dashboard.navFollowups' },
];

const VeterinarianSidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, getDashboardPath } = useAuth();
  const { t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Every veterinarian page uses this sidebar. Refresh the authorized
  // veterinarian dataset whenever the route changes so pages never
  // depend only on stale in-memory cache data.
  useEffect(() => {
    if (!user?.id) return undefined;
    let cancelled = false;
    hydrateVetData(user.id).catch((error) => {
      if (!cancelled) console.error('[JeevRaksha] Veterinarian refresh failed:', error);
    });
    return () => { cancelled = true; };
  }, [user?.id, location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleLogoClick = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    navigate('/veterinarian/dashboard');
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
          <button type="button" className="farmer-avatar-icon jr-profile-icon-button" onClick={() => navigate('/veterinarian/profile')} aria-label="Open profile and settings"><PersistentProfilePhoto name={user?.fullName || user?.name || 'Veterinarian'} editable={false} size={38} /></button>
          <div className="farmer-user-text">
            <span className="farmer-user-name">{user?.fullName || user?.name || 'Veterinary Officer'}</span>
            <span className="farmer-role-tag">
              Veterinarian
            </span>
          </div>
        </div>

        <nav className="farmer-nav-list">
          {VET_NAV_ITEMS.map((item) => {
            const isActive = location.pathname === item.path || (item.path !== '/veterinarian/dashboard' && location.pathname.startsWith(item.path));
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

export default VeterinarianSidebar;
