import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import EditProfileModal from './common/EditProfileModal';
import HeaderProfileDropdown from './common/HeaderProfileDropdown';
import './Dashboard.css';

const getGreetingText = (hour, t) => {
  if (hour >= 5 && hour < 12) return t('dashboard.greetingMorning', 'Good Morning');
  if (hour >= 12 && hour < 17) return t('dashboard.greetingAfternoon', 'Good Afternoon');
  if (hour >= 17 && hour < 21) return t('dashboard.greetingEvening', 'Good Evening');
  return t('dashboard.greetingNight', 'Good Night');
};

const DashboardLayout = ({ title, subtitle, navItems = [], children, headerActions = null }) => {
  const { user, logout, getDashboardPath } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  // Dynamic Time Greeting
  const [currentHour, setCurrentHour] = useState(new Date().getHours());
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentHour(new Date().getHours());
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  const headerRef = useRef(null);

  // Click Outside & Escape Key Handler for Popovers
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setProfileOpen(false);
        setNotificationsOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setProfileOpen(false);
        setNotificationsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const triggerToastNotice = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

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

  const getTranslatedNavItemLabel = (item) => {
    if (item.key) {
      return t(item.key, item.label);
    }

    const keyMap = {
      'Dashboard': 'dashboard.navDashboard',
      'Overview': 'dashboard.navDashboard',
      'My Livestock': 'dashboard.navMyLivestock',
      'My Farm & Herd': 'dashboard.navFarmHerd',
      'Report Health Issue': 'dashboard.navReportIssue',
      'Mortality Report': 'dashboard.navMortality',
      'Health Records': 'dashboard.navHealthRecords',
      'Vaccination': 'dashboard.navVaccination',
      'Veterinary Assistance': 'dashboard.navVetAssistance',
      'Alerts & Advisories': 'dashboard.navAlerts',
      'Assigned Cases': 'dashboard.navAssignedCases',
      'Field Visits': 'dashboard.navFieldVisits',
      'Health Assessment': 'dashboard.navHealthAssessment',
      'Sample Collection': 'dashboard.navSampleCollection',
      'Vaccination Activities': 'dashboard.navVaccinationActivities',
      'Mortality Reports': 'dashboard.navMortalityReports',
      'Follow-ups': 'dashboard.navFollowups',
      'Health Cases': 'dashboard.navHealthCases',
      'Animal / Herd Health': 'dashboard.navAnimalHerdHealth',
      'Diagnosis & Treatment': 'dashboard.navDiagnosisTreatment',
      'Laboratory & Samples': 'dashboard.navLabSamples',
      'Disease Surveillance': 'dashboard.navDiseaseSurveillance',
      'Alerts & Risk': 'dashboard.navAlertsRisk',
      'Profile & Settings': 'dashboard.navProfileSettings',
      'Sample Management': 'dashboard.navSampleManagement',
      'Sample Testing': 'dashboard.navSampleTesting',
      'Test Results & Reports': 'dashboard.navResultsReports',
      'Sample Tracking': 'dashboard.navSampleTracking',
      'Alerts & Notifications': 'dashboard.navAlertsNotifications',
      'District Overview': 'dashboard.navDistrictOverview',
      'Vaccination Programs': 'dashboard.navVaccinationPrograms',
      'Treatment Statistics': 'dashboard.navTreatmentStatistics',
      'Government Reports': 'dashboard.navGovReports',
      'Surveillance Reports': 'dashboard.navGovReports',
      'User Management': 'dashboard.navUserManagement',
      'Role Management': 'dashboard.navRoleManagement',
      'System Monitoring': 'dashboard.navSystemMonitoring',
      'Audit Logs': 'dashboard.navAuditLogs',
      'System Settings': 'dashboard.navSystemSettings',
    };

    const key = keyMap[item.label];
    return key ? t(key, item.label) : item.label;
  };

  const roleName = user?.role || 'User';
  const roleIcon =
    roleName.includes('Vet') ? '🩺' :
    roleName.includes('Para') ? '🚙' :
    roleName.includes('Lab') ? '🧪' :
    roleName.includes('Gov') || roleName.includes('Authority') ? '🏛️' : '👥';

  const greetingPrefix = getGreetingText(currentHour, t);
  const userName = user?.fullName || user?.name || 'Tejas Chandre';

  return (
    <div className={`farmer-dashboard-layout jr-role-${String(user?.role || 'guest').toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}>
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
        />
      )}

      {/* LEFT SIDEBAR */}
      <aside className={`farmer-sidebar ${mobileOpen ? 'mobile-expanded' : ''}`}>
        <div className="farmer-sidebar-header">
          <div onClick={handleLogoClick} className="farmer-brand-link" style={{ cursor: 'pointer' }}>
            <img src="/logo.png" alt="JeevRaksha Logo" className="farmer-logo-img" />
            <span className="farmer-brand-name">JeevRaksha</span>
          </div>
        </div>

        <div className="farmer-user-info-card">
          <div className="farmer-avatar-icon">{roleIcon}</div>
          <div className="farmer-user-text">
            <span className="farmer-user-name">
              {userName}
            </span>
            <span className="farmer-role-tag">
              {roleName}
            </span>
          </div>
        </div>

        <nav className="farmer-nav-list">
          {navItems.map((item, idx) => {
            const isActive = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path) && item.path.length > 5);
            return (
              <Link
                key={idx}
                to={item.path}
                className={`farmer-nav-item ${isActive ? 'active' : ''}`}
                onClick={() => setMobileOpen(false)}
              >
                <span className="farmer-nav-icon">{item.icon}</span>
                <span className="farmer-nav-label">{getTranslatedNavItemLabel(item)}</span>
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

      {/* MAIN CONTENT WRAPPER */}
      <main className="farmer-main-content">
        {/* FIXED / STICKY HEADER CARD */}
        <header
          ref={headerRef}
          className="farmer-top-header flex-between"
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 100,
            background: '#FFFFFF',
            borderBottom: '1px solid #DDE7E3',
            padding: '16px 24px',
            marginBottom: '24px',
            boxShadow: '0 4px 14px rgba(15, 23, 42, 0.04)',
            borderRadius: '0 0 16px 16px',
          }}
        >
          {/* LEFT: DYNAMIC TIME GREETING + TITLE */}
          <div>
            <h1 className="farmer-header-title" style={{ fontSize: '1.55rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
              {greetingPrefix}, {userName}!
            </h1>
            <p className="farmer-header-sub" style={{ margin: '4px 0 0 0', color: '#64748B', fontSize: '0.88rem' }}>
              {subtitle || title}
            </p>
          </div>

          {/* RIGHT: HEADER ACTIONS / NOTIFICATIONS / PROFILE */}
          <div className="farmer-header-right flex-align" style={{ gap: '12px' }}>
            {headerActions ? (
              headerActions
            ) : (
              <>
                <div className="farm-location-badge" style={{ background: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                  <span className="location-icon">📍</span>
                  <span className="location-text">
                    {user?.assignedArea || user?.district || 'System Sector'} • {userName}
                  </span>
                </div>

                <div className="landing-language" style={{ border: '1px solid #DDE7E3', padding: '4px 8px', borderRadius: '10px', background: '#FFFFFF' }}>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    aria-label="Select language"
                    style={{ fontSize: '0.82rem', fontWeight: '700', color: '#0F172A', border: 'none', outline: 'none', background: 'transparent', cursor: 'pointer' }}
                  >
                    <option value="en">EN</option>
                    <option value="hi">हिंदी</option>
                    <option value="mr">मराठी</option>
                  </select>
                </div>

                {/* NOTIFICATIONS BUTTON */}
                <div style={{ position: 'relative' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      setNotificationsOpen((prev) => !prev);
                    }}
                    aria-label="Notifications"
                    aria-expanded={notificationsOpen}
                    style={{
                      background: notificationsOpen ? '#ECFDF5' : '#FFFFFF',
                      border: notificationsOpen ? '1px solid #059669' : '1px solid #CBD5E1',
                      width: '40px',
                      height: '40px',
                      borderRadius: '10px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1.1rem',
                      cursor: 'pointer',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                    }}
                  >
                    🔔
                  </button>

                  {notificationsOpen && (
                    <div
                      style={{
                        position: 'absolute',
                        right: 0,
                        top: '48px',
                        width: '300px',
                        background: '#FFFFFF',
                        border: '1px solid #E2E8F0',
                        borderRadius: '14px',
                        boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)',
                        zIndex: 999,
                        padding: '16px',
                      }}
                    >
                      <h4 style={{ margin: '0 0 10px 0', fontSize: '0.9rem', fontWeight: 700, color: '#0F172A' }}>
                        System Notifications
                      </h4>
                      <p style={{ margin: 0, fontSize: '0.8rem', color: '#64748B' }}>
                        You are all caught up with recent updates.
                      </p>
                    </div>
                  )}
                </div>

                {/* PROFILE BUTTON & DROPDOWN */}
                <HeaderProfileDropdown customOnNotice={triggerToastNotice} />
              </>
            )}
          </div>
        </header>

        {/* TOAST NOTIFICATION BANNER */}
        {toastMessage && (
          <div
            style={{
              background: '#DCFCE7',
              color: '#15803D',
              border: '1px solid #86EFAC',
              padding: '10px 16px',
              borderRadius: '12px',
              fontWeight: 700,
              fontSize: '0.88rem',
              marginBottom: '20px',
            }}
          >
            {toastMessage}
          </div>
        )}

        {/* PAGE CONTENT */}
        {children}
      </main>

      {/* EDIT PROFILE MODAL */}
      <EditProfileModal
        isOpen={editProfileOpen}
        onClose={() => setEditProfileOpen(false)}
        onSuccessNotice={triggerToastNotice}
      />
    </div>
  );
};

export default DashboardLayout;