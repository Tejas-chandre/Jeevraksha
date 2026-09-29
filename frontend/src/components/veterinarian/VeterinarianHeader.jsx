import React, { useState, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import HeaderProfileDropdown from '../common/HeaderProfileDropdown';

const VeterinarianHeader = ({ pageTitle, pageSub, customNotice }) => {
  const location = useLocation();
  const { user } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const headerRef = useRef(null);

  // Render DASHBOARD GREETING HEADER ONLY on /veterinarian/dashboard or /veterinarian
  const isDashboard = location.pathname === '/veterinarian/dashboard' || location.pathname === '/veterinarian' || location.pathname === '/veterinarian/';

  // Dynamic greeting based on local time (used ONLY on dashboard)
  const getGreeting = () => {
    const hour = new Date().getHours();
    const rawName = user?.fullName || user?.name || 'Veterinarian';
    const vetName = rawName.startsWith('Dr.') || rawName.startsWith('Dr ') ? rawName : `Dr. ${rawName}`;
    if (hour >= 5 && hour < 12) return `${t('dashboard.greetingMorning', 'Good Morning')}, ${vetName}! 👋`;
    if (hour >= 12 && hour < 17) return `${t('dashboard.greetingAfternoon', 'Good Afternoon')}, ${vetName}! 👋`;
    if (hour >= 17 && hour < 21) return `${t('dashboard.greetingEvening', 'Good Evening')}, ${vetName}! 👋`;
    return `${t('dashboard.greetingNight', 'Good Night')}, ${vetName}! 👋`;
  };

  const triggerToast = (msg) => {
    setToastMessage(msg);
    if (customNotice) customNotice(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  // Close notifications popover on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setNotificationsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Render Header on all Veterinarian pages
  return (
    <>
      <header
        ref={headerRef}
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 900,
          background: '#FFFFFF',
          borderBottom: '1px solid #DDE7E3',
          padding: '16px 24px',
          boxShadow: '0 4px 14px rgba(15, 23, 42, 0.03)',
          borderRadius: '16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px',
          marginBottom: '20px',
        }}
      >
        {/* LEFT AREA: DASHBOARD GREETING HEADER vs CLEAN PAGE HEADING */}
        {isDashboard ? (
          /* 1. DASHBOARD ONLY: Dynamic Greeting, Operations Status Badge & Subtitle */
          <div style={{ flex: '1 1 300px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <h1 style={{ fontSize: '1.45rem', fontWeight: 900, color: '#0F172A', margin: 0, lineHeight: 1.2 }}>
                {getGreeting()}
              </h1>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: '#ECFDF5',
                  border: '1px solid #A7F3D0',
                  borderRadius: '999px',
                  padding: '4px 12px',
                }}
              >
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#059669' }}></span>
                <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#065F46' }}>
                  {t('dashboard.vetStatusActive', 'Veterinary Operations Status: Active')}
                </span>
              </div>
            </div>
            <p style={{ fontSize: '0.84rem', color: '#64748B', margin: '4px 0 0 0', lineHeight: 1.3 }}>
              {pageSub || t('dashboard.headerSub', 'Centralized clinical case review, professional assessment, diagnosis & treatment management.')}
            </p>
          </div>
        ) : (
          /* 2. NON-DASHBOARD PAGES: Clean Page Heading & Subtitle (NO GREETING, NO STATUS BADGE) */
          <div style={{ flex: '1 1 300px' }}>
            <h1 style={{ fontSize: '1.35rem', fontWeight: 900, color: '#0F172A', margin: 0, lineHeight: 1.2 }}>
              {pageTitle || 'Clinical Workspace'}
            </h1>
            {pageSub && (
              <p style={{ fontSize: '0.82rem', color: '#64748B', margin: '3px 0 0 0', lineHeight: 1.3 }}>
                {pageSub}
              </p>
            )}
          </div>
        )}

        {/* RIGHT AREA: GLOBAL CONTROLS ALWAYS ON ONE SINGLE HORIZONTAL LINE */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'nowrap', whiteSpace: 'nowrap', flexShrink: 0 }}>
          {/* 🌐 Language Switcher */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '4px 8px' }}>
            <span style={{ fontSize: '1rem' }}>🌐</span>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              style={{
                background: 'transparent',
                border: 'none',
                fontSize: '0.82rem',
                fontWeight: 700,
                color: '#0F172A',
                cursor: 'pointer',
                outline: 'none',
              }}
            >
              <option value="en">English</option>
              <option value="hi">हिंदी (Hindi)</option>
              <option value="mr">मराठी (Marathi)</option>
            </select>
          </div>

          {/* 🔔 Notifications Button & Popover */}
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={() => setNotificationsOpen(!notificationsOpen)}
              style={{
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: '10px',
                padding: '8px 12px',
                fontSize: '1rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
              }}
              title="Notifications"
            >
              🔔
              <span
                style={{
                  position: 'absolute',
                  top: '4px',
                  right: '4px',
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: '#059669',
                }}
              ></span>
            </button>

            {notificationsOpen && (
              <div
                style={{
                  position: 'absolute',
                  right: 0,
                  top: 'calc(100% + 8px)',
                  width: '320px',
                  background: '#FFFFFF',
                  border: '1px solid #DDE7E3',
                  borderRadius: '14px',
                  padding: '16px',
                  boxShadow: '0 12px 28px rgba(15, 23, 42, 0.12)',
                  zIndex: 1000,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', borderBottom: '1px solid #F1F5F9', paddingBottom: '8px' }}>
                  <h4 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 800, color: '#0F172A' }}>
                    {t('dashboard.clinicalAlerts', 'Clinical Alerts')}
                  </h4>
                  <span style={{ fontSize: '0.72rem', color: '#059669', fontWeight: 700 }}>2 New</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.82rem' }}>
                  <div style={{ background: '#FEF2F2', border: '1px solid #FECDD3', padding: '10px', borderRadius: '8px' }}>
                    <strong style={{ color: '#991B1B', display: 'block' }}>Critical Case Alert</strong>
                    <span style={{ color: '#7F1D1D' }}>Priority case reported in Sinnar sector.</span>
                  </div>
                  <div style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', padding: '10px', borderRadius: '8px' }}>
                    <strong style={{ color: '#166534', display: 'block' }}>Lab Result Available</strong>
                    <span style={{ color: '#15803D' }}>Blood test results uploaded for TAG-101.</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 👤 Header Profile Dropdown */}
          <HeaderProfileDropdown customOnNotice={triggerToast} />
        </div>
      </header>

      {/* Toast banner */}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            background: '#DCFCE7',
            color: '#15803D',
            border: '1px solid #86EFAC',
            borderRadius: '12px',
            padding: '12px 20px',
            fontWeight: 700,
            fontSize: '0.88rem',
            boxShadow: '0 8px 20px rgba(0, 0, 0, 0.08)',
            zIndex: 9999,
          }}
        >
          {toastMessage}
        </div>
      )}
    </>
  );
};

export default VeterinarianHeader;
