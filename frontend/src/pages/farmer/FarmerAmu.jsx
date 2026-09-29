import React, { useState, useEffect } from 'react';
import FarmerSidebar from '../../components/farmer/FarmerSidebar';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { apiFetch } from '../../services/apiClient';

const FarmerAmu = () => {
  const { user } = useAuth();
  const { t } = useLanguage();

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAnimalFilter, setSelectedAnimalFilter] = useState('All');
  const [fetchError, setFetchError] = useState('');

  useEffect(() => {
    fetchFarmerAmuRecords();
  }, [user]);

  const fetchFarmerAmuRecords = async () => {
    setLoading(true);
    setFetchError('');
    try {
      const data = await apiFetch('/ml/amu/history');
      if (data.success && Array.isArray(data.records)) {
        // Filter strictly AMU records (model: AMU ML Model or contains recommendedDose)
        const amuOnly = data.records.filter(r => r.model === 'AMU ML Model' || r.recommendedDose !== undefined || r.maxTreatmentDays !== undefined);
        setRecords(amuOnly);
      } else {
        setRecords([]);
      }
    } catch (err) {
      console.error("Error fetching farmer AMU history:", err);
      setFetchError(t('farmer.unableToLoadAmu', 'Unable to load AMU assessment history.'));
      setRecords([]);
    } finally {
      setLoading(false);
    }
  };

  const animalIds = Array.from(new Set(records.map(r => r.animalId).filter(Boolean)));

  const filteredRecords = records.filter(r => {
    if (selectedAnimalFilter === 'All') return true;
    return r.animalId === selectedAnimalFilter;
  });

  return (
    <div className="farmer-dashboard-layout" style={{ background: '#F5FAF7', minHeight: '100vh' }}>
      <FarmerSidebar />
      <main className="farmer-main-content" style={{ padding: '24px' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* HEADER CARD */}
          <div style={{ background: 'linear-gradient(135deg, #064E3B 0%, #047857 100%)', borderRadius: '16px', padding: '24px', color: '#FFFFFF', boxShadow: '0 8px 20px rgba(4, 120, 87, 0.2)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <span style={{ fontSize: '0.78rem', fontWeight: 800, background: 'rgba(255, 255, 255, 0.2)', padding: '4px 12px', borderRadius: '999px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {t('farmer.readOnlyTitle', 'FARMER PORTAL • READ-ONLY AUDIT')}
                </span>
                <h1 style={{ fontSize: '1.6rem', fontWeight: 900, margin: '8px 0 4px 0' }}>
                  💊 {t('farmer.amuAssessmentTitle', 'Antimicrobial Usage (AMU) Prescriptions')}
                </h1>
                <p style={{ fontSize: '0.9rem', color: '#D1FAE5', margin: 0, maxWidth: '750px' }}>
                  {t('farmer.amuDesc', 'View official veterinary antimicrobial prescriptions and AI evaluation results generated for your livestock.')}
                </p>
              </div>

              <div style={{ background: 'rgba(255, 255, 255, 0.15)', border: '1px solid rgba(255, 255, 255, 0.3)', borderRadius: '12px', padding: '10px 18px', textAlign: 'right' }}>
                <span style={{ fontSize: '0.76rem', color: '#A7F3D0', fontWeight: 700, display: 'block' }}>SECURITY LEVEL</span>
                <strong style={{ fontSize: '0.95rem', fontWeight: 900, color: '#FFFFFF' }}>🔒 READ ONLY VERIFIED</strong>
              </div>
            </div>
          </div>

          {/* ANIMAL FILTER ROW */}
          <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '14px', padding: '18px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <label style={{ fontSize: '0.82rem', fontWeight: 800, color: '#475569', display: 'block', marginBottom: '4px' }}>
                FILTER BY ANIMAL
              </label>
              <select
                className="form-input"
                style={{ fontWeight: 700, width: '260px' }}
                value={selectedAnimalFilter}
                onChange={(e) => setSelectedAnimalFilter(e.target.value)}
              >
                <option value="All">🐄 All Livestock Animals ({records.length})</option>
                {animalIds.map(id => (
                  <option key={id} value={id}>🏷️ Tag / ID: {id}</option>
                ))}
              </select>
            </div>
            <div style={{ fontSize: '0.86rem', color: '#64748B', fontWeight: 700 }}>
              Official Veterinary AMU Records
            </div>
          </div>

          {/* RECORDS LIST */}
          {fetchError ? (
            <div style={{ background: '#FEF2F2', border: '1px solid #FCA5A5', padding: '32px', borderRadius: '16px', textAlign: 'center' }}>
              <span style={{ fontSize: '2.5rem' }}>⚠️</span>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#991B1B', marginTop: '8px' }}>
                {fetchError}
              </h3>
              <button
                type="button"
                className="btn-primary-green-auto"
                style={{ marginTop: '16px', padding: '10px 24px', fontWeight: 800 }}
                onClick={fetchFarmerAmuRecords}
              >
                Retry 🔄
              </button>
            </div>
          ) : loading ? (
            <div style={{ background: '#FFFFFF', padding: '40px', borderRadius: '16px', textAlign: 'center', border: '1px solid #E2E8F0' }}>
              <div className="spinner-border text-success" role="status"></div>
              <p style={{ marginTop: '12px', color: '#64748B', fontWeight: 700 }}>{t('farmer.loadingAmu', 'Loading AMU prescriptions...')}</p>
            </div>
          ) : filteredRecords.length === 0 ? (
            <div style={{ background: '#FFFFFF', padding: '48px', borderRadius: '16px', textAlign: 'center', border: '1px dashed #CBD5E1' }}>
              <span style={{ fontSize: '3rem' }}>💊</span>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#334155', marginTop: '12px' }}>{t('farmer.noAmuRecords', 'No AMU records found')}</h3>
              <p style={{ color: '#64748B', fontSize: '0.9rem' }}>{t('farmer.noAmuDesc', 'Antimicrobial usage records will appear here automatically after an attending veterinarian creates an antimicrobial prescription for your animal.')}</p>
            </div>
          ) : (
            filteredRecords.map(record => {
              const isNormal = record.status === 'Normal';
              return (
                <div key={record.id} style={{ background: '#FFFFFF', border: `2px solid ${isNormal ? '#10B981' : '#F59E0B'}`, borderRadius: '16px', overflow: 'hidden', boxShadow: '0 6px 20px rgba(15, 23, 42, 0.06)' }}>
                  
                  {/* CARD HEADER */}
                  <div style={{ background: isNormal ? '#F0FDF4' : '#FFFBEB', padding: '16px 24px', borderBottom: `1px solid ${isNormal ? '#A7F3D0' : '#FDE68A'}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                    <div>
                      <span style={{ fontSize: '0.78rem', fontWeight: 900, color: isNormal ? '#065F46' : '#92400E', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        FARMER: {record.farmerName || user?.fullName || 'Farmer'} • ANIMAL ID: {record.animalId} ({record.animalType || 'Livestock'})
                      </span>
                      <h3 style={{ fontSize: '1.2rem', fontWeight: 900, color: '#0F172A', margin: '2px 0 0 0' }}>
                        💊 {record.drug} ({record.doseMl} ml • {record.treatmentDays} Days Duration)
                      </h3>
                      <span style={{ fontSize: '0.8rem', color: '#64748B', fontWeight: 700 }}>Prescription Date: {record.prescriptionDate}</span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ padding: '6px 16px', borderRadius: '999px', fontSize: '0.88rem', fontWeight: 900, background: isNormal ? '#DCFCE7' : '#FEF3C7', color: isNormal ? '#166534' : '#92400E', border: `1px solid ${isNormal ? '#86EFAC' : '#FCD34D'}` }}>
                        AMU STATUS: {record.status || 'Evaluated'}
                      </span>
                    </div>
                  </div>

                  {/* CARD BODY */}
                  <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '20px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                        <div>
                          <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                            🧪 AMU Evaluation Detail
                          </h4>
                          <span style={{ fontSize: '0.72rem', color: '#059669', fontWeight: 700 }}>Generated by AMU ML Model</span>
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', fontSize: '0.88rem' }}>
                        <div>
                          <span style={{ color: '#64748B', display: 'block', fontSize: '0.76rem', fontWeight: 700 }}>AMU RISK SCORE</span>
                          <strong style={{ color: '#7C3AED', fontSize: '1.2rem', fontWeight: 900 }}>{record.riskScore} / 100</strong>
                        </div>

                        <div>
                          <span style={{ color: '#64748B', display: 'block', fontSize: '0.76rem', fontWeight: 700 }}>TARGET TISSUE</span>
                          <strong style={{ color: '#0F172A', fontWeight: 800 }}>{record.tissue || 'Milk'}</strong>
                        </div>

                        <div>
                          <span style={{ color: '#64748B', display: 'block', fontSize: '0.76rem', fontWeight: 700 }}>RECOMMENDED DOSE</span>
                          <strong style={{ color: '#334155' }}>{record.recommendedDose || 2.0} ml/100kg</strong>
                        </div>

                        <div>
                          <span style={{ color: '#64748B', display: 'block', fontSize: '0.76rem', fontWeight: 700 }}>MAX TREATMENT DAYS</span>
                          <strong style={{ color: '#334155' }}>{record.maxTreatmentDays || 7} Days</strong>
                        </div>

                        <div>
                          <span style={{ color: '#64748B', display: 'block', fontSize: '0.76rem', fontWeight: 700 }}>FSSAI COMPLIANCE</span>
                          <strong style={{ color: isNormal ? '#059669' : '#D97706', fontWeight: 800 }}>{record.fssaiCompliance || 'Compliant'}</strong>
                        </div>
                      </div>

                      <div style={{ marginTop: '16px', paddingTop: '12px', borderTop: '1px solid #E2E8F0', fontSize: '0.84rem', color: '#475569' }}>
                        <span>💡 <strong>Reason & Guidelines:</strong> {record.reason || record.fssaiRule || 'Veterinary prescription evaluated according to recommended dosage guidelines.'}</span>
                      </div>
                    </div>
                  </div>

                  {/* FOOTER */}
                  <div style={{ background: '#F1F5F9', padding: '12px 24px', borderTop: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.8rem', color: '#475569' }}>
                    <span>Prescription ID: <strong>{record.prescriptionId || record.id}</strong></span>
                    <span style={{ fontWeight: 800, color: '#059669' }}>🔒 Verified Read-Only Record</span>
                  </div>

                </div>
              );
            })
          )}

        </div>
      </main>
    </div>
  );
};

export default FarmerAmu;
