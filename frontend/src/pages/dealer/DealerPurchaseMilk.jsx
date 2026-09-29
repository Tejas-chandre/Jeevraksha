import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DealerSidebar from '../../components/dealer/DealerSidebar';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { dealerDataService } from '../../services/dealerDataService';
import '../../styles/roles/Dealer.css';

const DealerPurchaseMilk = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useLanguage();

  const [form, setForm] = useState({
    farmerName: '',
    farmerId: '',
    farmId: '',
    quantity: '',
    unit: 'Liters',
    collectionDate: new Date().toISOString().slice(0, 10),
    collectionLocation: '',
    fatPercentage: '3.8',
    snfPercentage: '8.5',
    temperature: '4.0',
    notes: '',
  });

  const [withdrawalCheck, setWithdrawalCheck] = useState({ isRestricted: false, reason: '' });
  const [generatedBatchId, setGeneratedBatchId] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    // Auto-generate Milk Batch ID
    const randomSeq = Math.floor(1000 + Math.random() * 9000);
    setGeneratedBatchId(`JVR-MILK-${randomSeq}`);
  }, []);

  const handleFarmerChange = (e) => {
    const val = e.target.value;
    const farmVal = form.farmId || `FARM-${val.slice(0, 3).toUpperCase()}-01`;
    setForm((prev) => ({ ...prev, farmerName: val, farmId: farmVal }));

    // Check Veterinary Withdrawal
    const check = dealerDataService.validateVeterinaryWithdrawal(val, farmVal);
    setWithdrawalCheck(check);
  };

  const handleFarmIdChange = (e) => {
    const farmVal = e.target.value;
    setForm((prev) => ({ ...prev, farmId: farmVal }));
    const check = dealerDataService.validateVeterinaryWithdrawal(form.farmerName, farmVal);
    setWithdrawalCheck(check);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (withdrawalCheck.isRestricted) return;

    const newRecord = {
      id: `PUR-${Date.now()}`,
      purchaseId: `PUR-${Date.now()}`,
      dealerId: user?.dealerId || user?.id || 'JVR-DLR-0001',
      productType: 'Milk',
      batchId: generatedBatchId,
      farmerName: form.farmerName,
      farmerId: form.farmerId || `FAR-${Math.floor(100 + Math.random() * 900)}`,
      farmId: form.farmId,
      quantity: form.quantity,
      unit: form.unit,
      collectionDate: form.collectionDate,
      collectionLocation: form.collectionLocation,
      qualityStatus: 'Verified',
      safetyStatus: 'Safe',
      paymentStatus: 'Pending',
      fatPercentage: form.fatPercentage,
      snfPercentage: form.snfPercentage,
      temperature: form.temperature,
      notes: form.notes,
      createdAt: new Date().toISOString(),
    };

    dealerDataService.addPurchase(user.id, newRecord);
    setSuccessMsg(`Milk Procurement Record Saved! Batch ID: ${generatedBatchId}`);
    setTimeout(() => {
      navigate('/dealer/purchase-history');
    }, 1500);
  };

  return (
    <div className="farmer-dashboard-layout">
      <DealerSidebar />

      <main className="farmer-main-content">
        <div className="flex-between" style={{ marginBottom: '20px', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ fontSize: '1.4rem', fontWeight: 900, color: '#0F172A', margin: 0, lineHeight: 1.2 }}>
              Milk Procurement Entry
            </h1>
            <span style={{ fontSize: '0.85rem', color: '#64748B', display: 'block', marginTop: '4px' }}>
              Record milk batch collection, link farm ID, and verify authoritative veterinary withdrawal safety status.
            </span>
          </div>

          <button type="button" className="auth-inline-link" onClick={() => navigate('/dealer/dashboard')}>
            ← Back to Dashboard
          </button>
        </div>

        {successMsg && (
          <div style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', color: '#047857', borderRadius: '12px', padding: '14px 18px', marginBottom: '20px', fontWeight: 700 }}>
            ✓ {successMsg}
          </div>
        )}

        {/* VETERINARY WITHDRAWAL WARNING BOX */}
        {withdrawalCheck.isRestricted && (
          <div style={{ background: '#FEF2F2', border: '1px solid #FCA5A5', color: '#B91C1C', borderRadius: '14px', padding: '16px 20px', marginBottom: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <span style={{ fontSize: '1.3rem' }}>🚫</span>
              <strong style={{ fontSize: '1rem' }}>Purchase Blocked by Veterinary Authority</strong>
            </div>
            <p style={{ fontSize: '0.86rem', margin: 0, lineHeight: 1.4 }}>
              {withdrawalCheck.reason}
            </p>
            <span style={{ fontSize: '0.78rem', color: '#7F1D1D', display: 'block', marginTop: '6px', fontWeight: 700 }}>
              Dealers cannot override active veterinary withdrawal restrictions. Wait for treatment period completion.
            </span>
          </div>
        )}

        {/* MILK PROCUREMENT FORM */}
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '16px', padding: '24px', boxShadow: '0 4px 14px rgba(15,23,42,0.03)' }}>
          <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px', marginBottom: '20px' }}>
              <div>
                <label className="form-label">Traceable Milk Batch ID</label>
                <input type="text" className="form-input" value={generatedBatchId} readOnly style={{ background: '#F8FAFC', fontWeight: 800, color: '#0284C7' }} />
              </div>

              <div>
                <label className="form-label">Farmer Name / Reference *</label>
                <input type="text" className="form-input" placeholder="e.g. Ramesh Patil" value={form.farmerName} onChange={handleFarmerChange} required />
              </div>

              <div>
                <label className="form-label">Farmer-Linked Farm ID *</label>
                <input type="text" className="form-input" placeholder="e.g. FARM-MH-8812" value={form.farmId} onChange={handleFarmIdChange} required />
              </div>

              <div>
                <label className="form-label">Milk Quantity (Liters) *</label>
                <input type="number" className="form-input" placeholder="e.g. 150" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} required />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '20px' }}>
              <div>
                <label className="form-label">Collection Date</label>
                <input type="date" className="form-input" value={form.collectionDate} onChange={(e) => setForm({ ...form, collectionDate: e.target.value })} required />
              </div>

              <div>
                <label className="form-label">Collection Location / Center</label>
                <input type="text" className="form-input" placeholder="e.g. Pune Central Dairy Hub" value={form.collectionLocation} onChange={(e) => setForm({ ...form, collectionLocation: e.target.value })} />
              </div>

              <div>
                <label className="form-label">Fat Percentage (%)</label>
                <input type="text" className="form-input" value={form.fatPercentage} onChange={(e) => setForm({ ...form, fatPercentage: e.target.value })} />
              </div>

              <div>
                <label className="form-label">SNF Percentage (%)</label>
                <input type="text" className="form-input" value={form.snfPercentage} onChange={(e) => setForm({ ...form, snfPercentage: e.target.value })} />
              </div>
            </div>

            <div style={{ marginBottom: '24px' }}>
              <label className="form-label">Procurement Notes / Batch Details</label>
              <textarea className="form-input" rows="3" placeholder="Optional quality testing notes or temperature record..." value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })}></textarea>
            </div>

            <button
              type="submit"
              className="btn-primary-green-auto"
              style={{ fontWeight: 800, padding: '10px 24px' }}
              disabled={withdrawalCheck.isRestricted}
            >
              {withdrawalCheck.isRestricted ? '🚫 Cannot Purchase (Under Withdrawal)' : '✓ Record Milk Procurement'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
};

export default DealerPurchaseMilk;
