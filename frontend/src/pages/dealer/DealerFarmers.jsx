import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import DealerSidebar from '../../components/dealer/DealerSidebar';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { dealerDataService } from '../../services/dealerDataService';
import { hydrateDealerData } from '../../services/dealerDataService';
import '../../styles/roles/Dealer.css';

const DealerFarmers = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useLanguage();

  const [connectedFarmers, setConnectedFarmers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  // Modal State
  const [selectedFarmerForDetails, setSelectedFarmerForDetails] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showRemoveConfirm, setShowRemoveConfirm] = useState(false);
  const [removing, setRemoving] = useState(false);

  const val = (v) => (v !== undefined && v !== null && String(v).trim() !== '' ? String(v) : 'Not available');

  const handleRemoveFarmerConfirm = async () => {
    if (!selectedFarmerForDetails || removing) return;

    setRemoving(true);
    try {
      const farmerId = selectedFarmerForDetails.farmerId || selectedFarmerForDetails._recordId || selectedFarmerForDetails.id;
      const current = dealerDataService.getFarmers(user?.id);
      const next = current.filter(
        (f) => f.farmerId !== farmerId && f._recordId !== farmerId && f.id !== farmerId
      );
      await dealerDataService.saveFarmers(user?.id, next);
      setConnectedFarmers(next);
      setShowRemoveConfirm(false);
      setSelectedFarmerForDetails(null);
    } catch (err) {
      console.error('Failed to remove farmer connection:', err);
      alert('Failed to remove farmer connection. Please try again.');
    } finally {
      setRemoving(false);
    }
  };
  const [verifyInput, setVerifyInput] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [searchedFarmer, setSearchedFarmer] = useState(null);
  const [searchAttempted, setSearchAttempted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const loadFarmers = async () => {
    setLoading(true);
    setFetchError('');

    try {
      if (user?.id) {
        await hydrateDealerData(user.id);
      }
      const farmers = dealerDataService.getFarmers(user?.id);
      setConnectedFarmers(farmers);
    } catch (err) {
      console.error('Failed to load dealer connected farmers:', err);
      setFetchError(
        t(
          'dealer.unableToLoad',
          'Unable to load connected farmers directory.'
        )
      );
      setConnectedFarmers(
        dealerDataService.getFarmers(user?.id)
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFarmers();
  }, [user]);

  // Handle Verify Farmer Search
  const handleVerifyFarmer = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setSearchedFarmer(null);
    setSearchAttempted(false);

    if (!verifyInput.trim()) {
      setErrorMessage('Please enter a valid Farmer ID or Mobile Number.');
      return;
    }

    setVerifying(true);
    try {
      await dealerDataService.refreshRegisteredFarmers();
      const match = dealerDataService.searchRegisteredFarmer(verifyInput);
      setSearchedFarmer(match || null);
    } catch (err) {
      console.error('Failed to refresh registered farmers:', err);
      const match = dealerDataService.searchRegisteredFarmer(verifyInput);
      setSearchedFarmer(match || null);
    } finally {
      setVerifying(false);
      setSearchAttempted(true);
    }
  };

  // Check if searched farmer is already connected
  const isAlreadyConnected = useMemo(() => {
    if (!searchedFarmer) return false;
    const targetFarmerId = String(searchedFarmer.farmerId || '').trim();
    const targetFarmId = searchedFarmer.farmId ? String(searchedFarmer.farmId).trim() : '';

    return (connectedFarmers || []).some((f) => {
      const existingFarmerId = String(f.farmerId || '').trim();
      const existingFarmId = f.farmId ? String(f.farmId).trim() : '';

      if (targetFarmerId && existingFarmerId && String(existingFarmerId) === String(targetFarmerId)) {
        return true;
      }
      if (targetFarmId && existingFarmId && String(existingFarmId) === String(targetFarmId)) {
        return true;
      }
      return false;
    });
  }, [searchedFarmer, connectedFarmers]);

  // Handle Confirm Add Farmer
  const handleAddFarmerConfirm = async () => {
    if (!searchedFarmer || isAlreadyConnected) return;

    setSaving(true);
    setErrorMessage('');

    try {
      const updatedFarmers = await dealerDataService.addFarmer(
        user.id,
        searchedFarmer
      );
      setConnectedFarmers(updatedFarmers);
      setSaving(false);
      setSuccessMessage(`✓ ${searchedFarmer.farmerName} (${searchedFarmer.farmerId}) successfully connected to your procurement network!`);
      setTimeout(() => {
        setShowAddModal(false);
        setVerifyInput('');
        setSearchedFarmer(null);
        setSearchAttempted(false);
        setSuccessMessage('');
      }, 1200);
    } catch (err) {
      console.error('Failed to add farmer:', err);
      setSaving(false);
      setErrorMessage('Failed to connect farmer. Please try again.');
    }
  };

  const getFarmerProductList = (f) => {
    if (!f) return [];

    let rawList = [];
    if (Array.isArray(f.availableProducts) && f.availableProducts.length > 0) {
      rawList = f.availableProducts;
    } else if (Array.isArray(f.products) && f.products.length > 0) {
      rawList = f.products;
    } else if (typeof f.availableProducts === 'string' && f.availableProducts.trim()) {
      rawList = f.availableProducts.split(/[,&•]/).map(s => s.trim()).filter(Boolean);
    } else if (typeof f.products === 'string' && f.products.trim()) {
      rawList = f.products.split(/[,&•]/).map(s => s.trim()).filter(Boolean);
    }

    const list = [];

    const hasMilk = rawList.some(p => String(p).toLowerCase().includes('milk')) || Boolean(f.milk || f.milkAvailable);
    const hasEggs = rawList.some(p => String(p).toLowerCase().includes('egg')) || Boolean(f.eggs || f.eggsAvailable);

    if (hasMilk) list.push({ name: 'Milk', icon: '🥛' });
    if (hasEggs) list.push({ name: 'Eggs', icon: '🥚' });

    rawList.forEach(p => {
      const str = String(p).trim();
      const lower = str.toLowerCase();
      if (!lower.includes('milk') && !lower.includes('egg') && str) {
        list.push({ name: str, icon: '📦' });
      }
    });

    return list;
  };

  // Filtered farmers list
  const filteredFarmers = useMemo(() => {
    return (connectedFarmers || []).filter((f) => {
      if (!searchTerm.trim()) return true;
      const q = searchTerm.toLowerCase();
      const name = String(f.farmerName || '').toLowerCase();
      const id = String(f.farmerId || f.farmId || '').toLowerCase();
      const vil = String(f.village || f.district || '').toLowerCase();
      return name.includes(q) || id.includes(q) || vil.includes(q);
    });
  }, [connectedFarmers, searchTerm]);

  return (
    <div className="farmer-dashboard-layout">
      <DealerSidebar />

      <main className="farmer-main-content">
        {/* PAGE HEADER */}
        <div className="flex-between" style={{ marginBottom: '20px', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ fontSize: '1.4rem', fontWeight: 900, color: '#0F172A', margin: 0, lineHeight: 1.2 }}>
              Farmer Supplier Directory
            </h1>
            <span style={{ fontSize: '0.85rem', color: '#64748B', display: 'block', marginTop: '4px' }}>
              View registered connected farmers, Farm IDs, eligible livestock products (Milk & Eggs), and MRL safety statuses.
            </span>
          </div>

          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <button
              type="button"
              onClick={() => {
                setShowAddModal(true);
                setVerifyInput('');
                setSearchedFarmer(null);
                setSearchAttempted(false);
                setErrorMessage('');
                setSuccessMessage('');
              }}
              style={{
                background: '#059669',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '10px',
                padding: '10px 20px',
                fontSize: '0.9rem',
                fontWeight: 800,
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(5, 150, 105, 0.25)',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                transition: 'all 0.15s ease',
              }}
            >
              <span style={{ fontSize: '1.1rem' }}>＋</span> Add Farmer
            </button>

            <button type="button" className="auth-inline-link" onClick={() => navigate('/dealer/dashboard')}>
              ← Back to Dashboard
            </button>
          </div>
        </div>

        {/* FILTER BAR */}
        <div className="dlr-filter-bar">
          <input
            type="text"
            className="dlr-search-input"
            placeholder="🔍 Search by Farmer Name, Farm ID, Village..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />

          <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#64748B' }}>
            Showing {filteredFarmers.length} Connected Farmer(s)
          </span>
        </div>

        {/* ERROR STATE */}
        {fetchError && (
          <div style={{ background: '#FEF2F2', border: '1px solid #FCA5A5', padding: '20px', borderRadius: '12px', marginBottom: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ color: '#991B1B', fontWeight: 700 }}>⚠️ {fetchError}</span>
            <button type="button" onClick={loadFarmers} style={{ background: '#DC2626', color: '#FFFFFF', border: 'none', padding: '6px 14px', borderRadius: '8px', fontWeight: 800, cursor: 'pointer' }}>
              Retry 🔄
            </button>
          </div>
        )}

        {/* FARMERS TABLE */}
        {loading ? (
          <div style={{ background: '#FFFFFF', padding: '40px', borderRadius: '14px', textAlign: 'center', border: '1px solid #E2E8F0' }}>
            <div className="spinner-border text-primary" role="status"></div>
            <p style={{ marginTop: '12px', color: '#64748B', fontWeight: 700 }}>Loading connected farmers directory...</p>
          </div>
        ) : (
          <div className="dlr-table-container">
            <table className="dlr-table">
              <thead>
                <tr>
                  <th>Farmer Name</th>
                  <th>Farm ID</th>
                  <th>Available Products</th>
                  <th>Location / Village</th>
                  <th>Safety & Withdrawal Status</th>
                  <th>Last Vet Check</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredFarmers.length === 0 ? (
                  <tr>
                    <td colSpan="7" style={{ textAlign: 'center', padding: '36px 20px', color: '#64748B' }}>
                      <span style={{ fontSize: '2rem', display: 'block', marginBottom: '8px' }}>👨‍🌾</span>
                      <strong>No connected farmers found.</strong>
                      <span style={{ fontSize: '0.82rem', display: 'block', marginTop: '4px' }}>
                        Click "+ Add Farmer" to verify and connect registered farmers to your network.
                      </span>
                    </td>
                  </tr>
                ) : (
                  filteredFarmers.map((f, idx) => (
                    <tr key={f.id || f.farmerId || idx}>
                      <td>
                        <strong
                          onClick={() => setSelectedFarmerForDetails(f)}
                          style={{ color: '#0284C7', cursor: 'pointer', textDecoration: 'underline', display: 'block' }}
                          title="Click to view farmer details"
                        >
                          {f.farmerName}
                        </strong>
                        {f.phone && <span style={{ fontSize: '0.74rem', color: '#64748B' }}>Phone: {f.phone}</span>}
                      </td>
                      <td>
                        <strong style={{ color: '#0284C7' }}>{f.farmId || f.farmerId}</strong>
                        <span style={{ fontSize: '0.72rem', color: '#64748B', display: 'block' }}>ID: {f.farmerId}</span>
                      </td>
                      <td>
                        {(() => {
                          const productList = getFarmerProductList(f);
                          if (!productList.length) {
                            return (
                              <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#94A3B8', fontStyle: 'italic' }}>
                                Not available
                              </span>
                            );
                          }
                          return (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
                              {productList.map((p, pIdx) => (
                                <span
                                  key={pIdx}
                                  style={{
                                    fontSize: '0.8rem',
                                    fontWeight: 700,
                                    color: '#047857',
                                    background: '#ECFDF5',
                                    border: '1px solid #A7F3D0',
                                    padding: '3px 8px',
                                    borderRadius: '6px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  <span>{p.icon}</span> {p.name}
                                </span>
                              ))}
                            </div>
                          );
                        })()}
                      </td>
                      <td>{f.village}, {f.district}</td>
                      <td>
                        {f.isRestricted ? (
                          <span className="dlr-badge-restricted" title={f.restrictionReason}>
                            🚫 Under Active AMU Withdrawal
                          </span>
                        ) : (
                          <span className="dlr-badge-safe">
                            ✓ Verified Safe for Procurement
                          </span>
                        )}
                      </td>
                      <td>{f.lastVetCheck || 'Aug 24, 2026'}</td>
                      <td>
                        <button
                          type="button"
                          className="auth-inline-link"
                          disabled={f.isRestricted}
                          onClick={() => navigate(`/dealer/farmer/${f.farmerId}`)}
                        >
                          {f.isRestricted ? 'Blocked' : '+ Procure'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* ADD FARMER MODAL */}
        {showAddModal && (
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
            onClick={() => setShowAddModal(false)}
          >
            <div
              style={{
                background: '#FFFFFF',
                borderRadius: '16px',
                maxWidth: '540px',
                width: '100%',
                padding: '24px',
                boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)',
                border: '1px solid #E2E8F0',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* MODAL HEADER */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                <div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 900, color: '#102A43', margin: '0 0 2px 0' }}>
                    Add Farmer
                  </h3>
                  <span style={{ fontSize: '0.82rem', color: '#64748B' }}>
                    Connect a registered farmer to your procurement network.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  style={{ background: '#F1F5F9', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', fontSize: '1rem', color: '#475569' }}
                >
                  ✕
                </button>
              </div>

              {/* SUCCESS TOAST */}
              {successMessage && (
                <div style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: '10px', padding: '12px 14px', color: '#166534', fontSize: '0.86rem', fontWeight: 700, marginBottom: '16px' }}>
                  {successMessage}
                </div>
              )}

              {/* ERROR TOAST */}
              {errorMessage && (
                <div style={{ background: '#FEF2F2', border: '1px solid #FCA5A5', borderRadius: '10px', padding: '12px 14px', color: '#991B1B', fontSize: '0.86rem', fontWeight: 700, marginBottom: '16px' }}>
                  ⚠️ {errorMessage}
                </div>
              )}

              {/* SEARCH & VERIFY FORM */}
              <form onSubmit={handleVerifyFarmer} style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 800, color: '#102A43', marginBottom: '6px' }}>
                  Farmer ID or Registered Mobile Number *
                </label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="text"
                    placeholder="e.g. JVR-FRM-1001 or 9822012345"
                    value={verifyInput}
                    onChange={(e) => setVerifyInput(e.target.value)}
                    disabled={verifying || saving}
                    style={{
                      flex: 1,
                      background: '#F8FAFC',
                      border: '1px solid #CBD5E1',
                      borderRadius: '10px',
                      padding: '9px 14px',
                      fontSize: '0.88rem',
                      fontWeight: 600,
                      color: '#102A43',
                      outline: 'none',
                    }}
                  />
                  <button
                    type="submit"
                    disabled={verifying || saving}
                    style={{
                      background: '#0284C7',
                      color: '#FFFFFF',
                      border: 'none',
                      borderRadius: '10px',
                      padding: '9px 18px',
                      fontSize: '0.84rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {verifying ? 'Verifying...' : 'Verify Farmer 🔍'}
                  </button>
                </div>
              </form>

              {/* VERIFIED FARMER RESULT CARD */}
              {searchAttempted && (
                <div style={{ marginBottom: '20px' }}>
                  {searchedFarmer ? (
                    <div style={{ background: '#F8FAFC', border: '1px solid #CBD5E1', borderRadius: '12px', padding: '16px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                        <div>
                          <strong style={{ fontSize: '1.05rem', color: '#102A43', display: 'block' }}>
                            {searchedFarmer.farmerName}
                          </strong>
                          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0284C7' }}>
                            Farmer ID: {searchedFarmer.farmerId} | Farm ID: {searchedFarmer.farmId}
                          </span>
                        </div>
                        {isAlreadyConnected ? (
                          <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#92400E', background: '#FEF3C7', padding: '4px 10px', borderRadius: '999px' }}>
                            ⚠️ Already Connected
                          </span>
                        ) : (
                          <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#166534', background: '#DCFCE7', padding: '4px 10px', borderRadius: '999px' }}>
                            🟢 Registered & Verified
                          </span>
                        )}
                      </div>

                      <div style={{ fontSize: '0.82rem', color: '#334155', display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '12px' }}>
                        <div><strong>🏢 Farm Name:</strong> {searchedFarmer.farmName}</div>
                        <div><strong>📍 Location:</strong> {searchedFarmer.village}, {searchedFarmer.district}, {searchedFarmer.state}</div>
                        <div><strong>📞 Mobile:</strong> {searchedFarmer.mobileNumber}</div>
                        <div><strong>📦 Available Products:</strong> {searchedFarmer.availableProducts?.map((p) => p === 'Milk' ? '🥛 Milk' : '🥚 Eggs').join(' • ')}</div>
                      </div>

                      {isAlreadyConnected && (
                        <div style={{ fontSize: '0.78rem', color: '#B45309', background: '#FFFBEB', border: '1px solid #FDE68A', padding: '8px 10px', borderRadius: '8px' }}>
                          This farmer is already linked to your procurement network directory.
                        </div>
                      )}
                    </div>
                  ) : (
                    /* NOT FOUND WARNING */
                    <div style={{ background: '#FEF2F2', border: '1px solid #FECDD3', borderRadius: '12px', padding: '16px', textAlign: 'center' }}>
                      <span style={{ fontSize: '1.8rem', display: 'block', marginBottom: '4px' }}>❌</span>
                      <strong style={{ fontSize: '0.96rem', color: '#991B1B', display: 'block', marginBottom: '4px' }}>
                        Farmer not found
                      </strong>
                      <p style={{ fontSize: '0.84rem', color: '#7F1D1D', margin: '0 0 8px 0' }}>
                        Ask the farmer to register on JeevRaksha.
                      </p>
                      <span style={{ fontSize: '0.76rem', color: '#64748B', display: 'block' }}>
                        No registered farmer matched "{verifyInput}". Verify the Farmer ID or mobile number.
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* MODAL ACTION BUTTONS */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', borderTop: '1px solid #F1F5F9', paddingTop: '16px' }}>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  disabled={saving}
                  style={{ background: '#F1F5F9', color: '#475569', border: 'none', borderRadius: '8px', padding: '9px 18px', fontSize: '0.84rem', fontWeight: 800, cursor: 'pointer' }}
                >
                  Cancel
                </button>

                {searchedFarmer && !isAlreadyConnected && (
                  <button
                    type="button"
                    onClick={handleAddFarmerConfirm}
                    disabled={saving}
                    style={{
                      background: '#059669',
                      color: '#FFFFFF',
                      border: 'none',
                      borderRadius: '8px',
                      padding: '9px 20px',
                      fontSize: '0.84rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    {saving ? 'Connecting...' : 'Add to My Farmers ➕'}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* FARMER DETAILS MODAL */}
        {selectedFarmerForDetails && (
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
            onClick={() => {
              if (!removing) {
                setSelectedFarmerForDetails(null);
                setShowRemoveConfirm(false);
              }
            }}
          >
            <div
              style={{
                background: '#FFFFFF',
                borderRadius: '16px',
                maxWidth: '680px',
                width: '100%',
                maxHeight: '90vh',
                overflowY: 'auto',
                padding: '24px',
                boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)',
                border: '1px solid #E2E8F0',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* MODAL HEADER */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px', borderBottom: '1px solid #F1F5F9', paddingBottom: '14px' }}>
                <div>
                  <h3 style={{ fontSize: '1.3rem', fontWeight: 900, color: '#0F172A', margin: '0 0 4px 0' }}>
                    Farmer Details
                  </h3>
                  <span style={{ fontSize: '0.84rem', color: '#64748B', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    Connected Supplier Profile • <strong style={{ color: '#059669' }}>{selectedFarmerForDetails.farmerName}</strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFarmerForDetails(null);
                    setShowRemoveConfirm(false);
                  }}
                  disabled={removing}
                  style={{ background: '#F1F5F9', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', fontSize: '1rem', color: '#475569' }}
                >
                  ✕
                </button>
              </div>

              {/* GRID CONTAINER */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* SECTION 1: FARMER & FARM IDENTITY */}
                <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '16px', borderLeft: '4px solid #059669' }}>
                  <h4 style={{ fontSize: '0.8rem', fontWeight: 800, color: '#059669', textTransform: 'uppercase', letterSpacing: '0.5px', margin: '0 0 12px 0' }}>
                    👤 Farmer & Farm Identity
                  </h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
                    <div>
                      <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#64748B', display: 'block', textTransform: 'uppercase' }}>Farmer Name</span>
                      <strong style={{ fontSize: '0.94rem', color: '#0F172A' }}>{val(selectedFarmerForDetails.farmerName)}</strong>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#64748B', display: 'block', textTransform: 'uppercase' }}>Farmer ID</span>
                      <strong style={{ fontSize: '0.94rem', color: '#0284C7' }}>{val(selectedFarmerForDetails.farmerId)}</strong>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#64748B', display: 'block', textTransform: 'uppercase' }}>Farm Name</span>
                      <span style={{ fontSize: '0.9rem', color: '#334155', fontWeight: 700 }}>{val(selectedFarmerForDetails.farmName)}</span>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#64748B', display: 'block', textTransform: 'uppercase' }}>Farm ID</span>
                      <span style={{ fontSize: '0.9rem', color: '#0284C7', fontWeight: 700 }}>{val(selectedFarmerForDetails.farmId)}</span>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#64748B', display: 'block', textTransform: 'uppercase' }}>Mobile Number</span>
                      <span style={{ fontSize: '0.9rem', color: '#334155', fontWeight: 700 }}>{val(selectedFarmerForDetails.mobileNumber || selectedFarmerForDetails.phone)}</span>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#64748B', display: 'block', textTransform: 'uppercase' }}>Email</span>
                      <span style={{ fontSize: '0.9rem', color: '#334155', fontWeight: 600 }}>{val(selectedFarmerForDetails.email)}</span>
                    </div>
                  </div>
                </div>

                {/* SECTION 2: LOCATION */}
                <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '16px', borderLeft: '4px solid #0284C7' }}>
                  <h4 style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0284C7', textTransform: 'uppercase', letterSpacing: '0.5px', margin: '0 0 12px 0' }}>
                    📍 Location Details
                  </h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
                    <div>
                      <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#64748B', display: 'block', textTransform: 'uppercase' }}>Village</span>
                      <span style={{ fontSize: '0.9rem', color: '#334155', fontWeight: 700 }}>{val(selectedFarmerForDetails.village)}</span>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#64748B', display: 'block', textTransform: 'uppercase' }}>District</span>
                      <span style={{ fontSize: '0.9rem', color: '#334155', fontWeight: 700 }}>{val(selectedFarmerForDetails.district)}</span>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#64748B', display: 'block', textTransform: 'uppercase' }}>State</span>
                      <span style={{ fontSize: '0.9rem', color: '#334155', fontWeight: 700 }}>{val(selectedFarmerForDetails.state)}</span>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#64748B', display: 'block', textTransform: 'uppercase' }}>Combined Location</span>
                      <span style={{ fontSize: '0.9rem', color: '#334155', fontWeight: 600 }}>{val(selectedFarmerForDetails.location || [selectedFarmerForDetails.village, selectedFarmerForDetails.district, selectedFarmerForDetails.state].filter(Boolean).join(', '))}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* MODAL FOOTER */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #F1F5F9', paddingTop: '16px', marginTop: '20px' }}>
                <button
                  type="button"
                  onClick={() => setShowRemoveConfirm(true)}
                  disabled={removing}
                  style={{
                    background: '#FEF2F2',
                    color: '#991B1B',
                    border: '1px solid #FCA5A5',
                    borderRadius: '8px',
                    padding: '9px 16px',
                    fontSize: '0.84rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    transition: 'all 0.15s ease',
                  }}
                >
                  🗑️ Remove Farmer
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedFarmerForDetails(null);
                    setShowRemoveConfirm(false);
                  }}
                  disabled={removing}
                  style={{ background: '#F1F5F9', color: '#475569', border: 'none', borderRadius: '8px', padding: '9px 20px', fontSize: '0.84rem', fontWeight: 800, cursor: 'pointer' }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* REMOVE FARMER CONFIRMATION DIALOG */}
        {showRemoveConfirm && selectedFarmerForDetails && (
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(15, 23, 42, 0.6)',
              backdropFilter: 'blur(4px)',
              zIndex: 1100,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px',
            }}
            onClick={() => {
              if (!removing) setShowRemoveConfirm(false);
            }}
          >
            <div
              style={{
                background: '#FFFFFF',
                borderRadius: '16px',
                maxWidth: '440px',
                width: '100%',
                padding: '24px',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                border: '1px solid #FECDD3',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ textAlign: 'center', marginBottom: '16px' }}>
                <span style={{ fontSize: '2.5rem', display: 'block', marginBottom: '8px' }}>⚠️</span>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 900, color: '#991B1B', margin: '0 0 8px 0' }}>
                  Remove Farmer?
                </h3>
                <p style={{ fontSize: '0.88rem', color: '#475569', margin: 0, lineHeight: 1.4 }}>
                  Are you sure you want to remove <strong>{selectedFarmerForDetails.farmerName}</strong> from your connected farmer register?
                </p>
              </div>

              <div style={{ fontSize: '0.78rem', color: '#64748B', background: '#F8FAFC', border: '1px solid #E2E8F0', padding: '10px 12px', borderRadius: '8px', marginBottom: '20px', textAlign: 'center' }}>
                This farmer will be removed from your directory view. The farmer's platform account and records remain completely intact.
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowRemoveConfirm(false)}
                  disabled={removing}
                  style={{ background: '#F1F5F9', color: '#475569', border: 'none', borderRadius: '8px', padding: '9px 18px', fontSize: '0.84rem', fontWeight: 800, cursor: 'pointer' }}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleRemoveFarmerConfirm}
                  disabled={removing}
                  style={{ background: '#DC2626', color: '#FFFFFF', border: 'none', borderRadius: '8px', padding: '9px 20px', fontSize: '0.84rem', fontWeight: 800, cursor: 'pointer' }}
                >
                  {removing ? 'Removing...' : 'Remove Farmer'}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default DealerFarmers;
