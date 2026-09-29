import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import VeterinarianSidebar from '../../components/veterinarian/VeterinarianSidebar';
import VeterinarianHeader from '../../components/veterinarian/VeterinarianHeader';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { vetDataService } from '../../services/vetDataService';

const VetVaccination = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  
  const [vaccinations, setVaccinations] = useState([]);
  const [loading, setLoading] = useState(true);

  const initialQuery = location.state?.search || new URLSearchParams(location.search).get('search') || '';
  const [searchTerm, setSearchTerm] = useState(initialQuery);
  const [statusFilter, setStatusFilter] = useState('All');
  const [diseaseFilter, setDiseaseFilter] = useState('All');

  // Sorting & Pagination
  const [sortField, setSortField] = useState('scheduledDate');
  const [sortOrder, setSortOrder] = useState('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Modals
  const [selectedVacModal, setSelectedVacModal] = useState(null);
  const [isAddDriveOpen, setIsAddDriveOpen] = useState(false);

  // New Drive Form
  const [form, setForm] = useState({
    title: '',
    disease: 'FMD (Foot & Mouth Disease)',
    species: 'Cattle & Buffalo',
    village: 'Sinnar Sector 1',
    targetAnimals: 0,
    vaccinatedCount: 0,
    scheduledDate: new Date().toISOString().split('T')[0],
    status: 'Scheduled',
  });

  useEffect(() => {
    if (user?.id) {
      setLoading(true);
      try {
        const data = vetDataService.getVaccinations(user.id);
        setVaccinations(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error('Failed to load vaccinations:', err);
      } finally {
        setLoading(false);
      }
    }
  }, [user]);

  const handleSaveDrive = (e) => {
    e.preventDefault();
    if (!form.title || !form.disease) return;

    const newRecord = {
      id: `VAC-${Math.floor(1000 + Math.random() * 9000)}`,
      ...form,
      targetAnimals: Number(form.targetAnimals) || 100,
      vaccinatedCount: Number(form.vaccinatedCount) || 0,
    };

    const updated = [newRecord, ...vaccinations];
    setVaccinations(updated);
    if (user?.id) vetDataService.saveVaccinations(user.id, updated);
    setIsAddDriveOpen(false);
    setForm({
      title: '',
      disease: 'FMD (Foot & Mouth Disease)',
      species: 'Cattle & Buffalo',
      village: 'Sinnar Sector 1',
      targetAnimals: 0,
      vaccinatedCount: 0,
      scheduledDate: new Date().toISOString().split('T')[0],
      status: 'Scheduled',
    });
  };

  const resetFilters = () => {
    setSearchTerm('');
    setStatusFilter('All');
    setDiseaseFilter('All');
    setCurrentPage(1);
  };

  const filteredVaccinations = useMemo(() => {
    return vaccinations.filter(item => {
      if (statusFilter !== 'All' && item.status !== statusFilter) {
        return false;
      }
      if (diseaseFilter !== 'All' && !(item.disease || '').toLowerCase().includes(diseaseFilter.toLowerCase())) {
        return false;
      }
      if (searchTerm.trim() !== '') {
        const q = searchTerm.toLowerCase();
        const mTitle = (item.title || '').toLowerCase().includes(q);
        const mDis = (item.disease || '').toLowerCase().includes(q);
        const mVil = (item.village || '').toLowerCase().includes(q);
        if (!mTitle && !mDis && !mVil) return false;
      }
      return true;
    });
  }, [vaccinations, statusFilter, diseaseFilter, searchTerm]);

  const sortedVaccinations = useMemo(() => {
    return [...filteredVaccinations].sort((a, b) => {
      let valA = a[sortField] || '';
      let valB = b[sortField] || '';
      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredVaccinations, sortField, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(sortedVaccinations.length / pageSize));
  const paginatedVaccinations = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedVaccinations.slice(start, start + pageSize);
  }, [sortedVaccinations, currentPage, pageSize]);

  // Metrics
  const totalCount = vaccinations.length;
  const scheduledCount = vaccinations.filter(v => v.status === 'Scheduled' || v.status === 'In Progress').length;
  const completedCount = vaccinations.filter(v => v.status === 'Completed').length;
  
  const totalTarget = vaccinations.reduce((acc, curr) => acc + (Number(curr.targetAnimals) || 0), 0);
  const totalDosed = vaccinations.reduce((acc, curr) => acc + (Number(curr.vaccinatedCount) || 0), 0);
  const avgCoverage = totalTarget > 0 ? Math.round((totalDosed / totalTarget) * 100) : 0;

  const activeFilterCount = (statusFilter !== 'All' ? 1 : 0) + (diseaseFilter !== 'All' ? 1 : 0) + (searchTerm.trim() !== '' ? 1 : 0);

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
          pageTitle={t('vet.vaccinationTitle', 'Veterinary Vaccination Records')}
          pageSub={t('vet.vaccinationSub', 'Manage immunization schedules, record vaccine doses, and monitor herd coverage.')}
        />
        <div className="flex-between" style={{ marginBottom: '20px', alignItems: 'center' }}>
          <div></div>
          <button
            type="button"
            className="btn-primary-green-auto"
            style={{ fontWeight: 800, padding: '9px 18px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            onClick={() => setIsAddDriveOpen(true)}
          >
            <span>+</span> Schedule Vaccination Drive
          </button>
        </div>

        {/* 4 POLISHED KPI CARDS */}
        <div className="vet-kpi-grid-4">
          <div className="vet-kpi-card" onClick={() => resetFilters()}>
            <div className="vet-kpi-top">
              <span className="vet-kpi-label">TOTAL CAMPAIGNS</span>
              <div className="vet-kpi-icon-wrapper vet-kpi-icon-green">💉</div>
            </div>
            <div>
              <span className="vet-kpi-value">{totalCount}</span>
              <span className="vet-kpi-subtext">Vaccination drives logged</span>
            </div>
          </div>

          <div className="vet-kpi-card" onClick={() => { setStatusFilter('Scheduled'); setCurrentPage(1); }}>
            <div className="vet-kpi-top">
              <span className="vet-kpi-label">SCHEDULED DRIVES</span>
              <div className="vet-kpi-icon-wrapper vet-kpi-icon-amber">📅</div>
            </div>
            <div>
              <span className="vet-kpi-value">{scheduledCount}</span>
              <span className="vet-kpi-subtext">Upcoming field campaigns</span>
            </div>
          </div>

          <div className="vet-kpi-card" onClick={() => { setStatusFilter('Completed'); setCurrentPage(1); }}>
            <div className="vet-kpi-top">
              <span className="vet-kpi-label">COMPLETED DRIVES</span>
              <div className="vet-kpi-icon-wrapper vet-kpi-icon-sky">✅</div>
            </div>
            <div>
              <span className="vet-kpi-value">{completedCount}</span>
              <span className="vet-kpi-subtext">Fully immunized drives</span>
            </div>
          </div>

          <div className="vet-kpi-card">
            <div className="vet-kpi-top">
              <span className="vet-kpi-label">IMMUNIZATION COVERAGE</span>
              <div className="vet-kpi-icon-wrapper vet-kpi-icon-purple">📊</div>
            </div>
            <div>
              <span className="vet-kpi-value">{avgCoverage}%</span>
              <span className="vet-kpi-subtext">Target livestock covered</span>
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
                placeholder="Search campaign title, disease target, village..."
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              />
            </div>

            <select className="form-input" value={diseaseFilter} onChange={(e) => { setDiseaseFilter(e.target.value); setCurrentPage(1); }}>
              <option value="All">All Target Diseases</option>
              <option value="FMD">FMD (Foot & Mouth)</option>
              <option value="HS">HS (Hemorrhagic Septicemia)</option>
              <option value="BQ">BQ (Black Quarter)</option>
              <option value="PPR">PPR (Peste des Petits Ruminants)</option>
              <option value="Brucellosis">Brucellosis</option>
            </select>

            <select className="form-input" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}>
              <option value="All">All Campaign Statuses</option>
              <option value="Scheduled">Scheduled</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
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
              {diseaseFilter !== 'All' && (
                <span className="vet-filter-chip">
                  Disease: {diseaseFilter}
                  <button type="button" className="vet-filter-chip-remove" onClick={() => setDiseaseFilter('All')}>✕</button>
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
        ) : filteredVaccinations.length === 0 ? (
          <div className="vet-empty-state-card">
            <span style={{ fontSize: '2.8rem', display: 'block', marginBottom: '10px' }}>💉</span>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0F172A', margin: '0 0 6px 0' }}>No vaccination campaigns found</h3>
            <p style={{ fontSize: '0.85rem', color: '#64748B', maxWidth: '420px', margin: '0 auto 18px auto' }}>
              No vaccination drive records match your search criteria.
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
              {activeFilterCount > 0 && (
                <button type="button" className="btn-secondary-white-auto" onClick={resetFilters}>Clear Filters</button>
              )}
              <button type="button" className="btn-primary-green-auto" onClick={() => setIsAddDriveOpen(true)}>+ Schedule Drive</button>
            </div>
          </div>
        ) : (
          <div className="vet-case-table-wrapper">
            <div style={{ overflowX: 'auto' }}>
              <table className="vet-case-table">
                <thead>
                  <tr>
                    <th>CAMPAIGN TITLE</th>
                    <th>TARGET DISEASE</th>
                    <th>SPECIES</th>
                    <th>LOCATION / VILLAGE</th>
                    <th>VACCINATED / TARGET</th>
                    <th>COVERAGE %</th>
                    <th style={{ cursor: 'pointer' }} onClick={() => toggleSort('scheduledDate')}>
                      SCHEDULED {sortField === 'scheduledDate' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
                    </th>
                    <th>STATUS</th>
                    <th style={{ textAlign: 'right' }}>ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedVaccinations.map((item) => {
                    const target = Number(item.targetAnimals) || 100;
                    const dosed = Number(item.vaccinatedCount) || 0;
                    const pct = Math.round((dosed / target) * 100);
                    return (
                      <tr key={item.id}>
                        <td><strong style={{ color: '#0F172A', fontWeight: 800 }}>{item.title}</strong></td>
                        <td><strong style={{ color: '#059669', fontSize: '0.84rem' }}>{item.disease}</strong></td>
                        <td><span style={{ fontSize: '0.82rem', color: '#475569' }}>{item.species || 'Cattle'}</span></td>
                        <td><span style={{ fontSize: '0.8rem', color: '#475569' }}>📍 {item.village || 'Sinnar'}</span></td>
                        <td><strong>{dosed} / {target}</strong></td>
                        <td>
                          <span style={{ fontWeight: 800, color: pct >= 80 ? '#059669' : '#D97706' }}>{pct}%</span>
                        </td>
                        <td><span style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 600 }}>{item.scheduledDate || 'Upcoming'}</span></td>
                        <td>
                          <span className={`vet-status-badge ${item.status === 'Completed' ? 'vet-status-resolved' : 'vet-status-treatment'}`}>
                            ● {item.status || 'Scheduled'}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <button
                            type="button"
                            className="btn-view-record-primary"
                            style={{ padding: '6px 12px', fontSize: '0.8rem', fontWeight: 700 }}
                            onClick={() => setSelectedVacModal(item)}
                          >
                            View Details →
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* PAGINATION */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', background: '#F8FAFC', borderTop: '1px solid #E2E8F0', flexWrap: 'wrap', gap: '12px' }}>
              <span style={{ fontSize: '0.8rem', color: '#64748B', fontWeight: 600 }}>
                Showing {((currentPage - 1) * pageSize) + 1}–{Math.min(currentPage * pageSize, sortedVaccinations.length)} of {sortedVaccinations.length} vaccination campaigns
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

        {/* MODAL 1: ADD DRIVE */}
        {isAddDriveOpen && (
          <div className="modal-backdrop-overlay flex-align" style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.65)', backdropFilter: 'blur(3px)', zIndex: 9999, justifyContent: 'center' }}>
            <div className="modal-content-card" style={{ background: '#FFFFFF', borderRadius: '20px', width: '90%', maxWidth: '540px', padding: '28px', boxShadow: '0 25px 50px -12px rgba(15,23,42,0.25)' }}>
              <div className="flex-between" style={{ marginBottom: '18px', borderBottom: '1px solid #F1F5F9', paddingBottom: '12px' }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 900, color: '#0F172A', margin: 0 }}>Schedule Vaccination Drive</h3>
                <button type="button" style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer' }} onClick={() => setIsAddDriveOpen(false)}>✕</button>
              </div>

              <form onSubmit={handleSaveDrive}>
                <div className="form-group" style={{ marginBottom: '12px' }}>
                  <label className="form-label">Campaign Title *</label>
                  <input type="text" className="form-input" required value={form.title} onChange={e => setForm({...form, title: e.target.value})} placeholder="e.g. District FMD Immunization Drive Phase 1" />
                </div>

                <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                  <div>
                    <label className="form-label">Target Disease *</label>
                    <input type="text" className="form-input" required value={form.disease} onChange={e => setForm({...form, disease: e.target.value})} placeholder="FMD / HS / PPR" />
                  </div>
                  <div>
                    <label className="form-label">Location / Village</label>
                    <input type="text" className="form-input" value={form.village} onChange={e => setForm({...form, village: e.target.value})} placeholder="Sinnar Sector 1" />
                  </div>
                </div>

                <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
                  <div>
                    <label className="form-label">Target Animals Count</label>
                    <input type="number" className="form-input" value={form.targetAnimals} onChange={e => setForm({...form, targetAnimals: e.target.value})} placeholder="Enter target livestock count" />
                  </div>
                  <div>
                    <label className="form-label">Scheduled Date</label>
                    <input type="date" className="form-input" value={form.scheduledDate} onChange={e => setForm({...form, scheduledDate: e.target.value})} />
                  </div>
                </div>

                <div className="flex-align" style={{ justifyContent: 'flex-end', gap: '12px' }}>
                  <button type="button" className="btn-secondary-white-auto" onClick={() => setIsAddDriveOpen(false)}>Cancel</button>
                  <button type="submit" className="btn-primary-green-auto">Save & Schedule Drive</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 2: VIEW DRIVE DETAILS */}
        {selectedVacModal && (
          <div
            className="modal-backdrop-overlay"
            style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(4px)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}
            onClick={() => setSelectedVacModal(null)}
          >
            <div
              className="modal-content-card"
              style={{ background: '#FFFFFF', borderRadius: '20px', width: '100%', maxWidth: '600px', padding: '24px', boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', borderBottom: '1px solid #E2E8F0', paddingBottom: '12px' }}>
                <div>
                  <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#059669', textTransform: 'uppercase', display: 'block' }}>💉 Vaccination Drive Details</span>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 900, color: '#0F172A', margin: 0 }}>{selectedVacModal.title}</h3>
                </div>
                <button type="button" style={{ background: '#F1F5F9', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer' }} onClick={() => setSelectedVacModal(null)}>✕</button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '0.86rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', background: '#F8FAFC', padding: '14px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
                  <div><span style={{ color: '#64748B' }}>Disease Target:</span> <strong>{selectedVacModal.disease}</strong></div>
                  <div><span style={{ color: '#64748B' }}>Target Species:</span> <span>{selectedVacModal.species || 'Cattle & Buffalo'}</span></div>
                  <div><span style={{ color: '#64748B' }}>Location:</span> <span>📍 {selectedVacModal.village || 'Sinnar'}</span></div>
                  <div><span style={{ color: '#64748B' }}>Scheduled Date:</span> <span>{selectedVacModal.scheduledDate || 'Recent'}</span></div>
                </div>

                <div style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', padding: '14px', borderRadius: '12px' }}>
                  <h5 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#065F46', margin: '0 0 6px 0' }}>Coverage & Immunization Progress</h5>
                  <div><strong>Vaccinated / Target:</strong> {selectedVacModal.vaccinatedCount ?? 0} / {selectedVacModal.targetAnimals ?? 0} livestock covered</div>
                  <div style={{ marginTop: '8px', background: '#E2E8F0', borderRadius: '999px', height: '10px', overflow: 'hidden' }}>
                    <div style={{ background: '#059669', height: '100%', width: `${Math.round(((selectedVacModal.vaccinatedCount ?? 0) / (selectedVacModal.targetAnimals ?? 0)) * 100)}%` }}></div>
                  </div>
                </div>
              </div>

              <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" className="btn-secondary-white-auto" onClick={() => setSelectedVacModal(null)}>Close</button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default VetVaccination;
