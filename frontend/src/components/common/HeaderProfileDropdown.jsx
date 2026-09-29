import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import PersistentProfilePhoto from '../profile/PersistentProfilePhoto';

const getRoleDisplayDetails = (user, t) => {
  const rawRole = (user?.role || '').toLowerCase();

  if (rawRole.includes('dealer')) {
    return {
      title: 'Dealer / Procurement Partner',
      badge: 'Dealer / Procurement Partner',
      icon: '🏬',
      profilePath: '/dealer/profile',
      idLabel: 'Dealer ID',
      idValue: user?.dealerId || user?.profile?.dealerId || user?.id || 'JVR-DLR-0001',
      orgLabel: 'Business / Hub',
      orgValue: user?.businessName || user?.profile?.businessName || user?.district || 'Procurement Center',
    };
  }

  if (rawRole.includes('gov') || rawRole.includes('authority') || rawRole.includes('admin') || rawRole.includes('system')) {
    return {
      title: (rawRole.includes('admin') || rawRole.includes('system')) ? 'System Administrator' : 'Government Veterinary Authority',
      badge: (rawRole.includes('admin') || rawRole.includes('system')) ? 'System Admin' : 'Government Authority',
      icon: '🏛️',
      profilePath: (rawRole.includes('gov') || rawRole.includes('government')) ? '/government/profile' : '/system/profile',
      idLabel: 'Official ID',
      idValue: user?.employeeId || user?.id || 'SYS-AUTH',
      orgLabel: 'Department',
      orgValue: user?.department || user?.assignedArea || user?.district || 'Animal Husbandry Dept',
    };
  }

  if (rawRole.includes('vet') && !rawRole.includes('para')) {
    return {
      title: t ? t('role.vet', 'Veterinarian') : 'Veterinarian',
      badge: 'Veterinary Officer',
      icon: '🩺',
      profilePath: '/veterinarian/profile',
      idLabel: 'Vet ID',
      idValue: user?.vetId || user?.employeeId || user?.id || 'VET-OFFICER',
      orgLabel: 'Hospital / Clinic',
      orgValue: user?.assignedHospital || user?.hospital || user?.assignedArea || user?.district || 'Veterinary Hospital / Clinic',
    };
  }

  if (rawRole.includes('para')) {
    return {
      title: t ? t('role.paravet', 'Para-veterinary Worker') : 'Para-veterinary Worker',
      badge: 'Para-vet Field Officer',
      icon: '🚙',
      profilePath: '/paraveterinary/profile',
      idLabel: 'Para-vet ID',
      idValue: user?.paravetId || user?.employeeId || user?.id || 'PARAVET-OFFICER',
      orgLabel: 'Sector / Sub-center',
      orgValue: user?.assignedArea || user?.village || user?.district || 'Field Sector 1',
    };
  }

  if (rawRole.includes('lab')) {
    return {
      title: t ? t('role.lab', 'Lab Diagnostic Specialist') : 'Lab Diagnostic Specialist',
      badge: 'Laboratory Officer',
      icon: '🧪',
      profilePath: '/laboratory/profile-settings',
      idLabel: 'Lab Tech ID',
      idValue: user?.labId || user?.employeeId || user?.id || 'LAB-TECH',
      orgLabel: 'Diagnostic Lab',
      orgValue: user?.labName || user?.hospital || 'Regional Diagnostic Lab',
    };
  }



  // Default: Farmer
  return {
    title: t ? t('role.farmer', 'Livestock Farmer') : 'Livestock Farmer',
    badge: 'Livestock Owner',
    icon: '🌾',
    profilePath: '/farmer/profile',
    idLabel: 'Farmer ID',
    idValue: user?.farmerId || user?.id || 'FARMER-MEMBER',
    orgLabel: 'Village & District',
    orgValue: [user?.village, user?.district].filter(Boolean).join(', ') || user?.location || 'Registered Farm',
  };
};

