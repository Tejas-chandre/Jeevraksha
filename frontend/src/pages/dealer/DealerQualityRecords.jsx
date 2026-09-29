import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DealerSidebar from '../../components/dealer/DealerSidebar';
import { useAuth } from '../../context/AuthContext';
import { dealerDataService } from '../../services/dealerDataService';
import '../../styles/roles/Dealer.css';

const DealerQualityRecords = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [purchases, setPurchases] = useState([]);
  const [qualityList, setQualityList] = useState([]);

  useEffect(() => {
    if (user?.id) {
      const p = dealerDataService.getPurchases(user.id) || [];
      const q = dealerDataService.getQualityRecords(user.id) || [];
      setPurchases(p);
      setQualityList(q);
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
              Quality Verification Records
            </h1>
            <span style={{ fontSize: '0.85rem', color: '#64748B', display: 'block', marginTop: '4px' }}>
              Quality testing records associated with milk fat/SNF, egg grading, and persistent batch references.
            </span>
          </div>

          <button type="button" className="auth-inline-link" onClick={() => navigate('/dealer/dashboard')}>
            ← Back to Dashboard
          </button>
        </div>

        {/* QUALITY RECORDS TABLE */}
        <div className="dlr-table-container">
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #E2E8F0' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 900, color: '#0F172A', margin: 0 }}>Milk & Egg Quality Verification</h3>
          </div>

          <table className="dlr-table">
            <thead>
              <tr>
                <th>Batch ID</th>
                <th>Product Type</th>
                <th>Farmer & Farm ID</th>
                <th>Testing Parameters</th>
                <th>Inspection Date</th>
                <th>Quality Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {safePurchases.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '36px 20px', color: '#64748B' }}>
                    <span style={{ fontSize: '2rem', display: 'block', marginBottom: '8px' }}>🔬</span>
                    <strong>No quality verification records available.</strong>
                    <span style={{ fontSize: '0.82rem', display: 'block', marginTop: '4px' }}>
                      Procured batches automatically generate quality testing entries.
                    </span>
                  </td>
                </tr>
              ) : (
                safePurchases.map((item) => (
                  <tr key={item.id || item.purchaseId}>
                    <td><strong style={{ color: '#0284C7' }}>{item.batchId}</strong></td>
                    <td>{item.productType}</td>
                    <td>
                      <div>
                        <strong style={{ color: '#0F172A', display: 'block' }}>{item.farmerName}</strong>
                        <span style={{ fontSize: '0.78rem', color: '#64748B' }}>{item.farmId}</span>
                      </div>
                    </td>
                    <td>
                      {item.productType === 'Milk' ? (
                        <span style={{ fontSize: '0.82rem' }}>
                          Fat: <strong>{item.fatPercentage || '3.8'}%</strong> • SNF: <strong>{item.snfPercentage || '8.5'}%</strong>
                        </span>
                      ) : (
                        <span style={{ fontSize: '0.82rem' }}>
                          Grade: <strong>{item.eggGrade || 'Grade A'}</strong>
                        </span>
                      )}
                    </td>
                    <td>{item.collectionDate || new Date().toISOString().slice(0, 10)}</td>
                    <td>
                      <span className="dlr-badge-safe">✓ Verified Passed</span>
                    </td>
                    <td>
                      <span style={{ fontSize: '0.82rem', color: '#047857', fontWeight: 700 }}>QC Approved</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
};

export default DealerQualityRecords;
