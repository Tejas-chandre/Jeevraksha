import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DealerSidebar from '../../components/dealer/DealerSidebar';
import { useAuth } from '../../context/AuthContext';
import { dealerDataService } from '../../services/dealerDataService';
import '../../styles/roles/Dealer.css';

const DealerMilkEggSafety = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [purchases, setPurchases] = useState([]);

  useEffect(() => {
    if (user?.id) {
      setPurchases(dealerDataService.getPurchases(user.id) || []);
    }
  }, [user]);

  const safePurchases = Array.isArray(purchases) ? purchases : [];

  return (
    <div className="farmer-dashboard-layout">
      <DealerSidebar />

      <main className="farmer-main-content">
        <div className="flex-between" style={{ marginBottom: '20px', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ fontSize: '1.4rem', fontWeight: 900, color: '#0F172A', margin: 0, lineHeight: 1.2 }}>
              Milk & Egg Product Safety & Traceability
            </h1>
            <span style={{ fontSize: '0.85rem', color: '#64748B', display: 'block', marginTop: '4px' }}>
              Authoritative veterinary safety verification, antimicrobial withdrawal enforcement, and QR batch traceability.
            </span>
          </div>

          <button type="button" className="auth-inline-link" onClick={() => navigate('/dealer/dashboard')}>
            ← Back to Dashboard
          </button>
        </div>

        {/* AUTHORITATIVE SAFETY NOTICE */}
        <div style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', borderRadius: '16px', padding: '20px', marginBottom: '24px', display: 'flex', alignItems: 'flex-start', gap: '14px' }}>
          <div style={{ fontSize: '1.8rem' }}>🛡️</div>
          <div>
            <strong style={{ fontSize: '1.05rem', color: '#047857', display: 'block', marginBottom: '4px' }}>
              Authoritative Veterinary Safety Integration
            </strong>
            <p style={{ fontSize: '0.86rem', color: '#065F46', margin: 0, lineHeight: 1.4 }}>
              All milk and egg batches recorded in JeevRaksha are automatically validated against real-time veterinary treatment and Antimicrobial Usage (AMU) withdrawal records. Products under active withdrawal are blocked from procurement.
            </p>
          </div>
        </div>

        {/* BATCH SAFETY & TRACEABILITY TABLE */}
        <div className="dlr-table-container">
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #E2E8F0' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 900, color: '#0F172A', margin: 0 }}>Batch Traceability & Safety Verification</h3>
          </div>

          <table className="dlr-table">
            <thead>
              <tr>
                <th>Batch ID</th>
                <th>Product</th>
                <th>Farmer & Farm ID</th>
                <th>Collection Date</th>
                <th>Vet Treatment Status</th>
                <th>Withdrawal Status</th>
                <th>Quality Status</th>
                <th>Safety Status</th>
              </tr>
            </thead>
            <tbody>
              {safePurchases.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', padding: '36px 20px', color: '#64748B' }}>
                    <span style={{ fontSize: '2rem', display: 'block', marginBottom: '8px' }}>🛡️</span>
                    <strong>No product safety records available yet.</strong>
                    <span style={{ fontSize: '0.82rem', display: 'block', marginTop: '4px' }}>
                      Safety status is automatically verified upon product procurement.
                    </span>
                  </td>
                </tr>
              ) : (
                safePurchases.map((item) => {
                  const check = dealerDataService.validateVeterinaryWithdrawal(item.farmerName, item.farmId);
                  const isRestricted = check.isRestricted || item.safetyStatus === 'Restricted';

                  return (
                    <tr key={item.id || item.purchaseId}>
                      <td>
                        <strong style={{ color: '#0284C7' }}>{item.batchId}</strong>
                      </td>
                      <td>{item.productType}</td>
                      <td>
                        <div>
                          <strong style={{ color: '#0F172A', display: 'block' }}>{item.farmerName}</strong>
                          <span style={{ fontSize: '0.78rem', color: '#64748B' }}>{item.farmId}</span>
                        </div>
                      </td>
                      <td>{item.collectionDate}</td>
                      <td>
                        {isRestricted ? (
                          <span style={{ fontSize: '0.78rem', color: '#B91C1C', fontWeight: 700 }}>AMU Active Treatment</span>
                        ) : (
                          <span style={{ fontSize: '0.78rem', color: '#047857', fontWeight: 700 }}>Clear / No Active Treatment</span>
                        )}
                      </td>
                      <td>
                        {isRestricted ? (
                          <span className="dlr-badge-restricted">Under Withdrawal</span>
                        ) : (
                          <span className="dlr-badge-safe">Withdrawal Expired (0 Days)</span>
                        )}
                      </td>
                      <td>
                        <span className="dlr-badge-safe">{item.qualityStatus || 'Verified'}</span>
                      </td>
                      <td>
                        {isRestricted ? (
                          <span className="dlr-badge-restricted">🚫 BLOCKED</span>
                        ) : (
                          <span className="dlr-badge-safe">✓ VERIFIED SAFE</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
};

export default DealerMilkEggSafety;
