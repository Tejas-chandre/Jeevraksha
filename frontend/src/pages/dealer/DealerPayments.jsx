import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DealerSidebar from '../../components/dealer/DealerSidebar';
import { useAuth } from '../../context/AuthContext';
import { dealerDataService } from '../../services/dealerDataService';
import '../../styles/roles/Dealer.css';

const DealerPayments = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [purchases, setPurchases] = useState([]);

  useEffect(() => {
    if (user?.id) {
      setPurchases(dealerDataService.getPurchases(user.id) || []);
    }
  }, [user]);

  const safePurchases = Array.isArray(purchases) ? purchases : [];

  const handlePayFarmer = (purchaseId) => {
    const nextList = safePurchases.map((item) => {
      if (item.id === purchaseId || item.purchaseId === purchaseId) {
        return {
          ...item,
          paymentStatus: 'Paid',
          paymentDate: new Date().toISOString().slice(0, 10),
          transactionRef: `TXN-${Math.floor(100000 + Math.random() * 900000)}`,
        };
      }
      return item;
    });

    dealerDataService.savePurchases(user.id, nextList);
    setPurchases(nextList);
  };

  return (
    <div className="farmer-dashboard-layout">
      <DealerSidebar />

      <main className="farmer-main-content">
        <div className="flex-between" style={{ marginBottom: '20px', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ fontSize: '1.4rem', fontWeight: 900, color: '#0F172A', margin: 0, lineHeight: 1.2 }}>
              Farmer Payment Transactions
            </h1>
            <span style={{ fontSize: '0.85rem', color: '#64748B', display: 'block', marginTop: '4px' }}>
              Manage farmer payouts, procurement settlement, transaction references, and payment statuses.
            </span>
          </div>

          <button type="button" className="auth-inline-link" onClick={() => navigate('/dealer/dashboard')}>
            ← Back to Dashboard
          </button>
        </div>

        {/* PAYMENTS TABLE */}
        <div className="dlr-table-container">
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #E2E8F0' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 900, color: '#0F172A', margin: 0 }}>Procurement Payout Settlement</h3>
          </div>

          <table className="dlr-table">
            <thead>
              <tr>
                <th>Farmer Name</th>
                <th>Purchase ID & Batch</th>
                <th>Product & Quantity</th>
                <th>Estimated Amount (₹)</th>
                <th>Payment Status</th>
                <th>Transaction Ref</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {safePurchases.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '36px 20px', color: '#64748B' }}>
                    <span style={{ fontSize: '2rem', display: 'block', marginBottom: '8px' }}>💳</span>
                    <strong>No farmer payment transactions recorded.</strong>
                  </td>
                </tr>
              ) : (
                safePurchases.map((item) => {
                  const qty = Number(item.quantity) || 1;
                  const rate = item.productType === 'Milk' ? 42 : 160;
                  const estimatedAmount = qty * rate;

                  return (
                    <tr key={item.id || item.purchaseId}>
                      <td>
                        <strong style={{ color: '#0F172A', display: 'block' }}>{item.farmerName}</strong>
                        <span style={{ fontSize: '0.78rem', color: '#64748B' }}>Farm ID: {item.farmId}</span>
                      </td>
                      <td>
                        <strong style={{ color: '#0284C7' }}>{item.purchaseId || item.id}</strong>
                        <span style={{ fontSize: '0.78rem', color: '#64748B', display: 'block' }}>Batch: {item.batchId}</span>
                      </td>
                      <td>{item.quantity} {item.unit}</td>
                      <td><strong style={{ color: '#0F172A' }}>₹{estimatedAmount.toLocaleString()}</strong></td>
                      <td>
                        <span className={item.paymentStatus === 'Paid' ? 'dlr-badge-safe' : 'dlr-badge-pending'}>
                          {item.paymentStatus || 'Pending'}
                        </span>
                      </td>
                      <td>{item.transactionRef || 'Pending Settlement'}</td>
                      <td>
                        {item.paymentStatus === 'Paid' ? (
                          <span style={{ fontSize: '0.82rem', color: '#047857', fontWeight: 700 }}>✓ Settled</span>
                        ) : (
                          <button
                            type="button"
                            className="btn-primary-green-auto"
                            style={{ padding: '4px 12px', fontSize: '0.78rem', fontWeight: 800 }}
                            onClick={() => handlePayFarmer(item.id || item.purchaseId)}
                          >
                            Mark Paid
                          </button>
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

export default DealerPayments;
