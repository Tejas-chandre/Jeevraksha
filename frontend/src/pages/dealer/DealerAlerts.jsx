import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DealerSidebar from '../../components/dealer/DealerSidebar';
import { useAuth } from '../../context/AuthContext';
import { dealerDataService } from '../../services/dealerDataService';
import '../../styles/roles/Dealer.css';

const DealerAlerts = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    if (user?.id) {
      setAlerts(dealerDataService.getAlerts(user.id) || []);
    }
  }, [user]);

  const safeAlerts = Array.isArray(alerts) ? alerts : [];

  return (
    <div className="farmer-dashboard-layout">
      <DealerSidebar />

      <main className="farmer-main-content">
        <div className="flex-between" style={{ marginBottom: '20px', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ fontSize: '1.4rem', fontWeight: 900, color: '#0F172A', margin: 0, lineHeight: 1.2 }}>
              Dealer Safety & Withdrawal Alerts
            </h1>
            <span style={{ fontSize: '0.85rem', color: '#64748B', display: 'block', marginTop: '4px' }}>
              Real-time warnings regarding active veterinary treatment withdrawal restrictions, blocked batches, and quality holds.
            </span>
          </div>

          <button type="button" className="auth-inline-link" onClick={() => navigate('/dealer/dashboard')}>
            ← Back to Dashboard
          </button>
        </div>

        {/* ALERTS FEED */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ background: '#FEF2F2', border: '1px solid #FCA5A5', borderRadius: '16px', padding: '18px 20px' }}>
            <div className="flex-between" style={{ marginBottom: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '1.2rem' }}>⚠️</span>
                <strong style={{ fontSize: '1rem', color: '#991B1B' }}>AMU Veterinary Withdrawal Active</strong>
              </div>
              <span className="dlr-badge-restricted">CRITICAL</span>
            </div>
            <p style={{ fontSize: '0.86rem', color: '#7F1D1D', margin: 0, lineHeight: 1.4 }}>
              Farm ID <strong>FARM-MH-POULTRY-02</strong> is currently undergoing antimicrobial treatment. Egg procurement for this farm is restricted until veterinary clearance.
            </p>
          </div>

          <div style={{ background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: '16px', padding: '18px 20px' }}>
            <div className="flex-between" style={{ marginBottom: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '1.2rem' }}>🔬</span>
                <strong style={{ fontSize: '1rem', color: '#92400E' }}>Pending Fat & SNF Inspection</strong>
              </div>
              <span className="dlr-badge-pending">MEDIUM</span>
            </div>
            <p style={{ fontSize: '0.86rem', color: '#78350F', margin: 0, lineHeight: 1.4 }}>
              Milk Batch <strong>JVR-MILK-4421</strong> requires secondary SNF verification prior to cold chain distribution.
            </p>
          </div>

          {safeAlerts.map((item, idx) => (
            <div key={idx} style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '16px', padding: '18px 20px' }}>
              <div className="flex-between" style={{ marginBottom: '8px' }}>
                <strong style={{ fontSize: '1rem', color: '#0F172A' }}>{item.title || 'Procurement Notice'}</strong>
                <span className="dlr-badge-safe">{item.severity || 'INFO'}</span>
              </div>
              <p style={{ fontSize: '0.86rem', color: '#64748B', margin: 0 }}>
                {item.message || 'Notification regarding dealer procurement network.'}
              </p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
};

export default DealerAlerts;
