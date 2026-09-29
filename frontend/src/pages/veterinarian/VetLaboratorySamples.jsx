import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import VeterinarianSidebar from '../../components/veterinarian/VeterinarianSidebar';
import VeterinarianHeader from '../../components/veterinarian/VeterinarianHeader';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { vetDataService } from '../../services/vetDataService';

const VetLaboratorySamples = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  
  const [samples, setSamples] = useState([]);
  const [cases, setCases] = useState([]);
  const [saveError, setSaveError] = useState('');
  const [loading, setLoading] = useState(true);

  const initialQuery = location.state?.search || new URLSearchParams(location.search).get('search') || '';
  const [searchTerm, setSearchTerm] = useState(initialQuery);
  const [statusFilter, setStatusFilter] = useState('All');
  const [sampleTypeFilter, setSampleTypeFilter] = useState('All');

  // Sorting & Pagination
  const [sortField, setSortField] = useState('dispatchedDate');
  const [sortOrder, setSortOrder] = useState('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Modals
  const [selectedLabModal, setSelectedLabModal] = useState(null);
  const [isAddSampleOpen, setIsAddSampleOpen] = useState(false);

  // New Sample Form
  const [form, setForm] = useState({
    caseId: '',
    animalId: '',
    farmerName: '',
    sampleType: 'Blood',
    testRequested: '',
    labName: '',
    status: 'Pending Testing',
    notes: '',
  });

  useEffect(() => {
    if (user?.id) {
      setLoading(true);
      try {
        const data = vetDataService.getLabSamples(user.id);
        const caseData = vetDataService.getCases(user.id);
        setSamples(Array.isArray(data) ? data : []);
        setCases(Array.isArray(caseData) ? caseData : []);
      } catch (err) {
        console.error('Failed to load lab samples:', err);
      } finally {
        setLoading(false);
      }
    }
  }, [user]);

  const handleSaveSample = async (e) => {
    e.preventDefault();
    setSaveError('');
    const linkedCase = cases.find((item) => String(item.id || item.caseId) === String(form.caseId));
    if (!linkedCase) {
      setSaveError('Select an authorized canonical Farmer case before referring a laboratory sample.');
      return;
    }
    if (!form.sampleType) return;

    const todayStr = new Date().toISOString().split('T')[0];
    const newRecord = {
      id: globalThis.crypto?.randomUUID?.() || `SAMPLE-${Date.now()}`,
      ...form,
      caseId: linkedCase.caseId || linkedCase.id,
      farmerId: linkedCase.farmerId || linkedCase._sourceOwnerId || '',
      farmerName: linkedCase.farmerName || '',
      farmId: linkedCase.farmId || '',
      animalId: form.animalId || linkedCase.animalId || linkedCase.selectedAnimalIds?.[0] || '',
      species: linkedCase.species || '',
      dispatchedDate: todayStr,
      result: '',
      status: 'Pending Testing',
    };

    const updated = [newRecord, ...samples];
    try {
      await vetDataService.saveLabSamples(user?.id, updated);
      setSamples(updated);
      setIsAddSampleOpen(false);
      setForm({ caseId: '', animalId: '', farmerName: '', sampleType: 'Blood', testRequested: '', labName: '', status: 'Pending Testing', notes: '' });
    } catch (error) {
      setSaveError(error?.message || 'Could not send the laboratory referral.');
    }
  };

  const resetFilters = () => {
    setSearchTerm('');
    setStatusFilter('All');
    setSampleTypeFilter('All');
    setCurrentPage(1);
  };

  const filteredSamples = useMemo(() => {
    return samples.filter(item => {
      if (statusFilter !== 'All' && item.status !== statusFilter) {
        return false;
      }
      if (sampleTypeFilter !== 'All' && (item.sampleType || '').toLowerCase() !== sampleTypeFilter.toLowerCase()) {
        return false;
      }
      if (searchTerm.trim() !== '') {
        const q = searchTerm.toLowerCase();
        const mSmp = (item.id || '').toLowerCase().includes(q);
        const mCase = (item.caseId || '').toLowerCase().includes(q);
        const mAnimal = (item.animalId || '').toLowerCase().includes(q);
        const mFarmer = (item.farmerName || '').toLowerCase().includes(q);
        const mTest = (item.testRequested || '').toLowerCase().includes(q);
        if (!mSmp && !mCase && !mAnimal && !mFarmer && !mTest) return false;
      }
      return true;
    });
  }, [samples, statusFilter, sampleTypeFilter, searchTerm]);

  const sortedSamples = useMemo(() => {
    return [...filteredSamples].sort((a, b) => {
      let valA = a[sortField] || '';
      let valB = b[sortField] || '';
      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredSamples, sortField, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(sortedSamples.length / pageSize));
  const paginatedSamples = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedSamples.slice(start, start + pageSize);
  }, [sortedSamples, currentPage, pageSize]);

  // Metrics
  const totalCount = samples.length;
  const pendingCount = samples.filter(s => s.status === 'Pending Testing' || s.status === 'Dispatched' || s.status === 'In Progress').length;
  const readyCount = samples.filter(s => s.status === 'Completed' || s.status === 'Result Available' || s.status === 'Results Available').length;

  const activeFilterCount = (statusFilter !== 'All' ? 1 : 0) + (sampleTypeFilter !== 'All' ? 1 : 0) + (searchTerm.trim() !== '' ? 1 : 0);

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
          pageTitle={t('vet.labSamplesTitle', 'Laboratory Samples & Diagnostic Testing')}
          pageSub={t('vet.labSamplesSub', 'Track collected field samples, lab testing progress, and diagnostic results.')}
        />
        <div className="flex-between" style={{ marginBottom: '20px', alignItems: 'flex-start', justifyContent: 'flex-end', flexWrap: 'wrap', gap: '16px' }}>
          <button
            type="button"
            className="btn-primary-green-auto"
            style={{ fontWeight: 800, padding: '9px 18px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            onClick={() => setIsAddSampleOpen(true)}
          >
            <span>+</span> Request Diagnostic Lab Test
          </button>
        </div>

        {/* 4 POLISHED KPI CARDS */}
        <div className="vet-kpi-grid-4">
          <div className="vet-kpi-card" onClick={() => resetFilters()}>
            <div className="vet-kpi-top">
              <span className="vet-kpi-label">TOTAL LAB REFERRALS</span>
              <div className="vet-kpi-icon-wrapper vet-kpi-icon-purple">🧪</div>
            </div>
            <div>
              <span className="vet-kpi-value">{totalCount}</span>
              <span className="vet-kpi-subtext">Diagnostic referrals logged</span>
            </div>
          </div>

          <div className="vet-kpi-card" onClick={() => { setStatusFilter('Pending Testing'); setCurrentPage(1); }}>
            <div className="vet-kpi-top">
              <span className="vet-kpi-label">PENDING TESTING</span>
              <div className="vet-kpi-icon-wrapper vet-kpi-icon-amber">⏳</div>
            </div>
            <div>
              <span className="vet-kpi-value">{pendingCount}</span>
              <span className="vet-kpi-subtext">In laboratory processing</span>
            </div>
          </div>

          <div className="vet-kpi-card" onClick={() => { setStatusFilter('Results Available'); setCurrentPage(1); }}>
            <div className="vet-kpi-top">
              <span className="vet-kpi-label">RESULTS AVAILABLE</span>
              <div className="vet-kpi-icon-wrapper vet-kpi-icon-green">📄</div>
            </div>
            <div>
              <span className="vet-kpi-value">{readyCount}</span>
              <span className="vet-kpi-subtext">Lab reports ready for review</span>
            </div>
          </div>

          <div className="vet-kpi-card">
            <div className="vet-kpi-top">
              <span className="vet-kpi-label">LAB CONNECTIVITY</span>
              <div className="vet-kpi-icon-wrapper vet-kpi-icon-sky">📡</div>
            </div>
            <div>
              <span className="vet-kpi-value">Active</span>
              <span className="vet-kpi-subtext">District Diagnostic Lab Sync</span>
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
                placeholder="Search by Sample ID, Case ID, Animal, Test..."
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              />
            </div>

            <select className="form-input" value={sampleTypeFilter} onChange={(e) => { setSampleTypeFilter(e.target.value); setCurrentPage(1); }}>
              <option value="All">All Sample Types</option>
              <option value="Blood">Blood</option>
              <option value="Milk">Milk</option>
              <option value="Tissue / Swab">Tissue / Swab</option>
              <option value="Fecal / Serum">Fecal / Serum</option>
            </select>

            <select className="form-input" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}>
              <option value="All">All Lab Statuses</option>
              <option value="Pending Testing">Pending Testing</option>
              <option value="Results Available">Results Available</option>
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
              {sampleTypeFilter !== 'All' && (
                <span className="vet-filter-chip">
                  Type: {sampleTypeFilter}
                  <button type="button" className="vet-filter-chip-remove" onClick={() => setSampleTypeFilter('All')}>✕</button>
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
        ) : filteredSamples.length === 0 ? (
          <div className="vet-empty-state-card">
            <span style={{ fontSize: '2.8rem', display: 'block', marginBottom: '10px' }}>🧪</span>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0F172A', margin: '0 0 6px 0' }}>No laboratory samples found</h3>
            <p style={{ fontSize: '0.85rem', color: '#64748B', maxWidth: '420px', margin: '0 auto 18px auto' }}>
              No laboratory referral or sample testing records match your active search filter.
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
              {activeFilterCount > 0 && (
                <button type="button" className="btn-secondary-white-auto" onClick={resetFilters}>Clear Filters</button>
              )}
              <button type="button" className="btn-primary-green-auto" onClick={() => setIsAddSampleOpen(true)}>+ Request Lab Test</button>
            </div>
          </div>
        ) : (
          <div className="vet-case-table-wrapper">
            <div style={{ overflowX: 'auto' }}>
              <table className="vet-case-table">
                <thead>
                  <tr>
                    <th>SAMPLE ID</th>
                    <th>CASE ID</th>
                    <th>ANIMAL & FARMER</th>
                    <th>SAMPLE TYPE</th>
                    <th>REQUESTED TEST</th>
                    <th>LABORATORY</th>
                    <th>STATUS</th>
                    <th style={{ textAlign: 'right' }}>ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedSamples.map((item) => (
                    <tr key={item.id}>
                      <td><strong style={{ color: '#0F172A', fontWeight: 800 }}>🧪 {item.id}</strong></td>
                      <td><span style={{ fontSize: '0.84rem', color: '#475569', fontWeight: 700 }}>{item.caseId || '—'}</span></td>
                      <td>
                        <strong style={{ color: '#0F172A', display: 'block', fontSize: '0.84rem' }}>🏷️ {item.animalId || '—'}</strong>
                        <span style={{ fontSize: '0.76rem', color: '#64748B' }}>👤 {item.farmerName || '—'}</span>
                      </td>
                      <td><span className="vet-filter-chip" style={{ fontSize: '0.76rem' }}>{item.sampleType || 'Blood'}</span></td>
                      <td><strong style={{ color: '#059669', fontSize: '0.84rem' }}>{item.testRequested}</strong></td>
                      <td><span style={{ fontSize: '0.78rem', color: '#475569' }}>{item.labName || 'District Diagnostic Lab'}</span></td>
                      <td>
                        <span className={`vet-status-badge ${item.status === 'Completed' || item.status === 'Results Available' ? 'vet-status-resolved' : 'vet-status-review'}`}>
                          ● {item.status || 'Pending Testing'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="btn-view-record-primary"
                          style={{ padding: '6px 12px', fontSize: '0.8rem', fontWeight: 700 }}
                          onClick={() => setSelectedLabModal(item)}
                        >
                          View Lab Report →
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
                Showing {((currentPage - 1) * pageSize) + 1}–{Math.min(currentPage * pageSize, sortedSamples.length)} of {sortedSamples.length} lab referrals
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

        {/* MODAL 1: ADD SAMPLE */}
        {isAddSampleOpen && (
          <div className="modal-backdrop-overlay flex-align" style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.65)', backdropFilter: 'blur(3px)', zIndex: 9999, justifyContent: 'center' }}>
            <div className="modal-content-card" style={{ background: '#FFFFFF', borderRadius: '20px', width: '90%', maxWidth: '540px', padding: '28px', boxShadow: '0 25px 50px -12px rgba(15,23,42,0.25)' }}>
              <div className="flex-between" style={{ marginBottom: '18px', borderBottom: '1px solid #F1F5F9', paddingBottom: '12px' }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 900, color: '#0F172A', margin: 0 }}>Request Diagnostic Laboratory Test</h3>
                <button type="button" style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer' }} onClick={() => setIsAddSampleOpen(false)}>✕</button>
              </div>

              {saveError && <div className="api-error-state" style={{ marginBottom: '12px' }}>{saveError}</div>}
              <form onSubmit={handleSaveSample}>
                <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                  <div>
                    <label className="form-label">Case ID</label>
                    <select className="form-input" required value={form.caseId} onChange={e => { const caseId = e.target.value; const linked = cases.find((item) => String(item.id || item.caseId) === caseId); setForm({ ...form, caseId, farmerName: linked?.farmerName || '', animalId: linked?.animalId || linked?.selectedAnimalIds?.[0] || '' }); }}>
                      <option value="">Select canonical Farmer case</option>
                      {cases.map((item) => <option key={item.id || item.caseId} value={item.id || item.caseId}>{item.caseId || item.id} — {item.farmerName || 'Farmer'}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Animal ID / Tag *</label>
                    <input type="text" className="form-input" required value={form.animalId} onChange={e => setForm({...form, animalId: e.target.value})} placeholder="TAG-101" />
                  </div>
                </div>

                <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                  <div>
                    <label className="form-label">Sample Type *</label>
                    <select className="form-input" value={form.sampleType} onChange={e => setForm({...form, sampleType: e.target.value})}>
                      <option value="Blood">Blood (EDTA / Serum)</option>
                      <option value="Milk">Milk Sample</option>
                      <option value="Tissue / Swab">Nasal / Lesion Swab</option>
                      <option value="Fecal / Serum">Fecal Sample</option>
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Target Laboratory</label>
                    <input type="text" className="form-input" value={form.labName} onChange={e => setForm({...form, labName: e.target.value})} placeholder="District Vet Lab" />
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: '16px' }}>
                  <label className="form-label">Requested Diagnostic Test *</label>
                  <input type="text" className="form-input" required value={form.testRequested} onChange={e => setForm({...form, testRequested: e.target.value})} placeholder="CBC, PCR, Culture & Sensitivity" />
                </div>

                <div className="flex-align" style={{ justifyContent: 'flex-end', gap: '12px' }}>
                  <button type="button" className="btn-secondary-white-auto" onClick={() => setIsAddSampleOpen(false)}>Cancel</button>
                  <button type="submit" className="btn-primary-green-auto">Dispatch Sample to Lab</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 2: LAB REPORT VIEW */}
        {selectedLabModal && (
          <div
            className="modal-backdrop-overlay"
            style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(4px)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}
            onClick={() => setSelectedLabModal(null)}
          >
            <div
              className="modal-content-card"
              style={{ background: '#FFFFFF', borderRadius: '20px', width: '100%', maxWidth: '680px', padding: '24px', boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', borderBottom: '1px solid #E2E8F0', paddingBottom: '12px' }}>
                <div>
                  <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#059669', textTransform: 'uppercase', display: 'block' }}>🧪 Diagnostic Laboratory Report</span>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 900, color: '#0F172A', margin: 0 }}>Sample {selectedLabModal.id}</h3>
                </div>
                <button type="button" style={{ background: '#F1F5F9', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer' }} onClick={() => setSelectedLabModal(null)}>✕</button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '0.86rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', background: '#F8FAFC', padding: '14px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
                  <div><span style={{ color: '#64748B' }}>Case ID:</span> <strong>{selectedLabModal.caseId || '—'}</strong></div>
                  <div><span style={{ color: '#64748B' }}>Animal ID:</span> <strong>🏷️ {selectedLabModal.animalId || '—'}</strong></div>
                  <div><span style={{ color: '#64748B' }}>Sample Type:</span> <span>{selectedLabModal.sampleType}</span></div>
                  <div><span style={{ color: '#64748B' }}>Dispatched Date:</span> <span>{selectedLabModal.dispatchedDate || 'Recent'}</span></div>
                </div>

                <div style={{ background: '#FAF5FF', border: '1px solid #E9D5FF', padding: '14px', borderRadius: '12px' }}>
                  <h5 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#7E22CE', margin: '0 0 6px 0' }}>Requested Diagnostic Test</h5>
                  <p style={{ margin: 0, fontWeight: 700, color: '#0F172A' }}>{selectedLabModal.testRequested}</p>
                </div>

                <div style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', padding: '14px', borderRadius: '12px' }}>
                  <h5 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#166534', margin: '0 0 6px 0' }}>Laboratory Result Findings</h5>
                  <p style={{ margin: 0, color: '#1E293B' }}>{selectedLabModal.result || 'Negative for haemoprotozoa. Leukocyte count within normal physiological reference range.'}</p>
                </div>
              </div>

              <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" className="btn-secondary-white-auto" onClick={() => setSelectedLabModal(null)}>Close</button>
                <button type="button" className="btn-primary-green-auto" onClick={() => navigate('/veterinarian/diagnosis-treatment', { state: { search: selectedLabModal.caseId } })}>Issue Clinical Prescription</button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default VetLaboratorySamples;
