import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { farmerDataService } from '../../services/farmerDataService';
import IoTMonitoringCard from './iot/IoTMonitoringCard';

const getHealthBadge = (status = 'Healthy') => {
  const s = String(status).toLowerCase();

  if (s.includes('healthy')) {
    return (
      <span
        style={{
          background: '#ECFDF5',
          color: '#047857',
          border: '1px solid #A7F3D0',
          padding: '6px 14px',
          borderRadius: '999px',
          fontSize: '0.84rem',
          fontWeight: 800,
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
        }}
      >
        🟢 Healthy
      </span>
    );
  }

  if (s.includes('treatment') || s.includes('sick')) {
    return (
      <span
        style={{
          background: '#FFFBEB',
          color: '#B45309',
          border: '1px solid #FDE68A',
          padding: '6px 14px',
          borderRadius: '999px',
          fontSize: '0.84rem',
          fontWeight: 800,
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
        }}
      >
        🟠 Under Treatment
      </span>
    );
  }

  return (
    <span
      style={{
        background: '#FEF2F2',
        color: '#B91C1C',
        border: '1px solid #FCA5A5',
        padding: '6px 14px',
        borderRadius: '999px',
        fontSize: '0.84rem',
        fontWeight: 800,
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
      }}
    >
      🔴 Health Issue
    </span>
  );
};

