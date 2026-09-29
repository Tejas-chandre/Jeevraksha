import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import '../../styles/roles/FarmerAccessible.css';

export const DEALER_NAV_ITEMS = [
  { label: 'Dashboard', path: '/dealer/dashboard', icon: '▦', key: 'dealer.navDashboard' },
  { label: 'Farmers', path: '/dealer/farmers', icon: '👥', key: 'dealer.navFarmers' },
  { label: 'Reports', path: '/dealer/reports', icon: '📊', key: 'dealer.navReports' },
  { label: 'Alerts', path: '/dealer/alerts', icon: '⚠️', key: 'dealer.navAlerts' },
];

const DealerSidebar = () => {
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
    if (e && e.preventDefault) e.preventDefault();
    if (user) {
      navigate(getDashboardPath(user.role));
    } else {
      navigate('/login');
    }
  };

  const dealerName = user?.fullName || user?.name || user?.mobile || 'Dealer';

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
          <button type="button" className="farmer-avatar-icon jr-profile-icon-button" onClick={() => navigate('/dealer/profile')} aria-label="Open profile and settings">🏬</button>
          <div className="farmer-user-text">
            <span className="farmer-user-name">{dealerName}</span>
            <span className="farmer-role-tag" style={{ background: '#E0F2FE', color: '#0369A1' }}>DEALER</span>
          </div>
        </div>

        <nav className="farmer-nav-list">
          {DEALER_NAV_ITEMS.map((item) => {
            const isActive = location.pathname === item.path;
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
            <span>🚪</span> {t('dealer.navLogout', t('dashboard.logout', 'Logout'))}
          </button>
        </div>
      </aside>
    </>
  );
};

export default DealerSidebar;
