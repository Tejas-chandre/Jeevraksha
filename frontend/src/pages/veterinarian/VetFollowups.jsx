import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import VeterinarianSidebar from '../../components/veterinarian/VeterinarianSidebar';
import VeterinarianHeader from '../../components/veterinarian/VeterinarianHeader';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { vetDataService } from '../../services/vetDataService';

const VetFollowups = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { language, setLanguage, t } = useLanguage();

  const [followups, setFollowups] = useState([]);
  const [loading, setLoading] = useState(true);

  const initialQuery = location.state?.search || new URLSearchParams(location.search).get('search') || '';
  const [searchTerm, setSearchTerm] = useState(initialQuery);
  const [statusFilter, setStatusFilter] = useState('All');

  // Sorting & Pagination
  const [sortField, setSortField] = useState('dueDate');
  const [sortOrder, setSortOrder] = useState('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Modals
  const [selectedFollowupModal, setSelectedFollowupModal] = useState(null);

  useEffect(() => {
    if (user?.id) {
      setLoading(true);
      try {
        const data = vetDataService.getFollowups(user.id);
        setFollowups(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error('Failed to load followups:', err);
      } finally {
        setLoading(false);
      }
    }
  }, [user]);

  const resetFilters = () => {
    setSearchTerm('');
    setStatusFilter('All');
    setCurrentPage(1);
  };

  const filteredFollowups = useMemo(() => {
    return followups.filter(item => {
      if (statusFilter !== 'All' && item.status !== statusFilter) {
        return false;
      }
      if (searchTerm.trim() !== '') {
        const q = searchTerm.toLowerCase();
        const mCase = (item.caseId || '').toLowerCase().includes(q);
        const mAnimal = (item.animalId || '').toLowerCase().includes(q);
        const mFarmer = (item.farmerName || '').toLowerCase().includes(q);
        const mDiag = (item.diagnosis || '').toLowerCase().includes(q);
        if (!mCase && !mAnimal && !mFarmer && !mDiag) return false;
      }
      return true;
    });
  }, [followups, statusFilter, searchTerm]);

  const sortedFollowups = useMemo(() => {
    return [...filteredFollowups].sort((a, b) => {
      let valA = a[sortField] || '';
      let valB = b[sortField] || '';
      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredFollowups, sortField, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(sortedFollowups.length / pageSize));
  const paginatedFollowups = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedFollowups.slice(start, start + pageSize);
  }, [sortedFollowups, currentPage, pageSize]);

  // Metrics
  const totalCount = followups.length;
  const dueCount = followups.filter(f => f.status === 'Due' || f.status === 'Upcoming' || f.status === 'Overdue').length;
  const completedCount = followups.filter(f => f.status === 'Completed' || f.status === 'Recovered').length;
  const recoveryRate = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const activeFilterCount = (statusFilter !== 'All' ? 1 : 0) + (searchTerm.trim() !== '' ? 1 : 0);

  const toggleSort = (field) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const handleUpdateStatus = (newStatus) => {
    if (!selectedFollowupModal) return;
    const updated = followups.map(f => f.id === selectedFollowupModal.id ? { ...f, status: newStatus } : f);
    setFollowups(updated);
    if (user?.id) vetDataService.saveFollowups(user.id, updated);
    setSelectedFollowupModal(null);
  };

  return (
    <div className="farmer-dashboard-layout">
      <VeterinarianSidebar />

      <main className="farmer-main-content">
        <VeterinarianHeader
          pageTitle={t('vet.followupsTitle', 'Clinical Follow-ups')}
          pageSub={t('vet.followupsSub', 'Monitor clinical recovery, reassess high-risk cases, and track post-treatment responses.')}
        />

        {/* 4 POLISHED KPI CARDS */}
        <div className="vet-kpi-grid-4">
          <div className="vet-kpi-card" onClick={() => resetFilters()}>
            <div className="vet-kpi-top">
              <span className="vet-kpi-label">{t('vet.totalFollowups', 'TOTAL FOLLOW-UPS')}</span>
              <div className="vet-kpi-icon-wrapper vet-kpi-icon-sky">🔄</div>
            </div>
            <div>
              <span className="vet-kpi-value">{totalCount}</span>
              <span className="vet-kpi-subtext">Clinical follow-ups tracked</span>
            </div>
          </div>

          <div className="vet-kpi-card" onClick={() => { setStatusFilter('Due'); setCurrentPage(1); }}>
            <div className="vet-kpi-top">
              <span className="vet-kpi-label">{t('vet.dueReassessment', 'DUE / REASSESSMENT')}</span>
              <div className="vet-kpi-icon-wrapper vet-kpi-icon-amber">⏰</div>
            </div>
            <div>
              <span className="vet-kpi-value">{dueCount}</span>
              <span className="vet-kpi-subtext">Pending clinical evaluation</span>
            </div>
          </div>

          <div className="vet-kpi-card" onClick={() => { setStatusFilter('Completed'); setCurrentPage(1); }}>
            <div className="vet-kpi-top">
              <span className="vet-kpi-label">{t('vet.completedVisits', 'COMPLETED VISITS')}</span>
              <div className="vet-kpi-icon-wrapper vet-kpi-icon-green">✅</div>
            </div>
            <div>
              <span className="vet-kpi-value">{completedCount}</span>
              <span className="vet-kpi-subtext">Reassessed & discharged</span>
            </div>
          </div>

          <div className="vet-kpi-card">
            <div className="vet-kpi-top">
              <span className="vet-kpi-label">{t('vet.recoveryRate', 'RECOVERY RATE')}</span>
              <div className="vet-kpi-icon-wrapper vet-kpi-icon-purple">📈</div>
            </div>
            <div>
              <span className="vet-kpi-value">{recoveryRate}%</span>
              <span className="vet-kpi-subtext">Positive treatment response</span>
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
                placeholder={t('vet.searchPlaceholder', 'Search by Case ID, Animal ID, Farmer, Diagnosis...')}
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              />
            </div>

            <select className="form-input" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}>
              <option value="All">{t('vet.allFollowupStatuses', 'All Follow-up Statuses')}</option>
              <option value="Due">{t('vet.dueUpcoming', 'Due / Upcoming')}</option>
              <option value="Completed">{t('vet.completed', 'Completed')}</option>
              <option value="Overdue">{t('vet.overdue', 'Overdue')}</option>
            </select>

            <button type="button" className="btn-secondary-white-auto" style={{ fontWeight: 700, padding: '10px 14px' }} onClick={resetFilters}>
              {t('vet.resetFilters', 'Reset Filters 🔄')}
            </button>
          </div>

          {activeFilterCount > 0 && (
            <div className="vet-filter-chips-row">
              <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase' }}>{t('vet.activeFilters', 'Active Filters:')}</span>
              {searchTerm.trim() !== '' && (
                <span className="vet-filter-chip">
                  Search: "{searchTerm}"
                  <button type="button" className="vet-filter-chip-remove" onClick={() => setSearchTerm('')}>✕</button>
                </span>
              )}
              {statusFilter !== 'All' && (
                <span className="vet-filter-chip">
                  Status: {statusFilter}
                  <button type="button" className="vet-filter-chip-remove" onClick={() => setStatusFilter('All')}>✕</button>
                </span>
              )}
              <button type="button" className="vet-chip-clear" onClick={resetFilters}>{t('vet.clearAll', 'Clear All')}</button>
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
        ) : filteredFollowups.length === 0 ? (
          <div className="vet-empty-state-card">
            <span style={{ fontSize: '2.8rem', display: 'block', marginBottom: '10px' }}>🔄</span>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0F172A', margin: '0 0 6px 0' }}>{t('vet.noRecordsFound', 'No clinical follow-ups found')}</h3>
            <p style={{ fontSize: '0.85rem', color: '#64748B', maxWidth: '420px', margin: '0 auto 18px auto' }}>
              {t('vet.noRecordsSub', 'No post-treatment follow-up records match your active search filters.')}
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
              {activeFilterCount > 0 && (
                <button type="button" className="btn-secondary-white-auto" onClick={resetFilters}>{t('vet.clearAll', 'Clear Filters')}</button>
              )}
            </div>
          </div>
        ) : (
          <div className="vet-case-table-wrapper">
            <div style={{ overflowX: 'auto' }}>
              <table className="vet-case-table">
                <thead>
                  <tr>
                    <th>CASE ID</th>
                    <th>{t('vet.animalTag', 'ANIMAL ID')} & {t('vet.farmer', 'FARMER')}</th>
                    <th>{t('vet.diagnosis', 'DIAGNOSIS')}</th>
                    <th>LAST VISIT</th>
                    <th style={{ cursor: 'pointer' }} onClick={() => toggleSort('dueDate')}>
                      {t('vet.date', 'NEXT FOLLOW-UP')} {sortField === 'dueDate' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
                    </th>
                    <th>{t('vet.status', 'RECOVERY STATUS')}</th>
                    <th style={{ textAlign: 'right' }}>{t('vet.actions', 'ACTION')}</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedFollowups.map((item) => (
                    <tr key={item.id}>
                      <td><strong style={{ color: '#0F172A', fontWeight: 800 }}>{item.caseId || '—'}</strong></td>
                      <td>
                        <strong style={{ color: '#0F172A', display: 'block', fontSize: '0.84rem' }}>🏷️ {item.animalId || '—'}</strong>
                        <span style={{ fontSize: '0.76rem', color: '#64748B' }}>👤 {item.farmerName || '—'}</span>
                      </td>
                      <td><strong style={{ color: '#059669', fontSize: '0.84rem' }}>{item.diagnosis || 'Acute Mastitis'}</strong></td>
                      <td><span style={{ fontSize: '0.8rem', color: '#475569' }}>{item.lastVisitDate || '14 Jan 2026'}</span></td>
                      <td><strong style={{ color: '#0F172A', fontSize: '0.84rem' }}>📅 {item.dueDate || '21 Jan 2026'}</strong></td>
                      <td>
                        <span className={`vet-status-badge ${item.status === 'Completed' ? 'vet-status-resolved' : 'vet-status-review'}`}>
                          ● {item.status || 'Due'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="btn-view-record-primary"
                          style={{ padding: '6px 12px', fontSize: '0.8rem', fontWeight: 700 }}
                          onClick={() => setSelectedFollowupModal(item)}
                        >
                          Conduct Reassessment →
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
                Showing {((currentPage - 1) * pageSize) + 1}–{Math.min(currentPage * pageSize, sortedFollowups.length)} of {sortedFollowups.length} follow-up records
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

        {/* MODAL: REASSESSMENT WORKSPACE */}
        {selectedFollowupModal && (
          <div
            className="modal-backdrop-overlay"
            style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(4px)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}
            onClick={() => setSelectedFollowupModal(null)}
          >
            <div
              className="modal-content-card"
              style={{ background: '#FFFFFF', borderRadius: '20px', width: '100%', maxWidth: '640px', padding: '24px', boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', borderBottom: '1px solid #E2E8F0', paddingBottom: '12px' }}>
                <div>
                  <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#059669', textTransform: 'uppercase', display: 'block' }}>🔄 Clinical Recovery Reassessment</span>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 900, color: '#0F172A', margin: 0 }}>Case {selectedFollowupModal.caseId}</h3>
                </div>
                <button type="button" style={{ background: '#F1F5F9', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer' }} onClick={() => setSelectedFollowupModal(null)}>✕</button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '0.86rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', background: '#F8FAFC', padding: '14px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
                  <div><span style={{ color: '#64748B' }}>Animal ID:</span> <strong>🏷️ {selectedFollowupModal.animalId || '—'}</strong></div>
                  <div><span style={{ color: '#64748B' }}>Farmer:</span> <span>👤 {selectedFollowupModal.farmerName || '—'}</span></div>
                  <div><span style={{ color: '#64748B' }}>Diagnosis:</span> <strong>{selectedFollowupModal.diagnosis || 'Acute Mastitis'}</strong></div>
                  <div><span style={{ color: '#64748B' }}>Due Date:</span> <span>📅 {selectedFollowupModal.dueDate || '21 Jan 2026'}</span></div>
                </div>

                <div style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', padding: '14px', borderRadius: '12px' }}>
                  <h5 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#065F46', margin: '0 0 6px 0' }}>Clinical Reassessment Progress</h5>
                  <p style={{ margin: 0, color: '#1E293B' }}>Temperature normal (101.4°F). Udder swelling resolved. Appetite recovered completely.</p>
                </div>
              </div>

              <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" className="btn-secondary-white-auto" onClick={() => setSelectedFollowupModal(null)}>Close</button>
                <button type="button" className="btn-primary-green-auto" onClick={() => handleUpdateStatus('Completed')}>
                  ✓ Mark Recovered & Discharged
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default VetFollowups;
