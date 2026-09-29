import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import VeterinarianSidebar from '../../components/veterinarian/VeterinarianSidebar';
import VeterinarianHeader from '../../components/veterinarian/VeterinarianHeader';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { vetDataService } from '../../services/vetDataService';

const VetAnimalHerdHealth = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  
  const [animals, setAnimals] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const initialQuery = location.state?.search || new URLSearchParams(location.search).get('search') || '';
  const [searchTerm, setSearchTerm] = useState(initialQuery);
  const [speciesFilter, setSpeciesFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Sorting & Pagination
  const [sortField, setSortField] = useState('registeredDate');
  const [sortOrder, setSortOrder] = useState('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Modals & Tab State
  const [selectedAnimalModal, setSelectedAnimalModal] = useState(null);
  const [activeTab, setActiveTab] = useState('identity');
  const [isAddAnimalOpen, setIsAddAnimalOpen] = useState(false);
  const [animalHistory, setAnimalHistory] = useState(null);
  const [loadingAnimalHistory, setLoadingAnimalHistory] = useState(false);

  useEffect(() => {
    if (selectedAnimalModal) {
      const lookupId = selectedAnimalModal.animalId || selectedAnimalModal.id || selectedAnimalModal._recordId;
      if (lookupId) {
        setLoadingAnimalHistory(true);
        vetDataService.getAnimalHistory(lookupId)
          .then((res) => {
            if (res) setAnimalHistory(res);
          })
          .catch((err) => console.warn('[VetAnimalHerdHealth] History fetch error:', err))
          .finally(() => setLoadingAnimalHistory(false));
      }
    } else {
      setAnimalHistory(null);
    }
  }, [selectedAnimalModal]);

  // Form for New Animal
  const [form, setForm] = useState({
    animalId: '',
    species: 'Cattle',
    breed: '',
    age: '',
    sex: 'Female',
    farmerName: '',
    village: '',
    healthStatus: 'Healthy',
  });

  useEffect(() => {
    if (user?.id) {
      setLoading(true);
      try {
        const data = vetDataService.getAnimals(user.id);
        setAnimals(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error('Failed to load animals:', err);
      } finally {
        setLoading(false);
      }
    }
  }, [user]);

  const handleSaveAnimal = (e) => {
    e.preventDefault();
    if (!form.animalId || !form.farmerName) return;

    const newRecord = {
      id: form.animalId,
      animalId: form.animalId,
      ...form,
      registeredDate: new Date().toISOString().split('T')[0],
    };

    const updated = [newRecord, ...animals];
    setAnimals(updated);
    if (user?.id) vetDataService.saveAnimals(user.id, updated);
    setIsAddAnimalOpen(false);
    setForm({
      animalId: '',
      species: 'Cattle',
      breed: '',
      age: '',
      sex: 'Female',
      farmerName: '',
      village: '',
      healthStatus: 'Healthy',
    });
  };

  const resetFilters = () => {
    setSearchTerm('');
    setSpeciesFilter('All');
    setStatusFilter('All');
    setCurrentPage(1);
  };

  const filteredAnimals = useMemo(() => {
    return animals.filter(item => {
      if (speciesFilter !== 'All' && (item.species || '').toLowerCase() !== speciesFilter.toLowerCase()) {
        return false;
      }
      if (statusFilter !== 'All' && item.healthStatus !== statusFilter) {
        return false;
      }
      if (searchTerm.trim() !== '') {
        const q = searchTerm.toLowerCase();
        const mId = (item.animalId || '').toLowerCase().includes(q);
        const mFarmer = (item.farmerName || '').toLowerCase().includes(q);
        const mVillage = (item.village || '').toLowerCase().includes(q);
        const mBreed = (item.breed || '').toLowerCase().includes(q);
        if (!mId && !mFarmer && !mVillage && !mBreed) return false;
      }
      return true;
    });
  }, [animals, speciesFilter, statusFilter, searchTerm]);

  const sortedAnimals = useMemo(() => {
    return [...filteredAnimals].sort((a, b) => {
      let valA = a[sortField] || '';
      let valB = b[sortField] || '';
      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredAnimals, sortField, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(sortedAnimals.length / pageSize));
  const paginatedAnimals = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedAnimals.slice(start, start + pageSize);
  }, [sortedAnimals, currentPage, pageSize]);

  // Metrics
  const totalCount = animals.length;
  const healthyCount = animals.filter(a => a.healthStatus === 'Healthy').length;
  const careCount = animals.filter(a => a.healthStatus === 'Under Treatment' || a.healthStatus === 'Suspected Issue').length;
  const healthIndex = totalCount > 0 ? Math.round((healthyCount / totalCount) * 100) : 0;

  const activeFilterCount = (speciesFilter !== 'All' ? 1 : 0) + (statusFilter !== 'All' ? 1 : 0) + (searchTerm.trim() !== '' ? 1 : 0);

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
          pageTitle={t('vet.animalHerdHealthTitle', 'Animal & Herd Health')}
          pageSub={t('vet.animalHerdHealthSub', 'Monitor individual livestock health profiles, herd trends, and active medical care.')}
        />
        <div className="flex-between" style={{ marginBottom: '20px', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ fontSize: '1.4rem', fontWeight: 900, color: '#0F172A', margin: 0, lineHeight: 1.2 }}>
              Animal & Herd Health
            </h1>
            <span style={{ fontSize: '0.85rem', color: '#64748B', display: 'block', marginTop: '4px' }}>
              Review farmer-registered livestock, herd health records, and medical histories in your authorized caseload.
            </span>
          </div>

          <button
            type="button"
            className="btn-primary-green-auto"
            style={{ fontWeight: 800, padding: '9px 18px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            disabled
            title="Livestock registration is performed by the Farmer so the Farmer/Farm/Animal relationship remains authoritative."
          >
            Farmer-registered records
          </button>
        </div>

        {/* 4 POLISHED KPI CARDS */}
        <div className="vet-kpi-grid-4">
          <div className="vet-kpi-card" onClick={() => resetFilters()}>
            <div className="vet-kpi-top">
              <span className="vet-kpi-label">REGISTERED ANIMALS</span>
              <div className="vet-kpi-icon-wrapper vet-kpi-icon-green">🐄</div>
            </div>
            <div>
              <span className="vet-kpi-value">{totalCount}</span>
              <span className="vet-kpi-subtext">Total tracked livestock</span>
            </div>
          </div>

          <div className="vet-kpi-card" onClick={() => { setStatusFilter('Healthy'); setCurrentPage(1); }}>
            <div className="vet-kpi-top">
              <span className="vet-kpi-label">HEALTHY HERD</span>
              <div className="vet-kpi-icon-wrapper vet-kpi-icon-sky">✅</div>
            </div>
            <div>
              <span className="vet-kpi-value">{healthyCount}</span>
              <span className="vet-kpi-subtext">Optimal health status</span>
            </div>
          </div>

          <div className="vet-kpi-card" onClick={() => { setStatusFilter('Under Treatment'); setCurrentPage(1); }}>
            <div className="vet-kpi-top">
              <span className="vet-kpi-label">UNDER CLINICAL CARE</span>
              <div className="vet-kpi-icon-wrapper vet-kpi-icon-amber">💊</div>
            </div>
            <div>
              <span className="vet-kpi-value">{careCount}</span>
              <span className="vet-kpi-subtext">Active clinical monitoring</span>
            </div>
          </div>

          <div className="vet-kpi-card">
            <div className="vet-kpi-top">
              <span className="vet-kpi-label">HERD HEALTH INDEX</span>
              <div className="vet-kpi-icon-wrapper vet-kpi-icon-purple">📈</div>
            </div>
            <div>
              <span className="vet-kpi-value">{healthIndex}%</span>
              <span className="vet-kpi-subtext">Overall wellness score</span>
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
                placeholder="Search by Tag ID, Farmer, Village, Breed..."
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
              <option value="All">All Health Statuses</option>
              <option value="Healthy">Healthy</option>
              <option value="Under Treatment">Under Treatment</option>
              <option value="Suspected Issue">Suspected Issue</option>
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
              <div className="vet-skeleton-row" style={{ width: '100%' }}></div>
            </div>
          </div>
        ) : filteredAnimals.length === 0 ? (
          <div className="vet-empty-state-card">
            <span style={{ fontSize: '2.8rem', display: 'block', marginBottom: '10px' }}>🐄</span>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0F172A', margin: '0 0 6px 0' }}>No animal records found</h3>
            <p style={{ fontSize: '0.85rem', color: '#64748B', maxWidth: '420px', margin: '0 auto 18px auto' }}>
              No livestock records match your active search and filter criteria.
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
              {activeFilterCount > 0 && (
                <button type="button" className="btn-secondary-white-auto" onClick={resetFilters}>Clear Filters</button>
              )}
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#64748B' }}>Animals appear here after Farmer registration and assignment.</span>
            </div>
          </div>
        ) : (
          <div className="vet-case-table-wrapper">
            <div style={{ overflowX: 'auto' }}>
              <table className="vet-case-table">
                <thead>
                  <tr>
                    <th style={{ cursor: 'pointer' }} onClick={() => toggleSort('animalId')}>
                      TAG / ANIMAL ID {sortField === 'animalId' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
                    </th>
                    <th>FARMER & VILLAGE</th>
                    <th>SPECIES & BREED</th>
                    <th>AGE & SEX</th>
                    <th>HEALTH STATUS</th>
                    <th style={{ cursor: 'pointer' }} onClick={() => toggleSort('registeredDate')}>
                      REGISTERED {sortField === 'registeredDate' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
                    </th>
                    <th style={{ textAlign: 'right' }}>ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedAnimals.map((item) => (
                    <tr key={item.id || item.animalId}>
                      <td><strong style={{ color: '#0F172A', fontWeight: 800 }}>🏷️ {item.animalId}</strong></td>
                      <td>
                        <strong style={{ color: '#0F172A', display: 'block', fontSize: '0.84rem' }}>{item.farmerName || '—'}</strong>
                        <span style={{ fontSize: '0.76rem', color: '#64748B' }}>📍 {item.village || 'N/A'}</span>
                      </td>
                      <td>
                        <strong style={{ color: '#0F172A', display: 'block', fontSize: '0.84rem' }}>{item.species || 'Cattle'}</strong>
                        <span style={{ fontSize: '0.76rem', color: '#64748B' }}>{item.breed || 'Gir / Crossbred'}</span>
                      </td>
                      <td>
                        <span style={{ fontSize: '0.82rem', color: '#475569', fontWeight: 600 }}>{item.age || '3 yrs'} • {item.sex || 'Female'}</span>
                      </td>
                      <td>
                        <span className={`vet-status-badge ${item.healthStatus === 'Healthy' ? 'vet-status-resolved' : 'vet-status-review'}`}>
                          ● {item.healthStatus || 'Healthy'}
                        </span>
                      </td>
                      <td>
                        <span style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 600 }}>{item.registeredDate || 'Recent'}</span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="btn-view-record-primary"
                          style={{ padding: '6px 12px', fontSize: '0.8rem', fontWeight: 700 }}
                          onClick={() => {
                            setSelectedAnimalModal(item);
                            setActiveTab('identity');
                          }}
                        >
                          View Animal Profile →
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
                Showing {((currentPage - 1) * pageSize) + 1}–{Math.min(currentPage * pageSize, sortedAnimals.length)} of {sortedAnimals.length} animal records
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

        {/* MODAL 1: REGISTER ANIMAL */}
        {false && isAddAnimalOpen && (
          <div className="modal-backdrop-overlay flex-align" style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.65)', backdropFilter: 'blur(3px)', zIndex: 9999, justifyContent: 'center' }}>
            <div className="modal-content-card" style={{ background: '#FFFFFF', borderRadius: '20px', width: '90%', maxWidth: '540px', padding: '28px', boxShadow: '0 25px 50px -12px rgba(15,23,42,0.25)' }}>
              <div className="flex-between" style={{ marginBottom: '18px', borderBottom: '1px solid #F1F5F9', paddingBottom: '12px' }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 900, color: '#0F172A', margin: 0 }}>Register Animal Record</h3>
                <button type="button" style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer' }} onClick={() => setIsAddAnimalOpen(false)}>✕</button>
              </div>

              <form onSubmit={handleSaveAnimal}>
                <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                  <div>
                    <label className="form-label">Animal ID / Tag *</label>
                    <input type="text" className="form-input" required value={form.animalId} onChange={e => setForm({...form, animalId: e.target.value})} placeholder="e.g. TAG-101" />
                  </div>
                  <div>
                    <label className="form-label">Farmer Name *</label>
                    <input type="text" className="form-input" required value={form.farmerName} onChange={e => setForm({...form, farmerName: e.target.value})} placeholder="e.g. —" />
                  </div>
                </div>

                <div className="form-grid-3" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                  <div>
                    <label className="form-label">Species *</label>
                    <select className="form-input" value={form.species} onChange={e => setForm({...form, species: e.target.value})}>
                      <option value="Cattle">Cattle</option>
                      <option value="Buffalo">Buffalo</option>
                      <option value="Goat">Goat</option>
                      <option value="Sheep">Sheep</option>
                      <option value="Poultry">Poultry</option>
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Breed</label>
                    <input type="text" className="form-input" value={form.breed} onChange={e => setForm({...form, breed: e.target.value})} placeholder="Gir" />
                  </div>
                  <div>
                    <label className="form-label">Village *</label>
                    <input type="text" className="form-input" required value={form.village} onChange={e => setForm({...form, village: e.target.value})} placeholder="Sinnar" />
                  </div>
                </div>

                <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '18px' }}>
                  <div>
                    <label className="form-label">Age & Sex</label>
                    <input type="text" className="form-input" value={form.age} onChange={e => setForm({...form, age: e.target.value})} placeholder="3 yrs • Female" />
                  </div>
                  <div>
                    <label className="form-label">Health Status</label>
                    <select className="form-input" value={form.healthStatus} onChange={e => setForm({...form, healthStatus: e.target.value})}>
                      <option value="Healthy">Healthy</option>
                      <option value="Under Treatment">Under Treatment</option>
                      <option value="Suspected Issue">Suspected Issue</option>
                    </select>
                  </div>
                </div>

                <div className="flex-align" style={{ justifyContent: 'flex-end', gap: '12px' }}>
                  <button type="button" className="btn-secondary-white-auto" onClick={() => setIsAddAnimalOpen(false)}>Cancel</button>
                  <button type="submit" className="btn-primary-green-auto">Save Animal Record</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 2: TABBED ANIMAL PROFILE WORKSPACE */}
        {selectedAnimalModal && (
          <div
            className="modal-backdrop-overlay"
            style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(4px)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}
            onClick={() => setSelectedAnimalModal(null)}
          >
            <div
              className="modal-content-card"
              style={{ background: '#FFFFFF', borderRadius: '20px', width: '100%', maxWidth: '900px', maxHeight: '90vh', display: 'flex', flexDirection: 'column', boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)', overflow: 'hidden' }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* MODAL HEADER */}
              <div style={{ padding: '20px 24px', borderBottom: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#059669', textTransform: 'uppercase', letterSpacing: '0.6px', display: 'block', marginBottom: '2px' }}>
                    🐄 Livestock Profile & Medical History
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <h3 style={{ fontSize: '1.35rem', fontWeight: 900, color: '#0F172A', margin: 0 }}>
                      TAG-{selectedAnimalModal.animalId}
                    </h3>
                    <span className="vet-status-badge vet-status-resolved">
                      ● {selectedAnimalModal.healthStatus || 'Healthy'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  style={{ background: '#F1F5F9', border: 'none', borderRadius: '50%', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', color: '#475569', cursor: 'pointer' }}
                  onClick={() => setSelectedAnimalModal(null)}
                >
                  ✕
                </button>
              </div>

              {/* TAB NAVIGATION */}
              <div className="vet-tabs-nav">
                <button className={`vet-tab-button ${activeTab === 'identity' ? 'active' : ''}`} onClick={() => setActiveTab('identity')}>
                  👤 Identity & Owner
                </button>
                <button className={`vet-tab-button ${activeTab === 'cases' ? 'active' : ''}`} onClick={() => setActiveTab('cases')}>
                  🩺 Health & Cases
                </button>
                <button className={`vet-tab-button ${activeTab === 'vaccine' ? 'active' : ''}`} onClick={() => setActiveTab('vaccine')}>
                  💉 Vaccination
                </button>
                <button className={`vet-tab-button ${activeTab === 'treatment' ? 'active' : ''}`} onClick={() => setActiveTab('treatment')}>
                  💊 Treatments & Rx
                </button>
                <button className={`vet-tab-button ${activeTab === 'lab' ? 'active' : ''}`} onClick={() => setActiveTab('lab')}>
                  🧪 Laboratory Reports
                </button>
              </div>

              {/* TAB CONTENT */}
              <div style={{ padding: '24px', overflowY: 'auto', flex: 1 }}>
                {loadingAnimalHistory && (
                  <div style={{ textAlign: 'center', padding: '20px', color: '#64748B', fontWeight: 600 }}>
                    ⏳ Loading live animal clinical history...
                  </div>
                )}

                {!loadingAnimalHistory && activeTab === 'identity' && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '16px' }}>
                      <h4 style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0F172A', margin: '0 0 10px 0' }}>Animal Information</h4>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.84rem' }}>
                        <div><span style={{ color: '#64748B' }}>Tag ID:</span> <strong>{selectedAnimalModal.animalId || animalHistory?.animal?.tagNumber || '—'}</strong></div>
                        <div><span style={{ color: '#64748B' }}>Species:</span> <strong>{animalHistory?.animal?.species || selectedAnimalModal.species || 'Cattle'}</strong></div>
                        <div><span style={{ color: '#64748B' }}>Breed:</span> <span>{animalHistory?.animal?.breed || selectedAnimalModal.breed || 'Standard'}</span></div>
                        <div><span style={{ color: '#64748B' }}>Age & Sex:</span> <span>{animalHistory?.animal?.age ? `${animalHistory.animal.age} yrs` : selectedAnimalModal.age || '—'} • {animalHistory?.animal?.sex || selectedAnimalModal.sex || 'Female'}</span></div>
                        <div><span style={{ color: '#64748B' }}>Weight:</span> <span>{animalHistory?.animal?.weight ? `${animalHistory.animal.weight} kg` : 'Not recorded'}</span></div>
                      </div>
                    </div>

                    <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '16px' }}>
                      <h4 style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0F172A', margin: '0 0 10px 0' }}>Owner & Location</h4>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.84rem' }}>
                        <div><span style={{ color: '#64748B' }}>Farmer Name:</span> <strong>{animalHistory?.farmer?.fullName || selectedAnimalModal.farmerName || '—'}</strong></div>
                        <div><span style={{ color: '#64748B' }}>Phone:</span> <span>📞 {animalHistory?.farmer?.mobile || '—'}</span></div>
                        <div><span style={{ color: '#64748B' }}>Location:</span> <span>📍 {[animalHistory?.farmer?.village || selectedAnimalModal.village, animalHistory?.farmer?.district, animalHistory?.farmer?.state].filter(Boolean).join(', ') || '—'}</span></div>
                        <div><span style={{ color: '#64748B' }}>Registered:</span> <span>{selectedAnimalModal.registeredDate || '—'}</span></div>
                      </div>
                    </div>
                  </div>
                )}

                {!loadingAnimalHistory && activeTab === 'cases' && (
                  <div>
                    <h4 style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0F172A', marginBottom: '12px' }}>
                      Clinical Cases ({animalHistory?.cases?.length || 0})
                    </h4>
                    {(!animalHistory?.cases || animalHistory.cases.length === 0) ? (
                      <div style={{ background: '#F8FAFC', border: '1px dashed #CBD5E1', borderRadius: '12px', padding: '24px', textAlign: 'center' }}>
                        <span style={{ fontSize: '1.4rem' }}>✓</span>
                        <p style={{ margin: '6px 0 0', fontSize: '0.85rem', color: '#64748B' }}>
                          No active or past clinical health cases logged for this animal.
                        </p>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {animalHistory.cases.map((c, i) => (
                          <div key={i} style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '14px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                              <strong style={{ color: '#0F172A', fontSize: '0.88rem' }}>Case {c.caseId}</strong>
                              <span style={{ background: c.status === 'Resolved' ? '#ECFDF5' : '#FFFBEB', color: c.status === 'Resolved' ? '#047857' : '#B45309', padding: '2px 8px', borderRadius: '6px', fontSize: '0.74rem', fontWeight: 700 }}>
                                {c.status}
                              </span>
                            </div>
                            <div style={{ fontSize: '0.82rem', color: '#475569' }}>
                              Symptoms: {(c.symptoms || []).join(', ') || 'Reported health concern'} • Priority: {c.priority}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {!loadingAnimalHistory && activeTab === 'vaccine' && (
                  <div>
                    <h4 style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0F172A', marginBottom: '12px' }}>
                      Immunization & Vaccine History ({animalHistory?.vaccinations?.length || 0})
                    </h4>
                    {(!animalHistory?.vaccinations || animalHistory.vaccinations.length === 0) ? (
                      <div style={{ background: '#F8FAFC', border: '1px dashed #CBD5E1', borderRadius: '12px', padding: '24px', textAlign: 'center' }}>
                        <p style={{ margin: 0, fontSize: '0.85rem', color: '#64748B' }}>
                          No vaccination records found for this animal.
                        </p>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {animalHistory.vaccinations.map((v, i) => (
                          <div key={i} style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '14px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <strong style={{ color: '#0F172A', fontSize: '0.88rem' }}>💉 {v.vaccineName}</strong>
                              <span style={{ fontSize: '0.78rem', color: '#64748B' }}>{v.date ? new Date(v.date).toISOString().slice(0, 10) : '—'}</span>
                            </div>
                            <div style={{ fontSize: '0.82rem', color: '#475569', marginTop: '4px' }}>
                              {v.dose ? `Dose: ${v.dose} • ` : ''}{v.route ? `Route: ${v.route} • ` : ''}Administered by: {v.administeredBy || 'Veterinary Staff'}
                              {v.nextDueDate ? ` • Next Due: ${new Date(v.nextDueDate).toISOString().slice(0, 10)}` : ''}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {!loadingAnimalHistory && activeTab === 'treatment' && (
                  <div>
                    <h4 style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0F172A', marginBottom: '12px' }}>
                      Prescriptions & Treatments ({(animalHistory?.treatments?.length || 0) + (animalHistory?.prescriptions?.length || 0)})
                    </h4>
                    {((!animalHistory?.treatments || animalHistory.treatments.length === 0) && (!animalHistory?.prescriptions || animalHistory.prescriptions.length === 0)) ? (
                      <div style={{ background: '#F8FAFC', border: '1px dashed #CBD5E1', borderRadius: '12px', padding: '24px', textAlign: 'center' }}>
                        <p style={{ margin: 0, fontSize: '0.85rem', color: '#64748B' }}>
                          No clinical treatments or active prescriptions recorded for this animal.
                        </p>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {(animalHistory.treatments?.length ? animalHistory.treatments : animalHistory.prescriptions).map((t, i) => (
                          <div key={i} style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '14px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <strong style={{ color: '#0F172A', fontSize: '0.88rem' }}>💊 {t.medication || t.treatmentName}</strong>
                              <span style={{ fontSize: '0.78rem', color: '#64748B' }}>{t.startedAt ? new Date(t.startedAt).toISOString().slice(0, 10) : '—'}</span>
                            </div>
                            <div style={{ fontSize: '0.82rem', color: '#475569', marginTop: '4px' }}>
                              {t.dose ? `Dose: ${t.dose} ${t.doseUnit || ''} • ` : ''}{t.route ? `Route: ${t.route} • ` : ''}{t.frequency ? `Freq: ${t.frequency}` : ''}
                              {t.antimicrobial ? ' • ⚠️ Antimicrobial' : ''}
                            </div>
                            {t.withdrawal?.withdrawalDays != null && (
                              <div style={{ fontSize: '0.78rem', color: '#B45309', fontWeight: 700, marginTop: '4px' }}>
                                ⏳ MRL Withdrawal: {t.withdrawal.withdrawalDays} days (Safe Date: {t.withdrawal.safeDate ? new Date(t.withdrawal.safeDate).toISOString().slice(0, 10) : 'Pending'})
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {!loadingAnimalHistory && activeTab === 'lab' && (
                  <div>
                    <h4 style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0F172A', marginBottom: '12px' }}>
                      Diagnostic Lab Reports & Samples ({(animalHistory?.labResults?.length || 0) + (animalHistory?.samples?.length || 0)})
                    </h4>
                    {((!animalHistory?.labResults || animalHistory.labResults.length === 0) && (!animalHistory?.samples || animalHistory.samples.length === 0)) ? (
                      <div style={{ background: '#F8FAFC', border: '1px dashed #CBD5E1', borderRadius: '12px', padding: '24px', textAlign: 'center' }}>
                        <p style={{ margin: 0, fontSize: '0.85rem', color: '#64748B' }}>
                          No diagnostic lab reports or samples submitted for this animal.
                        </p>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {(animalHistory.labResults || []).map((lr, i) => (
                          <div key={`lr-${i}`} style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '14px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <strong style={{ color: '#0F172A', fontSize: '0.88rem' }}>🧪 Report {lr.labResultId || lr.resultId} ({lr.testName || 'Diagnostic'})</strong>
                              <span style={{ background: lr.outcome === 'POSITIVE' ? '#FEF2F2' : '#ECFDF5', color: lr.outcome === 'POSITIVE' ? '#B91C1C' : '#047857', padding: '2px 8px', borderRadius: '6px', fontSize: '0.74rem', fontWeight: 700 }}>
                                {lr.outcome}
                              </span>
                            </div>
                            <div style={{ fontSize: '0.82rem', color: '#475569', marginTop: '4px' }}>
                              Result: {lr.result || lr.outcome} {lr.findings ? `• Findings: ${lr.findings}` : ''}
                            </div>
                          </div>
                        ))}
                        {(animalHistory.samples || []).map((s, i) => (
                          <div key={`s-${i}`} style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '14px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <strong style={{ color: '#0F172A', fontSize: '0.88rem' }}>📦 Sample {s.sampleId} ({s.sampleType})</strong>
                              <span style={{ background: '#EFF6FF', color: '#1D4ED8', padding: '2px 8px', borderRadius: '6px', fontSize: '0.74rem', fontWeight: 700 }}>
                                {s.status}
                              </span>
                            </div>
                            <div style={{ fontSize: '0.82rem', color: '#475569', marginTop: '4px' }}>
                              Case: {s.caseId} {s.testRequired ? `• Test: ${s.testRequired}` : ''}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* FOOTER */}
              <div style={{ padding: '14px 24px', borderTop: '1px solid #E2E8F0', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" className="btn-secondary-white-auto" onClick={() => setSelectedAnimalModal(null)}>Close Profile</button>
                <button type="button" className="btn-primary-green-auto" onClick={() => navigate('/veterinarian/health-cases', { state: { search: selectedAnimalModal.animalId } })}>
                  🩺 Open Health Case for this Animal
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default VetAnimalHerdHealth;
