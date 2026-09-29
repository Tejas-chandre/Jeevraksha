import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import DealerSidebar from '../../components/dealer/DealerSidebar';
import DealerHeader from '../../components/dealer/DealerHeader';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import '../../styles/roles/FarmerAccessible.css';
import '../../styles/roles/Dealer.css';
import { apiFetch } from '../../services/apiClient';

const DealerDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useLanguage();

  const [procurementRecords, setProcurementRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Search & Filters (All, Milk, Eggs)
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');

  // Modals state
  const [selectedFarmer, setSelectedFarmer] = useState(null);
  const [selectedUnsafeProduct, setSelectedUnsafeProduct] = useState(null);

  const loadDealerData = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await apiFetch('/ml/dealer/mrl-procurement');
      if (data.success && Array.isArray(data.records)) {
        setProcurementRecords(data.records);
      } else {
        setProcurementRecords([]);
      }
    } catch (err) {
      console.error('Failed to load dealer farmer data:', err);
      setError(t('dealer.unableToLoad', 'Unable to load farmer safety records. Please try again.'));
      setProcurementRecords([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDealerData();
  }, [user]);

  // Aggregate MRL procurement records by Farmer
  const processedFarmers = useMemo(() => {
    if (!procurementRecords || procurementRecords.length === 0) return [];

    const farmerMap = new Map();

    procurementRecords.forEach((r) => {
      if (!r) return;
      const fKey = r.farmerId || r.farmerName || 'UNKNOWN_FARMER';

      if (!farmerMap.has(fKey)) {
        farmerMap.set(fKey, {
          id: r.id,
          farmerId: r.farmerId || '',
          farmerName: r.farmerName || '',
          farmName: r.farmName || '',
          village: r.village || '',
          district: r.district || '',
          state: r.state || '',
          phone: r.phone || '',
          lastVetCheck: r.prescriptionDate ? `Prescribed: ${r.prescriptionDate}` : '',
          vetDoctor: r.veterinarianName || '',
          rawRecords: [],
        });
      }

      farmerMap.get(fKey).rawRecords.push(r);
    });

    return Array.from(farmerMap.values()).map((f) => {
      const milkRecs = f.rawRecords.filter(r => {
        const p = (r.productType || r.tissue || '').toLowerCase();
        const a = (r.animalType || '').toLowerCase();
        return p.includes('milk') || a.includes('cattle') || a.includes('buffalo') || (!p.includes('egg') && !a.includes('hen'));
      });

      const eggRecs = f.rawRecords.filter(r => {
        const p = (r.productType || r.tissue || '').toLowerCase();
        const a = (r.animalType || '').toLowerCase();
        return p.includes('egg') || a.includes('poultry') || a.includes('hen');
      });

      // Evaluate Milk Status
      let milkStatusObj = { status: 'N/A', details: 'No active MRL assessment for milk.' };
      if (milkRecs.length > 0) {
        const unsafeMilk = milkRecs.find(r => r.status === 'Unsafe' || r.status === 'Warning' || (r.daysRemaining && r.daysRemaining > 0));
        if (unsafeMilk) {
          const cattleTagId = unsafeMilk.tagId || unsafeMilk.tagNo || unsafeMilk.tagNumber || unsafeMilk.billaNumber || unsafeMilk.animalId || '';
          milkStatusObj = {
            status: 'Not Safe',
            details: unsafeMilk.reason || 'Active withdrawal period or MRL residue detected.',
            reason: unsafeMilk.reason || 'Residue above MRL or active withdrawal.',
            withdrawalDate: unsafeMilk.resumeDate,
            drugName: unsafeMilk.drug || 'Antimicrobial Treatment',
            tagId: cattleTagId,
            cattleTagId: cattleTagId,
          };
        } else {
          milkStatusObj = {
            status: 'Safe',
            details: 'MRL residue verified within safe limit. Withdrawal complete.',
            withdrawalDate: null,
          };
        }
      }

      // Evaluate Egg Status
      let eggStatusObj = { status: 'N/A', details: 'No active MRL assessment for eggs.' };
      if (eggRecs.length > 0) {
        const unsafeEgg = eggRecs.find(r => r.status === 'Unsafe' || r.status === 'Warning' || (r.daysRemaining && r.daysRemaining > 0));
        if (unsafeEgg) {
          const batchNo = unsafeEgg.batchNo || unsafeEgg.batchNumber || unsafeEgg.batchId || unsafeEgg.lotNumber || unsafeEgg.flockId || unsafeEgg.animalId || '';
          eggStatusObj = {
            status: 'Not Safe',
            details: unsafeEgg.reason || 'Active withdrawal period for flock.',
            reason: unsafeEgg.reason || 'Active treatment restriction.',
            withdrawalDate: unsafeEgg.resumeDate,
            drugName: unsafeEgg.drug || 'Poultry Treatment',
            batchNo: batchNo,
            batchNumber: batchNo,
          };
        } else {
          eggStatusObj = {
            status: 'Safe',
            details: 'Flock health & MRL residue verified safe.',
            withdrawalDate: null,
          };
        }
      }

      return {
        ...f,
        products: {
          milk: milkStatusObj,
          eggs: eggStatusObj,
        },
      };
    });
  }, [procurementRecords]);

  // Product Summary Counts (Milk & Eggs)
  const summaryCounts = useMemo(() => {
    let milkSafe = 0, milkNotSafe = 0;
    let eggsSafe = 0, eggsNotSafe = 0;

    (processedFarmers || []).forEach((f) => {
      if (f?.products?.milk?.status === 'Safe') milkSafe++;
      if (f?.products?.milk?.status === 'Not Safe') milkNotSafe++;

      if (f?.products?.eggs?.status === 'Safe') eggsSafe++;
      if (f?.products?.eggs?.status === 'Not Safe') eggsNotSafe++;
    });

    return {
      milk: { safe: milkSafe, notSafe: milkNotSafe },
      eggs: { safe: eggsSafe, notSafe: eggsNotSafe },
    };
  }, [processedFarmers]);

  // Search and Filter Logic (All, Milk, Eggs)
  const filteredFarmers = useMemo(() => {
    return (processedFarmers || []).filter((f) => {
      if (!f) return false;
      const q = (searchQuery || '').toLowerCase().trim();

      const nameStr = String(f.farmerName || '').toLowerCase();
      const idStr = String(f.farmerId || '').toLowerCase();
      const farmStr = String(f.farmName || '').toLowerCase();
      const vilStr = String(f.village || '').toLowerCase();
      const distStr = String(f.district || '').toLowerCase();

      const matchesSearch =
        !q ||
        nameStr.includes(q) ||
        idStr.includes(q) ||
        farmStr.includes(q) ||
        vilStr.includes(q) ||
        distStr.includes(q);

      if (!matchesSearch) return false;

      const milkStatus = f.products?.milk?.status;
      const eggsStatus = f.products?.eggs?.status;

      if (activeFilter === 'All') return true;
      if (activeFilter === 'Milk') return milkStatus === 'Safe' || milkStatus === 'Not Safe';
      if (activeFilter === 'Eggs') return eggsStatus === 'Safe' || eggsStatus === 'Not Safe';

      return true;
    });
  }, [processedFarmers, searchQuery, activeFilter]);

  return (
    <div className="farmer-dashboard-layout">
      {/* SIDEBAR */}
      <DealerSidebar />

      {/* MAIN CONTENT AREA */}
      <main className="farmer-main-content">
        {/* TOP NAVIGATION HEADER */}
        <DealerHeader />

        {/* MAIN FEATURE SECTION CONTAINER */}
        <div style={{ background: '#FFFFFF', border: '1px solid #DDE7E3', borderRadius: '16px', padding: '24px', boxShadow: '0 4px 14px rgba(15, 23, 42, 0.03)' }}>
          
          {/* TITLE & SEARCH BAR */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px', marginBottom: '20px' }}>
            <div>
              <h2 style={{ fontSize: '1.3rem', fontWeight: 900, color: '#102A43', margin: '0 0 4px 0' }}>
                {t('dealer.portalTitle', 'Farmers & Product Safety')}
              </h2>
              <p style={{ fontSize: '0.86rem', color: '#64748B', margin: 0 }}>
                {t('dealer.portalSubtitle', "Check which farmers' milk and eggs are safe to sell or collect.")}
              </p>
            </div>

            {/* REAL-TIME SEARCH BAR */}
            <div style={{ minWidth: '280px', flex: '1 1 280px', maxWidth: '380px' }}>
              <input
                type="text"
                placeholder={t('dealer.searchPlaceholder', 'Search farmer, ID, farm, village, district...')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  width: '100%',
                  background: '#F8FAFC',
                  border: '1px solid #CBD5E1',
                  borderRadius: '10px',
                  padding: '9px 14px',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  color: '#102A43',
                  outline: 'none',
                }}
              />
            </div>
          </div>

          {/* PRODUCT FILTER BUTTONS: ALL, MILK, EGGS */}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '24px' }}>
            {[
              { id: 'All', label: t('dealer.filterAll', 'All') },
              { id: 'Milk', label: t('dealer.filterMilk', '🥛 Milk') },
              { id: 'Eggs', label: t('dealer.filterEggs', '🥚 Eggs') },
            ].map((btn) => {
              const isSelected = activeFilter === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setActiveFilter(btn.id)}
                  style={{
                    background: isSelected ? '#059669' : '#F1F5F9',
                    color: isSelected ? '#FFFFFF' : '#475569',
                    border: isSelected ? 'none' : '1px solid #CBD5E1',
                    padding: '7px 18px',
                    borderRadius: '999px',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>

          {/* 2 PRODUCT SUMMARY CARDS ROW (MILK & EGGS - REBALANCED) */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '16px',
              marginBottom: '28px',
            }}
          >
            {/* MILK SUMMARY CARD */}
            <div
              style={{
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: '14px',
                padding: '18px 20px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '1.4rem' }}>🥛</span>
                  <div>
                    <strong style={{ fontSize: '1rem', color: '#102A43', display: 'block', lineHeight: 1.2 }}>
                      {t('dealer.summaryMilkTitle', 'MILK')}
                    </strong>
                    <span style={{ fontSize: '0.78rem', color: '#64748B' }}>
                      {t('dealer.summaryMilkSub', 'Dairy Supply')}
                    </span>
                  </div>
                </div>
                <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#059669', background: '#DCFCE7', padding: '3px 10px', borderRadius: '999px' }}>
                  Daily Check
                </span>
              </div>
              <div style={{ display: 'flex', gap: '12px' }}>
                <div style={{ flex: 1, background: '#FFFFFF', border: '1px solid #BBF7D0', padding: '10px', borderRadius: '10px', textAlign: 'center' }}>
                  <span style={{ fontSize: '1.3rem', fontWeight: 900, color: '#166534', display: 'block' }}>{summaryCounts.milk.safe}</span>
                  <span style={{ fontSize: '0.76rem', fontWeight: 800, color: '#15803D' }}>
                    {t('dealer.statusSafe', 'Safe')}
                  </span>
                </div>
                <div style={{ flex: 1, background: '#FFFFFF', border: '1px solid #FECDD3', padding: '10px', borderRadius: '10px', textAlign: 'center' }}>
                  <span style={{ fontSize: '1.3rem', fontWeight: 900, color: '#991B1B', display: 'block' }}>{summaryCounts.milk.notSafe}</span>
                  <span style={{ fontSize: '0.76rem', fontWeight: 800, color: '#B91C1C' }}>
                    {t('dealer.statusNotSafe', 'Not Safe')}
                  </span>
                </div>
              </div>
            </div>

            {/* EGGS SUMMARY CARD */}
            <div
              style={{
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: '14px',
                padding: '18px 20px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '1.4rem' }}>🥚</span>
                  <div>
                    <strong style={{ fontSize: '1rem', color: '#102A43', display: 'block', lineHeight: 1.2 }}>
                      {t('dealer.summaryEggsTitle', 'EGGS')}
                    </strong>
                    <span style={{ fontSize: '0.78rem', color: '#64748B' }}>
                      {t('dealer.summaryEggsSub', 'Poultry Supply')}
                    </span>
                  </div>
                </div>
                <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#D97706', background: '#FEF3C7', padding: '3px 10px', borderRadius: '999px' }}>
                  Flock Verified
                </span>
              </div>
              <div style={{ display: 'flex', gap: '12px' }}>
                <div style={{ flex: 1, background: '#FFFFFF', border: '1px solid #BBF7D0', padding: '10px', borderRadius: '10px', textAlign: 'center' }}>
                  <span style={{ fontSize: '1.3rem', fontWeight: 900, color: '#166534', display: 'block' }}>{summaryCounts.eggs.safe}</span>
                  <span style={{ fontSize: '0.76rem', fontWeight: 800, color: '#15803D' }}>
                    {t('dealer.statusSafe', 'Safe')}
                  </span>
                </div>
                <div style={{ flex: 1, background: '#FFFFFF', border: '1px solid #FECDD3', padding: '10px', borderRadius: '10px', textAlign: 'center' }}>
                  <span style={{ fontSize: '1.3rem', fontWeight: 900, color: '#991B1B', display: 'block' }}>{summaryCounts.eggs.notSafe}</span>
                  <span style={{ fontSize: '0.76rem', fontWeight: 800, color: '#B91C1C' }}>
                    {t('dealer.statusNotSafe', 'Not Safe')}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* ERROR STATE CARD */}
          {error && (
            <div style={{ background: '#FEF2F2', border: '1px solid #FCA5A5', borderRadius: '12px', padding: '16px 20px', marginBottom: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ color: '#991B1B', fontSize: '0.88rem', fontWeight: 700 }}>
                ⚠️ {error}
              </div>
              <button
                type="button"
                onClick={loadDealerData}
                style={{ background: '#DC2626', color: '#FFFFFF', border: 'none', borderRadius: '8px', padding: '6px 14px', fontSize: '0.8rem', fontWeight: 800, cursor: 'pointer' }}
              >
                {t('dealer.retry', 'Retry 🔄')}
              </button>
            </div>
          )}

          {/* LOADING STATE SKELETON */}
          {loading ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '18px' }}>
              {[1, 2, 3].map((idx) => (
                <div key={idx} style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '14px', padding: '20px', height: '220px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div style={{ height: '20px', width: '60%', background: '#E2E8F0', borderRadius: '4px' }}></div>
                  <div style={{ height: '14px', width: '40%', background: '#E2E8F0', borderRadius: '4px' }}></div>
                  <div style={{ height: '32px', width: '100%', background: '#E2E8F0', borderRadius: '6px' }}></div>
                  <div style={{ height: '32px', width: '100%', background: '#E2E8F0', borderRadius: '6px' }}></div>
                </div>
              ))}
            </div>
          ) : (
            /* FARMER SAFETY CARDS GRID (MILK & EGGS ONLY) */
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
                gap: '18px',
              }}
            >
              {filteredFarmers.length === 0 ? (
                /* EMPTY STATE CARD */
                <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '48px 24px', background: '#F8FAFC', borderRadius: '14px', border: '1px dashed #CBD5E1', color: '#64748B' }}>
                  <span style={{ fontSize: '2.4rem', display: 'block', marginBottom: '8px' }}>👨‍🌾</span>
                  <strong style={{ fontSize: '1rem', color: '#102A43', display: 'block', marginBottom: '4px' }}>
                    {t('dealer.noRecordsFound', 'No connected farmers found.')}
                  </strong>
                  <p style={{ fontSize: '0.84rem', margin: '0 0 16px 0' }}>
                    {t('dealer.noRecordsSub', 'Try clearing your search query or selecting a different product filter.')}
                  </p>
                  <button
                    type="button"
                    onClick={() => { setSearchQuery(''); setActiveFilter('All'); }}
                    style={{ background: '#059669', color: '#FFFFFF', border: 'none', borderRadius: '8px', padding: '8px 18px', fontSize: '0.84rem', fontWeight: 800, cursor: 'pointer' }}
                  >
                    {t('dealer.resetFilters', 'Reset Filters & Search 🔄')}
                  </button>
                </div>
              ) : (
                filteredFarmers.map((farmer) => {
                  const hasUnsafe =
                    farmer.products?.milk?.status === 'Not Safe' ||
                    farmer.products?.eggs?.status === 'Not Safe';

                  return (
                    <div
                      key={farmer.id || farmer.farmerId}
                      style={{
                        background: hasUnsafe ? '#FFFDFD' : '#FFFFFF',
                        border: `1px solid ${hasUnsafe ? '#FECDD3' : '#E2E8F0'}`,
                        borderRadius: '14px',
                        padding: '18px',
                        boxShadow: '0 2px 8px rgba(15, 23, 42, 0.03)',
                        display: 'flex',
                        flexDirection: 'column',
                        justify: 'space-between',
                      }}
                    >
                      <div>
                        {/* FARMER HEADER */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
                          <div>
                            <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#102A43', margin: '0 0 2px 0' }}>
                              {farmer.farmerName}
                            </h4>
                            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0284C7' }}>
                              ID: {farmer.farmerId}
                            </span>
                          </div>
                          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#475569', background: '#F1F5F9', padding: '3px 8px', borderRadius: '6px' }}>
                            📍 {farmer.village}, {farmer.district}
                          </span>
                        </div>

                        <p style={{ fontSize: '0.82rem', color: '#475569', margin: '0 0 12px 0', fontWeight: 600 }}>
                          🏢 {farmer.farmName}
                        </p>

                        {/* PRODUCT SAFETY STATUS BADGES (MILK & EGGS ONLY) */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '14px' }}>
                          
                          {/* MILK BADGE */}
                          <div
                            onClick={() => farmer.products?.milk?.status === 'Not Safe' && setSelectedUnsafeProduct({ type: t('dealer.summaryMilkTitle', 'Milk'), ...farmer.products.milk, farmer })}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '8px 10px',
                              borderRadius: '8px',
                              background: farmer.products?.milk?.status === 'Not Safe' ? '#FEF2F2' : farmer.products?.milk?.status === 'Safe' ? '#F0FDF4' : '#F8FAFC',
                              border: `1px solid ${farmer.products?.milk?.status === 'Not Safe' ? '#FCA5A5' : farmer.products?.milk?.status === 'Safe' ? '#BBF7D0' : '#E2E8F0'}`,
                              cursor: farmer.products?.milk?.status === 'Not Safe' ? 'pointer' : 'default',
                            }}
                          >
                            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#102A43' }}>🥛 Milk</span>
                            {farmer.products?.milk?.status === 'Safe' ? (
                              <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#166534', background: '#DCFCE7', padding: '2px 8px', borderRadius: '999px' }}>
                                {t('dealer.statusSafeToCollect', '🟢 SAFE TO COLLECT')}
                              </span>
                            ) : farmer.products?.milk?.status === 'Not Safe' ? (
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '2px' }}>
                                <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#991B1B', background: '#FEE2E2', padding: '2px 8px', borderRadius: '999px' }}>
                                  {t('dealer.statusNotSafeToSell', '🔴 NOT SAFE TO SELL')}
                                </span>
                                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#B91C1C' }}>
                                  Cattle Tag ID: {farmer.products.milk.tagId || 'Identifier unavailable'}
                                </span>
                              </div>
                            ) : (
                              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#DC2626', background: '#FEE2E2', padding: '2px 8px', borderRadius: '999px' }}>
                                🔴 MRL RESULT UNAVAILABLE
                              </span>
                            )}
                          </div>

                          {/* EGGS BADGE */}
                          <div
                            onClick={() => farmer.products?.eggs?.status === 'Not Safe' && setSelectedUnsafeProduct({ type: t('dealer.summaryEggsTitle', 'Eggs'), ...farmer.products.eggs, farmer })}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '8px 10px',
                              borderRadius: '8px',
                              background: farmer.products?.eggs?.status === 'Not Safe' ? '#FEF2F2' : farmer.products?.eggs?.status === 'Safe' ? '#F0FDF4' : '#FEF2F2',
                              border: `1px solid ${farmer.products?.eggs?.status === 'Not Safe' ? '#FCA5A5' : farmer.products?.eggs?.status === 'Safe' ? '#BBF7D0' : '#FCA5A5'}`,
                              cursor: farmer.products?.eggs?.status === 'Not Safe' ? 'pointer' : 'default',
                            }}
                          >
                            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#102A43' }}>🥚 Eggs</span>
                            {farmer.products?.eggs?.status === 'Safe' ? (
                              <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#166534', background: '#DCFCE7', padding: '2px 8px', borderRadius: '999px' }}>
                                {t('dealer.statusSafeToCollect', '🟢 SAFE TO COLLECT')}
                              </span>
                            ) : farmer.products?.eggs?.status === 'Not Safe' ? (
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '2px' }}>
                                <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#991B1B', background: '#FEE2E2', padding: '2px 8px', borderRadius: '999px' }}>
                                  {t('dealer.statusNotSafeToSell', '🔴 NOT SAFE TO SELL')}
                                </span>
                                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#B91C1C' }}>
                                  Batch No: {farmer.products.eggs.batchNo || 'Identifier unavailable'}
                                </span>
                              </div>
                            ) : (
                              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#DC2626', background: '#FEE2E2', padding: '2px 8px', borderRadius: '999px' }}>
                                🔴 MRL RESULT UNAVAILABLE
                              </span>
                            )}
                          </div>
                        </div>

                        {/* WARNING DETAILS FOR UNSAFE PRODUCTS */}
                        {hasUnsafe && (
                          <div style={{ background: '#FEF2F2', border: '1px solid #FECDD3', borderRadius: '8px', padding: '10px', marginBottom: '12px' }}>
                            <strong style={{ fontSize: '0.76rem', color: '#991B1B', display: 'block', marginBottom: '2px' }}>
                              {t('dealer.residueWarningTitle', '⚠ Residue above MRL / Active Withdrawal')}
                            </strong>
                            <p style={{ fontSize: '0.75rem', color: '#7F1D1D', margin: '0 0 4px 0', lineHeight: 1.3 }}>
                              {t('dealer.doNotSellOrCollect', 'Do not sell or collect until cleared.')}
                            </p>
                            {farmer.products?.milk?.status === 'Not Safe' && farmer.products?.milk?.tagId && (
                              <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#991B1B', display: 'block' }}>
                                Cattle Tag ID: {farmer.products.milk.tagId}
                              </span>
                            )}
                            {farmer.products?.eggs?.status === 'Not Safe' && farmer.products?.eggs?.batchNo && (
                              <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#991B1B', display: 'block' }}>
                                Batch No: {farmer.products.eggs.batchNo}
                              </span>
                            )}
                            {farmer.products?.milk?.withdrawalDate && (
                              <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#991B1B', display: 'block' }}>
                                {t('dealer.withdrawalActiveUntil', 'Withdrawal active until:')} {farmer.products.milk.withdrawalDate}
                              </span>
                            )}
                            {farmer.products?.eggs?.withdrawalDate && (
                              <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#991B1B', display: 'block' }}>
                                {t('dealer.withdrawalActiveUntil', 'Withdrawal active until:')} {farmer.products.eggs.withdrawalDate}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* CARD FOOTER */}
                      <div style={{ paddingTop: '10px', borderTop: '1px solid #F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: '0.75rem', color: '#64748B' }}>
                          {t('dealer.lastVetCheck', 'Audit Date:')} <strong>{farmer.lastVetCheck}</strong>
                        </span>

                        <button
                          type="button"
                          onClick={() => navigate(`/dealer/farmer/${farmer.farmerId}`)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#059669',
                            fontSize: '0.8rem',
                            fontWeight: 800,
                            cursor: 'pointer',
                            padding: 0,
                          }}
                        >
                          {t('dealer.viewFarmerDetails', 'View Farmer Details →')}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* INTERACTIVE FARMER DETAILS MODAL */}
        {selectedFarmer && (
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(15, 23, 42, 0.5)',
              backdropFilter: 'blur(3px)',
              zIndex: 1000,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px',
            }}
            onClick={() => setSelectedFarmer(null)}
          >
            <div
              style={{
                background: '#FFFFFF',
                borderRadius: '16px',
                maxWidth: '520px',
                width: '100%',
                padding: '24px',
                boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)',
                border: '1px solid #E2E8F0',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                <div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 900, color: '#102A43', margin: '0 0 2px 0' }}>
                    {selectedFarmer.farmerName}
                  </h3>
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0284C7' }}>
                    Farmer ID: {selectedFarmer.farmerId}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedFarmer(null)}
                  style={{ background: '#F1F5F9', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', fontSize: '1rem', color: '#475569' }}
                >
                  ✕
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '0.86rem', color: '#334155', marginBottom: '20px' }}>
                <div style={{ background: '#F8FAFC', padding: '12px', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                  <strong>🏢 {t('dealer.farmName', 'Farm Name:')}</strong> {selectedFarmer.farmName}<br />
                  <strong>📍 {t('dealer.location', 'Location:')}</strong> {selectedFarmer.village}, {selectedFarmer.district}, {selectedFarmer.state}<br />
                  <strong>📞 {t('dealer.contactPhone', 'Contact Phone:')}</strong> {selectedFarmer.phone || 'Connected Account'}
                </div>

                <div style={{ background: '#F8FAFC', padding: '12px', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                  <strong>🩺 {t('dealer.lastVetCheck', 'Last Veterinary Audit:')}</strong> {selectedFarmer.lastVetCheck}<br />
                  <strong>👨‍⚕️ {t('dealer.attendingVet', 'Attending Vet Officer:')}</strong> {selectedFarmer.vetDoctor}
                </div>

                <div>
                  <strong style={{ display: 'block', marginBottom: '6px', color: '#102A43' }}>{t('dealer.productSafetyOverview', 'Product Safety Overview:')}</strong>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem' }}>
                      <span>🥛 {t('dealer.milkProcurement', 'Milk Procurement:')}</span>
                      <div style={{ textAlign: 'right' }}>
                        <strong style={{ color: selectedFarmer.products?.milk?.status === 'Safe' ? '#166534' : '#991B1B' }}>
                          {selectedFarmer.products?.milk?.status}
                        </strong>
                        {selectedFarmer.products?.milk?.status === 'Not Safe' && selectedFarmer.products?.milk?.tagId && (
                          <span style={{ fontSize: '0.74rem', color: '#991B1B', display: 'block' }}>
                            (Tag: {selectedFarmer.products.milk.tagId})
                          </span>
                        )}
                      </div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem' }}>
                      <span>🥚 {t('dealer.eggsProcurement', 'Eggs Procurement:')}</span>
                      <div style={{ textAlign: 'right' }}>
                        <strong style={{ color: selectedFarmer.products?.eggs?.status === 'Safe' ? '#166534' : '#991B1B' }}>
                          {selectedFarmer.products?.eggs?.status}
                        </strong>
                        {selectedFarmer.products?.eggs?.status === 'Not Safe' && selectedFarmer.products?.eggs?.batchNo && (
                          <span style={{ fontSize: '0.74rem', color: '#991B1B', display: 'block' }}>
                            (Batch: {selectedFarmer.products.eggs.batchNo})
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setSelectedFarmer(null)}
                  style={{ background: '#059669', color: '#FFFFFF', border: 'none', borderRadius: '8px', padding: '8px 18px', fontSize: '0.84rem', fontWeight: 800, cursor: 'pointer' }}
                >
                  {t('dealer.closeDetails', 'Close Details')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* INTERACTIVE UNSAFE PRODUCT REASON MODAL */}
        {selectedUnsafeProduct && (
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(15, 23, 42, 0.5)',
              backdropFilter: 'blur(3px)',
              zIndex: 1000,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px',
            }}
            onClick={() => setSelectedUnsafeProduct(null)}
          >
            <div
              style={{
                background: '#FFFFFF',
                borderRadius: '16px',
                maxWidth: '480px',
                width: '100%',
                padding: '24px',
                boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)',
                border: '1px solid #FCA5A5',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                <div>
                  <span style={{ fontSize: '0.74rem', fontWeight: 800, background: '#FEE2E2', color: '#991B1B', padding: '3px 8px', borderRadius: '6px' }}>
                    {t('dealer.criticalRestriction', 'CRITICAL SAFETY RESTRICTION')}
                  </span>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 900, color: '#991B1B', margin: '4px 0 0 0' }}>
                    🔴 {selectedUnsafeProduct.type} Restricted
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedUnsafeProduct(null)}
                  style={{ background: '#F1F5F9', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', fontSize: '1rem', color: '#475569' }}
                >
                  ✕
                </button>
              </div>

              <div style={{ background: '#FEF2F2', border: '1px solid #FECDD3', borderRadius: '12px', padding: '14px', marginBottom: '16px' }}>
                <strong style={{ fontSize: '0.86rem', color: '#991B1B', display: 'block', marginBottom: '4px' }}>
                  {selectedUnsafeProduct.reason || 'Active Withdrawal Restriction'}
                </strong>
                <p style={{ fontSize: '0.82rem', color: '#7F1D1D', margin: '0 0 8px 0', lineHeight: 1.4 }}>
                  {selectedUnsafeProduct.details}
                </p>
                {selectedUnsafeProduct.tagId && (
                  <div style={{ fontSize: '0.78rem', color: '#991B1B', marginTop: '6px' }}>
                    <strong>Cattle Tag ID:</strong> {selectedUnsafeProduct.tagId}
                  </div>
                )}
                {selectedUnsafeProduct.batchNo && (
                  <div style={{ fontSize: '0.78rem', color: '#991B1B', marginTop: '6px' }}>
                    <strong>Batch No:</strong> {selectedUnsafeProduct.batchNo}
                  </div>
                )}
                {selectedUnsafeProduct.drugName && (
                  <div style={{ fontSize: '0.78rem', color: '#991B1B', marginTop: '6px' }}>
                    <strong>Administered Drug:</strong> {selectedUnsafeProduct.drugName}<br />
                    <strong>Withdrawal End Date:</strong> {selectedUnsafeProduct.withdrawalDate}
                  </div>
                )}
              </div>

              <div style={{ fontSize: '0.82rem', color: '#475569', marginBottom: '16px' }}>
                <strong>Farmer:</strong> {selectedUnsafeProduct.farmer?.farmerName} ({selectedUnsafeProduct.farmer?.farmerId})<br />
                <strong>Farm:</strong> {selectedUnsafeProduct.farmer?.farmName}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setSelectedUnsafeProduct(null)}
                  style={{ background: '#DC2626', color: '#FFFFFF', border: 'none', borderRadius: '8px', padding: '8px 18px', fontSize: '0.84rem', fontWeight: 800, cursor: 'pointer' }}
                >
                  {t('dealer.acknowledgeRestriction', 'Acknowledge Restriction')}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default DealerDashboard;
