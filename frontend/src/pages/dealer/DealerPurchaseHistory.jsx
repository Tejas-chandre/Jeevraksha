import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DealerSidebar from '../../components/dealer/DealerSidebar';
import { useAuth } from '../../context/AuthContext';
import { dealerDataService } from '../../services/dealerDataService';
import '../../styles/roles/Dealer.css';

const DealerPurchaseHistory = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [purchases, setPurchases] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [productFilter, setProductFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  useEffect(() => {
    if (user?.id) {
      setPurchases(dealerDataService.getPurchases(user.id) || []);
    }
  }, [user]);

  const safePurchases = Array.isArray(purchases) ? purchases : [];

  const filteredItems = safePurchases.filter((item) => {
    if (productFilter !== 'All' && item.productType !== productFilter) return false;
    if (searchTerm.trim() !== '') {
      const q = searchTerm.toLowerCase();
      const mBatch = item.batchId ? item.batchId.toLowerCase().includes(q) : false;
      const mFarmer = item.farmerName ? item.farmerName.toLowerCase().includes(q) : false;
      const mFarm = item.farmId ? item.farmId.toLowerCase().includes(q) : false;
      if (!mBatch && !mFarmer && !mFarm) return false;
    }
    return true;
  });

  const totalPages = Math.ceil(filteredItems.length / itemsPerPage) || 1;
  const currentItems = filteredItems.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="farmer-dashboard-layout">
      <DealerSidebar />

      <main className="farmer-main-content">
        <div className="flex-between" style={{ marginBottom: '20px', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ fontSize: '1.4rem', fontWeight: 900, color: '#0F172A', margin: 0, lineHeight: 1.2 }}>
              Procurement Purchase History
            </h1>
            <span style={{ fontSize: '0.85rem', color: '#64748B', display: 'block', marginTop: '4px' }}>
              Search and filter historical milk & egg transactions, batch references, quality verification, and payment statuses.
            </span>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button type="button" className="btn-primary-green-auto" style={{ padding: '8px 16px', fontWeight: 800 }} onClick={() => navigate('/dealer/purchase-milk')}>
              + Procure Milk
            </button>
            <button type="button" className="btn-primary-green-auto" style={{ padding: '8px 16px', fontWeight: 800, background: '#0284C7' }} onClick={() => navigate('/dealer/purchase-eggs')}>
              + Procure Eggs
            </button>
          </div>
        </div>

        {/* FILTER BAR */}
        <div className="dlr-filter-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <input
              type="text"
              className="dlr-search-input"
              placeholder="🔍 Search by Batch ID, Farmer, Farm ID..."
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            />

            <select
              className="form-input"
              style={{ width: '160px' }}
              value={productFilter}
              onChange={(e) => { setProductFilter(e.target.value); setCurrentPage(1); }}
            >
              <option value="All">All Products</option>
              <option value="Milk">Milk Only</option>
              <option value="Eggs">Eggs Only</option>
            </select>
          </div>

          <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#64748B' }}>
            Total Transactions: {filteredItems.length}
          </span>
        </div>

        {/* TABLE */}
        <div className="dlr-table-container">
          <table className="dlr-table">
            <thead>
              <tr>
                <th>Purchase ID</th>
                <th>Date</th>
                <th>Farmer Name</th>
                <th>Farm ID</th>
                <th>Product</th>
                <th>Quantity</th>
                <th>Batch ID</th>
                <th>Quality</th>
                <th>Safety</th>
                <th>Payment</th>
              </tr>
            </thead>
            <tbody>
              {currentItems.length === 0 ? (
                <tr>
                  <td colSpan="10" style={{ textAlign: 'center', padding: '36px 20px', color: '#64748B' }}>
                    <span style={{ fontSize: '2rem', display: 'block', marginBottom: '8px' }}>📜</span>
                    <strong>No procurement history matches filters.</strong>
                  </td>
                </tr>
              ) : (
                currentItems.map((item) => (
                  <tr key={item.id || item.purchaseId}>
                    <td><strong>{item.purchaseId || item.id}</strong></td>
                    <td>{item.collectionDate || new Date().toISOString().slice(0, 10)}</td>
                    <td>{item.farmerName}</td>
                    <td><strong style={{ color: '#0284C7' }}>{item.farmId}</strong></td>
                    <td>{item.productType}</td>
                    <td><strong>{item.quantity} {item.unit || 'Units'}</strong></td>
                    <td><strong style={{ color: '#047857' }}>{item.batchId}</strong></td>
                    <td>
                      <span className="dlr-badge-safe">{item.qualityStatus || 'Verified'}</span>
                    </td>
                    <td>
                      <span className={item.safetyStatus === 'Safe' ? 'dlr-badge-safe' : 'dlr-badge-restricted'}>
                        {item.safetyStatus === 'Safe' ? '✓ Safe' : 'Restricted'}
                      </span>
                    </td>
                    <td>
                      <span className={item.paymentStatus === 'Paid' ? 'dlr-badge-safe' : 'dlr-badge-pending'}>
                        {item.paymentStatus || 'Pending'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION */}
        {totalPages > 1 && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '20px' }}>
            <button
              type="button"
              className="auth-inline-link"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(currentPage - 1)}
            >
              ← Previous Page
            </button>
            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#64748B' }}>
              Page {currentPage} of {totalPages}
            </span>
            <button
              type="button"
              className="auth-inline-link"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(currentPage + 1)}
            >
              Next Page →
            </button>
          </div>
        )}
      </main>
    </div>
  );
};

export default DealerPurchaseHistory;