const HeaderProfileDropdown = ({ customOnNotice }) => {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [localToast, setLocalToast] = useState('');

  const containerRef = useRef(null);

  // Keyboard Escape & Click Outside listener
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleLogout = (e) => {
    e.stopPropagation();
    setDropdownOpen(false);
    logout();
    navigate('/login');
  };

  const roleDetails = getRoleDisplayDetails(user, t);

  const rawName = user?.fullName || user?.name || '';
  const displayName = rawName ? rawName : roleDetails.badge;
  const contactInfo = user?.mobile || user?.phone || user?.phoneNumber || user?.email || 'N/A';

  const triggerNotice = (msg) => {
    if (customOnNotice) {
      customOnNotice(msg);
    } else {
      setLocalToast(msg);
      setTimeout(() => setLocalToast(''), 4000);
    }
  };

  return (
    <div ref={containerRef} style={{ position: 'relative', display: 'inline-block' }}>
      {localToast && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            zIndex: 1100,
            background: '#065F46',
            color: '#FFFFFF',
            padding: '10px 18px',
            borderRadius: '10px',
            boxShadow: '0 8px 20px rgba(0,0,0,0.15)',
            fontWeight: 700,
            fontSize: '0.85rem',
          }}
        >
          {localToast}
        </div>
      )}

      {/* STANDARD PROFILE ICON TRIGGER — identical across workspaces */}
      <button
        type="button"
        onClick={() => setDropdownOpen((prev) => !prev)}
        aria-label="Open profile and settings"
        aria-expanded={dropdownOpen}
        title="Profile & Settings"
        className="jr-header-profile-icon"
      >
        <PersistentProfilePhoto name={displayName} editable={false} size={36} />
      </button>

      {/* DROPDOWN / POPOVER PANEL */}
      {dropdownOpen && (
        <div
          style={{
            position: 'absolute',
            right: 0,
            top: '48px',
            width: '320px',
            background: '#FFFFFF',
            border: '1px solid #DDE7E3',
            borderRadius: '16px',
            boxShadow: '0 12px 28px rgba(15, 23, 42, 0.12), 0 4px 10px rgba(15, 23, 42, 0.04)',
            zIndex: 1000,
            padding: '18px',
            animation: 'fadeIn 0.15s ease-out',
          }}
        >
          {/* 1. TOP SUMMARY CARD */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              paddingBottom: '14px',
              borderBottom: '1px solid #F1F7F4',
              marginBottom: '14px',
            }}
          >
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                background: '#ECFDF5',
                color: '#166534',
                border: '1px solid #A7F3D0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.3rem',
                flexShrink: 0,
              }}
            >
              <PersistentProfilePhoto name={displayName} editable={false} size={40} />
            </div>
            <div style={{ overflow: 'hidden' }}>
              <h4
                style={{
                  margin: 0,
                  fontSize: '0.96rem',
                  fontWeight: 800,
                  color: '#0F172A',
                  lineHeight: 1.25,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {displayName}
              </h4>
              <span
                style={{
                  fontSize: '0.75rem',
                  color: '#166534',
                  background: '#DCFCE7',
                  padding: '2px 8px',
                  borderRadius: '999px',
                  fontWeight: 700,
                  display: 'inline-block',
                  marginTop: '2px',
                }}
              >
                {roleDetails.title}
              </span>
            </div>
          </div>

          {/* One consistent account action across every role */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <button
              type="button"
              onClick={() => { setDropdownOpen(false); navigate(roleDetails.profilePath); }}
              className="jr-profile-menu-action"
            >
              <span aria-hidden="true">👤</span>
              <span><strong>Profile & Settings</strong><small>Account, contact, language and preferences</small></span>
            </button>
          </div>

          {/* DIVIDER & LOGOUT BUTTON */}
          <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid #F1F7F4' }}>
            <button
              type="button"
              onClick={handleLogout}
              style={{
                width: '100%',
                background: '#FEF2F2',
                border: '1px solid #FECDD3',
                borderRadius: '10px',
                padding: '10px 12px',
                fontSize: '0.85rem',
                fontWeight: 700,
                color: '#991B1B',
                cursor: 'pointer',
                textAlign: 'left',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                transition: 'background 0.15s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = '#FEE2E2')}
              onMouseLeave={(e) => (e.currentTarget.style.background = '#FEF2F2')}
            >
              <span style={{ fontSize: '1rem' }}>🚪</span>
              <span>Logout</span>
            </button>
          </div>
        </div>
      )}

    </div>
  );
};

export default HeaderProfileDropdown;
