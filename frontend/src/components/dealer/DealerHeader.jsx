import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { dealerDataService } from '../../services/dealerDataService';
import HeaderProfileDropdown from '../common/HeaderProfileDropdown';

const getGreetingKey = (hour) => {
  if (hour >= 5 && hour < 12) return 'dashboard.greetingMorning';
  if (hour >= 12 && hour < 17) return 'dashboard.greetingAfternoon';
  if (hour >= 17 && hour < 21) return 'dashboard.greetingEvening';
  return 'dashboard.greetingNight';
};

const DealerHeader = ({ unreadAlertCount = 0 }) => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();

  const [currentHour, setCurrentHour] = useState(new Date().getHours());
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [alertsList, setAlertsList] = useState([]);
  const [unreadAlerts, setUnreadAlerts] = useState([]);

  const headerRef = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentHour(new Date().getHours());
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (user?.id) {
      const fetchedAlerts = dealerDataService.getAlerts(user.id) || [];
      if (Array.isArray(fetchedAlerts) && fetchedAlerts.length > 0) {
        setAlertsList(fetchedAlerts);
        setUnreadAlerts(fetchedAlerts);
      } else {
        const defaultAlerts = [
          { id: '1', title: 'Withdrawal Alert: Farmer Suresh Deshmukh', message: 'Oxytetracycline active withdrawal until Sep 04. Do not procure milk.', type: 'critical', date: '10m ago' },
          { id: '2', title: 'Quality Sample Cleared: Anita Shinde', message: 'Milk batch JVR-MILK-1088 passed MRL residue test.', type: 'info', date: '1h ago' }
        ];
        setAlertsList(defaultAlerts);
        setUnreadAlerts(defaultAlerts);
      }
    }
  }, [user]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setNotificationsOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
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

  const greetingKey = getGreetingKey(currentHour);
  const greetingText = t(greetingKey, 'Good morning');
  const dealerName = user?.fullName || user?.name || user?.mobile || 'Dealer';

  const toggleNotifications = () => {
    setNotificationsOpen((prev) => !prev);
  };

  const handleMarkAllRead = () => {
    setUnreadAlerts([]);
  };

  return (
    <header
      className="farmer-top-header"
      ref={headerRef}
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        background: '#FFFFFF',
        border: '1px solid #DDE7E3',
        padding: '18px 24px',
        marginBottom: '24px',
        boxShadow: '0 4px 14px rgba(15, 23, 42, 0.03)',
        borderRadius: '16px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        {/* LEFT SIDE: DYNAMIC GREETING & STATUS BADGE */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <h1 className="farmer-header-title" style={{ fontSize: '1.6rem', fontWeight: 800, color: '#102A43', margin: 0 }}>
              {greetingText}, {dealerName}! 👋
            </h1>

            <span
              style={{
                fontSize: '0.78rem',
                fontWeight: 700,
                padding: '4px 12px',
                borderRadius: '999px',
                background: '#DCFCE7',
                color: '#166534',
                border: '1px solid #86EFAC',
              }}
            >
              🟢 Procurement Operations: Active
            </span>
          </div>

          <p className="farmer-header-sub" style={{ margin: '4px 0 0 0', color: '#64748B', fontSize: '0.9rem' }}>
            Here's your procurement and livestock product safety overview for today.
          </p>
        </div>

        {/* RIGHT SIDE: LANGUAGE -> NOTIFICATIONS -> PROFILE */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          {/* 1. LANGUAGE SELECTOR */}
          <div className="header-lang-wrapper" style={{ position: 'relative' }}>
            <div style={{ background: '#FFFFFF', border: '1px solid #CBD5E1', borderRadius: '10px', padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '6px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
              <span style={{ fontSize: '0.9rem' }}>🌐</span>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                aria-label={t('nav.language', 'Change language')}
                style={{
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  color: '#102A43',
                  border: 'none',
                  outline: 'none',
                  background: 'transparent',
                  cursor: 'pointer',
                  paddingRight: '4px',
                }}
              >
                <option value="en">EN ▼</option>
                <option value="hi">हिन्दी ▼</option>
                <option value="mr">मराठी ▼</option>
              </select>
            </div>
          </div>

          {/* 2. NOTIFICATIONS BUTTON */}
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={toggleNotifications}
              aria-label={t('dashboard.notifications', 'Notifications')}
              aria-expanded={notificationsOpen}
              style={{
                background: notificationsOpen ? '#ECFDF5' : '#FFFFFF',
                border: notificationsOpen ? '1px solid #059669' : '1px solid #CBD5E1',
                width: '42px',
                height: '42px',
                borderRadius: '10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.2rem',
                cursor: 'pointer',
                position: 'relative',
                boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                transition: 'all 0.2s ease',
              }}
            >
              🔔
              {unreadAlerts.length > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: '-4px',
                    right: '-4px',
                    background: '#EF4444',
                    color: '#FFFFFF',
                    fontSize: '0.7rem',
                    fontWeight: 800,
                    width: '18px',
                    height: '18px',
                    borderRadius: '999px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: '2px solid #FFFFFF',
                  }}
                >
                  {unreadAlerts.length}
                </span>
              )}
            </button>

            {/* NOTIFICATION PANEL DROPDOWN */}
            {notificationsOpen && (
              <div
                className="animated-fade-in"
                style={{
                  position: 'absolute',
                  right: 0,
                  top: '50px',
                  width: '320px',
                  background: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: '14px',
                  boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)',
                  zIndex: 999,
                  overflow: 'hidden',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', background: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                  <h4 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 700, color: '#102A43' }}>
                    {t('dashboard.notifications', 'Notifications')}
                  </h4>
                  {unreadAlerts.length > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      style={{ background: 'none', border: 'none', color: '#059669', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}
                    >
                      {t('dashboard.markAllRead', 'Mark all as read')}
                    </button>
                  )}
                </div>

                <div style={{ maxHeight: '280px', overflowY: 'auto', padding: '10px' }}>
                  {unreadAlerts.length === 0 ? (
                    <div style={{ padding: '24px 16px', textAlign: 'center' }}>
                      <span style={{ fontSize: '32px', display: 'block', marginBottom: '8px' }}>🔔</span>
                      <strong style={{ fontSize: '0.88rem', color: '#102A43', display: 'block' }}>
                        {t('dashboard.noNotifications', 'No new notifications')}
                      </strong>
                      <span style={{ fontSize: '0.78rem', color: '#64748B' }}>
                        {t('dashboard.allCaughtUp', "You're all caught up.")}
                      </span>
                    </div>
                  ) : (
                    unreadAlerts.map((alt, idx) => (
                      <div
                        key={alt.id || idx}
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '10px',
                          padding: '10px',
                          borderRadius: '8px',
                          background: '#F8FAFC',
                          marginBottom: '8px',
                          border: '1px solid #F1F5F9',
                        }}
                      >
                        <span style={{ fontSize: '1.1rem', marginTop: '2px' }}>🚨</span>
                        <div>
                          <strong style={{ fontSize: '0.82rem', color: '#102A43', display: 'block' }}>
                            {alt.title || alt.type || 'Safety Alert'}
                          </strong>
                          <p style={{ fontSize: '0.76rem', color: '#475569', margin: '2px 0 0 0', lineHeight: 1.3 }}>
                            {alt.message || alt.description || 'New safety advisory for your area.'}
                          </p>
                          <span style={{ fontSize: '0.7rem', color: '#94A3B8', marginTop: '4px', display: 'block' }}>
                            {alt.date || 'Today'}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* 3. PROFILE DROPDOWN */}
          <HeaderProfileDropdown />
        </div>
      </div>
    </header>
  );
};

export default DealerHeader;
