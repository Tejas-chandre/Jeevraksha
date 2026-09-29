import React, { useState, useEffect } from 'react';
import FarmerSidebar from '../../components/farmer/FarmerSidebar';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { apiFetch } from '../../services/apiClient';

const FarmerAmuMrl = () => {
  const { user } = useAuth();
  const { t } = useLanguage();

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAnimalFilter, setSelectedAnimalFilter] = useState('All');

  const [fetchError, setFetchError] = useState('');

  useEffect(() => {
    fetchFarmerAmuMrlRecords();
  }, [user]);

  const fetchFarmerAmuMrlRecords = async () => {
    setLoading(true);
    setFetchError('');
    try {
      const data = await apiFetch('/ml/amu/history');
      if (data.success && Array.isArray(data.records)) {
        setRecords(data.records);
      } else {
        setRecords([]);
      }
    } catch (err) {
      console.error("Error fetching farmer AMU/MRL history:", err);
      setFetchError(t('farmer.unableToLoad', 'Unable to load AMU/MRL assessments.'));
      setRecords([]);
    } finally {
      setLoading(false);
    }
  };

  const animalIds = Array.from(new Set(records.map(r => r.animalId)));

  const filteredRecords = records.filter(r => {
    if (selectedAnimalFilter === 'All') return true;
    return r.animalId === selectedAnimalFilter;
  });

  return (
    <div className="farmer-dashboard-layout" style={{ background: '#F5FAF7', minHeight: '100vh' }}>
      <FarmerSidebar />
      <main className="farmer-main-content" style={{ padding: '24px' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '24px' }}>
        
        {/* HEADER NOTICE CARD */}
        <div style={{ background: 'linear-gradient(135deg, #064E3B 0%, #047857 100%)', borderRadius: '16px', padding: '24px', color: '#FFFFFF', boxShadow: '0 8px 20px rgba(4, 120, 87, 0.2)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <span style={{ fontSize: '0.78rem', fontWeight: 800, background: 'rgba(255, 255, 255, 0.2)', padding: '4px 12px', borderRadius: '999px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {t('farmer.readOnlyTitle', 'FARMER PORTAL • READ-ONLY AUDIT')}
              </span>
              <h1 style={{ fontSize: '1.6rem', fontWeight: 900, margin: '8px 0 4px 0' }}>
                🛡️ {t('farmer.amuMrlSafety', 'Antimicrobial & MRL Safety Verification')}
              </h1>
              <p style={{ fontSize: '0.9rem', color: '#D1FAE5', margin: 0, maxWidth: '750px' }}>
                {t('farmer.amuMrlDesc', 'View official Antimicrobial Usage (AMU) assessments and Maximum Residue Limit (MRL) food safety statuses for your livestock. Verified by attending veterinarians.')}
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

          <div style={{ fontSize: '0.84rem', color: '#64748B', fontWeight: 600 }}>
            Showing <strong>{filteredRecords.length}</strong> verified assessment records
          </div>
        </div>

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
              onClick={fetchFarmerAmuMrlRecords}
            >
              Retry 🔄
            </button>
          </div>
        ) : loading ? (
          <div style={{ background: '#FFFFFF', padding: '40px', borderRadius: '16px', textAlign: 'center', border: '1px solid #E2E8F0' }}>
            <div className="spinner-border text-success" role="status"></div>
            <p style={{ marginTop: '12px', color: '#64748B', fontWeight: 700 }}>{t('farmer.loadingAmuMrl', 'Loading AMU & MRL assessments...')}</p>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div style={{ background: '#FFFFFF', padding: '48px', borderRadius: '16px', textAlign: 'center', border: '1px dashed #CBD5E1' }}>
            <span style={{ fontSize: '3rem' }}>📜</span>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#334155', marginTop: '12px' }}>{t('farmer.noAssessments', 'No AMU & MRL records found')}</h3>
            <p style={{ color: '#64748B', fontSize: '0.9rem' }}>{t('farmer.noAssessmentsDesc', 'Official AMU and MRL safety records will appear here automatically after an attending veterinarian generates an antimicrobial prescription.')}</p>
          </div>
        ) : (
          filteredRecords.map(record => {
            const isMrlSafe = record.mrlStatus === 'Safe';
            return (
              <div key={record.id} style={{ background: '#FFFFFF', border: `2px solid ${isMrlSafe ? '#10B981' : '#EF4444'}`, borderRadius: '16px', overflow: 'hidden', boxShadow: '0 6px 20px rgba(15, 23, 42, 0.06)' }}>
                
                {/* RECORD CARD HEADER */}
                <div style={{ background: isMrlSafe ? '#F0FDF4' : '#FEF2F2', padding: '16px 24px', borderBottom: `1px solid ${isMrlSafe ? '#A7F3D0' : '#FCA5A5'}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <span style={{ fontSize: '0.78rem', fontWeight: 900, color: isMrlSafe ? '#065F46' : '#991B1B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      ANIMAL TAG / ID: {record.animalId} • {record.animalType || 'Livestock'}
                    </span>
                    <h3 style={{ fontSize: '1.2rem', fontWeight: 900, color: '#0F172A', margin: '2px 0 0 0' }}>
                      💊 {record.drug} ({record.doseMl} ml • {record.treatmentDays} Days Duration)
                    </h3>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ padding: '6px 16px', borderRadius: '999px', fontSize: '0.88rem', fontWeight: 900, background: isMrlSafe ? '#DCFCE7' : '#FEE2E2', color: isMrlSafe ? '#166534' : '#991B1B', border: `1px solid ${isMrlSafe ? '#86EFAC' : '#FCA5A5'}` }}>
                      {isMrlSafe ? '🟢 SAFE TO COLLECT' : '🔴 DO NOT COLLECT'}
                    </span>
                  </div>
                </div>

                {/* RECORD BODY */}
                <div style={{ padding: '24px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px' }}>
                  
                  {/* LEFT: AMU ASSESSMENT CARD */}
                  <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '20px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                      <div>
                        <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                          🧪 AMU Assessment
                        </h4>
                        <span style={{ fontSize: '0.72rem', color: '#059669', fontWeight: 700 }}>Generated by AMU ML Model</span>
                      </div>
                      <span style={{ fontSize: '0.78rem', fontWeight: 800, padding: '4px 10px', borderRadius: '6px', background: record.status === 'Normal' ? '#DCFCE7' : '#FEF3C7', color: record.status === 'Normal' ? '#166534' : '#92400E' }}>
                        Status: {record.status}
                      </span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '0.86rem' }}>
                      <div>
                        <span style={{ color: '#64748B', display: 'block', fontSize: '0.76rem', fontWeight: 700 }}>AMU RISK SCORE</span>
                        <strong style={{ color: '#7C3AED', fontSize: '1.1rem', fontWeight: 900 }}>{record.riskScore} / 100</strong>
                      </div>

                      <div>
                        <span style={{ color: '#64748B', display: 'block', fontSize: '0.76rem', fontWeight: 700 }}>TARGET TISSUE</span>
                        <strong style={{ color: '#0F172A', fontWeight: 800 }}>{record.tissue || 'Milk'}</strong>
                      </div>

                      <div>
                        <span style={{ color: '#64748B', display: 'block', fontSize: '0.76rem', fontWeight: 700 }}>REC. DOSE</span>
                        <strong style={{ color: '#334155' }}>{record.recommendedDose || 2.0} ml/100kg</strong>
                      </div>

                      <div>
                        <span style={{ color: '#64748B', display: 'block', fontSize: '0.76rem', fontWeight: 700 }}>MAX DAYS</span>
                        <strong style={{ color: '#334155' }}>{record.maxTreatmentDays || 7} Days</strong>
                      </div>
                    </div>
                  </div>

                  {/* RIGHT: MRL ASSESSMENT CARD */}
                  <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '20px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                      <div>
                        <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                          🔬 MRL Residue Status
                        </h4>
                        <span style={{ fontSize: '0.72rem', color: '#059669', fontWeight: 700 }}>Generated by MRL ML Model</span>
                      </div>
                      <span style={{ fontSize: '0.78rem', fontWeight: 800, padding: '4px 10px', borderRadius: '6px', background: isMrlSafe ? '#DCFCE7' : '#FEE2E2', color: isMrlSafe ? '#166534' : '#991B1B' }}>
                        MRL: {record.mrlStatus || 'Unsafe'}
                      </span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '0.86rem' }}>
                      <div>
                        <span style={{ color: '#64748B', display: 'block', fontSize: '0.76rem', fontWeight: 700 }}>WITHDRAWAL PERIOD</span>
                        <strong style={{ color: '#059669', fontSize: '1.1rem', fontWeight: 900 }}>{record.withdrawalPeriod || 7} Days</strong>
                      </div>

                      <div>
                        <span style={{ color: '#64748B', display: 'block', fontSize: '0.76rem', fontWeight: 700 }}>ESTIMATED RESIDUE</span>
                        <strong style={{ color: isMrlSafe ? '#059669' : '#DC2626', fontWeight: 800 }}>
                          {record.estimatedResidue || 150} {record.unit || 'µg/kg'} (Limit: {record.mrlLimit || 100})
                        </strong>
                      </div>

                      <div style={{ gridColumn: 'span 2' }}>
                        <span style={{ color: '#64748B', display: 'block', fontSize: '0.76rem', fontWeight: 700 }}>FSSAI COMPLIANCE</span>
                        <strong style={{ color: isMrlSafe ? '#059669' : '#DC2626' }}>{record.fssaiCompliance || 'Non-Compliant'}</strong>
                      </div>
                    </div>
                  </div>

                </div>

                {/* RATIONALE & LOCK FOOTER */}
                <div style={{ background: '#F1F5F9', padding: '12px 24px', borderTop: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', fontSize: '0.8rem', color: '#475569' }}>
                  <span>💡 <strong>Rationale:</strong> {record.reason || 'Veterinary prescription evaluation.'}</span>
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

export default FarmerAmuMrl;
