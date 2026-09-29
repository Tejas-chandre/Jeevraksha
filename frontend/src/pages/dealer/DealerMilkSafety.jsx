import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import DealerHeader from '../../components/dealer/DealerHeader';
import DealerSidebar from '../../components/dealer/DealerSidebar';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { apiFetch } from '../../services/apiClient';

const DealerMilkSafety = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { farmerId: routeFarmerId } = useParams();

  const [procurementRecords, setProcurementRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [productFilter, setProductFilter] = useState('All');
  const [fetchError, setFetchError] = useState('');

  useEffect(() => {
    fetchDealerMRLProcurement();
  }, [user]);

  const fetchDealerMRLProcurement = async () => {
    setLoading(true);
    setFetchError('');
    try {
      const data = await apiFetch('/ml/dealer/mrl-procurement');
      if (data.success && Array.isArray(data.records)) {
        setProcurementRecords(data.records);
      } else {
        setProcurementRecords([]);
      }
    } catch (err) {
      console.error("Error fetching dealer MRL procurement history:", err);
      setFetchError(t('dealer.unableToLoadMrl', 'Unable to load MRL procurement assessments.'));
      setProcurementRecords([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredRecords = procurementRecords.filter(r => {
    if (routeFarmerId) {
      const fId = String(r.farmerId || '').toLowerCase();
      const targetFId = String(routeFarmerId).toLowerCase();
      if (fId !== targetFId && !String(r.farmerName || '').toLowerCase().includes(targetFId)) {
        return false;
      }
    }

    const searchLower = searchTerm.toLowerCase();
    const matchesSearch =
      (r.farmerName && r.farmerName.toLowerCase().includes(searchLower)) ||
      (r.farmerId && r.farmerId.toLowerCase().includes(searchLower)) ||
      (r.farmName && r.farmName.toLowerCase().includes(searchLower)) ||
      (r.animalId && r.animalId.toLowerCase().includes(searchLower));

    if (!matchesSearch) return false;

    // Status Filter
    if (statusFilter === 'Safe' && r.status !== 'Safe') return false;
    if (statusFilter === 'Unsafe' && r.status === 'Safe') return false;

    // Product Filter
    if (productFilter === 'Milk') {
      const p = (r.productType || r.tissue || '').toLowerCase();
      if (!p.includes('milk') && !p.includes('cattle') && !p.includes('buffalo')) return false;
    }
    if (productFilter === 'Eggs') {
      const p = (r.productType || r.tissue || '').toLowerCase();
      if (!p.includes('egg') && !p.includes('poultry') && !p.includes('hen')) return false;
    }

    return true;
  });

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#F8FAFC' }}>
      <DealerSidebar />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <DealerHeader title={t('dealer.milkSafetyTitle', 'Procurement MRL & Product Safety')} />

        <div style={{ padding: '28px', maxWidth: '1400px', width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* HEADER HERO NOTICE */}
          <div style={{ background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)', borderRadius: '16px', padding: '24px', color: '#FFFFFF', boxShadow: '0 8px 24px rgba(15, 23, 42, 0.15)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
              <div>
                <span style={{ fontSize: '0.78rem', fontWeight: 800, background: 'rgba(255, 255, 255, 0.15)', padding: '4px 12px', borderRadius: '999px', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#38BDF8' }}>
                  DEALER PORTAL • CONNECTED FARMERS MRL AUDIT
                </span>
                <h1 style={{ fontSize: '1.6rem', fontWeight: 900, margin: '8px 0 4px 0' }}>
                  🥛 Product Safety & MRL Procurement Status
                </h1>
                <p style={{ fontSize: '0.9rem', color: '#94A3B8', margin: 0, maxWidth: '750px' }}>
                  Real-time Maximum Residue Limit (MRL) verification for connected farmers. Verify Milk and Egg supply safety before collection.
                </p>
              </div>

              <div style={{ background: 'rgba(255, 255, 255, 0.08)', border: '1px solid rgba(255, 255, 255, 0.2)', borderRadius: '12px', padding: '12px 20px', textAlign: 'right' }}>
                <span style={{ fontSize: '0.76rem', color: '#94A3B8', fontWeight: 700, display: 'block' }}>PRIVACY & SECURITY</span>
                <strong style={{ fontSize: '0.9rem', fontWeight: 800, color: '#38BDF8' }}>🔒 AMU Confidential • MRL Only</strong>
              </div>
            </div>
          </div>

          {/* SEARCH & FILTER BAR */}
          <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '14px', padding: '18px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap', flex: 1 }}>
              <input
                type="text"
                className="form-input"
                placeholder="🔍 Search farmer name, ID, or farm..."
                style={{ width: '280px', fontWeight: 700 }}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <label style={{ fontSize: '0.78rem', fontWeight: 800, color: '#64748B' }}>PRODUCT:</label>
                <select
                  className="form-input"
                  style={{ width: '140px', fontWeight: 700 }}
                  value={productFilter}
                  onChange={(e) => setProductFilter(e.target.value)}
                >
                  <option value="All">All Products</option>
                  <option value="Milk">🥛 Milk</option>
                  <option value="Eggs">🥚 Eggs</option>
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <label style={{ fontSize: '0.78rem', fontWeight: 800, color: '#64748B' }}>DECISION:</label>
                <select
                  className="form-input"
                  style={{ width: '190px', fontWeight: 700 }}
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="All">All Statuses ({procurementRecords.length})</option>
                  <option value="Safe">🟢 SAFE TO COLLECT</option>
                  <option value="Unsafe">🔴 DO NOT COLLECT</option>
                </select>
              </div>
            </div>

            <div style={{ fontSize: '0.86rem', color: '#64748B', fontWeight: 700 }}>
              Connected Farmers ({filteredRecords.length})
            </div>
          </div>

          {/* PROCUREMENT CARDS GRID */}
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
                onClick={fetchDealerMRLProcurement}
              >
                Retry 🔄
              </button>
            </div>
          ) : loading ? (
            <div style={{ background: '#FFFFFF', padding: '40px', borderRadius: '16px', textAlign: 'center', border: '1px solid #E2E8F0' }}>
              <div className="spinner-border text-primary" role="status"></div>
              <p style={{ marginTop: '12px', color: '#64748B', fontWeight: 700 }}>Checking MRL food safety records for connected farmers...</p>
            </div>
          ) : filteredRecords.length === 0 ? (
            <div style={{ background: '#FFFFFF', padding: '48px', borderRadius: '16px', textAlign: 'center', border: '1px dashed #CBD5E1' }}>
              <span style={{ fontSize: '3rem' }}>🥛</span>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#334155', marginTop: '12px' }}>No MRL procurement records available yet.</h3>
              <p style={{ color: '#64748B', fontSize: '0.9rem' }}>No active MRL food safety records were found matching your search query.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: '20px' }}>
              {filteredRecords.map(record => {
                const isMilkRecord = (record.productType || record.tissue || 'Milk').toLowerCase().includes('milk') || (record.animalType || '').toLowerCase().includes('cattle');
                const isEggRecord = (record.productType || record.tissue || '').toLowerCase().includes('egg') || (record.animalType || '').toLowerCase().includes('hen');

                const isSafe = record.status === 'Safe';

                return (
                  <div
                    key={record.id}
                    style={{
                      background: '#FFFFFF',
                      border: `2px solid ${isSafe ? '#10B981' : '#EF4444'}`,
                      borderRadius: '16px',
                      padding: '24px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)',
                    }}
                  >
                    <div>
                      {/* FARMER HEADER */}
                      <div style={{ borderBottom: '1px solid #F1F5F9', pb: '14px', marginBottom: '16px' }}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                          <div>
                            <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                              CONNECTED FARMER
                            </span>
                            <h3 style={{ fontSize: '1.25rem', fontWeight: 900, color: '#0F172A', margin: '2px 0 0 0' }}>
                              👨‍🌾 {record.farmerName}
                            </h3>
                            <div style={{ fontSize: '0.82rem', color: '#475569', fontWeight: 600, marginTop: '2px' }}>
                              Farmer ID: <strong>{record.farmerId}</strong> • 🏡 {record.farmName || 'Dairy Farm'}
                            </div>
                          </div>
                          <span style={{ fontSize: '0.78rem', background: '#F1F5F9', padding: '4px 10px', borderRadius: '6px', fontWeight: 800, color: '#475569' }}>
                            Tag: {record.animalId}
                          </span>
                        </div>
                      </div>

                      {/* PRODUCT SAFETY SECTIONS */}

                      {/* 1. MILK PRODUCT STATUS */}
                      <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '14px', marginBottom: '12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                          <span style={{ fontSize: '0.9rem', fontWeight: 900, color: '#0F172A' }}>
                            🥛 MILK
                          </span>
                          <span style={{ fontSize: '0.82rem', fontWeight: 900, padding: '4px 12px', borderRadius: '6px', background: isMilkRecord ? (isSafe ? '#DCFCE7' : '#FEE2E2') : '#F1F5F9', color: isMilkRecord ? (isSafe ? '#166534' : '#991B1B') : '#64748B' }}>
                            {isMilkRecord ? (isSafe ? '🟢 SAFE TO COLLECT' : '🔴 DO NOT COLLECT') : '🟢 SAFE TO COLLECT (No Active Treatment)'}
                          </span>
                        </div>

                        {isMilkRecord && !isSafe && (
                          <div style={{ fontSize: '0.8rem', color: '#991B1B', background: '#FEF2F2', padding: '8px 12px', borderRadius: '6px', marginTop: '6px' }}>
                            ⚠️ MRL: {record.status} • Withdrawal Active ({record.daysRemaining} days remaining, Resumes: {record.resumeDate})
                          </div>
                        )}
                      </div>

                      {/* 2. EGGS PRODUCT STATUS */}
                      <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '14px', marginBottom: '16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                          <span style={{ fontSize: '0.9rem', fontWeight: 900, color: '#0F172A' }}>
                            🥚 EGGS
                          </span>
                          <span style={{ fontSize: '0.82rem', fontWeight: 900, padding: '4px 12px', borderRadius: '6px', background: isEggRecord ? (isSafe ? '#DCFCE7' : '#FEE2E2') : '#FEF2F2', color: isEggRecord ? (isSafe ? '#166534' : '#991B1B') : '#991B1B' }}>
                            {isEggRecord ? (isSafe ? '🟢 SAFE TO COLLECT' : '🔴 DO NOT COLLECT') : '🔴 MRL RESULT UNAVAILABLE'}
                          </span>
                        </div>

                        {isEggRecord && !isSafe && (
                          <div style={{ fontSize: '0.8rem', color: '#991B1B', background: '#FEF2F2', padding: '8px 12px', borderRadius: '6px', marginTop: '6px' }}>
                            ⚠️ MRL: {record.status} • Withdrawal Active ({record.daysRemaining} days remaining)
                          </div>
                        )}
                      </div>

                      {/* PROCUREMENT RATIONALE */}
                      <div style={{ fontSize: '0.8rem', color: '#475569', background: '#F8FAFC', padding: '10px 12px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                        💡 <strong>Rationale:</strong> {record.reason}
                      </div>

                    </div>

                    {/* CONFIDENTIAL AMU PRIVACY FOOTER */}
                    <div style={{ marginTop: '16px', paddingTop: '12px', borderTop: '1px solid #F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.76rem', color: '#94A3B8' }}>
                      <span>FSSAI: {record.fssaiCompliance || 'Compliant'}</span>
                      <span style={{ fontWeight: 700, color: '#0284C7' }}>🔒 Procurement DTO • AMU Confidential</span>
                    </div>

                  </div>
                );
              })}
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default DealerMilkSafety;
