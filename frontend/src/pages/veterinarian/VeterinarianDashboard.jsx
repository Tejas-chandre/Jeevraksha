import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import VeterinarianSidebar from '../../components/veterinarian/VeterinarianSidebar';
import VeterinarianHeader from '../../components/veterinarian/VeterinarianHeader';
import EditProfileModal from '../../components/common/EditProfileModal';
import HeaderProfileDropdown from '../../components/common/HeaderProfileDropdown';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { vetDataService } from '../../services/vetDataService';

const getGreetingText = (hour, t) => {
  if (hour >= 5 && hour < 12) return t('dashboard.greetingMorning', 'Good Morning');
  if (hour >= 12 && hour < 17) return t('dashboard.greetingAfternoon', 'Good Afternoon');
  if (hour >= 17 && hour < 21) return t('dashboard.greetingEvening', 'Good Evening');
  return t('dashboard.greetingNight', 'Good Night');
};

const VeterinarianDashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();

  const [cases, setCases] = useState([]);
  const [labSamples, setLabSamples] = useState([]);
  const [surveillance, setSurveillance] = useState([]);
  const [followups, setFollowups] = useState([]);
  const [alerts, setAlerts] = useState([]);

  // Dynamic Time Greeting State
  const [currentHour, setCurrentHour] = useState(new Date().getHours());
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentHour(new Date().getHours());
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  // Header Dropdowns & Modal State
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const headerRef = useRef(null);

  useEffect(() => {
    if (user?.id) {
      setCases(vetDataService.getCases(user.id) || []);
      setLabSamples(vetDataService.getLabSamples(user.id) || []);
      setSurveillance(vetDataService.getSurveillance(user.id) || []);
      setFollowups(vetDataService.getFollowups(user.id) || []);
      setAlerts(vetDataService.getAlerts(user.id) || []);
    }
  }, [user]);

  // Click Outside & Escape Key Listener for Dropdowns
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

  // Metrics Calculations based ONLY on real database data with safe array fallbacks
  const safeCases = Array.isArray(cases) ? cases : [];
  const safeLabSamples = Array.isArray(labSamples) ? labSamples : [];
  const safeFollowups = Array.isArray(followups) ? followups : [];
  const safeAlerts = Array.isArray(alerts) ? alerts : [];

  const activeCasesCount = safeCases.filter((c) => c && c.status !== 'Resolved' && c.status !== 'Closed').length;
  const urgentCasesCount = safeCases.filter((c) => c && (c.priority === 'Critical' || c.priority === 'High' || c.severity === 'Critical' || c.severity === 'High')).length;
  const underTreatmentCount = safeCases.filter((c) => c && (c.status === 'In Treatment' || c.status === 'Assessment' || c.status === 'Under Review')).length;
  const pendingDiagnosisCount = safeCases.filter((c) => c && (c.status === 'Diagnosis Pending' || c.status === 'New')).length;
  const labSamplesPendingCount = safeLabSamples.filter((s) => s && (s.status === 'Sent to Laboratory' || s.status === 'Pending Collection' || s.status === 'Pending')).length;
  const followupsDueCount = safeFollowups.length;

  const priorityCasesList = safeCases.filter((c) => c && (c.priority === 'Critical' || c.priority === 'High' || c.severity === 'Critical' || c.severity === 'High'));

  const greetingPrefix = getGreetingText(currentHour, t);
  const rawName = user?.fullName || user?.name || '';
  const doctorName = rawName ? (rawName.startsWith('Dr') ? rawName : `Dr. ${rawName}`) : 'Veterinary Officer';

  const vetId = user?.vetId || user?.id || 'N/A';
  const qualification = user?.profile?.qualification || user?.qualification || '—';
  const specialization = user?.profile?.specialization || user?.specialization || '—';
  const hospitalName = user?.profile?.hospitalClinic || user?.assignedHospital || user?.hospital || '—';
  const districtName = user?.profile?.district || user?.district || user?.assignedArea || '—';
  const contactInfo = user?.mobile || user?.phone || '—';

  return (
    <div
      className="farmer-dashboard-layout"
      style={{ background: '#F4F7F5', minHeight: '100vh' }}
    >
      {/* 1. Left Sidebar Navigation */}
      <VeterinarianSidebar />

      {/* 2. Main Content Area */}
      <main className="farmer-main-content">
        {/* TOAST NOTICE BANNER */}
        {toastMessage && (
          <div
            style={{
              position: 'fixed',
              top: '20px',
              right: '20px',
              zIndex: 1100,
              background: '#065F46',
              color: '#FFFFFF',
              padding: '12px 20px',
              borderRadius: '12px',
              boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
              fontWeight: 600,
              fontSize: '0.9rem',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <span>{toastMessage}</span>
          </div>
        )}

        {/* 1. FIXED / STICKY DASHBOARD HEADER */}
        <VeterinarianHeader customNotice={triggerToastNotice} />

        {/* 2. KPI SUMMARY CARDS GRID (6 CARDS WITH VERTICAL TYPOGRAPHY) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: '16px',
            marginBottom: '28px',
          }}
        >
          {/* CARD 1: ACTIVE HEALTH CASES */}
          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid #DDE7E3',
              borderRadius: '18px',
              padding: '20px 18px',
              boxShadow: '0 4px 14px rgba(15, 23, 42, 0.03)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div className="flex-between" style={{ marginBottom: '12px' }}>
              <span style={{ fontSize: '1.4rem' }}>🩺</span>
              <span style={{ fontSize: '0.72rem', fontWeight: 800, padding: '3px 8px', borderRadius: '999px', background: '#ECFDF5', color: '#047857', border: '1px solid #A7F3D0' }}>
                Active
              </span>
            </div>
            <div>
              <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block' }}>
                {t('dashboard.kpiActiveCases', 'Active Health Cases')}
              </span>
              <div style={{ fontSize: '2.1rem', fontWeight: 900, color: '#0F172A', margin: '4px 0', lineHeight: 1 }}>
                {activeCasesCount}
              </div>
              <span style={{ fontSize: '0.78rem', color: '#64748B', display: 'block' }}>
                {t('dashboard.kpiActiveCasesSub', 'Cases currently under clinical care')}
              </span>
            </div>
          </div>

          {/* CARD 2: URGENT CASES */}
          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid #FCA5A5',
              borderRadius: '18px',
              padding: '20px 18px',
              boxShadow: '0 4px 14px rgba(15, 23, 42, 0.03)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div className="flex-between" style={{ marginBottom: '12px' }}>
              <span style={{ fontSize: '1.4rem' }}>🚨</span>
              <span style={{ fontSize: '0.72rem', fontWeight: 800, padding: '3px 8px', borderRadius: '999px', background: '#FEF2F2', color: '#B91C1C', border: '1px solid #FECDD3' }}>
                Urgent
              </span>
            </div>
            <div>
              <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#991B1B', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block' }}>
                {t('dashboard.kpiUrgentCases', 'Urgent Cases')}
              </span>
              <div style={{ fontSize: '2.1rem', fontWeight: 900, color: '#991B1B', margin: '4px 0', lineHeight: 1 }}>
                {urgentCasesCount}
              </div>
              <span style={{ fontSize: '0.78rem', color: '#B91C1C', display: 'block' }}>
                {t('dashboard.kpiUrgentCasesSub', 'Require immediate attention')}
              </span>
            </div>
          </div>

          {/* CARD 3: UNDER TREATMENT */}
          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid #DDE7E3',
              borderRadius: '18px',
              padding: '20px 18px',
              boxShadow: '0 4px 14px rgba(15, 23, 42, 0.03)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div className="flex-between" style={{ marginBottom: '12px' }}>
              <span style={{ fontSize: '1.4rem' }}>💉</span>
              <span style={{ fontSize: '0.72rem', fontWeight: 800, padding: '3px 8px', borderRadius: '999px', background: '#EFF6FF', color: '#1D4ED8', border: '1px solid #BFDBFE' }}>
                Treatment
              </span>
            </div>
            <div>
              <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block' }}>
                {t('dashboard.kpiUnderTreatment', 'Under Treatment')}
              </span>
              <div style={{ fontSize: '2.1rem', fontWeight: 900, color: '#0F172A', margin: '4px 0', lineHeight: 1 }}>
                {underTreatmentCount}
              </div>
              <span style={{ fontSize: '0.78rem', color: '#64748B', display: 'block' }}>
                {t('dashboard.kpiUnderTreatmentSub', 'Animals currently receiving treatment')}
              </span>
            </div>
          </div>

          {/* CARD 4: PENDING DIAGNOSIS */}
          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid #DDE7E3',
              borderRadius: '18px',
              padding: '20px 18px',
              boxShadow: '0 4px 14px rgba(15, 23, 42, 0.03)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div className="flex-between" style={{ marginBottom: '12px' }}>
              <span style={{ fontSize: '1.4rem' }}>📋</span>
              <span style={{ fontSize: '0.72rem', fontWeight: 800, padding: '3px 8px', borderRadius: '999px', background: '#FFFBEB', color: '#B45309', border: '1px solid #FDE68A' }}>
                Pending
              </span>
            </div>
            <div>
              <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block' }}>
                {t('dashboard.kpiPendingDiagnosis', 'Pending Diagnosis')}
              </span>
              <div style={{ fontSize: '2.1rem', fontWeight: 900, color: '#0F172A', margin: '4px 0', lineHeight: 1 }}>
                {pendingDiagnosisCount}
              </div>
              <span style={{ fontSize: '0.78rem', color: '#64748B', display: 'block' }}>
                {t('dashboard.kpiPendingDiagnosisSub', 'Cases awaiting diagnosis')}
              </span>
            </div>
          </div>

          {/* CARD 5: LAB SAMPLES */}
          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid #DDE7E3',
              borderRadius: '18px',
              padding: '20px 18px',
              boxShadow: '0 4px 14px rgba(15, 23, 42, 0.03)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div className="flex-between" style={{ marginBottom: '12px' }}>
              <span style={{ fontSize: '1.4rem' }}>🧪</span>
              <span style={{ fontSize: '0.72rem', fontWeight: 800, padding: '3px 8px', borderRadius: '999px', background: '#F3E8FF', color: '#7E22CE', border: '1px solid #E9D5FF' }}>
                Laboratory
              </span>
            </div>
            <div>
              <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block' }}>
                {t('dashboard.kpiLabSamples', 'Lab Samples')}
              </span>
              <div style={{ fontSize: '2.1rem', fontWeight: 900, color: '#0F172A', margin: '4px 0', lineHeight: 1 }}>
                {labSamplesPendingCount}
              </div>
              <span style={{ fontSize: '0.78rem', color: '#64748B', display: 'block' }}>
                {t('dashboard.kpiLabSamplesSub', 'Samples pending laboratory results')}
              </span>
            </div>
          </div>

          {/* CARD 6: FOLLOW-UPS DUE */}
          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid #DDE7E3',
              borderRadius: '18px',
              padding: '20px 18px',
              boxShadow: '0 4px 14px rgba(15, 23, 42, 0.03)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div className="flex-between" style={{ marginBottom: '12px' }}>
              <span style={{ fontSize: '1.4rem' }}>🔄</span>
              <span style={{ fontSize: '0.72rem', fontWeight: 800, padding: '3px 8px', borderRadius: '999px', background: '#E0F2FE', color: '#0369A1', border: '1px solid #BAE6FD' }}>
                Scheduled
              </span>
            </div>
            <div>
              <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block' }}>
                {t('dashboard.kpiFollowupsDue', 'Follow-ups Due')}
              </span>
              <div style={{ fontSize: '2.1rem', fontWeight: 900, color: '#0F172A', margin: '4px 0', lineHeight: 1 }}>
                {followupsDueCount}
              </div>
              <span style={{ fontSize: '0.78rem', color: '#64748B', display: 'block' }}>
                {t('dashboard.kpiFollowupsDueSub', 'Cases requiring follow-up')}
              </span>
            </div>
          </div>
        </div>

        {/* 3. TWO-COLUMN GRID: PRIORITY CASES & TODAY'S CLINICAL WORK */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '24px',
            marginBottom: '28px',
          }}
        >
          {/* LEFT: PRIORITY CASES */}
          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid #DDE7E3',
              borderRadius: '20px',
              padding: '24px',
              boxShadow: '0 4px 14px rgba(15, 23, 42, 0.03)',
            }}
          >
            <div className="flex-between" style={{ marginBottom: '16px', paddingBottom: '12px', borderBottom: '1px solid #F1F7F4' }}>
              <div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                  {t('dashboard.priorityCasesTitle', 'Priority Cases')}
                </h3>
                <span style={{ fontSize: '0.82rem', color: '#64748B' }}>
                  {t('dashboard.priorityCasesSub', 'Cases requiring urgent veterinary attention')}
                </span>
              </div>
              <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#B91C1C', background: '#FEF2F2', padding: '4px 12px', borderRadius: '999px', border: '1px solid #FCA5A5' }}>
                ● URGENT
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {priorityCasesList.length > 0 ? (
                priorityCasesList.slice(0, 4).map((c) => (
                  <div
                    key={c.id}
                    style={{
                      background: c.priority === 'Critical' ? '#FEF2F2' : '#FFFBEB',
                      border: c.priority === 'Critical' ? '1px solid #FECDD3' : '1px solid #FDE68A',
                      borderRadius: '14px',
                      padding: '14px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                    }}
                  >
                    <div className="flex-between">
                      <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0F172A' }}>
                        {c.id} • {c.species || 'Animal'} ({c.animalTag || 'No Tag'})
                      </span>
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 800,
                          padding: '2px 8px',
                          borderRadius: '6px',
                          background: c.priority === 'Critical' ? '#EF4444' : '#F59E0B',
                          color: '#FFFFFF',
                        }}
                      >
                        {c.priority || c.severity || 'High'}
                      </span>
                    </div>

                    <p style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0F172A', margin: 0 }}>
                      {c.reportedIssue || c.issue}
                    </p>

                    <div style={{ fontSize: '0.8rem', color: '#64748B', display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
                      {c.farmerName && <span>👤 {c.farmerName} ({c.village || 'Area'})</span>}
                      {c.location && <span>📍 {c.location}</span>}
                      {c.assignedWorker && <span>👨‍⚕️ {c.assignedWorker}</span>}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4px' }}>
                      <button
                        type="button"
                        className="btn-primary-green-auto"
                        style={{ padding: '4px 14px', fontSize: '0.8rem' }}
                        onClick={() => navigate('/veterinarian/health-cases')}
                      >
                        {t('dashboard.viewCaseLink', 'View Case →')}
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div style={{ background: '#F8FAFC', border: '1px dashed #CBD5E1', borderRadius: '14px', padding: '28px', textAlign: 'center' }}>
                  <span style={{ fontSize: '28px', display: 'block', marginBottom: '8px' }}>✅</span>
                  <strong style={{ fontSize: '0.92rem', color: '#0F172A', display: 'block' }}>
                    {t('dashboard.noPriorityCasesTitle', 'No priority cases')}
                  </strong>
                  <p style={{ fontSize: '0.82rem', color: '#64748B', margin: '4px 0 0' }}>
                    {t('dashboard.noPriorityCasesSub', 'All current cases are under routine monitoring.')}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: TODAY'S CLINICAL WORK */}
          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid #DDE7E3',
              borderRadius: '20px',
              padding: '24px',
              boxShadow: '0 4px 14px rgba(15, 23, 42, 0.03)',
            }}
          >
            <div className="flex-between" style={{ marginBottom: '16px', paddingBottom: '12px', borderBottom: '1px solid #F1F7F4' }}>
              <div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                  {t('dashboard.todaysClinicalWork', "Today's Clinical Work")}
                </h3>
                <span style={{ fontSize: '0.82rem', color: '#64748B' }}>
                  {t('dashboard.todaysClinicalWorkSub', 'Scheduled consultations, pending diagnoses, and clinical reviews')}
                </span>
              </div>
              <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#047857', background: '#ECFDF5', padding: '4px 12px', borderRadius: '999px', border: '1px solid #A7F3D0' }}>
                On Schedule
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {pendingDiagnosisCount > 0 && (
                <div style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: '12px', padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <strong style={{ fontSize: '0.88rem', color: '#166534', display: 'block' }}>
                      📋 Pending Diagnoses & Prescriptions
                    </strong>
                    <span style={{ fontSize: '0.8rem', color: '#15803D' }}>
                      {pendingDiagnosisCount} cases awaiting veterinary diagnosis formulation
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn-primary-green-auto"
                    style={{ padding: '4px 12px', fontSize: '0.78rem' }}
                    onClick={() => navigate('/veterinarian/diagnosis-treatment')}
                  >
                    Diagnose →
                  </button>
                </div>
              )}

              {labSamplesPendingCount > 0 && (
                <div style={{ background: '#F3E8FF', border: '1px solid #E9D5FF', borderRadius: '12px', padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <strong style={{ fontSize: '0.88rem', color: '#6B21A8', display: 'block' }}>
                      🧪 Laboratory Sample Verification
                    </strong>
                    <span style={{ fontSize: '0.8rem', color: '#7E22CE' }}>
                      {labSamplesPendingCount} lab samples pending review or dispatch
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn-secondary-white-auto"
                    style={{ padding: '4px 12px', fontSize: '0.78rem' }}
                    onClick={() => navigate('/veterinarian/laboratory-samples')}
                  >
                    Review →
                  </button>
                </div>
              )}

              {followupsDueCount > 0 && (
                <div style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: '12px', padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <strong style={{ fontSize: '0.88rem', color: '#1E40AF', display: 'block' }}>
                      🔄 Clinical Follow-up Visits
                    </strong>
                    <span style={{ fontSize: '0.8rem', color: '#1D4ED8' }}>
                      {followupsDueCount} follow-up checks scheduled for recovering livestock
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn-secondary-white-auto"
                    style={{ padding: '4px 12px', fontSize: '0.78rem' }}
                    onClick={() => navigate('/veterinarian/follow-ups')}
                  >
                    Follow-ups →
                  </button>
                </div>
              )}

              {pendingDiagnosisCount === 0 && labSamplesPendingCount === 0 && followupsDueCount === 0 && (
                <div style={{ background: '#F8FAFC', border: '1px dashed #CBD5E1', borderRadius: '14px', padding: '28px', textAlign: 'center' }}>
                  <span style={{ fontSize: '28px', display: 'block', marginBottom: '8px' }}>📅</span>
                  <strong style={{ fontSize: '0.92rem', color: '#0F172A', display: 'block' }}>
                    {t('dashboard.noClinicalWorkTitle', 'No clinical activities scheduled')}
                  </strong>
                  <p style={{ fontSize: '0.82rem', color: '#64748B', margin: '4px 0 0' }}>
                    {t('dashboard.noClinicalWorkSub', 'All daily routine reviews and scheduled consultations are up to date.')}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>



        {/* 5. RECENT HEALTH CASES TABLE / RESPONSIVE CARDS */}
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid #DDE7E3',
            borderRadius: '20px',
            padding: '24px',
            boxShadow: '0 4px 14px rgba(15, 23, 42, 0.03)',
            marginBottom: '28px',
          }}
        >
          <div className="flex-between" style={{ marginBottom: '16px', paddingBottom: '12px', borderBottom: '1px solid #F1F7F4' }}>
            <div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                {t('dashboard.recentHealthCasesTitle', 'Recent Health Cases')}
              </h3>
              <span style={{ fontSize: '0.82rem', color: '#64748B' }}>
                {t('dashboard.recentHealthCasesSub', 'Comprehensive list of recent clinical health cases')}
              </span>
            </div>
            <button
              type="button"
              className="btn-primary-green-auto"
              style={{ padding: '6px 16px', fontSize: '0.82rem' }}
              onClick={() => navigate('/veterinarian/health-cases')}
            >
              View All Cases →
            </button>
          </div>

          {cases.length === 0 ? (
            <div style={{ background: '#F8FAFC', border: '1px dashed #CBD5E1', borderRadius: '14px', padding: '36px', textAlign: 'center' }}>
              <span style={{ fontSize: '32px', display: 'block', marginBottom: '8px' }}>🩺</span>
              <strong style={{ fontSize: '0.95rem', color: '#0F172A', display: 'block' }}>
                {t('dashboard.noRecentCasesTitle', 'No recent health cases')}
              </strong>
              <p style={{ fontSize: '0.84rem', color: '#64748B', margin: '4px 0 0' }}>
                {t('dashboard.noRecentCasesSub', 'No new animal health issues reported in your assigned area.')}
              </p>
            </div>
          ) : (
            <div className="table-responsive-wrapper" style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                <thead>
                  <tr style={{ background: '#F8FAFC', borderBottom: '2px solid #E2E8F0', textAlign: 'left' }}>
                    <th style={{ padding: '12px 14px', color: '#475569', fontWeight: 700 }}>{t('dashboard.caseIdCol', 'Case ID')}</th>
                    <th style={{ padding: '12px 14px', color: '#475569', fontWeight: 700 }}>{t('dashboard.animalHerdCol', 'Animal / Herd')}</th>
                    <th style={{ padding: '12px 14px', color: '#475569', fontWeight: 700 }}>{t('dashboard.speciesCol', 'Species')}</th>
                    <th style={{ padding: '12px 14px', color: '#475569', fontWeight: 700 }}>{t('dashboard.healthIssueCol', 'Health Issue')}</th>
                    <th style={{ padding: '12px 14px', color: '#475569', fontWeight: 700 }}>{t('dashboard.severityCol', 'Severity')}</th>
                    <th style={{ padding: '12px 14px', color: '#475569', fontWeight: 700 }}>{t('dashboard.statusCol', 'Status')}</th>
                    <th style={{ padding: '12px 14px', color: '#475569', fontWeight: 700 }}>{t('dashboard.reportedCol', 'Reported')}</th>
                    <th style={{ padding: '12px 14px', color: '#475569', fontWeight: 700, textAlign: 'right' }}>{t('dashboard.actionCol', 'Action')}</th>
                  </tr>
                </thead>
                <tbody>
                  {cases.slice(0, 5).map((c) => (
                    <tr key={c.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '12px 14px', fontWeight: 800, color: '#0F172A' }}>{c.id}</td>
                      <td style={{ padding: '12px 14px', color: '#334155' }}>
                        <div><strong>{c.farmerName || 'Farmer'}</strong></div>
                        <span style={{ fontSize: '0.78rem', color: '#64748B' }}>{c.animalTag || 'No Tag'} • {c.village || 'Area'}</span>
                      </td>
                      <td style={{ padding: '12px 14px', color: '#334155' }}>{c.species}</td>
                      <td style={{ padding: '12px 14px', color: '#334155', maxWidth: '220px' }}>{c.reportedIssue || c.issue}</td>
                      <td style={{ padding: '12px 14px' }}>
                        <span style={{ fontSize: '0.74rem', fontWeight: 800, padding: '3px 8px', borderRadius: '6px', background: c.severity === 'Critical' ? '#FEF2F2' : c.severity === 'High' ? '#FFFBEB' : '#F0FDF4', color: c.severity === 'Critical' ? '#B91C1C' : c.severity === 'High' ? '#B45309' : '#166534' }}>
                          {c.severity || c.priority || 'Medium'}
                        </span>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <span style={{ fontSize: '0.74rem', fontWeight: 700, padding: '3px 8px', borderRadius: '6px', background: '#F1F5F9', color: '#475569' }}>
                          {c.status}
                        </span>
                      </td>
                      <td style={{ padding: '12px 14px', color: '#64748B', fontSize: '0.82rem' }}>{c.reportedDate || c.date}</td>
                      <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                        <button
                          type="button"
                          className="btn-secondary-white-auto"
                          style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                          onClick={() => navigate('/veterinarian/health-cases')}
                        >
                          View →
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>



        {/* EDIT PROFILE MODAL */}
        <EditProfileModal
          isOpen={editProfileOpen}
          onClose={() => setEditProfileOpen(false)}
          onSuccessNotice={triggerToastNotice}
        />
      </main>
    </div>
  );
};

export default VeterinarianDashboard;
