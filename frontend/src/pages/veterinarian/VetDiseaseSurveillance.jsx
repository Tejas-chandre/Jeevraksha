import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import VeterinarianSidebar from '../../components/veterinarian/VeterinarianSidebar';
import VeterinarianHeader from '../../components/veterinarian/VeterinarianHeader';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { vetDataService } from '../../services/vetDataService';

const VetDiseaseSurveillance = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { language, setLanguage, t } = useLanguage();

  const [surveillance, setSurveillance] = useState([]);
  const [loading, setLoading] = useState(true);

  const initialQuery = location.state?.search || new URLSearchParams(location.search).get('search') || '';
  const [searchTerm, setSearchTerm] = useState(initialQuery);
  const [riskFilter, setRiskFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Sorting & Pagination
  const [sortField, setSortField] = useState('updatedDate');
  const [sortOrder, setSortOrder] = useState('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Modals
  const [selectedSignalModal, setSelectedSignalModal] = useState(null);

  useEffect(() => {
    if (user?.id) {
      setLoading(true);
      try {
        const data = vetDataService.getSurveillance(user.id);
        setSurveillance(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error('Failed to load disease surveillance:', err);
      } finally {
        setLoading(false);
      }
    }
  }, [user]);

  const resetFilters = () => {
    setSearchTerm('');
    setRiskFilter('All');
    setStatusFilter('All');
    setCurrentPage(1);
  };

  const filteredSurveillance = useMemo(() => {
    return surveillance.filter(item => {
      if (riskFilter !== 'All' && item.riskLevel !== riskFilter) {
        return false;
      }
      if (statusFilter !== 'All' && item.status !== statusFilter) {
        return false;
      }
      if (searchTerm.trim() !== '') {
        const q = searchTerm.toLowerCase();
        const mDis = (item.disease || '').toLowerCase().includes(q);
        const mSec = (item.sector || '').toLowerCase().includes(q);
        const mSig = (item.id || '').toLowerCase().includes(q);
        if (!mDis && !mSec && !mSig) return false;
      }
      return true;
    });
  }, [surveillance, riskFilter, statusFilter, searchTerm]);

  const sortedSurveillance = useMemo(() => {
    return [...filteredSurveillance].sort((a, b) => {
      let valA = a[sortField] || '';
      let valB = b[sortField] || '';
      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredSurveillance, sortField, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(sortedSurveillance.length / pageSize));
  const paginatedSurveillance = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedSurveillance.slice(start, start + pageSize);
  }, [sortedSurveillance, currentPage, pageSize]);

  // Metrics
  const totalCount = surveillance.length;
  const activeClusters = surveillance.filter(s => s.riskLevel === 'High' || s.riskLevel === 'Critical' || s.status === 'Active Signal').length;
  const containedCount = surveillance.filter(s => s.status === 'Contained' || s.status === 'Resolved').length;
  const highRiskSectors = surveillance.filter(s => s.riskLevel === 'High' || s.riskLevel === 'Critical').length;

  const activeFilterCount = (riskFilter !== 'All' ? 1 : 0) + (statusFilter !== 'All' ? 1 : 0) + (searchTerm.trim() !== '' ? 1 : 0);

  const toggleSort = (field) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  return (
    <div className="farmer-dashboard-layout">
      <VeterinarianSidebar />

      <main className="farmer-main-content">
        <VeterinarianHeader
          pageTitle={t('vet.diseaseSurveillanceTitle', 'Disease Surveillance Workspace')}
          pageSub={t('vet.diseaseSurveillanceSub', 'Real-time disease surveillance, outbreak containment signals, and high-risk mapping.')}
        />

        {/* 4 POLISHED KPI CARDS */}
        <div className="vet-kpi-grid-4">
          <div className="vet-kpi-card" onClick={() => resetFilters()}>
            <div className="vet-kpi-top">
              <span className="vet-kpi-label">SURVEILLANCE RECORDS</span>
              <div className="vet-kpi-icon-wrapper vet-kpi-icon-purple">🛰️</div>
            </div>
            <div>
              <span className="vet-kpi-value">{totalCount}</span>
              <span className="vet-kpi-subtext">Active surveillance signals</span>
            </div>
          </div>

          <div className="vet-kpi-card" onClick={() => { setRiskFilter('High'); setCurrentPage(1); }}>
            <div className="vet-kpi-top">
              <span className="vet-kpi-label">ACTIVE OUTBREAK CLUSTERS</span>
              <div className="vet-kpi-icon-wrapper vet-kpi-icon-red">🔥</div>
            </div>
            <div>
              <span className="vet-kpi-value">{activeClusters}</span>
              <span className="vet-kpi-subtext">Requires field containment</span>
            </div>
          </div>

          <div className="vet-kpi-card" onClick={() => { setStatusFilter('Contained'); setCurrentPage(1); }}>
            <div className="vet-kpi-top">
              <span className="vet-kpi-label">CONTAINED OUTBREAKS</span>
              <div className="vet-kpi-icon-wrapper vet-kpi-icon-green">🛡️</div>
            </div>
            <div>
              <span className="vet-kpi-value">{containedCount}</span>
              <span className="vet-kpi-subtext">Successfully isolated sectors</span>
            </div>
          </div>

          <div className="vet-kpi-card">
            <div className="vet-kpi-top">
              <span className="vet-kpi-label">HIGH-RISK SECTORS</span>
              <div className="vet-kpi-icon-wrapper vet-kpi-icon-amber">📍</div>
            </div>
            <div>
              <span className="vet-kpi-value">{highRiskSectors}</span>
              <span className="vet-kpi-subtext">Under active ring vaccination</span>
            </div>
          </div>
        </div>

        {/* FILTER TOOLBAR */}
        <div className="vet-filter-panel">
          <div className="vet-filter-grid-4">
            <div className="vet-search-input-group">
              <span className="vet-search-icon">🔍</span>
              <input
                type="text"
                className="form-input"
                placeholder="Search by Disease, Sector, Signal ID..."
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              />
            </div>

            <select className="form-input" value={riskFilter} onChange={(e) => { setRiskFilter(e.target.value); setCurrentPage(1); }}>
              <option value="All">All Risk Severity Levels</option>
              <option value="High">High / Critical Risk</option>
              <option value="Medium">Medium Risk</option>
              <option value="Low">Low Risk</option>
            </select>

            <select className="form-input" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}>
              <option value="All">All Containment Statuses</option>
              <option value="Active Signal">Active Signal</option>
              <option value="Under Watch">Under Watch</option>
              <option value="Contained">Contained</option>
            </select>

            <button type="button" className="btn-secondary-white-auto" style={{ fontWeight: 700, padding: '10px 14px' }} onClick={resetFilters}>
              Reset Filters
            </button>
          </div>

          {activeFilterCount > 0 && (
            <div className="vet-filter-chips-row">
              <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase' }}>Active Filters:</span>
              {searchTerm.trim() !== '' && (
                <span className="vet-filter-chip">
                  Search: "{searchTerm}"
                  <button type="button" className="vet-filter-chip-remove" onClick={() => setSearchTerm('')}>✕</button>
                </span>
              )}
              {riskFilter !== 'All' && (
                <span className="vet-filter-chip">
                  Risk: {riskFilter}
                  <button type="button" className="vet-filter-chip-remove" onClick={() => setRiskFilter('All')}>✕</button>
                </span>
              )}
              {statusFilter !== 'All' && (
                <span className="vet-filter-chip">
                  Status: {statusFilter}
                  <button type="button" className="vet-filter-chip-remove" onClick={() => setStatusFilter('All')}>✕</button>
                </span>
              )}
              <button type="button" className="vet-chip-clear" onClick={resetFilters}>Clear All</button>
            </div>
          )}
        </div>

        {/* TABLE OR SKELETON / EMPTY STATE */}
        {loading ? (
          <div className="vet-case-table-wrapper" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="vet-skeleton-row" style={{ width: '100%' }}></div>
              <div className="vet-skeleton-row" style={{ width: '100%' }}></div>
            </div>
          </div>
        ) : filteredSurveillance.length === 0 ? (
          <div className="vet-empty-state-card">
            <span style={{ fontSize: '2.8rem', display: 'block', marginBottom: '10px' }}>🛰️</span>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0F172A', margin: '0 0 6px 0' }}>No disease surveillance records found</h3>
            <p style={{ fontSize: '0.85rem', color: '#64748B', maxWidth: '420px', margin: '0 auto 18px auto' }}>
              No epidemiological surveillance signals match your search criteria.
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
              {activeFilterCount > 0 && (
                <button type="button" className="btn-secondary-white-auto" onClick={resetFilters}>Clear Filters</button>
              )}
            </div>
          </div>
        ) : (
          <div className="vet-case-table-wrapper">
            <div style={{ overflowX: 'auto' }}>
              <table className="vet-case-table">
                <thead>
                  <tr>
                    <th>SIGNAL ID</th>
                    <th>TARGET DISEASE</th>
                    <th>SECTOR / VILLAGE</th>
                    <th>AFFECTED ANIMALS</th>
                    <th>RISK SEVERITY</th>
                    <th>CONTAINMENT STATUS</th>
                    <th style={{ cursor: 'pointer' }} onClick={() => toggleSort('updatedDate')}>
                      LAST UPDATED {sortField === 'updatedDate' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
                    </th>
                    <th style={{ textAlign: 'right' }}>ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedSurveillance.map((item) => (
                    <tr key={item.id}>
                      <td><strong style={{ color: '#0F172A', fontWeight: 800 }}>{item.id}</strong></td>
                      <td><strong style={{ color: '#059669', fontSize: '0.84rem' }}>{item.disease}</strong></td>
                      <td><span style={{ fontSize: '0.8rem', color: '#475569' }}>📍 {item.sector || 'Sinnar Sector'}</span></td>
                      <td><strong>{item.affectedCount || 12} livestock</strong></td>
                      <td>
                        <span className={`vet-priority-badge ${(item.riskLevel || '').includes('High') ? 'vet-priority-critical' : 'vet-priority-medium'}`}>
                          ● {item.riskLevel || 'Medium Risk'}
                        </span>
                      </td>
                      <td>
                        <span className={`vet-status-badge ${item.status === 'Contained' ? 'vet-status-resolved' : 'vet-status-review'}`}>
                          ● {item.status || 'Active Signal'}
                        </span>
                      </td>
                      <td><span style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 600 }}>{item.updatedDate || 'Recent'}</span></td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="btn-view-record-primary"
                          style={{ padding: '6px 12px', fontSize: '0.8rem', fontWeight: 700 }}
                          onClick={() => setSelectedSignalModal(item)}
                        >
                          View Signal →
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* PAGINATION */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', background: '#F8FAFC', borderTop: '1px solid #E2E8F0', flexWrap: 'wrap', gap: '12px' }}>
              <span style={{ fontSize: '0.8rem', color: '#64748B', fontWeight: 600 }}>
                Showing {((currentPage - 1) * pageSize) + 1}–{Math.min(currentPage * pageSize, sortedSurveillance.length)} of {sortedSurveillance.length} surveillance signals
              </span>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <button
                  type="button"
                  className="btn-secondary-white-auto"
                  style={{ padding: '4px 10px', fontSize: '0.8rem' }}
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                >
                  ← Previous
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(pageNum => (
                  <button
                    key={pageNum}
                    type="button"
                    style={{
                      padding: '4px 10px',
                      fontSize: '0.8rem',
                      fontWeight: 800,
                      borderRadius: '6px',
                      border: '1px solid #E2E8F0',
                      background: pageNum === currentPage ? '#059669' : '#FFFFFF',
                      color: pageNum === currentPage ? '#FFFFFF' : '#0F172A',
                      cursor: 'pointer',
                    }}
                    onClick={() => setCurrentPage(pageNum)}
                  >
                    {pageNum}
                  </button>
                ))}
                <button
                  type="button"
                  className="btn-secondary-white-auto"
                  style={{ padding: '4px 10px', fontSize: '0.8rem' }}
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                >
                  Next →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL: VIEW SIGNAL DETAILS */}
        {selectedSignalModal && (
          <div
            className="modal-backdrop-overlay"
            style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(4px)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}
            onClick={() => setSelectedSignalModal(null)}
          >
            <div
              className="modal-content-card"
              style={{ background: '#FFFFFF', borderRadius: '20px', width: '100%', maxWidth: '640px', padding: '24px', boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', borderBottom: '1px solid #E2E8F0', paddingBottom: '12px' }}>
                <div>
                  <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#059669', textTransform: 'uppercase', display: 'block' }}>🛰️ Epidemiological Surveillance Signal</span>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 900, color: '#0F172A', margin: 0 }}>{selectedSignalModal.id}</h3>
                </div>
                <button type="button" style={{ background: '#F1F5F9', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer' }} onClick={() => setSelectedSignalModal(null)}>✕</button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '0.86rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', background: '#F8FAFC', padding: '14px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
                  <div><span style={{ color: '#64748B' }}>Disease Target:</span> <strong>{selectedSignalModal.disease}</strong></div>
                  <div><span style={{ color: '#64748B' }}>Sector:</span> <span>📍 {selectedSignalModal.sector || 'Sinnar'}</span></div>
                  <div><span style={{ color: '#64748B' }}>Affected Livestock:</span> <span>{selectedSignalModal.affectedCount || 12} cases</span></div>
                  <div><span style={{ color: '#64748B' }}>Risk Severity:</span> <strong>{selectedSignalModal.riskLevel || 'Medium'}</strong></div>
                </div>

                <div style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', padding: '14px', borderRadius: '12px' }}>
                  <h5 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#166534', margin: '0 0 6px 0' }}>Ring Vaccination & Outbreak Protocol</h5>
                  <p style={{ margin: 0, color: '#1E293B' }}>Containment protocol active. Movement restriction & ring vaccination scheduled for surrounding 5km zone.</p>
                </div>
              </div>

              <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" className="btn-secondary-white-auto" onClick={() => setSelectedSignalModal(null)}>Close</button>
                <button type="button" className="btn-primary-green-auto" onClick={() => navigate('/veterinarian/vaccination', { state: { search: selectedSignalModal.disease } })}>
                  💉 Schedule Ring Vaccination
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default VetDiseaseSurveillance;
