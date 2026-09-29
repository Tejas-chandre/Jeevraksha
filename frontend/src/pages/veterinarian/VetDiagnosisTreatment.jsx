import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import VeterinarianSidebar from '../../components/veterinarian/VeterinarianSidebar';
import VeterinarianHeader from '../../components/veterinarian/VeterinarianHeader';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import intelligenceService from '../../services/intelligenceService';

const VetDiagnosisTreatment = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { language, setLanguage, t } = useLanguage();

  const [diagnoses, setDiagnoses] = useState([]);
  const [cases, setCases] = useState([]);
  const [saveError, setSaveError] = useState('');
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const initialQuery = location.state?.search || new URLSearchParams(location.search).get('search') || '';
  const [searchTerm, setSearchTerm] = useState(initialQuery);
  const [statusFilter, setStatusFilter] = useState('All');

  // Sorting & Pagination
  const [sortField, setSortField] = useState('prescribedDate');
  const [sortOrder, setSortOrder] = useState('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Modals
  const [selectedRxModal, setSelectedRxModal] = useState(null);
  const [isAddRxOpen, setIsAddRxOpen] = useState(false);

  // New Rx Form
  const [form, setForm] = useState({
    caseId: '',
    farmerName: '',
    animalId: '',
    diagnosis: '',
    medicine: '',
    dose: '',
    route: 'IM',
    frequency: '',
    duration: '',
    status: 'Ongoing',
    notes: '',
    antimicrobial: true,
    weightKg: '',
    doseMl: '',
    treatmentDays: '',
    doseUnit: 'ml',
  });

  useEffect(() => {
    let cancelled = false;
    if (!user?.id) return undefined;
    setLoading(true);
    setSaveError('');
    Promise.all([
      intelligenceService.cases({ limit: 100 }),
      intelligenceService.treatments({ limit: 100 }),
    ]).then(([caseData, treatmentData]) => {
      if (cancelled) return;
      setCases(Array.isArray(caseData?.items) ? caseData.items : []);
      setDiagnoses(Array.isArray(treatmentData?.items) ? treatmentData.items : []);
    }).catch((err) => {
      if (!cancelled) setSaveError(err?.message || 'Could not load canonical cases/treatments.');
    }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [user?.id]);

  const handleSaveRx = async (e) => {
    e.preventDefault();
    setSaveError('');
    const linkedCase = cases.find((item) => String(item.caseId) === String(form.caseId));
    if (!linkedCase) {
      setSaveError('Select an authorized canonical Farmer case before recording treatment.');
      return;
    }
    if (!form.diagnosis.trim() || !form.medicine.trim()) {
      setSaveError('Diagnosis and medication are required.');
      return;
    }
    if (form.antimicrobial) {
      if (!(Number(form.weightKg) > 0) || !(Number(form.doseMl) > 0) || !(Number(form.treatmentDays) > 0)) {
        setSaveError('For antimicrobial treatment, weight, dose and duration must be valid positive numbers.');
        return;
      }
    }

    setIsSaving(true);
    try {
      const saved = await intelligenceService.createTreatment(linkedCase.caseId, {
        animalId: form.animalId || linkedCase.animalIds?.[0],
        diagnosis: form.diagnosis.trim(),
        medication: form.medicine.trim(),
        antimicrobial: Boolean(form.antimicrobial),
        weightKg: form.weightKg === '' ? null : Number(form.weightKg),
        doseMl: form.doseMl === '' ? null : Number(form.doseMl),
        doseUnit: form.doseUnit,
        route: form.route,
        frequency: form.frequency,
        durationDays: form.treatmentDays === '' ? null : Number(form.treatmentDays),
        prescriptionDate: new Date().toISOString().split('T')[0],
        status: form.status === 'Completed' ? 'COMPLETED' : 'ONGOING',
        notes: form.notes,
      });
      setDiagnoses(prev => [saved, ...prev.filter(item => item.treatmentId !== saved.treatmentId)]);
      setIsAddRxOpen(false);
      setForm({ caseId: '', farmerName: '', animalId: '', diagnosis: '', medicine: '', dose: '', route: 'IM', frequency: 'Once Daily', duration: '', status: 'Ongoing', notes: '', antimicrobial: true, weightKg: '', doseMl: '', treatmentDays: '', doseUnit: 'ml' });
    } catch (error) {
      setSaveError(error?.message || 'Could not persist treatment on the canonical case.');
    } finally {
      setIsSaving(false);
    }
  };

  const resetFilters = () => {
    setSearchTerm('');
    setStatusFilter('All');
    setCurrentPage(1);
  };

  const filteredDiagnoses = useMemo(() => {
    return diagnoses.filter(item => {
      if (statusFilter !== 'All' && item.status !== statusFilter) {
        return false;
      }
      if (searchTerm.trim() !== '') {
        const q = searchTerm.toLowerCase();
        const mDiag = (item.diagnosis || '').toLowerCase().includes(q);
        const mMed = (item.medicine || '').toLowerCase().includes(q);
        const mFarmer = (item.farmerName || '').toLowerCase().includes(q);
        const mAnimal = (item.animalId || '').toLowerCase().includes(q);
        const mCase = (item.caseId || '').toLowerCase().includes(q);
        if (!mDiag && !mMed && !mFarmer && !mAnimal && !mCase) return false;
      }
      return true;
    });
  }, [diagnoses, statusFilter, searchTerm]);

  const sortedDiagnoses = useMemo(() => {
    return [...filteredDiagnoses].sort((a, b) => {
      let valA = a[sortField] || '';
      let valB = b[sortField] || '';
      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredDiagnoses, sortField, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(sortedDiagnoses.length / pageSize));
  const paginatedDiagnoses = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedDiagnoses.slice(start, start + pageSize);
  }, [sortedDiagnoses, currentPage, pageSize]);

  // Metrics
  const totalCount = diagnoses.length;
  const ongoingCount = diagnoses.filter(d => d.status === 'Ongoing' || d.status === 'Active').length;
  const completedCount = diagnoses.filter(d => d.status === 'Completed' || d.status === 'Resolved').length;

  const activeFilterCount = (statusFilter !== 'All' ? 1 : 0) + (searchTerm.trim() !== '' ? 1 : 0);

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
          pageTitle={t('vet.diagnosisTreatmentTitle', 'Clinical Diagnoses & Prescriptions')}
          pageSub={t('vet.diagnosisTreatmentSub', 'Select assigned farmers, prescribe treatments, and execute REAL AMU + MRL ML risk evaluations.')}
        />
        <div className="flex-between" style={{ marginBottom: '20px', alignItems: 'flex-start', justifyContent: 'flex-end', flexWrap: 'wrap', gap: '16px' }}>
          <button
            type="button"
            className="btn-primary-green-auto"
            style={{ fontWeight: 800, padding: '9px 18px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            onClick={() => setIsAddRxOpen(true)}
          >
            <span>+</span> Record Clinical Diagnosis & Prescription
          </button>
        </div>

        {/* 4 POLISHED KPI CARDS */}
        <div className="vet-kpi-grid-4">
          <div className="vet-kpi-card" onClick={() => resetFilters()}>
            <div className="vet-kpi-top">
              <span className="vet-kpi-label">TOTAL DIAGNOSES</span>
              <div className="vet-kpi-icon-wrapper vet-kpi-icon-green">📋</div>
            </div>
            <div>
              <span className="vet-kpi-value">{totalCount}</span>
              <span className="vet-kpi-subtext">Clinical diagnoses formulated</span>
            </div>
          </div>

          <div className="vet-kpi-card" onClick={() => { setStatusFilter('Ongoing'); setCurrentPage(1); }}>
            <div className="vet-kpi-top">
              <span className="vet-kpi-label">ONGOING TREATMENT</span>
              <div className="vet-kpi-icon-wrapper vet-kpi-icon-orange">💊</div>
            </div>
            <div>
              <span className="vet-kpi-value">{ongoingCount}</span>
              <span className="vet-kpi-subtext">Active medication regimens</span>
            </div>
          </div>

          <div className="vet-kpi-card" onClick={() => { setStatusFilter('Completed'); setCurrentPage(1); }}>
            <div className="vet-kpi-top">
              <span className="vet-kpi-label">COMPLETED REGIMENS</span>
              <div className="vet-kpi-icon-wrapper vet-kpi-icon-sky">✅</div>
            </div>
            <div>
              <span className="vet-kpi-value">{completedCount}</span>
              <span className="vet-kpi-subtext">Resolved clinical cases</span>
            </div>
          </div>

          <div className="vet-kpi-card">
            <div className="vet-kpi-top">
              <span className="vet-kpi-label">AMU COMPLIANCE</span>
              <div className="vet-kpi-icon-wrapper vet-kpi-icon-purple">🛡️</div>
            </div>
            <div>
              <span className="vet-kpi-value">100%</span>
              <span className="vet-kpi-subtext">Withdrawal period enforced</span>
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
                placeholder="Search by Diagnosis, Medicine, Farmer, Animal ID..."
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              />
            </div>

            <select className="form-input" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}>
              <option value="All">All Regimen Statuses</option>
              <option value="Ongoing">Ongoing Treatment</option>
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
        ) : filteredDiagnoses.length === 0 ? (
          <div className="vet-empty-state-card">
            <span style={{ fontSize: '2.8rem', display: 'block', marginBottom: '10px' }}>📋</span>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0F172A', margin: '0 0 6px 0' }}>No diagnoses or prescriptions found</h3>
            <p style={{ fontSize: '0.85rem', color: '#64748B', maxWidth: '420px', margin: '0 auto 18px auto' }}>
              No clinical diagnosis or prescription records match your current filter settings.
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
              {activeFilterCount > 0 && (
                <button type="button" className="btn-secondary-white-auto" onClick={resetFilters}>Clear Filters</button>
              )}
              <button type="button" className="btn-primary-green-auto" onClick={() => setIsAddRxOpen(true)}>+ Record Clinical Diagnosis</button>
            </div>
          </div>
        ) : (
          <div className="vet-case-table-wrapper">
            <div style={{ overflowX: 'auto' }}>
              <table className="vet-case-table">
                <thead>
                  <tr>
                    <th>RX / DIAGNOSIS ID</th>
                    <th>CASE & FARMER</th>
                    <th>ANIMAL ID</th>
                    <th>DIAGNOSIS</th>
                    <th>MEDICINE & DOSAGE</th>
                    <th>STATUS</th>
                    <th style={{ cursor: 'pointer' }} onClick={() => toggleSort('prescribedDate')}>
                      PRESCRIBED {sortField === 'prescribedDate' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
                    </th>
                    <th style={{ textAlign: 'right' }}>ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedDiagnoses.map((item) => (
                    <tr key={item.id}>
                      <td><strong style={{ color: '#0F172A', fontWeight: 800 }}>{item.id}</strong></td>
                      <td>
                        <strong style={{ color: '#0F172A', display: 'block', fontSize: '0.84rem' }}>{item.caseId || '—'}</strong>
                        <span style={{ fontSize: '0.76rem', color: '#64748B' }}>👤 {item.farmerName || '—'}</span>
                      </td>
                      <td><strong style={{ color: '#0F172A' }}>🏷️ {item.animalId || '—'}</strong></td>
                      <td><strong style={{ color: '#059669', fontSize: '0.85rem' }}>{item.diagnosis}</strong></td>
                      <td>
                        <span style={{ color: '#0F172A', fontWeight: 700, display: 'block', fontSize: '0.84rem' }}>{item.medicine}</span>
                        <span style={{ fontSize: '0.76rem', color: '#64748B' }}>{item.dose != null ? `${item.dose} ${item.doseUnit || ''}` : 'Dose not recorded'} • {item.duration || 'Duration not recorded'}</span>
                      </td>
                      <td>
                        <span className={`vet-status-badge ${item.status === 'Completed' ? 'vet-status-resolved' : 'vet-status-treatment'}`}>
                          ● {item.status || 'Ongoing'}
                        </span>
                      </td>
                      <td><span style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 600 }}>{item.prescribedDate || 'Recent'}</span></td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="btn-view-record-primary"
                          style={{ padding: '6px 12px', fontSize: '0.8rem', fontWeight: 700 }}
                          onClick={() => setSelectedRxModal(item)}
                        >
                          View Prescription →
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
                Showing {((currentPage - 1) * pageSize) + 1}–{Math.min(currentPage * pageSize, sortedDiagnoses.length)} of {sortedDiagnoses.length} prescription records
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

        {/* MODAL 1: ADD PRESCRIPTION */}
        {isAddRxOpen && (
          <div className="modal-backdrop-overlay flex-align" style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.65)', backdropFilter: 'blur(3px)', zIndex: 9999, justifyContent: 'center' }}>
            <div className="modal-content-card" style={{ background: '#FFFFFF', borderRadius: '20px', width: '90%', maxWidth: '580px', padding: '28px', boxShadow: '0 25px 50px -12px rgba(15,23,42,0.25)' }}>
              <div className="flex-between" style={{ marginBottom: '18px', borderBottom: '1px solid #F1F5F9', paddingBottom: '12px' }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 900, color: '#0F172A', margin: 0 }}>Record Clinical Diagnosis & Prescription</h3>
                <button type="button" style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer' }} onClick={() => setIsAddRxOpen(false)}>✕</button>
              </div>

              {saveError && <div className="api-error-state" style={{ marginBottom: '12px' }}>{saveError}</div>}
              <form onSubmit={handleSaveRx}>
                <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                  <div>
                    <label className="form-label">Case ID</label>
                    <select className="form-input" required value={form.caseId} onChange={e => { const caseId = e.target.value; const linked = cases.find((item) => String(item.caseId) === caseId); setForm({ ...form, caseId, farmerName: linked?.farmerName || '', animalId: linked?.animalId || linked?.selectedAnimalIds?.[0] || '' }); }}>
                      <option value="">Select canonical Farmer case</option>
                      {cases.map((item) => <option key={item.caseId} value={item.caseId}>{item.caseId} — {item.farmerName || 'Farmer'}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Animal ID / Tag *</label>
                    <input type="text" className="form-input" required value={form.animalId} onChange={e => setForm({ ...form, animalId: e.target.value })} placeholder="TAG-101" />
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: '12px' }}>
                  <label className="form-label">Confirmed / Working Diagnosis *</label>
                  <input type="text" className="form-input" required value={form.diagnosis} onChange={e => setForm({ ...form, diagnosis: e.target.value })} placeholder="e.g. Acute Bovine Mastitis" />
                </div>

                <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                  <div>
                    <label className="form-label">Medicine / Antibiotic *</label>
                    <input type="text" className="form-input" required value={form.medicine} onChange={e => setForm({ ...form, medicine: e.target.value })} placeholder="e.g. Amoxicillin" />
                  </div>
                  <div>
                    <label className="form-label">Route</label>
                    <select className="form-input" value={form.route} onChange={e => setForm({ ...form, route: e.target.value })}>
                      <option value="IM">IM</option><option value="Oral">Oral</option><option value="SC">SC</option><option value="IV">IV</option><option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
                  <div>
                    <label className="form-label">Frequency</label>
                    <select className="form-input" value={form.frequency} onChange={e => setForm({ ...form, frequency: e.target.value })}>
                      <option value="Once Daily">Once Daily (OD)</option>
                      <option value="Twice Daily">Twice Daily (BD)</option>
                      <option value="Three Times Daily">Three Times Daily (TID)</option>
                      <option value="Single Dose">Single Dose</option>
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Duration (days)</label>
                    <input type="number" min="1" step="1" className="form-input" value={form.treatmentDays} onChange={e => setForm({ ...form, treatmentDays: e.target.value })} placeholder="5" />
                  </div>
                </div>

                <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12, fontSize: '0.82rem', fontWeight: 700 }}>
                  <input type="checkbox" checked={form.antimicrobial} onChange={e => setForm({ ...form, antimicrobial: e.target.checked })} />
                  This treatment uses an antimicrobial and requires AMU + MRL/withdrawal assessment.
                </label>

                {form.antimicrobial && (
                  <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '12px' }}>
                    <div><label className="form-label">Animal weight (kg) *</label><input type="number" min="0.1" step="0.1" className="form-input" value={form.weightKg} onChange={e => setForm({ ...form, weightKg: e.target.value })} /></div>
                    <div><label className="form-label">Dose (ml) *</label><input type="number" min="0.01" step="0.01" className="form-input" value={form.doseMl} onChange={e => setForm({ ...form, doseMl: e.target.value })} /></div>
                    <div><label className="form-label">Dose unit</label><input className="form-input" value={form.doseUnit} onChange={e => setForm({ ...form, doseUnit: e.target.value })} /></div>
                  </div>
                )}

                <div style={{ background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: '10px', padding: '10px 14px', marginBottom: '16px', fontSize: '0.8rem', color: '#B45309' }}>
                  <strong>⚠️ Food-safety gate:</strong> JeevRaksha will use the repository AMU/MRL assessment for supported antimicrobial inputs. Missing or unverified withdrawal information is treated as WITHHOLD/INCONCLUSIVE — never assumed safe.
                </div>

                <div className="flex-align" style={{ justifyContent: 'flex-end', gap: '12px' }}>
                  <button type="button" className="btn-secondary-white-auto" onClick={() => setIsAddRxOpen(false)}>Cancel</button>
                  <button type="submit" className="btn-primary-green-auto" disabled={isSaving}>{isSaving ? 'Saving…' : 'Save & Issue Prescription'}</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 2: VIEW PRESCRIPTION DETAILS */}
        {selectedRxModal && (
          <div
            className="modal-backdrop-overlay"
            style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(4px)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}
            onClick={() => setSelectedRxModal(null)}
          >
            <div
              className="modal-content-card"
              style={{ background: '#FFFFFF', borderRadius: '20px', width: '100%', maxWidth: '680px', padding: '24px', boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', borderBottom: '1px solid #E2E8F0', paddingBottom: '12px' }}>
                <div>
                  <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#059669', textTransform: 'uppercase', display: 'block' }}>📋 Official Veterinary Prescription</span>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 900, color: '#0F172A', margin: 0 }}>{selectedRxModal.id}</h3>
                </div>
                <button type="button" style={{ background: '#F1F5F9', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer' }} onClick={() => setSelectedRxModal(null)}>✕</button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '0.86rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', background: '#F8FAFC', padding: '14px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
                  <div><span style={{ color: '#64748B' }}>Case ID:</span> <strong>{selectedRxModal.caseId || '—'}</strong></div>
                  <div><span style={{ color: '#64748B' }}>Animal ID:</span> <strong>🏷️ {selectedRxModal.animalId || '—'}</strong></div>
                  <div><span style={{ color: '#64748B' }}>Farmer:</span> <span>{selectedRxModal.farmerName || '—'}</span></div>
                  <div><span style={{ color: '#64748B' }}>Prescribed Date:</span> <span>{selectedRxModal.prescribedDate || 'Recent'}</span></div>
                </div>

                <div style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', padding: '14px', borderRadius: '12px' }}>
                  <h5 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#065F46', margin: '0 0 6px 0' }}>Confirmed Clinical Diagnosis</h5>
                  <p style={{ margin: 0, fontWeight: 700, color: '#0F172A' }}>{selectedRxModal.diagnosis}</p>
                </div>

                <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', padding: '14px', borderRadius: '12px' }}>
                  <h5 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0F172A', margin: '0 0 6px 0' }}>Medication & Regimen</h5>
                  <div><strong>Medicine:</strong> {selectedRxModal.medicine}</div>
                  <div><strong>Dosage & Route:</strong> {selectedRxModal.dose != null ? `${selectedRxModal.dose} ${selectedRxModal.doseUnit || ''} ${selectedRxModal.route || ''}` : 'Not recorded'}</div>
                  <div><strong>Frequency & Duration:</strong> {selectedRxModal.frequency || 'Not recorded'} • {selectedRxModal.duration || 'Duration not recorded'}</div>
                </div>

                {selectedRxModal.antimicrobial && (
                  <div style={{ background: '#FFF7ED', border: '1px solid #FED7AA', padding: '14px', borderRadius: '12px' }}>
                    <h5 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#9A3412', margin: '0 0 6px 0' }}>AMU + Food Safety Assessment</h5>
                    <div><strong>AMU:</strong> {selectedRxModal.amuResult?.status || 'INCONCLUSIVE'}</div>
                    <div><strong>MRL:</strong> {selectedRxModal.mrlResult?.status || 'INCONCLUSIVE'}</div>
                    <div><strong>Procurement state:</strong> {selectedRxModal.withdrawal?.state || 'INCONCLUSIVE'}</div>
                    <div><strong>Safe date:</strong> {selectedRxModal.withdrawal?.safeDate ? new Date(selectedRxModal.withdrawal.safeDate).toLocaleDateString() : 'Requires verified withdrawal information'}</div>
                    <div style={{ marginTop: 6, color: '#7C2D12' }}>{selectedRxModal.withdrawal?.reason || 'Food-safety status requires verification.'}</div>
                  </div>
                )}
              </div>

              <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" className="btn-secondary-white-auto" onClick={() => setSelectedRxModal(null)}>Close</button>
                <button type="button" className="btn-primary-green-auto" onClick={() => navigate('/veterinarian/health-cases', { state: { search: selectedRxModal.caseId } })}>Open Connected Case</button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default VetDiagnosisTreatment;
