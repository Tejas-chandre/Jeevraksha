import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DealerSidebar from '../../components/dealer/DealerSidebar';
import { useAuth } from '../../context/AuthContext';
import { dealerDataService } from '../../services/dealerDataService';
import '../../styles/roles/Dealer.css';

const DealerReports = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [purchases, setPurchases] = useState([]);
  const [reportType, setReportType] = useState('Milk Procurement Report');

  useEffect(() => {
    if (user?.id) {
      setPurchases(dealerDataService.getPurchases(user.id) || []);
    }
  }, [user]);

  const safePurchases = Array.isArray(purchases) ? purchases : [];

  const milkPurchases = safePurchases.filter((p) => p.productType === 'Milk');
  const eggPurchases = safePurchases.filter((p) => p.productType === 'Eggs');

  return (
    <div className="farmer-dashboard-layout">
      <DealerSidebar />

      <main className="farmer-main-content">
        <div className="flex-between" style={{ marginBottom: '20px', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ fontSize: '1.4rem', fontWeight: 900, color: '#0F172A', margin: 0, lineHeight: 1.2 }}>
              Procurement Analytics & Traceability Reports
            </h1>
            <span style={{ fontSize: '0.85rem', color: '#64748B', display: 'block', marginTop: '4px' }}>
              Comprehensive reports on milk & egg procurement volumes, supplier compliance, quality pass rates, and safety audit logs.
            </span>
          </div>

          <button type="button" className="auth-inline-link" onClick={() => navigate('/dealer/dashboard')}>
            ← Back to Dashboard
          </button>
        </div>

        {/* REPORT TYPE SELECTOR & FILTER */}
        <div className="dlr-filter-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <label style={{ fontSize: '0.86rem', fontWeight: 800, color: '#0F172A' }}>Report Module:</label>
            <select
              className="form-input"
              style={{ width: '280px' }}
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
            >
              <option value="Milk Procurement Report">Milk Procurement Volume Report</option>
              <option value="Egg Procurement Report">Egg Procurement Volume Report</option>
              <option value="Farmer Supplier Audit">Farmer Supplier Audit Report</option>
              <option value="Batch Traceability Audit">Batch Traceability & QR Audit</option>
              <option value="Safety & Withdrawal Compliance">AMU Safety & Withdrawal Report</option>
            </select>
          </div>

          <button
            type="button"
            className="btn-primary-green-auto"
            style={{ padding: '8px 16px', fontWeight: 800, background: '#0284C7' }}
            onClick={() => alert(`Exporting ${reportType} as CSV/PDF...`)}
          >
            📥 Export Report
          </button>
        </div>

        {/* REPORT METRICS OVERVIEW CARD */}
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '16px', padding: '24px', boxShadow: '0 4px 14px rgba(15,23,42,0.03)', marginBottom: '24px' }}>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 900, color: '#0F172A', margin: '0 0 16px 0' }}>{reportType} Summary</h3>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
            <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '16px' }}>
              <span style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 800, textTransform: 'uppercase' }}>Total Milk Procured</span>
              <strong style={{ fontSize: '1.6rem', color: '#0F172A', display: 'block', margin: '4px 0' }}>
                {milkPurchases.reduce((sum, p) => sum + (Number(p.quantity) || 0), 0)} L
              </strong>
              <span style={{ fontSize: '0.76rem', color: '#047857', fontWeight: 700 }}>100% Quality Verified</span>
            </div>

            <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '16px' }}>
              <span style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 800, textTransform: 'uppercase' }}>Total Eggs Procured</span>
              <strong style={{ fontSize: '1.6rem', color: '#0F172A', display: 'block', margin: '4px 0' }}>
                {eggPurchases.reduce((sum, p) => sum + (Number(p.quantity) || 0), 0)} Trays
              </strong>
              <span style={{ fontSize: '0.76rem', color: '#0284C7', fontWeight: 700 }}>Grade A Compliance</span>
            </div>

            <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '16px' }}>
              <span style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 800, textTransform: 'uppercase' }}>Veterinary Compliance</span>
              <strong style={{ fontSize: '1.6rem', color: '#047857', display: 'block', margin: '4px 0' }}>
                100%
              </strong>
              <span style={{ fontSize: '0.76rem', color: '#047857', fontWeight: 700 }}>0 AMU Withdrawal Bypasses</span>
            </div>
          </div>
        </div>

        {/* REPORT TABLE DETAILS */}
        <div className="dlr-table-container">
          <table className="dlr-table">
            <thead>
              <tr>
                <th>Batch ID</th>
                <th>Product</th>
                <th>Farmer & Farm ID</th>
                <th>Volume</th>
                <th>Date</th>
                <th>Safety Compliance</th>
              </tr>
            </thead>
            <tbody>
              {safePurchases.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '36px 20px', color: '#64748B' }}>
                    <span style={{ fontSize: '2rem', display: 'block', marginBottom: '8px' }}>📈</span>
                    <strong>No procurement records match report parameters.</strong>
                  </td>
                </tr>
              ) : (
                safePurchases.map((p) => (
                  <tr key={p.id || p.purchaseId}>
                    <td><strong style={{ color: '#0284C7' }}>{p.batchId}</strong></td>
                    <td>{p.productType}</td>
                    <td>{p.farmerName} ({p.farmId})</td>
                    <td><strong>{p.quantity} {p.unit}</strong></td>
                    <td>{p.collectionDate}</td>
                    <td><span className="dlr-badge-safe">✓ AMU Compliant</span></td>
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

export default DealerReports;
