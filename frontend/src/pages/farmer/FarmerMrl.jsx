import React, { useState, useEffect } from 'react';
import FarmerSidebar from '../../components/farmer/FarmerSidebar';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { apiFetch } from '../../services/apiClient';

const FarmerMrl = () => {
  const { user } = useAuth();
  const { t } = useLanguage();

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAnimalFilter, setSelectedAnimalFilter] = useState('All');
  const [fetchError, setFetchError] = useState('');

  useEffect(() => {
    fetchFarmerMrlRecords();
  }, [user]);

  const fetchFarmerMrlRecords = async () => {
    setLoading(true);
    setFetchError('');
    try {
      const data = await apiFetch('/ml/mrl/history');
      if (data.success && Array.isArray(data.records)) {
        setRecords(data.records);
      } else {
        setRecords([]);
      }
    } catch (err) {
      console.error("Error fetching farmer MRL history:", err);
      setFetchError(t('farmer.unableToLoadMrl', 'Unable to load MRL food safety assessments.'));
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
          <div style={{ background: 'linear-gradient(135deg, #065F46 0%, #059669 100%)', borderRadius: '16px', padding: '24px', color: '#FFFFFF', boxShadow: '0 8px 20px rgba(5, 150, 105, 0.2)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <span style={{ fontSize: '0.78rem', fontWeight: 800, background: 'rgba(255, 255, 255, 0.2)', padding: '4px 12px', borderRadius: '999px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {t('farmer.readOnlyTitle', 'FARMER PORTAL • READ-ONLY AUDIT')}
                </span>
                <h1 style={{ fontSize: '1.6rem', fontWeight: 900, margin: '8px 0 4px 0' }}>
                  🥛 {t('farmer.mrlSafetyTitle', 'MRL Food Safety & Milk Collection Status')}
                </h1>
                <p style={{ fontSize: '0.9rem', color: '#D1FAE5', margin: 0, maxWidth: '750px' }}>
                  {t('farmer.mrlDesc', 'View Maximum Residue Limit (MRL) food safety status and supply collection authorization for your farm product.')}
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
              Official MRL Residue Safety Records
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
                onClick={fetchFarmerMrlRecords}
              >
                Retry 🔄
              </button>
            </div>
          ) : loading ? (
            <div style={{ background: '#FFFFFF', padding: '40px', borderRadius: '16px', textAlign: 'center', border: '1px solid #E2E8F0' }}>
              <div className="spinner-border text-success" role="status"></div>
              <p style={{ marginTop: '12px', color: '#64748B', fontWeight: 700 }}>{t('farmer.loadingMrl', 'Loading MRL food safety records...')}</p>
            </div>
          ) : filteredRecords.length === 0 ? (
            <div style={{ background: '#FFFFFF', padding: '48px', borderRadius: '16px', textAlign: 'center', border: '1px dashed #CBD5E1' }}>
              <span style={{ fontSize: '3rem' }}>🥛</span>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#334155', marginTop: '12px' }}>{t('farmer.noMrlRecords', 'No MRL food safety records found')}</h3>
              <p style={{ color: '#64748B', fontSize: '0.9rem' }}>{t('farmer.noMrlDesc', 'MRL residue and food safety assessments will appear here automatically after an attending veterinarian generates an antimicrobial prescription.')}</p>
            </div>
          ) : (
            filteredRecords.map(record => {
              const isMrlSafe = (record.mrlStatus === 'Safe' || record.status === 'Safe');
              const wDays = Number(record.withdrawalPeriod || record.withdrawalDays || 7);

              const pDate = new Date(record.prescriptionDate || Date.now());
              const today = new Date();
              const diffTime = today.getTime() - pDate.getTime();
              const daysElapsed = Math.max(0, Math.floor(diffTime / (1000 * 60 * 60 * 24)));
              const daysRemaining = Math.max(0, wDays - daysElapsed);
              const resumeTime = new Date(pDate.getTime() + wDays * 24 * 60 * 60 * 1000);
              const resumeDate = resumeTime.toISOString().split('T')[0];

              const canCollect = isMrlSafe && daysRemaining === 0;

              return (
                <div key={record.id} style={{ background: '#FFFFFF', border: `2px solid ${canCollect ? '#10B981' : '#EF4444'}`, borderRadius: '16px', overflow: 'hidden', boxShadow: '0 6px 20px rgba(15, 23, 42, 0.06)' }}>

                  {/* CARD HEADER */}
                  <div style={{ background: canCollect ? '#F0FDF4' : '#FEF2F2', padding: '16px 24px', borderBottom: `1px solid ${canCollect ? '#A7F3D0' : '#FCA5A5'}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                    <div>
                      <span style={{ fontSize: '0.78rem', fontWeight: 900, color: canCollect ? '#065F46' : '#991B1B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        FARMER: {record.farmerName || user?.fullName || 'Farmer'} • ANIMAL ID: {record.animalId} ({record.animalType || 'Livestock'})
                      </span>
                      <h3 style={{ fontSize: '1.2rem', fontWeight: 900, color: '#0F172A', margin: '2px 0 0 0' }}>
                        🥛 Product / Tissue: {record.tissue || 'Milk'} ({record.drug || 'Antimicrobial Treatment'})
                      </h3>
                      <span style={{ fontSize: '0.8rem', color: '#64748B', fontWeight: 700 }}>Prescription Date: {record.prescriptionDate}</span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ padding: '8px 20px', borderRadius: '999px', fontSize: '0.95rem', fontWeight: 900, background: canCollect ? '#DCFCE7' : '#FEE2E2', color: canCollect ? '#166534' : '#991B1B', border: `2px solid ${canCollect ? '#86EFAC' : '#FCA5A5'}` }}>
                        {canCollect ? '🟢 SAFE TO COLLECT / SUPPLY' : '🔴 DO NOT COLLECT / SUPPLY'}
                      </span>
                    </div>
                  </div>

                  {/* CARD BODY */}
                  <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '20px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                        <div>
                          <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                            🔬 MRL Residue Status
                          </h4>
                          <span style={{ fontSize: '0.72rem', color: '#059669', fontWeight: 700 }}>Generated by MRL ML Model</span>
                        </div>
                        <span style={{ fontSize: '0.82rem', fontWeight: 800, padding: '4px 12px', borderRadius: '6px', background: canCollect ? '#DCFCE7' : '#FEE2E2', color: canCollect ? '#166534' : '#991B1B' }}>
                          MRL Status: {record.mrlStatus || record.status || 'Unsafe'}
                        </span>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', fontSize: '0.88rem' }}>
                        <div>
                          <span style={{ color: '#64748B', display: 'block', fontSize: '0.76rem', fontWeight: 700 }}>WITHDRAWAL PERIOD</span>
                          <strong style={{ color: '#059669', fontSize: '1.1rem', fontWeight: 900 }}>{wDays} Days</strong>
                        </div>

                        <div>
                          <span style={{ color: '#64748B', display: 'block', fontSize: '0.76rem', fontWeight: 700 }}>DAYS REMAINING</span>
                          <strong style={{ color: daysRemaining > 0 ? '#DC2626' : '#059669', fontSize: '1.1rem', fontWeight: 900 }}>{daysRemaining} Days</strong>
                        </div>

                        <div>
                          <span style={{ color: '#64748B', display: 'block', fontSize: '0.76rem', fontWeight: 700 }}>COLLECTION RESUME DATE</span>
                          <strong style={{ color: '#0F172A', fontWeight: 800 }}>{resumeDate}</strong>
                        </div>

                        <div>
                          <span style={{ color: '#64748B', display: 'block', fontSize: '0.76rem', fontWeight: 700 }}>ESTIMATED RESIDUE</span>
                          <strong style={{ color: canCollect ? '#059669' : '#DC2626', fontWeight: 800 }}>
                            {record.estimatedResidue || 150} {record.unit || 'µg/kg'} (Limit: {record.mrlLimit || 100})
                          </strong>
                        </div>

                        <div>
                          <span style={{ color: '#64748B', display: 'block', fontSize: '0.76rem', fontWeight: 700 }}>FSSAI COMPLIANCE</span>
                          <strong style={{ color: canCollect ? '#059669' : '#DC2626', fontWeight: 800 }}>{record.fssaiCompliance || 'Non-Compliant'}</strong>
                        </div>
                      </div>

                      <div style={{ marginTop: '16px', paddingTop: '12px', borderTop: '1px solid #E2E8F0', fontSize: '0.84rem', color: '#475569' }}>
                        <span>💡 <strong>Reason & Safety Rule:</strong> {record.reason || record.fssaiRule || 'Product must complete withdrawal period before entering the food supply chain.'}</span>
                      </div>
                    </div>
                  </div>

                  {/* FOOTER */}
                  <div style={{ background: '#F1F5F9', padding: '12px 24px', borderTop: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.8rem', color: '#475569' }}>
                    <span>Prescription / Assessment ID: <strong>{record.id}</strong></span>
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

export default FarmerMrl;
