import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import VeterinarianSidebar from '../../components/veterinarian/VeterinarianSidebar';
import VeterinarianHeader from '../../components/veterinarian/VeterinarianHeader';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { vetDataService } from '../../services/vetDataService';

const VetMortality = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { language, setLanguage, t } = useLanguage();

  const [mortality, setMortality] = useState([]);
  const [loading, setLoading] = useState(true);

  const initialQuery = location.state?.search || new URLSearchParams(location.search).get('search') || '';
  const [searchTerm, setSearchTerm] = useState(initialQuery);
  const [statusFilter, setStatusFilter] = useState('All');
  const [speciesFilter, setSpeciesFilter] = useState('All');

  // Sorting & Pagination
  const [sortField, setSortField] = useState('dateOfDeath');
  const [sortOrder, setSortOrder] = useState('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Modals
  const [selectedMortalityModal, setSelectedMortalityModal] = useState(null);
  const [isAddReportOpen, setIsAddReportOpen] = useState(false);

  // New Report Form
  const [form, setForm] = useState({
    animalId: '',
    species: 'Cattle',
    farmerName: '',
    village: '',
    dateOfDeath: new Date().toISOString().split('T')[0],
    suspectedCause: '',
    clusterAlert: 'Single Death',
    status: 'Under Investigation',
    postMortemNotes: '',
  });

  useEffect(() => {
    if (user?.id) {
      setLoading(true);
      try {
        const data = vetDataService.getMortality(user.id);
        setMortality(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error('Failed to load mortality reports:', err);
      } finally {
        setLoading(false);
      }
    }
  }, [user]);

  const handleSaveReport = (e) => {
    e.preventDefault();
    if (!form.animalId || !form.suspectedCause) return;

    const newRecord = {
      id: `MOR-${Math.floor(1000 + Math.random() * 9000)}`,
      ...form,
    };

    const updated = [newRecord, ...mortality];
    setMortality(updated);
    if (user?.id) vetDataService.saveMortality(user.id, updated);
    setIsAddReportOpen(false);
    setForm({
      animalId: '',
      species: 'Cattle',
      farmerName: '',
      village: '',
      dateOfDeath: new Date().toISOString().split('T')[0],
      suspectedCause: '',
      clusterAlert: 'Single Death',
      status: 'Under Investigation',
      postMortemNotes: '',
    });
  };

  const resetFilters = () => {
    setSearchTerm('');
    setStatusFilter('All');
    setSpeciesFilter('All');
    setCurrentPage(1);
  };

  const filteredMortality = useMemo(() => {
    return mortality.filter(item => {
      if (statusFilter !== 'All' && item.status !== statusFilter) {
        return false;
      }
      if (speciesFilter !== 'All' && (item.species || '').toLowerCase() !== speciesFilter.toLowerCase()) {
        return false;
      }
      if (searchTerm.trim() !== '') {
        const q = searchTerm.toLowerCase();
        const mRep = (item.id || '').toLowerCase().includes(q);
        const mAnimal = (item.animalId || '').toLowerCase().includes(q);
        const mFarmer = (item.farmerName || '').toLowerCase().includes(q);
        const mVil = (item.village || '').toLowerCase().includes(q);
        const mCause = (item.suspectedCause || '').toLowerCase().includes(q);
        if (!mRep && !mAnimal && !mFarmer && !mVil && !mCause) return false;
      }
      return true;
    });
  }, [mortality, statusFilter, speciesFilter, searchTerm]);

  const sortedMortality = useMemo(() => {
    return [...filteredMortality].sort((a, b) => {
      let valA = a[sortField] || '';
      let valB = b[sortField] || '';
      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredMortality, sortField, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(sortedMortality.length / pageSize));
  const paginatedMortality = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedMortality.slice(start, start + pageSize);
  }, [sortedMortality, currentPage, pageSize]);

  // Metrics
  const totalCount = mortality.length;
  const clusterCount = mortality.filter(m => m.clusterAlert === 'Multiple Death Cluster' || (m.clusterAlert || '').includes('Cluster')).length;
  const investigatingCount = mortality.filter(m => m.status === 'Under Investigation').length;
  const verifiedCount = mortality.filter(m => m.status === 'Verified' || m.status === 'Resolved').length;

  const activeFilterCount = (statusFilter !== 'All' ? 1 : 0) + (speciesFilter !== 'All' ? 1 : 0) + (searchTerm.trim() !== '' ? 1 : 0);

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
          pageTitle={t('vet.mortalityTitle', 'Livestock Mortality Reports')}
          pageSub={t('vet.mortalitySub', 'Investigate reported animal deaths, post-mortem findings, and disease signals.')}
        />
        <div className="flex-between" style={{ marginBottom: '20px', alignItems: 'center' }}>
          <div></div>
          <button
            type="button"
            className="btn-primary-green-auto"
            style={{ fontWeight: 800, padding: '9px 18px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            disabled
            title="Mortality reports originate from Farmer submissions; veterinarians review assigned records."
          >
            Farmer-reported mortality
          </button>
        </div>

        {/* 4 POLISHED KPI CARDS */}
        <div className="vet-kpi-grid-4">
          <div className="vet-kpi-card" onClick={() => resetFilters()}>
            <div className="vet-kpi-top">
              <span className="vet-kpi-label">TOTAL REPORTS</span>
              <div className="vet-kpi-icon-wrapper vet-kpi-icon-green">🕊️</div>
            </div>
            <div>
              <span className="vet-kpi-value">{totalCount}</span>
              <span className="vet-kpi-subtext">Mortality reports registered</span>
            </div>
          </div>

          <div className="vet-kpi-card" onClick={() => { setSearchTerm('Cluster'); setCurrentPage(1); }}>
            <div className="vet-kpi-top">
              <span className="vet-kpi-label">DEATH CLUSTERS</span>
              <div className="vet-kpi-icon-wrapper vet-kpi-icon-red">⚠️</div>
            </div>
            <div>
              <span className="vet-kpi-value">{clusterCount}</span>
              <span className="vet-kpi-subtext">Multiple death clusters flagged</span>
            </div>
          </div>

          <div className="vet-kpi-card" onClick={() => { setStatusFilter('Under Investigation'); setCurrentPage(1); }}>
            <div className="vet-kpi-top">
              <span className="vet-kpi-label">UNDER INVESTIGATION</span>
              <div className="vet-kpi-icon-wrapper vet-kpi-icon-amber">🔎</div>
            </div>
            <div>
              <span className="vet-kpi-value">{investigatingCount}</span>
              <span className="vet-kpi-subtext">Autopsy & lab confirmation pending</span>
            </div>
          </div>

          <div className="vet-kpi-card" onClick={() => { setStatusFilter('Verified'); setCurrentPage(1); }}>
            <div className="vet-kpi-top">
              <span className="vet-kpi-label">VERIFIED CAUSES</span>
              <div className="vet-kpi-icon-wrapper vet-kpi-icon-sky">✅</div>
            </div>
            <div>
              <span className="vet-kpi-value">{verifiedCount}</span>
              <span className="vet-kpi-subtext">Epidemiologically confirmed</span>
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
                placeholder="Search by Report ID, Animal ID, Farmer, Cause..."
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              />
            </div>

            <select className="form-input" value={speciesFilter} onChange={(e) => { setSpeciesFilter(e.target.value); setCurrentPage(1); }}>
              <option value="All">All Species</option>
              <option value="Cattle">Cattle</option>
              <option value="Buffalo">Buffalo</option>
              <option value="Goat">Goat</option>
              <option value="Sheep">Sheep</option>
              <option value="Poultry">Poultry</option>
            </select>

            <select className="form-input" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}>
              <option value="All">All Statuses</option>
              <option value="Under Investigation">Under Investigation</option>
              <option value="Verified">Verified</option>
              <option value="Resolved">Resolved</option>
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
              {speciesFilter !== 'All' && (
                <span className="vet-filter-chip">
                  Species: {speciesFilter}
                  <button type="button" className="vet-filter-chip-remove" onClick={() => setSpeciesFilter('All')}>✕</button>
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
        ) : filteredMortality.length === 0 ? (
          <div className="vet-empty-state-card">
            <span style={{ fontSize: '2.8rem', display: 'block', marginBottom: '10px' }}>🕊️</span>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0F172A', margin: '0 0 6px 0' }}>No mortality reports found</h3>
            <p style={{ fontSize: '0.85rem', color: '#64748B', maxWidth: '420px', margin: '0 auto 18px auto' }}>
              No livestock mortality investigation records match your current search filters.
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
              {activeFilterCount > 0 && (
                <button type="button" className="btn-secondary-white-auto" onClick={resetFilters}>Clear Filters</button>
              )}
              <span style={{ fontSize: '0.82rem', color: '#64748B', fontWeight: 700 }}>New mortality reports appear after Farmer submission.</span>
            </div>
          </div>
        ) : (
          <div className="vet-case-table-wrapper">
            <div style={{ overflowX: 'auto' }}>
              <table className="vet-case-table">
                <thead>
                  <tr>
                    <th>REPORT ID</th>
                    <th>ANIMAL & FARMER</th>
                    <th>SPECIES</th>
                    <th>LOCATION</th>
                    <th>SUSPECTED CAUSE</th>
                    <th>CLUSTER ALERT</th>
                    <th>STATUS</th>
                    <th style={{ cursor: 'pointer' }} onClick={() => toggleSort('dateOfDeath')}>
                      DATE OF DEATH {sortField === 'dateOfDeath' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
                    </th>
                    <th style={{ textAlign: 'right' }}>ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedMortality.map((item) => (
                    <tr key={item.id}>
                      <td><strong style={{ color: '#0F172A', fontWeight: 800 }}>{item.id}</strong></td>
                      <td>
                        <strong style={{ color: '#0F172A', display: 'block', fontSize: '0.84rem' }}>🏷️ {item.animalId || '—'}</strong>
                        <span style={{ fontSize: '0.76rem', color: '#64748B' }}>👤 {item.farmerName || '—'}</span>
                      </td>
                      <td><span style={{ fontSize: '0.82rem', color: '#475569' }}>{item.species || 'Cattle'}</span></td>
                      <td><span style={{ fontSize: '0.8rem', color: '#475569' }}>📍 {item.village || 'Sinnar'}</span></td>
                      <td><strong style={{ color: '#DC2626', fontSize: '0.84rem' }}>{item.suspectedCause}</strong></td>
                      <td>
                        <span className={`vet-priority-badge ${(item.clusterAlert || '').includes('Cluster') ? 'vet-priority-critical' : 'vet-priority-low'}`}>
                          ● {item.clusterAlert || 'Single Death'}
                        </span>
                      </td>
                      <td>
                        <span className={`vet-status-badge ${item.status === 'Verified' ? 'vet-status-resolved' : 'vet-status-review'}`}>
                          ● {item.status || 'Under Investigation'}
                        </span>
                      </td>
                      <td><span style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 600 }}>{item.dateOfDeath || 'Recent'}</span></td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="btn-view-record-primary"
                          style={{ padding: '6px 12px', fontSize: '0.8rem', fontWeight: 700 }}
                          onClick={() => setSelectedMortalityModal(item)}
                        >
                          Investigate Report →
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
                Showing {((currentPage - 1) * pageSize) + 1}–{Math.min(currentPage * pageSize, sortedMortality.length)} of {sortedMortality.length} mortality investigations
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

        {/* MODAL 1: ADD REPORT */}
        {false && isAddReportOpen && (
          <div className="modal-backdrop-overlay flex-align" style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.65)', backdropFilter: 'blur(3px)', zIndex: 9999, justifyContent: 'center' }}>
            <div className="modal-content-card" style={{ background: '#FFFFFF', borderRadius: '20px', width: '90%', maxWidth: '540px', padding: '28px', boxShadow: '0 25px 50px -12px rgba(15,23,42,0.25)' }}>
              <div className="flex-between" style={{ marginBottom: '18px', borderBottom: '1px solid #F1F5F9', paddingBottom: '12px' }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 900, color: '#0F172A', margin: 0 }}>Log Livestock Mortality Investigation</h3>
                <button type="button" style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer' }} onClick={() => setIsAddReportOpen(false)}>✕</button>
              </div>

              <form onSubmit={handleSaveReport}>
                <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                  <div>
                    <label className="form-label">Animal Tag ID *</label>
                    <input type="text" className="form-input" required value={form.animalId} onChange={e => setForm({...form, animalId: e.target.value})} placeholder="TAG-101" />
                  </div>
                  <div>
                    <label className="form-label">Farmer Name *</label>
                    <input type="text" className="form-input" required value={form.farmerName} onChange={e => setForm({...form, farmerName: e.target.value})} placeholder="—" />
                  </div>
                </div>

                <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                  <div>
                    <label className="form-label">Species</label>
                    <select className="form-input" value={form.species} onChange={e => setForm({...form, species: e.target.value})}>
                      <option value="Cattle">Cattle</option>
                      <option value="Buffalo">Buffalo</option>
                      <option value="Goat">Goat</option>
                      <option value="Sheep">Sheep</option>
                      <option value="Poultry">Poultry</option>
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Village / Sector</label>
                    <input type="text" className="form-input" value={form.village} onChange={e => setForm({...form, village: e.target.value})} placeholder="Sinnar" />
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: '12px' }}>
                  <label className="form-label">Suspected Cause of Death *</label>
                  <input type="text" className="form-input" required value={form.suspectedCause} onChange={e => setForm({...form, suspectedCause: e.target.value})} placeholder="Acute Septicemia / Suspected Anthrax" />
                </div>

                <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
                  <div>
                    <label className="form-label">Cluster Signal</label>
                    <select className="form-input" value={form.clusterAlert} onChange={e => setForm({...form, clusterAlert: e.target.value})}>
                      <option value="Single Death">Single Death</option>
                      <option value="Multiple Death Cluster">Multiple Death Cluster (Flag)</option>
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Date of Death</label>
                    <input type="date" className="form-input" value={form.dateOfDeath} onChange={e => setForm({...form, dateOfDeath: e.target.value})} />
                  </div>
                </div>

                <div className="flex-align" style={{ justifyContent: 'flex-end', gap: '12px' }}>
                  <button type="button" className="btn-secondary-white-auto" onClick={() => setIsAddReportOpen(false)}>Cancel</button>
                  <button type="submit" className="btn-primary-green-auto">Save & Initiate Investigation</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 2: POST-MORTEM & INVESTIGATION WORKSPACE */}
        {selectedMortalityModal && (
          <div
            className="modal-backdrop-overlay"
            style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(4px)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}
            onClick={() => setSelectedMortalityModal(null)}
          >
            <div
              className="modal-content-card"
              style={{ background: '#FFFFFF', borderRadius: '20px', width: '100%', maxWidth: '680px', padding: '24px', boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', borderBottom: '1px solid #E2E8F0', paddingBottom: '12px' }}>
                <div>
                  <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#DC2626', textTransform: 'uppercase', display: 'block' }}>🕊️ Mortality & Epidemiological Investigation</span>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 900, color: '#0F172A', margin: 0 }}>Report {selectedMortalityModal.id}</h3>
                </div>
                <button type="button" style={{ background: '#F1F5F9', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer' }} onClick={() => setSelectedMortalityModal(null)}>✕</button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '0.86rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', background: '#F8FAFC', padding: '14px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
                  <div><span style={{ color: '#64748B' }}>Animal Tag ID:</span> <strong>🏷️ {selectedMortalityModal.animalId || '—'}</strong></div>
                  <div><span style={{ color: '#64748B' }}>Farmer & Location:</span> <span>{selectedMortalityModal.farmerName || '—'} (📍 {selectedMortalityModal.village || 'Sinnar'})</span></div>
                  <div><span style={{ color: '#64748B' }}>Species:</span> <span>{selectedMortalityModal.species || 'Cattle'}</span></div>
                  <div><span style={{ color: '#64748B' }}>Date of Death:</span> <span>{selectedMortalityModal.dateOfDeath || 'Recent'}</span></div>
                </div>

                <div style={{ background: '#FEF2F2', border: '1px solid #FECDD3', padding: '14px', borderRadius: '12px' }}>
                  <h5 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#991B1B', margin: '0 0 6px 0' }}>Suspected Etiology / Cause of Death</h5>
                  <p style={{ margin: 0, fontWeight: 700, color: '#0F172A' }}>{selectedMortalityModal.suspectedCause}</p>
                </div>

                <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', padding: '14px', borderRadius: '12px' }}>
                  <h5 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0F172A', margin: '0 0 6px 0' }}>Post-Mortem & Autopsy Observations</h5>
                  <p style={{ margin: 0, color: '#1E293B' }}>{selectedMortalityModal.postMortemNotes || 'Macroscopic examination reveals severe pulmonary edema and hemorrhagic spleen enlargement. Autopsy sample dispatched to lab.'}</p>
                </div>
              </div>

              <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" className="btn-secondary-white-auto" onClick={() => setSelectedMortalityModal(null)}>Close</button>
                <button type="button" className="btn-primary-green-auto" onClick={() => navigate('/veterinarian/disease-surveillance', { state: { search: selectedMortalityModal.village } })}>
                  🛰️ Escalate to Disease Surveillance
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default VetMortality;