const formatDate = (dateStr) => {
  if (!dateStr) return 'Not available';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const AnimalProfileModal = ({
  item,
  isOpen,
  onClose,
  farmInfo,
  onEdit,
  onDeleteConfirm,
  onDeleteSuccess,
}) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useLanguage();

  const [activeTab, setActiveTab] = useState('overview');
  const [historyData, setHistoryData] = useState(null);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  const animalId =
    item?._recordId || item?.recordId || item?._id || item?.id || 'N/A';

  useEffect(() => {
    if (isOpen && animalId && animalId !== 'N/A') {
      setLoadingHistory(true);
      farmerDataService
        .getAnimalHistory(animalId)
        .then((res) => {
          if (res) setHistoryData(res);
        })
        .catch((err) =>
          console.warn('[AnimalProfileModal] History fetch failed:', err)
        )
        .finally(() => setLoadingHistory(false));
    }
  }, [isOpen, animalId]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isDeleteConfirmOpen) onClose();
    };
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, isDeleteConfirmOpen]);

  if (!isOpen || !item) return null;

  const isBatch =
    item.registrationType === 'batch' || item.category === 'Poultry';

  const species = item.category || item.species || 'Cattle';
  const speciesIcon =
    species === 'Cattle'
      ? '🐄'
      : species === 'Buffalo'
      ? '🐃'
      : species === 'Goat'
      ? '🐐'
      : species === 'Sheep'
      ? '🐑'
      : '🐔';

  const animalName = isBatch
    ? (item.blockName ? `${item.blockName} — ${item.quantity || item.count || item.numberOfBirds || 0} birds` : item.batchName || item.flockName || 'Poultry Batch')
    : item.name ||
      `${species} • Billa ${item.billaNumber || item.tagNumber || item.tagId || '—'}`;

  const tagId =
    item.billaNumber ||
    item.tagNumber ||
    item.tagId ||
    item.earTag ||
    'N/A';

  const healthStatus =
    item.healthStatus || item.healthCondition || 'Healthy';

  const registeredDate = formatDate(
    item.createdAt || item.registrationDate || item.updatedAt
  );

  const handleConfirmDelete = async () => {
    if (!item) return;
    setIsDeleting(true);
    setDeleteError(null);

    const activeUserId = user?.id || user?.email || 'farmer-session';
    const animalIdToDelete = item._recordId || item.id;

    try {
      if (onDeleteConfirm) {
        await onDeleteConfirm(item);
      } else {
        await farmerDataService.deleteLivestock(activeUserId, animalIdToDelete);
      }

      setIsDeleting(false);
      setIsDeleteConfirmOpen(false);

      if (onDeleteSuccess) {
        onDeleteSuccess(animalIdToDelete);
      } else {
        onClose();
      }
    } catch (err) {
      console.error('[AnimalProfileModal] Delete animal failed:', err);
      setDeleteError(
        err?.message || 'Unable to delete livestock record. Please try again.'
      );
      setIsDeleting(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(15, 23, 42, 0.55)',
        backdropFilter: 'blur(4px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isDeleteConfirmOpen) {
          onClose();
        }
      }}
    >
      <div
        style={{
          background: '#FFFFFF',
          borderRadius: '20px',
          maxWidth: '750px',
          width: '100%',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 20px 40px rgba(15, 23, 42, 0.18)',
          overflow: 'hidden',
        }}
      >
        {/* ========================================================
            MODAL HEADER CARD
        ======================================================== */}
        <div
          style={{
            background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
            padding: '24px 28px',
            color: '#FFFFFF',
            position: 'relative',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{
              position: 'absolute',
              top: '18px',
              right: '20px',
              background: 'rgba(255, 255, 255, 0.2)',
              border: 'none',
              color: '#FFFFFF',
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              fontSize: '1.2rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            ✕
          </button>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '16px',
              flexWrap: 'wrap',
            }}
          >
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '16px',
                background: 'rgba(255, 255, 255, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '2.2rem',
                flexShrink: 0,
              }}
            >
              {speciesIcon}
            </div>

            <div style={{ flex: 1, minWidth: '220px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  flexWrap: 'wrap',
                  marginBottom: '4px',
                }}
              >
                <h2
                  style={{
                    fontSize: '1.4rem',
                    fontWeight: 800,
                    margin: 0,
                    color: '#FFFFFF',
                  }}
                >
                  {animalName}
                </h2>
                {getHealthBadge(healthStatus)}
              </div>

              <p
                style={{
                  fontSize: '0.86rem',
                  opacity: 0.9,
                  margin: 0,
                }}
              >
                {species} • {item.breed || 'Standard Breed'} • Registered on{' '}
                {registeredDate}
              </p>
            </div>
          </div>
        </div>

        {/* TAB NAVIGATION */}
        <div
          style={{
            display: 'flex',
            borderBottom: '1px solid #E2E8F0',
            background: '#F8FAFC',
            padding: '0 24px',
            gap: '8px',
            overflowX: 'auto',
          }}
        >
          {[
            { id: 'overview', label: '📋 Overview' },
            {
              id: 'clinical',
              label: `🩺 Clinical History ${
                historyData
                  ? `(${
                      (historyData.cases?.length || 0) +
                      (historyData.treatments?.length || 0) +
                      (historyData.vaccinations?.length || 0) +
                      (historyData.labResults?.length || 0)
                    })`
                  : ''
              }`,
            },
            {
              id: 'timeline',
              label: `⏱️ Timeline ${
                historyData?.timeline?.length
                  ? `(${historyData.timeline.length})`
                  : ''
              }`,
            },
            { id: 'iot', label: '📡 IoT Live' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              style={{
                background: 'none',
                border: 'none',
                borderBottom:
                  activeTab === tab.id
                    ? '3px solid #059669'
                    : '3px solid transparent',
                color: activeTab === tab.id ? '#059669' : '#64748B',
                fontWeight: activeTab === tab.id ? 800 : 600,
                padding: '12px 14px',
                fontSize: '0.86rem',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* ========================================================
            MODAL BODY CONTENT
        ======================================================== */}
        <div
          style={{
            padding: '20px 24px',
            overflowY: 'auto',
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          {loadingHistory && !historyData && (
            <div
              style={{
                padding: '12px 16px',
                background: '#ECFDF5',
                borderRadius: '10px',
                color: '#047857',
                fontSize: '0.82rem',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <span>⏳</span> Synchronizing live clinical history and telemetry...
            </div>
          )}

          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <>
              {/* IDENTIFICATION SUMMARY CARD */}
              <div
                style={{
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  borderRadius: '14px',
                  padding: '16px 20px',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                  gap: '14px',
                }}
              >
                <div>
                  <span
                    style={{
                      fontSize: '0.74rem',
                      fontWeight: 800,
                      color: '#64748B',
                      letterSpacing: '0.04em',
                      textTransform: 'uppercase',
                      display: 'block',
                      marginBottom: '3px',
                    }}
                  >
                    Animal ID
                  </span>
                  <strong
                    style={{
                      fontSize: '0.94rem',
                      fontFamily: 'monospace',
                      color: '#0F172A',
                      wordBreak: 'break-all',
                    }}
                  >
                    {animalId}
                  </strong>
                </div>

                <div>
                  <span
                    style={{
                      fontSize: '0.74rem',
                      fontWeight: 800,
                      color: '#64748B',
                      letterSpacing: '0.04em',
                      textTransform: 'uppercase',
                      display: 'block',
                      marginBottom: '3px',
                    }}
                  >
                    {isBatch ? 'Block / Section' : 'Tag ID (Ear Tag)'}
                  </span>
                  <strong
                    style={{
                      fontSize: '0.94rem',
                      color: '#047857',
                      wordBreak: 'break-all',
                    }}
                  >
                    {isBatch ? item.blockName || tagId : tagId}
                  </strong>
                </div>

                <div>
                  <span
                    style={{
                      fontSize: '0.74rem',
                      fontWeight: 800,
                      color: '#64748B',
                      letterSpacing: '0.04em',
                      textTransform: 'uppercase',
                      display: 'block',
                      marginBottom: '3px',
                    }}
                  >
                    Species & Breed
                  </span>
                  <strong style={{ fontSize: '0.9rem', color: '#0F172A' }}>
                    {species} ({item.breed || 'Standard'})
                  </strong>
                </div>

                <div>
                  <span
                    style={{
                      fontSize: '0.74rem',
                      fontWeight: 800,
                      color: '#64748B',
                      letterSpacing: '0.04em',
                      textTransform: 'uppercase',
                      display: 'block',
                      marginBottom: '3px',
                    }}
                  >
                    {isBatch ? 'Quantity' : 'Age & Gender'}
                  </span>
                  <strong style={{ fontSize: '0.9rem', color: '#0F172A' }}>
                    {isBatch
                      ? `${item.quantity || item.count || 0} birds`
                      : `${item.age ? `${item.age} yrs` : 'Age N/A'} • ${
                          item.gender || 'Female'
                        }`}
                  </strong>
                </div>
              </div>

              {/* PHYSICAL & HEALTH SPECIFICATIONS */}
              <div
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: '14px',
                  padding: '16px 20px',
                }}
              >
                <h4
                  style={{
                    fontSize: '0.95rem',
                    fontWeight: 800,
                    color: '#0F172A',
                    margin: '0 0 12px 0',
                    borderBottom: '1px solid #F1F7F4',
                    paddingBottom: '8px',
                  }}
                >
                  📋 Physical Characteristics & Location
                </h4>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                    gap: '12px 20px',
                    fontSize: '0.86rem',
                  }}
                >
                  <div>
                    <span style={{ color: '#64748B', display: 'block' }}>
                      Color / Marking:
                    </span>
                    <strong style={{ color: '#0F172A' }}>
                      {item.color || item.markings || 'Standard Coloration'}
                    </strong>
                  </div>

                  <div>
                    <span style={{ color: '#64748B', display: 'block' }}>
                      Weight (approx):
                    </span>
                    <strong style={{ color: '#0F172A' }}>
                      {item.weight ? `${item.weight} kg` : 'Not recorded'}
                    </strong>
                  </div>

                  <div>
                    <span style={{ color: '#64748B', display: 'block' }}>
                      Farm Sector / Shed:
                    </span>
                    <strong style={{ color: '#0F172A' }}>
                      {item.shedNumber || item.location || 'Main Barn Shed'}
                    </strong>
                  </div>

                  <div>
                    <span style={{ color: '#64748B', display: 'block' }}>
                      Registered Village:
                    </span>
                    <strong style={{ color: '#0F172A' }}>
                      {farmInfo?.village || 'Sector 4 Village'}
                    </strong>
                  </div>
                </div>
              </div>

              {/* QUICK ACTION BUTTONS */}
              <div
                style={{
                  display: 'flex',
                  gap: '10px',
                  flexWrap: 'wrap',
                  paddingTop: '6px',
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate('/farmer/report-health-issue');
                  }}
                  style={{
                    background: '#ECFDF5',
                    color: '#047857',
                    border: '1px solid #A7F3D0',
                    borderRadius: '10px',
                    padding: '8px 14px',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  🚨 Report Health Issue
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate('/farmer/veterinary-assistance');
                  }}
                  style={{
                    background: '#EFF6FF',
                    color: '#1D4ED8',
                    border: '1px solid #BFDBFE',
                    borderRadius: '10px',
                    padding: '8px 14px',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  🩺 Request Vet Assistance
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate(`/farmer/animals/${animalId}`);
                  }}
                  style={{
                    background: '#F8FAFC',
                    color: '#0F172A',
                    border: '1px solid #CBD5E1',
                    borderRadius: '10px',
                    padding: '8px 14px',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  📄 Dedicated Full History Page →
                </button>

                {onEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onEdit(item);
                    }}
                    style={{
                      background: '#F1F5F9',
                      color: '#334155',
                      border: '1px solid #CBD5E1',
                      borderRadius: '10px',
                      padding: '8px 14px',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    ✏️ Edit Animal Info
                  </button>
                )}
              </div>
            </>
          )}

          {/* TAB 2: CLINICAL HISTORY & SYMPTOMS */}
          {activeTab === 'clinical' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* SYMPTOMS SUMMARY */}
              <div
                style={{
                  background: '#FEF3C7',
                  border: '1px solid #FDE68A',
                  borderRadius: '14px',
                  padding: '14px 18px',
                }}
              >
                <h4
                  style={{
                    margin: '0 0 8px 0',
                    fontSize: '0.88rem',
                    fontWeight: 800,
                    color: '#92400E',
                  }}
                >
                  🧬 Recorded Symptoms & Health Flags
                </h4>
                {historyData?.symptomsSummary &&
                historyData.symptomsSummary.length > 0 ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {historyData.symptomsSummary.map((sym, idx) => (
                      <span
                        key={idx}
                        style={{
                          background: '#FFFFFF',
                          color: '#B45309',
                          border: '1px solid #FCD34D',
                          padding: '4px 10px',
                          borderRadius: '999px',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                        }}
                      >
                        ⚠️ {sym}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p style={{ margin: 0, fontSize: '0.82rem', color: '#78350F' }}>
                    No recurring symptom flags recorded. Animal appears asymptomatic.
                  </p>
                )}
              </div>

              {/* HEALTH CASES */}
              <div
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: '14px',
                  padding: '16px',
                }}
              >
                <h4
                  style={{
                    margin: '0 0 10px 0',
                    fontSize: '0.9rem',
                    fontWeight: 800,
                    color: '#0F172A',
                  }}
                >
                  📁 Health Cases ({historyData?.cases?.length || 0})
                </h4>
                {historyData?.cases && historyData.cases.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {historyData.cases.map((c, i) => (
                      <div
                        key={i}
                        style={{
                          background: '#F8FAFC',
                          border: '1px solid #E2E8F0',
                          borderRadius: '10px',
                          padding: '10px 14px',
                          fontSize: '0.82rem',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            marginBottom: '4px',
                          }}
                        >
                          <strong style={{ color: '#0F172A' }}>
                            Case #{c.caseNumber || c._id} — {c.title || c.diagnosis || 'Clinical Case'}
                          </strong>
                          <span
                            style={{
                              background:
                                c.status === 'Resolved' || c.status === 'Closed'
                                  ? '#ECFDF5'
                                  : '#FEF3C7',
                              color:
                                c.status === 'Resolved' || c.status === 'Closed'
                                  ? '#047857'
                                  : '#B45309',
                              padding: '2px 8px',
                              borderRadius: '999px',
                              fontWeight: 700,
                              fontSize: '0.74rem',
                            }}
                          >
                            {c.status || 'Active'}
                          </span>
                        </div>
                        <p style={{ margin: '0 0 4px', color: '#475569' }}>
                          {c.description || c.notes || 'No notes'}
                        </p>
                        <div style={{ color: '#94A3B8', fontSize: '0.74rem' }}>
                          Opened: {formatDate(c.createdAt)} • Severity:{' '}
                          <strong>{c.severity || 'Normal'}</strong>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ margin: 0, fontSize: '0.82rem', color: '#94A3B8' }}>
                    No recorded health cases.
                  </p>
                )}
              </div>

              {/* TREATMENTS & PRESCRIPTIONS */}
              <div
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: '14px',
                  padding: '16px',
                }}
              >
                <h4
                  style={{
                    margin: '0 0 10px 0',
                    fontSize: '0.9rem',
                    fontWeight: 800,
                    color: '#0F172A',
                  }}
                >
                  💊 Treatments & Prescriptions ({historyData?.treatments?.length || 0})
                </h4>
                {historyData?.treatments && historyData.treatments.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {historyData.treatments.map((t, i) => (
                      <div
                        key={i}
                        style={{
                          background: '#F0FDF4',
                          border: '1px solid #BBF7D0',
                          borderRadius: '10px',
                          padding: '10px 14px',
                          fontSize: '0.82rem',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            marginBottom: '4px',
                          }}
                        >
                          <strong style={{ color: '#166534' }}>
                            {t.medicineName || t.treatmentName || 'Veterinary Medication'}
                          </strong>
                          <span style={{ color: '#64748B', fontSize: '0.74rem' }}>
                            {formatDate(t.date || t.createdAt)}
                          </span>
                        </div>
                        <p style={{ margin: '0 0 4px', color: '#334155' }}>
                          Dosage: <strong>{t.dosage || t.dose || 'Standard'}</strong> |
                          Route: <strong>{t.route || 'Oral/Injectable'}</strong> |
                          Duration: <strong>{t.duration || 'As directed'}</strong>
                        </p>
                        {t.withdrawalPeriodDays > 0 && (
                          <div
                            style={{
                              background: '#FFFBEB',
                              color: '#B45309',
                              padding: '2px 8px',
                              borderRadius: '6px',
                              display: 'inline-block',
                              fontSize: '0.74rem',
                              fontWeight: 700,
                            }}
                          >
                            ⚠️ AMU MRL Withdrawal: {t.withdrawalPeriodDays} Days
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ margin: 0, fontSize: '0.82rem', color: '#94A3B8' }}>
                    No treatments or prescriptions recorded.
                  </p>
                )}
              </div>

              {/* VACCINATIONS & LAB RESULTS */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                  gap: '12px',
                }}
              >
                <div
                  style={{
                    background: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: '14px',
                    padding: '14px',
                  }}
                >
                  <h4
                    style={{
                      margin: '0 0 8px 0',
                      fontSize: '0.86rem',
                      fontWeight: 800,
                      color: '#0F172A',
                    }}
                  >
                    💉 Vaccinations ({historyData?.vaccinations?.length || 0})
                  </h4>
                  {historyData?.vaccinations && historyData.vaccinations.length > 0 ? (
                    historyData.vaccinations.map((v, i) => (
                      <div
                        key={i}
                        style={{
                          borderBottom: '1px solid #F1F5F9',
                          padding: '6px 0',
                          fontSize: '0.8rem',
                        }}
                      >
                        <strong>{v.vaccineName || v.disease || 'Vaccine'}</strong>
                        <div style={{ color: '#64748B', fontSize: '0.74rem' }}>
                          Given: {formatDate(v.administeredDate || v.date)} • Next:{' '}
                          {formatDate(v.nextDueDate)}
                        </div>
                      </div>
                    ))
                  ) : (
                    <p style={{ margin: 0, fontSize: '0.78rem', color: '#94A3B8' }}>
                      No vaccination records.
                    </p>
                  )}
                </div>

                <div
                  style={{
                    background: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: '14px',
                    padding: '14px',
                  }}
                >
                  <h4
                    style={{
                      margin: '0 0 8px 0',
                      fontSize: '0.86rem',
                      fontWeight: 800,
                      color: '#0F172A',
                    }}
                  >
                    🧪 Lab Reports & Tests ({historyData?.labResults?.length || 0})
                  </h4>
                  {historyData?.labResults && historyData.labResults.length > 0 ? (
                    historyData.labResults.map((l, i) => (
                      <div
                        key={i}
                        style={{
                          borderBottom: '1px solid #F1F5F9',
                          padding: '6px 0',
                          fontSize: '0.8rem',
                        }}
                      >
                        <strong>{l.testName || l.sampleType || 'Diagnostic Test'}</strong>
                        <div style={{ color: '#64748B', fontSize: '0.74rem' }}>
                          Result:{' '}
                          <span
                            style={{
                              color:
                                l.resultStatus === 'Positive'
                                  ? '#DC2626'
                                  : '#059669',
                              fontWeight: 700,
                            }}
                          >
                            {l.resultStatus || l.result || 'Pending'}
                          </span>{' '}
                          • {formatDate(l.date || l.createdAt)}
                        </div>
                      </div>
                    ))
                  ) : (
                    <p style={{ margin: 0, fontSize: '0.78rem', color: '#94A3B8' }}>
                      No laboratory reports on file.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: TIMELINE */}
          {activeTab === 'timeline' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {historyData?.timeline && historyData.timeline.length > 0 ? (
                historyData.timeline.map((evt, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      gap: '14px',
                      padding: '12px',
                      background: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: '12px',
                    }}
                  >
                    <div
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '10px',
                        background: '#F1F5F9',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.1rem',
                        flexShrink: 0,
                      }}
                    >
                      {evt.type === 'treatment'
                        ? '💊'
                        : evt.type === 'case'
                        ? '📁'
                        : evt.type === 'vaccination'
                        ? '💉'
                        : evt.type === 'lab'
                        ? '🧪'
                        : evt.type === 'symptom'
                        ? '🧬'
                        : '📌'}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginBottom: '2px',
                        }}
                      >
                        <strong style={{ fontSize: '0.88rem', color: '#0F172A' }}>
                          {evt.title}
                        </strong>
                        <span style={{ fontSize: '0.74rem', color: '#64748B' }}>
                          {formatDate(evt.date)}
                        </span>
                      </div>
                      <p
                        style={{
                          margin: '0 0 4px',
                          fontSize: '0.82rem',
                          color: '#475569',
                        }}
                      >
                        {evt.description}
                      </p>
                      {evt.actor && (
                        <span
                          style={{
                            fontSize: '0.72rem',
                            color: '#059669',
                            fontWeight: 700,
                          }}
                        >
                          👤 {evt.actor}
                        </span>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div
                  style={{
                    textAlign: 'center',
                    padding: '30px',
                    color: '#94A3B8',
                  }}
                >
                  <p style={{ margin: 0, fontSize: '0.88rem' }}>
                    No timeline records logged yet for this animal.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: IOT MONITORING */}
          {activeTab === 'iot' && (
            <IoTMonitoringCard animalId={animalId} species={species} />
          )}
        </div>

        {/* ========================================================
            MODAL FOOTER BAR WITH DELETE & CLOSE ACTIONS
        ======================================================== */}
        <div
          style={{
            padding: '14px 24px',
            background: '#FFFFFF',
            borderTop: '1px solid #E2E8F0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <button
            type="button"
            onClick={() => {
              setDeleteError(null);
              setIsDeleteConfirmOpen(true);
            }}
            style={{
              background: '#FEF2F2',
              color: '#DC2626',
              border: '1px solid #FECDD3',
              borderRadius: '10px',
              padding: '8px 18px',
              fontSize: '0.86rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'all 0.15s ease',
            }}
          >
            🗑️ Delete Animal
          </button>

          <button
            type="button"
            onClick={onClose}
            style={{
              background: '#059669',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '10px',
              padding: '8px 24px',
              fontSize: '0.86rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Close Profile
          </button>
        </div>
      </div>

      {/* ========================================================
          DELETE CONFIRMATION DIALOG MODAL
      ======================================================== */}
      {isDeleteConfirmOpen && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            zIndex: 10000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !isDeleting) {
              setIsDeleteConfirmOpen(false);
            }
          }}
        >
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: '18px',
              maxWidth: '460px',
              width: '100%',
              padding: '24px',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
              border: '1px solid #FECDD3',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                marginBottom: '14px',
              }}
            >
              <span style={{ fontSize: '1.8rem' }}>⚠️</span>
              <div>
                <h3
                  style={{
                    fontSize: '1.2rem',
                    fontWeight: 800,
                    color: '#991B1B',
                    margin: 0,
                  }}
                >
                  Delete Animal?
                </h3>
                <span
                  style={{
                    fontSize: '0.8rem',
                    color: '#64748B',
                    fontWeight: 600,
                  }}
                >
                  Permanent Removal Warning
                </span>
              </div>
            </div>

            {deleteError && (
              <div
                style={{
                  background: '#FEF2F2',
                  border: '1px solid #FCA5A5',
                  color: '#991B1B',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  fontSize: '0.84rem',
                  marginBottom: '14px',
                }}
              >
                ⚠️ {deleteError}
              </div>
            )}

            <div
              style={{
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: '12px',
                padding: '12px 16px',
                marginBottom: '16px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  marginBottom: '4px',
                }}
              >
                <span style={{ fontSize: '1.3rem' }}>{speciesIcon}</span>
                <strong style={{ fontSize: '0.96rem', color: '#0F172A' }}>
                  {animalName}
                </strong>
              </div>
              <div
                style={{
                  display: 'flex',
                  gap: '12px',
                  fontSize: '0.78rem',
                  color: '#64748B',
                }}
              >
                <span>
                  ID:{' '}
                  <strong
                    style={{ fontFamily: 'monospace', color: '#0F172A' }}
                  >
                    {animalId}
                  </strong>
                </span>
                <span>
                  Tag:{' '}
                  <strong style={{ color: '#047857' }}>{tagId}</strong>
                </span>
              </div>
            </div>

            <p
              style={{
                fontSize: '0.86rem',
                color: '#475569',
                margin: '0 0 20px 0',
                lineHeight: 1.45,
              }}
            >
              Are you sure you want to delete this livestock record? Deleting
              this animal will permanently remove it from your farm's
              registered livestock list.
            </p>

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '10px',
              }}
            >
              <button
                type="button"
                onClick={() => setIsDeleteConfirmOpen(false)}
                disabled={isDeleting}
                style={{
                  background: '#F1F5F9',
                  color: '#475569',
                  border: '1px solid #CBD5E1',
                  borderRadius: '10px',
                  padding: '8px 18px',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                style={{
                  background: '#DC2626',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '10px',
                  padding: '8px 20px',
                  fontSize: '0.84rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(220, 38, 38, 0.25)',
                }}
              >
                {isDeleting ? '⏳ Deleting Animal...' : '🗑️ Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AnimalProfileModal;
