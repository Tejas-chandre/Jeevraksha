import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import VeterinarianSidebar from '../../components/veterinarian/VeterinarianSidebar';
import VeterinarianHeader from '../../components/veterinarian/VeterinarianHeader';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { vetDataService } from '../../services/vetDataService';

const VetHealthCases = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [speciesFilter, setSpeciesFilter] = useState('All');
  
  // Sorting & Pagination
  const [sortField, setSortField] = useState('assignedDate');
  const [sortOrder, setSortOrder] = useState('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Modals
  const [selectedCaseModal, setSelectedCaseModal] = useState(null);
  const [isCreateCaseOpen, setIsCreateCaseOpen] = useState(false);
  
  // Para-vet Assignment Modal State
  const [isAssignParavetOpen, setIsAssignParavetOpen] = useState(false);
  const [paravetOptions, setParavetOptions] = useState([]);
  const [paravetOptionsLoading, setParavetOptionsLoading] = useState(false);
  const [paravetHierarchyInfo, setParavetHierarchyInfo] = useState(null);
  const [paravetError, setParavetError] = useState('');
  const [paravetAssignForm, setParavetAssignForm] = useState({
    paravetId: '',
    paravetName: '',
    taskType: 'Sample Collection & Vitals',
    instructions: '',
    priority: 'Normal',
  });

  // Laboratory Referral Modal State
  const [isReferLabOpen, setIsReferLabOpen] = useState(false);
  const [labOptions, setLabOptions] = useState([]);
  const [labOptionsLoading, setLabOptionsLoading] = useState(false);
  const [labHierarchyInfo, setLabHierarchyInfo] = useState(null);
  const [labError, setLabError] = useState('');
  const [labReferForm, setLabReferForm] = useState({
    laboratoryId: '',
    labName: '',
    sampleType: 'Blood',
    testRequested: 'Diagnostic Pathogen Screening',
    priority: 'Normal',
    notes: '',
  });

  // Form for Log New Clinical Case
  const [form, setForm] = useState({
    farmerName: '',
    village: '',
    animalId: '',
    species: 'Cattle',
    reportedIssue: '',
    priority: 'Medium',
    source: 'Farmer Report',
    triageResult: 'Moderate Risk',
  });

  // Form for Clinical Assessment inside Case Workspace Modal
  const [clinicalInput, setClinicalInput] = useState({
    clinicalAssessment: '',
    suspectedCondition: '',
    prescriptionDetails: '',
    doseFrequency: '',
    sampleRequired: false,
    sampleType: 'Blood',
  });

  // Load cases from backend service
  const loadCasesData = () => {
    setLoading(true);
    setError(null);
    try {
      if (user?.id) {
        const data = vetDataService.getCases(user.id);
        setCases(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Failed to load vet cases:', err);
      setError('Unable to load clinical cases. We couldn\'t retrieve the latest case information.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCasesData();
  }, [user]);

  // Handle Log New Clinical Case
  const handleCreateCase = (e) => {
    e.preventDefault();
    if (!form.farmerName || !form.reportedIssue) return;

    const todayStr = new Date().toISOString().split('T')[0];
    const newRecord = {
      id: '',
      ...form,
      status: 'New',
      assignedDate: todayStr,
      assignedVet: `Dr. ${user?.fullName || user?.name || 'Veterinarian'}`,
      timeline: [
        { stage: 'Reported', date: todayStr, details: 'Case logged into system.' },
        { stage: 'Triage', date: todayStr, details: `Initial Triage: ${form.triageResult || 'Assessed'}` }
      ]
    };

    const updated = vetDataService.addCase(user?.id, newRecord);
    setCases(updated);
    setIsCreateCaseOpen(false);
    setForm({
      farmerName: '',
      village: '',
      animalId: '',
      species: 'Cattle',
      reportedIssue: '',
      priority: 'Medium',
      source: 'Farmer Report',
      triageResult: 'Moderate Risk',
    });
  };

  // Open Para-vet Assign Modal with Hierarchy-Based Options
  const handleOpenAssignModal = async (targetCase) => {
    const c = targetCase || selectedCaseModal;
    if (!c) return;
    setParavetError('');
    setParavetOptionsLoading(true);
    setIsAssignParavetOpen(true);
    try {
      const caseId = c.id || c.caseId;
      const res = await vetDataService.getParaveterinaryOptions(caseId);
      const items = res?.items || [];
      setParavetOptions(items);
      setParavetHierarchyInfo(res);
      const first = items[0];
      setParavetAssignForm({
        paravetId: first?.id || '',
        paravetName: first?.fullName || c.assignedParavet || '',
        taskType: 'Sample Collection & Follow-up',
        instructions: `Field examination for ${c.animalId || 'livestock'}: ${c.reportedIssue || ''}`,
        priority: c.priority || 'Medium',
      });
    } catch (err) {
      console.error('Failed to load paravet options:', err);
      setParavetOptions([]);
      setParavetHierarchyInfo(null);
    } finally {
      setParavetOptionsLoading(false);
    }
  };

  // Open Lab Referral Modal with Hierarchy-Based Options
  const handleOpenReferLabModal = async (targetCase) => {
    const c = targetCase || selectedCaseModal;
    if (!c) return;
    setLabError('');
    setLabOptionsLoading(true);
    setIsReferLabOpen(true);
    try {
      const caseId = c.id || c.caseId;
      const res = await vetDataService.getLaboratoryOptions(caseId);
      const items = res?.items || [];
      setLabOptions(items);
      setLabHierarchyInfo(res);
      const first = items[0];
      setLabReferForm({
        laboratoryId: first?.id || '',
        labName: first?.labName || '',
        sampleType: c.sampleType || 'Blood',
        testRequested: 'Diagnostic Pathogen Screening',
        priority: c.priority === 'Critical' ? 'Urgent' : c.priority === 'High' ? 'High' : 'Normal',
        notes: `Diagnostic analysis for case ${c.id || c.caseId} (${c.reportedIssue || 'Pathology assessment'})`,
      });
    } catch (err) {
      console.error('Failed to load laboratory options:', err);
      setLabOptions([]);
      setLabHierarchyInfo(null);
    } finally {
      setLabOptionsLoading(false);
    }
  };

  // Handle Assign to Para-Veterinary Worker
  const handleAssignToParavet = async (e) => {
    e.preventDefault();
    if (!selectedCaseModal) return;
    setParavetError('');
    const caseId = selectedCaseModal.id || selectedCaseModal.caseId;
    const selectedWorker = paravetOptions.find(p => String(p.id) === String(paravetAssignForm.paravetId));
    const workerName = selectedWorker?.fullName || paravetAssignForm.paravetName || 'Para-Veterinary Worker';
    const workerId = selectedWorker?.id || paravetAssignForm.paravetId;

    if (!workerId) {
      setParavetError('Please select an authorized Para-Veterinary Worker within the case taluka.');
      return;
    }

    try {
      await vetDataService.assignCaseToParavet(caseId, {
        paraveterinaryId: workerId,
        paravetId: workerId,
        paravetName: workerName,
        taskType: paravetAssignForm.taskType,
        instructions: paravetAssignForm.instructions,
        priority: paravetAssignForm.priority,
      });
    } catch (err) {
      console.error('Backend assignment rejection:', err);
      setParavetError(err?.message || 'Assignment rejected: Worker is outside the case taluka.');
      return;
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const updated = cases.map((c) => {
      if ((c.id || c.caseId) === caseId) {
        const history = c.timeline || [];
        return {
          ...c,
          status: 'Assigned to Paravet',
          assignedParavet: workerName,
          assignedParaveterinaryId: workerId,
          paravetTask: { ...paravetAssignForm, paravetId: workerId, paravetName: workerName, assignedDate: todayStr },
          timeline: [
            ...history,
            {
              stage: 'Assigned to Paravet',
              date: todayStr,
              details: `Dispatched to ${workerName}: ${paravetAssignForm.taskType} - ${paravetAssignForm.instructions || 'Standard Protocol'}`,
            },
          ],
        };
      }
      return c;
    });

    setCases(updated);
    if (user?.id) {
      vetDataService.saveCases(user.id, updated);
    }

    const updatedCase = updated.find((c) => (c.id || c.caseId) === caseId);
    if (updatedCase) {
      setSelectedCaseModal(updatedCase);
    }
    setIsAssignParavetOpen(false);
  };

  // Handle Refer Sample to Laboratory
  const handleReferToLab = async (e) => {
    e.preventDefault();
    if (!selectedCaseModal) return;
    setLabError('');
    const caseId = selectedCaseModal.id || selectedCaseModal.caseId;
    const selectedLab = labOptions.find(l => String(l.id) === String(labReferForm.laboratoryId));
    const labName = selectedLab?.labName || labReferForm.labName || 'Diagnostic Laboratory';
    const labId = selectedLab?.id || labReferForm.laboratoryId;

    if (!labId) {
      setLabError('Please select a certified diagnostic laboratory within the case taluka.');
      return;
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const newSampleRecord = {
      id: globalThis.crypto?.randomUUID?.() || `SAMPLE-${Date.now()}`,
      caseId,
      farmerId: selectedCaseModal.farmerId || selectedCaseModal._sourceOwnerId || '',
      farmerName: selectedCaseModal.farmerName || '',
      farmId: selectedCaseModal.farmId || '',
      animalId: selectedCaseModal.animalId || '',
      species: selectedCaseModal.species || 'Cattle',
      sampleType: labReferForm.sampleType || 'Blood',
      testRequested: labReferForm.testRequested || 'Diagnostic Pathogen Screening',
      laboratoryId: labId,
      labName,
      destinationLab: labName,
      priority: labReferForm.priority || 'Normal',
      notes: labReferForm.notes || '',
      status: 'Pending Testing',
      dispatchedDate: todayStr,
    };

    try {
      const existingSamples = vetDataService.getLabSamples(user?.id) || [];
      await vetDataService.saveLabSamples(user?.id, [newSampleRecord, ...existingSamples]);
    } catch (err) {
      console.error('Laboratory referral error:', err);
      setLabError(err?.message || 'Laboratory referral failed: Laboratory must be located within the same taluka.');
      return;
    }

    const updated = cases.map((c) => {
      if ((c.id || c.caseId) === caseId) {
        const history = c.timeline || [];
        return {
          ...c,
          status: 'Sent to Lab',
          sampleRequired: true,
          sampleType: labReferForm.sampleType,
          laboratoryId: labId,
          laboratoryName: labName,
          labStatus: 'Sample Transmitted to Lab',
          timeline: [
            ...history,
            {
              stage: 'Sample Sent to Laboratory',
              date: todayStr,
              details: `${labReferForm.sampleType} sample referred to ${labName} for ${labReferForm.testRequested}.`,
            },
          ],
        };
      }
      return c;
    });

    setCases(updated);
    if (user?.id) {
      vetDataService.saveCases(user.id, updated);
    }

    const updatedCase = updated.find((c) => (c.id || c.caseId) === caseId);
    if (updatedCase) {
      setSelectedCaseModal(updatedCase);
    }
    setIsReferLabOpen(false);
  };

  // Handle Action inside Case Workspace (Save Assessment / Change Status)
  const handleSaveClinicalAction = (caseId, newStatus) => {
    const todayStr = new Date().toISOString().split('T')[0];
    const updated = cases.map(c => {
      if ((c.id || c.caseId) === caseId) {
        const history = c.timeline || [];
        return {
          ...c,
          status: newStatus,
          clinicalAssessment: clinicalInput.clinicalAssessment || c.clinicalAssessment,
          suspectedCondition: clinicalInput.suspectedCondition || c.suspectedCondition,
          prescriptionDetails: clinicalInput.prescriptionDetails || c.prescriptionDetails,
          sampleRequired: Boolean(clinicalInput.sampleRequired),
          sampleType: clinicalInput.sampleRequired ? clinicalInput.sampleType : c.sampleType,
          timeline: [
            ...history,
            { stage: newStatus, date: todayStr, details: `Clinical status updated to ${newStatus}` }
          ]
        };
      }
      return c;
    });

    setCases(updated);
    if (user?.id) {
      vetDataService.saveCases(user.id, updated);
    }

    // Keep modal state updated
    const updatedCase = updated.find(c => (c.id || c.caseId) === caseId);
    if (updatedCase) {
      setSelectedCaseModal(updatedCase);
    }
  };

  // Reset all filters
  const resetFilters = () => {
    setSearchTerm('');
    setStatusFilter('All');
    setPriorityFilter('All');
    setSpeciesFilter('All');
    setCurrentPage(1);
  };

  // Filtered cases calculation
  const filteredCases = useMemo(() => {
    return cases.filter(item => {
      if (statusFilter !== 'All') {
        if (statusFilter === 'Under Review') {
          if (item.status !== 'Under Review' && item.status !== 'Assessment') return false;
        } else if (statusFilter === 'Resolved') {
          if (item.status !== 'Resolved' && item.status !== 'Closed') return false;
        } else if (item.status !== statusFilter) {
          return false;
        }
      }

      if (priorityFilter !== 'All' && item.priority !== priorityFilter) {
        return false;
      }

      if (speciesFilter !== 'All' && (item.species || '').toLowerCase() !== speciesFilter.toLowerCase()) {
        return false;
      }

      if (searchTerm.trim() !== '') {
        const q = searchTerm.toLowerCase();
        const mId = (item.id || '').toLowerCase().includes(q);
        const mFarmer = (item.farmerName || '').toLowerCase().includes(q);
        const mVillage = (item.village || '').toLowerCase().includes(q);
        const mAnimal = (item.animalId || '').toLowerCase().includes(q);
        const mIssue = (item.reportedIssue || '').toLowerCase().includes(q);
        if (!mId && !mFarmer && !mVillage && !mAnimal && !mIssue) return false;
      }

      return true;
    });
  }, [cases, statusFilter, priorityFilter, speciesFilter, searchTerm]);

  // Sorted cases calculation
  const sortedCases = useMemo(() => {
    return [...filteredCases].sort((a, b) => {
      let valA = a[sortField] || '';
      let valB = b[sortField] || '';
      
      if (sortField === 'priority') {
        const orderMap = { Critical: 4, High: 3, Medium: 2, Low: 1 };
        valA = orderMap[a.priority] || 0;
        valB = orderMap[b.priority] || 0;
      }

      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredCases, sortField, sortOrder]);

  // Paginated cases calculation
  const totalPages = Math.max(1, Math.ceil(sortedCases.length / pageSize));
  const paginatedCases = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedCases.slice(start, start + pageSize);
  }, [sortedCases, currentPage, pageSize]);

  // KPI Metrics (Calculated real-time from cases)
  const totalCasesCount = cases.length;
  const newCount = cases.filter(c => c.status === 'New' || c.status === 'Unassigned').length;
  const underReviewCount = cases.filter(c => c.status === 'Under Review' || c.status === 'Assessment').length;
  const treatmentCount = cases.filter(c => c.status === 'Treatment' || c.status === 'Ongoing').length;
  const resolvedCount = cases.filter(c => c.status === 'Resolved' || c.status === 'Closed').length;

  // Active Filter Chips count
  const activeFilterCount = (statusFilter !== 'All' ? 1 : 0) + 
                            (priorityFilter !== 'All' ? 1 : 0) + 
                            (speciesFilter !== 'All' ? 1 : 0) + 
                            (searchTerm.trim() !== '' ? 1 : 0);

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
          pageTitle={t('vet.healthCasesTitle', 'Clinical Health Cases')}
          pageSub={t('vet.healthCasesSub', 'Review field health cases, assess severity, and assign clinical interventions.')}
        />
        {/* CLEAN COMPACT PAGE TITLE & ACTION STRIP */}
        <div className="flex-between" style={{ marginBottom: '20px', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ fontSize: '1.4rem', fontWeight: 900, color: '#0F172A', margin: 0, lineHeight: 1.2 }}>
              Clinical Case Management
            </h1>
            <span style={{ fontSize: '0.85rem', color: '#64748B', display: 'block', marginTop: '4px' }}>
              Review reported livestock health issues and coordinate treatment.
            </span>
          </div>

          <button
            type="button"
            className="btn-primary-green-auto"
            style={{ fontWeight: 800, padding: '9px 18px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            disabled title="Clinical cases originate from Farmer health reports and retain one permanent Case ID."
          >
            <span>+</span> Log Clinical Case
          </button>
        </div>

        {/* 5 POLISHED KPI CARDS (FIXED CSS & CONCATENATION) */}
        <div className="vet-kpi-grid">
          {/* CARD 1: TOTAL */}
          <div
            className={`vet-kpi-card ${statusFilter === 'All' ? 'active-kpi' : ''}`}
            onClick={() => { setStatusFilter('All'); setCurrentPage(1); }}
            title="Click to view all cases"
          >
            <div className="vet-kpi-top">
              <span className="vet-kpi-label">TOTAL HEALTH CASES</span>
              <div className="vet-kpi-icon-wrapper vet-kpi-icon-green">🩺</div>
            </div>
            <div>
              <span className="vet-kpi-value">{totalCasesCount}</span>
              <span className="vet-kpi-subtext">
                {totalCasesCount > 0 ? 'All recorded clinical cases' : 'No active cases'}
              </span>
            </div>
          </div>

          {/* CARD 2: NEW / UNASSIGNED */}
          <div
            className={`vet-kpi-card ${statusFilter === 'New' ? 'active-kpi' : ''}`}
            onClick={() => { setStatusFilter('New'); setCurrentPage(1); }}
            title="Click to filter new cases"
          >
            <div className="vet-kpi-top">
              <span className="vet-kpi-label">NEW / UNASSIGNED</span>
              <div className="vet-kpi-icon-wrapper vet-kpi-icon-amber">🆕</div>
            </div>
            <div>
              <span className="vet-kpi-value">{newCount}</span>
              <span className="vet-kpi-subtext">
                {newCount > 0 ? 'Awaiting triage & review' : 'No new cases'}
              </span>
            </div>
          </div>

          {/* CARD 3: UNDER REVIEW */}
          <div
            className={`vet-kpi-card ${statusFilter === 'Under Review' ? 'active-kpi' : ''}`}
            onClick={() => { setStatusFilter('Under Review'); setCurrentPage(1); }}
            title="Click to filter cases under review"
          >
            <div className="vet-kpi-top">
              <span className="vet-kpi-label">UNDER REVIEW</span>
              <div className="vet-kpi-icon-wrapper vet-kpi-icon-sky">🔍</div>
            </div>
            <div>
              <span className="vet-kpi-value">{underReviewCount}</span>
              <span className="vet-kpi-subtext">
                {underReviewCount > 0 ? 'In clinical assessment' : 'No review cases'}
              </span>
            </div>
          </div>

          {/* CARD 4: ACTIVE TREATMENT */}
          <div
            className={`vet-kpi-card ${statusFilter === 'Treatment' ? 'active-kpi' : ''}`}
            onClick={() => { setStatusFilter('Treatment'); setCurrentPage(1); }}
            title="Click to filter active treatments"
          >
            <div className="vet-kpi-top">
              <span className="vet-kpi-label">ACTIVE TREATMENT</span>
              <div className="vet-kpi-icon-wrapper vet-kpi-icon-orange">💊</div>
            </div>
            <div>
              <span className="vet-kpi-value">{treatmentCount}</span>
              <span className="vet-kpi-subtext">
                {treatmentCount > 0 ? 'Regimen active' : 'No active treatment'}
              </span>
            </div>
          </div>

          {/* CARD 5: RESOLVED / CLOSED */}
          <div
            className={`vet-kpi-card ${statusFilter === 'Resolved' ? 'active-kpi' : ''}`}
            onClick={() => { setStatusFilter('Resolved'); setCurrentPage(1); }}
            title="Click to filter resolved cases"
          >
            <div className="vet-kpi-top">
              <span className="vet-kpi-label">RESOLVED / CLOSED</span>
              <div className="vet-kpi-icon-wrapper vet-kpi-icon-purple">✅</div>
            </div>
            <div>
              <span className="vet-kpi-value">{resolvedCount}</span>
              <span className="vet-kpi-subtext">
                {resolvedCount > 0 ? 'Completed cases' : 'No resolved cases'}
              </span>
            </div>
          </div>
        </div>

        {/* ADVANCED FILTER TOOLBAR */}
        <div className="vet-filter-panel">
          <div className="vet-filter-grid">
            {/* SEARCH */}
            <div className="vet-search-input-group">
              <span className="vet-search-icon">🔍</span>
              <input
                type="text"
                className="form-input"
                placeholder="Search by Case ID, Farmer, Village, Animal ID..."
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              />
            </div>

            {/* STATUS FILTER */}
            <select
              className="form-input"
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
            >
              <option value="All">All Statuses</option>
              <option value="New">New</option>
              <option value="Under Review">Under Review</option>
              <option value="Treatment">Treatment</option>
              <option value="Sent to Lab">Sent to Lab</option>
              <option value="Resolved">Resolved / Closed</option>
              <option value="Escalated">Escalated</option>
            </select>

            {/* PRIORITY FILTER */}
            <select
              className="form-input"
              value={priorityFilter}
              onChange={(e) => { setPriorityFilter(e.target.value); setCurrentPage(1); }}
            >
              <option value="All">All Priorities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>

            {/* SPECIES FILTER */}
            <select
              className="form-input"
              value={speciesFilter}
              onChange={(e) => { setSpeciesFilter(e.target.value); setCurrentPage(1); }}
            >
              <option value="All">All Species</option>
              <option value="Cattle">Cattle</option>
              <option value="Buffalo">Buffalo</option>
              <option value="Goat">Goat</option>
              <option value="Sheep">Sheep</option>
              <option value="Poultry">Poultry</option>
              <option value="Other">Other</option>
            </select>

            {/* RESET BUTTON */}
            <button
              type="button"
              className="btn-secondary-white-auto"
              style={{ fontWeight: 700, padding: '10px 14px' }}
              onClick={resetFilters}
            >
              Reset Filters
            </button>
          </div>

          {/* ACTIVE FILTER CHIPS */}
          {activeFilterCount > 0 && (
            <div className="vet-filter-chips-row">
              <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase' }}>
                Active Filters:
              </span>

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

              {priorityFilter !== 'All' && (
                <span className="vet-filter-chip">
                  Priority: {priorityFilter}
                  <button type="button" className="vet-filter-chip-remove" onClick={() => setPriorityFilter('All')}>✕</button>
                </span>
              )}

              {speciesFilter !== 'All' && (
                <span className="vet-filter-chip">
                  Species: {speciesFilter}
                  <button type="button" className="vet-filter-chip-remove" onClick={() => setSpeciesFilter('All')}>✕</button>
                </span>
              )}

              <button type="button" className="vet-chip-clear" onClick={resetFilters}>
                Clear All
              </button>
            </div>
          )}
        </div>

        {/* LOADING SKELETON STATE */}
        {loading && (
          <div className="vet-case-table-wrapper" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="vet-skeleton-row" style={{ width: '100%' }}></div>
              <div className="vet-skeleton-row" style={{ width: '100%' }}></div>
              <div className="vet-skeleton-row" style={{ width: '100%' }}></div>
              <div className="vet-skeleton-row" style={{ width: '100%' }}></div>
            </div>
          </div>
        )}

        {/* ERROR STATE */}
        {!loading && error && (
          <div className="vet-case-table-wrapper" style={{ padding: '32px', textAlign: 'center', background: '#FEF2F2', borderColor: '#FECDD3' }}>
            <span style={{ fontSize: '2.5rem', display: 'block', marginBottom: '10px' }}>⚠️</span>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#991B1B', margin: '0 0 6px 0' }}>
              Unable to load clinical cases
            </h3>
            <p style={{ fontSize: '0.86rem', color: '#7F1D1D', margin: '0 0 16px 0' }}>
              {error}
            </p>
            <button type="button" className="btn-primary-green-auto" onClick={loadCasesData}>
              Retry Loading Data
            </button>
          </div>
        )}

        {/* EMPTY STATE */}
        {!loading && !error && filteredCases.length === 0 && (
          <div className="vet-case-table-wrapper" style={{ padding: '48px 24px', textAlign: 'center' }}>
            <span style={{ fontSize: '3rem', display: 'block', marginBottom: '12px' }}>🩺</span>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 900, color: '#0F172A', margin: '0 0 6px 0' }}>
              No veterinary cases found
            </h3>
            <p style={{ fontSize: '0.86rem', color: '#64748B', maxWidth: '460px', margin: '0 auto 20px auto' }}>
              There are currently no clinical cases matching your filter criteria.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
              {activeFilterCount > 0 && (
                <button type="button" className="btn-secondary-white-auto" onClick={resetFilters}>
                  Clear Filters
                </button>
              )}
              <button type="button" className="btn-primary-green-auto" disabled title="Clinical cases originate from Farmer health reports and retain one permanent Case ID.">
                + Log Clinical Case
              </button>
            </div>
          </div>
        )}

        {/* CASES TABLE */}
        {!loading && !error && filteredCases.length > 0 && (
          <div className="vet-case-table-wrapper">
            <div style={{ overflowX: 'auto' }}>
              <table className="vet-case-table">
                <thead>
                  <tr>
                    <th style={{ cursor: 'pointer' }} onClick={() => toggleSort('id')}>
                      CASE ID {sortField === 'id' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
                    </th>
                    <th>SOURCE & LOCATION</th>
                    <th>FARMER & ANIMAL</th>
                    <th>REPORTED SYMPTOMS</th>
                    <th style={{ cursor: 'pointer' }} onClick={() => toggleSort('priority')}>
                      PRIORITY {sortField === 'priority' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
                    </th>
                    <th style={{ cursor: 'pointer' }} onClick={() => toggleSort('status')}>
                      STATUS {sortField === 'status' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
                    </th>
                    <th style={{ cursor: 'pointer' }} onClick={() => toggleSort('assignedDate')}>
                      REPORTED {sortField === 'assignedDate' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
                    </th>
                    <th style={{ textAlign: 'right' }}>ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedCases.map((item) => {
                    const statusClass = 
                      item.status === 'New' ? 'vet-status-new' :
                      item.status === 'Under Review' || item.status === 'Assessment' ? 'vet-status-review' :
                      item.status === 'Treatment' ? 'vet-status-treatment' :
                      item.status === 'Sent to Lab' ? 'vet-status-lab' :
                      item.status === 'Resolved' || item.status === 'Closed' ? 'vet-status-resolved' :
                      item.status === 'Escalated' ? 'vet-status-escalated' : 'vet-status-review';

                    const priorityClass =
                      item.priority === 'Critical' ? 'vet-priority-critical' :
                      item.priority === 'High' ? 'vet-priority-high' :
                      item.priority === 'Medium' ? 'vet-priority-medium' : 'vet-priority-low';

                    return (
                      <tr key={item.id}>
                        <td>
                          <strong style={{ color: '#0F172A', fontWeight: 800 }}>{item.id}</strong>
                        </td>
                        <td>
                          <strong style={{ color: '#0F172A', display: 'block', fontSize: '0.84rem' }}>
                            {item.source || 'Field Report'}
                          </strong>
                          <span style={{ fontSize: '0.76rem', color: '#64748B' }}>📍 {item.village || 'N/A'}</span>
                        </td>
                        <td>
                          <strong style={{ color: '#0F172A', display: 'block', fontSize: '0.84rem' }}>
                            {item.farmerName || (item.farmerId ? `Farmer ${String(item.farmerId).slice(-8)}` : 'Farmer information unavailable')}
                          </strong>
                          <span style={{ fontSize: '0.76rem', color: '#64748B' }}>
                            🏷️ {item.animalId || 'N/A'} ({item.species || 'Cattle'})
                          </span>
                        </td>
                        <td style={{ maxWidth: '240px' }}>
                          <span style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', lineHeight: 1.35 }}>
                            {item.reportedIssue || 'No issue description'}
                          </span>
                        </td>
                        <td>
                          <span className={`vet-priority-badge ${priorityClass}`}>
                            ● {item.priority || 'Medium'}
                          </span>
                        </td>
                        <td>
                          <span className={`vet-status-badge ${statusClass}`}>
                            {item.status || 'Active'}
                          </span>
                        </td>
                        <td>
                          <span style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 600 }}>
                            {item.assignedDate || item.reportedDate || 'Recent'}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <button
                            type="button"
                            className="btn-view-record-primary"
                            style={{ padding: '6px 12px', fontSize: '0.8rem', fontWeight: 700 }}
                            onClick={() => {
                              setSelectedCaseModal(item);
                              setClinicalInput({
                                clinicalAssessment: item.clinicalAssessment || '',
                                suspectedCondition: item.suspectedCondition || '',
                                prescriptionDetails: item.prescriptionDetails || '',
                                doseFrequency: '',
                                sampleRequired: false,
                                sampleType: 'Blood'
                              });
                            }}
                          >
                            Open Case Workspace →
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* PAGINATION BAR */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', background: '#F8FAFC', borderTop: '1px solid #E2E8F0', flexWrap: 'wrap', gap: '12px' }}>
              <span style={{ fontSize: '0.8rem', color: '#64748B', fontWeight: 600 }}>
                Showing {((currentPage - 1) * pageSize) + 1}–{Math.min(currentPage * pageSize, sortedCases.length)} of {sortedCases.length} clinical cases
              </span>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <button
                  type="button"
                  className="btn-secondary-white-auto"
                  style={{ padding: '4px 10px', fontSize: '0.8rem', disabled: currentPage === 1 }}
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

        {/* MODAL 1: LOG NEW CLINICAL CASE */}
        {false && isCreateCaseOpen && (
          <div
            className="modal-backdrop-overlay flex-align"
            style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.65)', backdropFilter: 'blur(3px)', zIndex: 9999, justifyContent: 'center' }}
            onClick={() => setIsCreateCaseOpen(false)}
          >
            <div
              className="modal-content-card"
              style={{ background: '#FFFFFF', borderRadius: '20px', width: '90%', maxWidth: '560px', padding: '28px', boxShadow: '0 25px 50px -12px rgba(15,23,42,0.25)' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex-between" style={{ marginBottom: '20px', borderBottom: '1px solid #F1F5F9', paddingBottom: '12px' }}>
                <div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 900, color: '#0F172A', margin: 0 }}>
                    Log Clinical Case
                  </h3>
                  <span style={{ fontSize: '0.78rem', color: '#64748B' }}>Register a new livestock health case into JeevRaksha</span>
                </div>
                <button type="button" style={{ background: 'none', border: 'none', fontSize: '22px', color: '#64748B', cursor: 'pointer' }} onClick={() => setIsCreateCaseOpen(false)}>✕</button>
              </div>

              <form onSubmit={handleCreateCase}>
                <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
                  <div>
                    <label className="form-label">Farmer Name *</label>
                    <input type="text" className="form-input" required value={form.farmerName} onChange={e => setForm({...form, farmerName: e.target.value})} placeholder="e.g. Ramesh Patil" />
                  </div>
                  <div>
                    <label className="form-label">Village / Location *</label>
                    <input type="text" className="form-input" required value={form.village} onChange={e => setForm({...form, village: e.target.value})} placeholder="e.g. Sinnar" />
                  </div>
                </div>

                <div className="form-grid-3" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px', marginBottom: '14px' }}>
                  <div>
                    <label className="form-label">Animal ID *</label>
                    <input type="text" className="form-input" required value={form.animalId} onChange={e => setForm({...form, animalId: e.target.value})} placeholder="TAG-101" />
                  </div>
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
                    <label className="form-label">Priority</label>
                    <select className="form-input" value={form.priority} onChange={e => setForm({...form, priority: e.target.value})}>
                      <option value="Critical">Critical</option>
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: '20px' }}>
                  <label className="form-label">Reported Symptoms / Clinical Issue *</label>
                  <textarea className="form-input" style={{ height: '80px', padding: '10px' }} required value={form.reportedIssue} onChange={e => setForm({...form, reportedIssue: e.target.value})} placeholder="Record observed clinical symptoms..." />
                </div>

                <div className="flex-align" style={{ justifyContent: 'flex-end', gap: '12px' }}>
                  <button type="button" className="btn-secondary-white-auto" onClick={() => setIsCreateCaseOpen(false)}>Cancel</button>
                  <button type="submit" className="btn-primary-green-auto">Save & Assign Case</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 2: COMPLETE CASE WORKSPACE MODAL */}
        {selectedCaseModal && (() => {
          const statusLower = (selectedCaseModal.status || '').toLowerCase();
          let currentStepIdx = 2; // Default Stage 3 (Veterinary Assessment)
          if (statusLower.includes('new') || statusLower.includes('report') || statusLower.includes('unassigned')) currentStepIdx = 0;
          else if (statusLower.includes('triage') || statusLower.includes('review') || statusLower.includes('submitted')) currentStepIdx = 1;
          else if (statusLower.includes('assessment') || statusLower.includes('assigned')) currentStepIdx = 2;
          else if (statusLower.includes('treatment') || statusLower.includes('ongoing')) currentStepIdx = 3;
          else if (statusLower.includes('lab') || statusLower.includes('sent')) currentStepIdx = 4;
          else if (statusLower.includes('resolve') || statusLower.includes('close') || statusLower.includes('complete')) currentStepIdx = 5;

          const steps = [
            { num: '01', title: 'Reported' },
            { num: '02', title: 'Triage' },
            { num: '03', title: 'Assessment' },
            { num: '04', title: 'Diagnosis & Treatment' },
            { num: '05', title: 'Lab Results' },
            { num: '06', title: 'Resolved' },
          ];

          const caseTimelineList = selectedCaseModal.timeline || [
            { stage: 'Reported', date: selectedCaseModal.assignedDate || 'Recent', details: 'Case reported into JeevRaksha system.' },
            { stage: 'Triage', date: selectedCaseModal.assignedDate || 'Recent', details: `Triage Result: ${selectedCaseModal.triageResult || 'Moderate Risk'}` }
          ];

          return (
            <div
              className="modal-backdrop-overlay"
              style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(15, 23, 42, 0.65)',
                backdropFilter: 'blur(4px)',
                zIndex: 9999,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '16px',
                boxSizing: 'border-box',
              }}
              onClick={() => setSelectedCaseModal(null)}
            >
              <div
                className="modal-content-card"
                style={{
                  background: '#FFFFFF',
                  borderRadius: '20px',
                  width: 'calc(100vw - 32px)',
                  maxWidth: '1240px',
                  height: '92vh',
                  maxHeight: '92vh',
                  display: 'flex',
                  flexDirection: 'column',
                  boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)',
                  border: '1px solid #DDE7E3',
                  overflow: 'hidden',
                  boxSizing: 'border-box',
                }}
                onClick={(e) => e.stopPropagation()}
              >
                {/* 1. STICKY HEADER */}
                <div
                  style={{
                    position: 'sticky',
                    top: 0,
                    background: '#FFFFFF',
                    borderBottom: '1px solid #E2E8F0',
                    padding: '16px 24px',
                    zIndex: 10,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '16px',
                    flexWrap: 'wrap',
                    boxSizing: 'border-box',
                  }}
                >
                  <div>
                    <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#059669', textTransform: 'uppercase', letterSpacing: '0.6px', display: 'block', marginBottom: '2px' }}>
                      🩺 Veterinary Clinical Case Workspace
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      <h3 style={{ fontSize: '1.35rem', fontWeight: 900, color: '#0F172A', margin: 0 }}>
                        {selectedCaseModal.id || selectedCaseModal.caseId}
                      </h3>
                      <span
                        style={{
                          fontSize: '0.74rem',
                          fontWeight: 800,
                          padding: '3px 10px',
                          borderRadius: '999px',
                          background: selectedCaseModal.status === 'Resolved' ? '#DCFCE7' : selectedCaseModal.status === 'Escalated' ? '#FEF2F2' : selectedCaseModal.status === 'Sent to Lab' ? '#FAF5FF' : '#E0F2FE',
                          color: selectedCaseModal.status === 'Resolved' ? '#166534' : selectedCaseModal.status === 'Escalated' ? '#991B1B' : selectedCaseModal.status === 'Sent to Lab' ? '#7E22CE' : '#0369A1',
                          border: '1px solid currentColor',
                        }}
                      >
                        Status: {selectedCaseModal.status || 'Active'}
                      </span>
                      <span
                        style={{
                          fontSize: '0.74rem',
                          fontWeight: 800,
                          padding: '3px 10px',
                          borderRadius: '999px',
                          background: selectedCaseModal.priority === 'Critical' || selectedCaseModal.priority === 'High' ? '#FEF2F2' : '#FFFBEB',
                          color: selectedCaseModal.priority === 'Critical' || selectedCaseModal.priority === 'High' ? '#B91C1C' : '#B45309',
                          border: '1px solid currentColor',
                        }}
                      >
                        {selectedCaseModal.priority || 'Medium'} Priority
                      </span>
                      <span style={{ fontSize: '0.8rem', color: '#64748B' }}>
                        📅 Reported: {selectedCaseModal.assignedDate || selectedCaseModal.reportedDate || 'Recent'}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    style={{
                      background: '#F1F5F9',
                      border: 'none',
                      borderRadius: '50%',
                      width: '36px',
                      height: '36px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '18px',
                      color: '#475569',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      flexShrink: 0,
                    }}
                    onClick={() => setSelectedCaseModal(null)}
                    title="Close Workspace"
                  >
                    ✕
                  </button>
                </div>

                {/* 2. VISUAL WORKFLOW STEPPER (CLEAN, RESPONSIVE, NO HORIZONTAL SCROLL) */}
                <div
                  className="vet-case-stepper-container"
                  style={{
                    background: '#F8FAFC',
                    borderBottom: '1px solid #E2E8F0',
                    padding: '12px 20px',
                    width: '100%',
                    boxSizing: 'border-box',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    className="vet-case-stepper-track"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '4px',
                      width: '100%',
                      boxSizing: 'border-box',
                    }}
                  >
                    {steps.map((step, idx) => {
                      const isCompleted = idx < currentStepIdx;
                      const isActive = idx === currentStepIdx;

                      return (
                        <React.Fragment key={step.num}>
                          <div
                            className={`vet-case-step-item ${isActive ? 'active' : isCompleted ? 'completed' : 'pending'}`}
                            style={{
                              flex: '1 1 0',
                              minWidth: 0,
                              display: 'flex',
                              alignItems: 'center',
                              gap: '5px',
                              opacity: isActive || isCompleted ? 1 : 0.65,
                              boxSizing: 'border-box',
                            }}
                          >
                            <div
                              className={`vet-case-step-circle ${isActive ? 'active' : isCompleted ? 'completed' : 'pending'}`}
                              style={{
                                width: '24px',
                                height: '24px',
                                minWidth: '24px',
                                borderRadius: '50%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '0.68rem',
                                fontWeight: 800,
                                background: isCompleted ? '#059669' : isActive ? '#059669' : '#E2E8F0',
                                color: isCompleted || isActive ? '#FFFFFF' : '#64748B',
                                border: isActive ? '2px solid #A7F3D0' : 'none',
                                boxShadow: isActive ? '0 0 0 2px #059669' : 'none',
                                flexShrink: 0,
                              }}
                            >
                              {isCompleted ? '✓' : step.num}
                            </div>
                            <div
                              className="vet-case-step-label"
                              style={{ display: 'flex', flexDirection: 'column', minWidth: 0, overflow: 'hidden' }}
                            >
                              <span
                                className="vet-case-step-title"
                                style={{
                                  fontSize: '0.72rem',
                                  fontWeight: isActive ? 900 : isCompleted ? 700 : 500,
                                  color: isActive ? '#065F46' : isCompleted ? '#0F172A' : '#64748B',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                }}
                                title={step.title}
                              >
                                {step.title}
                              </span>
                              {isActive && (
                                <span
                                  className="vet-case-step-sub"
                                  style={{
                                    fontSize: '0.6rem',
                                    fontWeight: 800,
                                    color: '#059669',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.3px',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  Current Stage
                                </span>
                              )}
                            </div>
                          </div>

                          {idx < steps.length - 1 && (
                            <div
                              className={`vet-case-step-connector ${idx < currentStepIdx ? 'completed' : ''}`}
                              style={{
                                flex: '1 1 0',
                                height: '2px',
                                background: idx < currentStepIdx ? '#059669' : '#E2E8F0',
                                borderRadius: '2px',
                                margin: '0 2px',
                                minWidth: '4px',
                              }}
                            />
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>

                {/* 3. SCROLLABLE CASE WORKSPACE BODY (VERTICAL SCROLL ONLY) */}
                <div
                  style={{
                    flex: '1 1 auto',
                    minHeight: 0,
                    overflowY: 'auto',
                    overflowX: 'hidden',
                    padding: '24px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '20px',
                    boxSizing: 'border-box',
                  }}
                >
                  {/* TWO-COLUMN CASE OVERVIEW */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                      gap: '20px',
                      boxSizing: 'border-box',
                    }}
                  >
                    {/* CARD 1: FARMER & CASE ORIGIN */}
                    <div
                      style={{
                        background: '#FFFFFF',
                        border: '1px solid #E2E8F0',
                        borderRadius: '16px',
                        padding: '18px',
                        boxShadow: '0 2px 8px rgba(15, 23, 42, 0.02)',
                        boxSizing: 'border-box',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px', paddingBottom: '10px', borderBottom: '1px solid #F1F5F9' }}>
                        <span style={{ fontSize: '1.2rem' }}>👤</span>
                        <h4 style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                          Farmer & Case Information
                        </h4>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.86rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                          <span style={{ color: '#64748B', fontWeight: 600 }}>Farmer Name:</span>
                          <strong style={{ color: '#0F172A' }}>{selectedCaseModal.farmerName || 'Not available'}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                          <span style={{ color: '#64748B', fontWeight: 600 }}>Location / Jurisdiction:</span>
                          <span style={{ color: '#0F172A', fontWeight: 700 }}>
                            📍 Village: <strong>{selectedCaseModal.village || '—'}</strong> • Taluka: <strong>{selectedCaseModal.taluka || selectedCaseModal.district || '—'}</strong>
                          </span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                          <span style={{ color: '#64748B', fontWeight: 600 }}>Report Source:</span>
                          <span style={{ color: '#0F172A', fontWeight: 700 }}>{selectedCaseModal.source || 'Farmer Direct Report'}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                          <span style={{ color: '#64748B', fontWeight: 600 }}>Case ID:</span>
                          <strong style={{ color: '#059669' }}>{selectedCaseModal.id || selectedCaseModal.caseId}</strong>
                        </div>
                        <div style={{ marginTop: '4px', background: '#F8FAFC', padding: '10px 12px', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                          <span style={{ fontSize: '0.76rem', color: '#64748B', fontWeight: 700, display: 'block', marginBottom: '2px' }}>Reported Symptoms / Clinical Issue:</span>
                          <p style={{ margin: 0, fontSize: '0.85rem', color: '#1E293B', fontWeight: 600, lineHeight: 1.4 }}>
                            {selectedCaseModal.reportedIssue || 'Not available'}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* CARD 2: ANIMAL & TRIAGE DETAILS */}
                    <div
                      style={{
                        background: '#FFFFFF',
                        border: '1px solid #E2E8F0',
                        borderRadius: '16px',
                        padding: '18px',
                        boxShadow: '0 2px 8px rgba(15, 23, 42, 0.02)',
                        boxSizing: 'border-box',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px', paddingBottom: '10px', borderBottom: '1px solid #F1F5F9' }}>
                        <span style={{ fontSize: '1.2rem' }}>🐄</span>
                        <h4 style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                          Animal & Triage Status
                        </h4>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.86rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                          <span style={{ color: '#64748B', fontWeight: 600 }}>Animal / Tag ID:</span>
                          <strong style={{ color: '#0F172A' }}>🏷️ {selectedCaseModal.animalId || 'Not available'}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                          <span style={{ color: '#64748B', fontWeight: 600 }}>Species:</span>
                          <span style={{ color: '#0F172A', fontWeight: 700 }}>{selectedCaseModal.species || 'Livestock'}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                          <span style={{ color: '#64748B', fontWeight: 600 }}>Breed / Age:</span>
                          <span style={{ color: '#475569' }}>{selectedCaseModal.breed || 'Crossbred'} • {selectedCaseModal.age || 'Adult'}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                          <span style={{ color: '#64748B', fontWeight: 600 }}>Priority Severity:</span>
                          <span style={{ fontWeight: 800, color: selectedCaseModal.priority === 'Critical' ? '#DC2626' : '#D97706' }}>
                            {selectedCaseModal.priority || 'Medium'}
                          </span>
                        </div>
                        <div style={{ marginTop: '4px', background: '#F8FAFC', padding: '10px 12px', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                          <span style={{ fontSize: '0.76rem', color: '#64748B', fontWeight: 700, display: 'block', marginBottom: '2px' }}>Initial Triage Result:</span>
                          <p style={{ margin: 0, fontSize: '0.85rem', color: '#0F172A', fontWeight: 700 }}>
                            ⚡ {selectedCaseModal.triageResult || 'Assessed Risk Signal'}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 4. MAIN MEDICAL ASSESSMENT & CLINICAL PLAN */}
                  <div
                    style={{
                      background: '#ECFDF5',
                      border: '1px solid #A7F3D0',
                      borderRadius: '18px',
                      padding: '20px',
                      boxShadow: '0 4px 14px rgba(5, 150, 105, 0.05)',
                      boxSizing: 'border-box',
                    }}
                  >
                    <div style={{ marginBottom: '16px' }}>
                      <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#065F46', margin: '0 0 4px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span>📋</span> Professional Veterinary Assessment & Clinical Plan
                      </h4>
                      <p style={{ fontSize: '0.82rem', color: '#047857', margin: 0 }}>
                        Formulate examination notes, clinical observations, confirmed diagnoses, and treatment regimens.
                      </p>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      <div>
                        <label style={{ fontSize: '0.84rem', fontWeight: 700, color: '#065F46', display: 'block', marginBottom: '6px' }}>
                          Clinical Observations & Examination Notes *
                        </label>
                        <textarea
                          style={{
                            width: '100%',
                            height: '85px',
                            borderRadius: '12px',
                            border: '1px solid #6EE7B7',
                            padding: '12px',
                            fontSize: '0.88rem',
                            background: '#FFFFFF',
                            color: '#0F172A',
                            boxSizing: 'border-box',
                          }}
                          value={clinicalInput.clinicalAssessment}
                          onChange={(e) => setClinicalInput({ ...clinicalInput, clinicalAssessment: e.target.value })}
                          placeholder="Record temperature, pulse rate, rumen motility, mucosal color, appetite, and differential clinical observations..."
                        />
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px', boxSizing: 'border-box' }}>
                        <div>
                          <label style={{ fontSize: '0.84rem', fontWeight: 700, color: '#065F46', display: 'block', marginBottom: '6px' }}>
                            Suspected / Confirmed Diagnosis
                          </label>
                          <input
                            type="text"
                            style={{
                              width: '100%',
                              borderRadius: '10px',
                              border: '1px solid #6EE7B7',
                              padding: '10px 14px',
                              fontSize: '0.88rem',
                              background: '#FFFFFF',
                              color: '#0F172A',
                              boxSizing: 'border-box',
                            }}
                            value={clinicalInput.suspectedCondition}
                            onChange={(e) => setClinicalInput({ ...clinicalInput, suspectedCondition: e.target.value })}
                            placeholder="e.g. Acute Bovine Mastitis / Bronchopneumonia"
                          />
                        </div>

                        <div>
                          <label style={{ fontSize: '0.84rem', fontWeight: 700, color: '#065F46', display: 'block', marginBottom: '6px' }}>
                            Prescription & Treatment Plan
                          </label>
                          <input
                            type="text"
                            style={{
                              width: '100%',
                              borderRadius: '10px',
                              border: '1px solid #6EE7B7',
                              padding: '10px 14px',
                              fontSize: '0.88rem',
                              background: '#FFFFFF',
                              color: '#0F172A',
                              boxSizing: 'border-box',
                            }}
                            value={clinicalInput.prescriptionDetails}
                            onChange={(e) => setClinicalInput({ ...clinicalInput, prescriptionDetails: e.target.value })}
                            placeholder="e.g. Inj. Ceftiofur 1g IM OD x 5 days + IV Fluids"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 5. SUMMARY CARDS & CASE ACTIVITY PANEL */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                      gap: '16px',
                      boxSizing: 'border-box',
                    }}
                  >
                    {/* CARD A: DIAGNOSTICS & LAB REFERRAL */}
                    <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '14px', padding: '16px', boxSizing: 'border-box' }}>
                      <h5 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0F172A', margin: '0 0 10px 0', borderBottom: '1px solid #E2E8F0', paddingBottom: '6px' }}>
                        🧪 Laboratory & Diagnostics
                      </h5>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.82rem' }}>
                        <div>
                          <span style={{ color: '#64748B', display: 'block', fontWeight: 600 }}>Sample Referral Required?:</span>
                          <strong style={{ color: selectedCaseModal.sampleType ? '#7E22CE' : '#475569' }}>
                            {selectedCaseModal.sampleType ? `Yes (${selectedCaseModal.sampleType})` : 'Not requested'}
                          </strong>
                        </div>
                        <div>
                          <span style={{ color: '#64748B', display: 'block', fontWeight: 600 }}>Assigned Diagnostic Lab:</span>
                          <strong style={{ color: selectedCaseModal.laboratoryName ? '#7E22CE' : '#64748B' }}>
                            {selectedCaseModal.laboratoryName || selectedCaseModal.destinationLab || 'No lab assigned'}
                          </strong>
                        </div>
                        <div>
                          <span style={{ color: '#64748B', display: 'block', fontWeight: 600 }}>Lab Referral Status:</span>
                          <span style={{ color: selectedCaseModal.status === 'Sent to Lab' ? '#7E22CE' : '#64748B', fontWeight: 700 }}>
                            {selectedCaseModal.labStatus || (selectedCaseModal.status === 'Sent to Lab' ? 'Sample Transmitted to Lab' : 'No active lab referral')}
                          </span>
                        </div>
                        <div>
                          <span style={{ color: '#64748B', display: 'block', fontWeight: 600 }}>Lab Diagnostic Result:</span>
                          <span style={{ color: selectedCaseModal.labResult ? '#166534' : '#64748B', fontWeight: 600 }}>
                            {selectedCaseModal.labResult || 'Pending Laboratory Analysis'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* CARD B: FOLLOW-UP & RECOVERY */}
                    <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '14px', padding: '16px', boxSizing: 'border-box' }}>
                      <h5 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0F172A', margin: '0 0 10px 0', borderBottom: '1px solid #E2E8F0', paddingBottom: '6px' }}>
                        📅 Follow-up & Case Status
                      </h5>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.82rem' }}>
                        <div>
                          <span style={{ color: '#64748B', display: 'block', fontWeight: 600 }}>Assigned Para-vet:</span>
                          <strong style={{ color: selectedCaseModal.assignedParavet ? '#0284C7' : '#64748B' }}>
                            {selectedCaseModal.assignedParavet ? `🧑‍⚕️ ${selectedCaseModal.assignedParavet}` : 'Not assigned'}
                          </strong>
                        </div>
                        <div>
                          <span style={{ color: '#64748B', display: 'block', fontWeight: 600 }}>Next Follow-up Date:</span>
                          <strong style={{ color: '#0F172A' }}>
                            {selectedCaseModal.nextFollowup || 'Not scheduled'}
                          </strong>
                        </div>
                        <div>
                          <span style={{ color: '#64748B', display: 'block', fontWeight: 600 }}>Case Resolution State:</span>
                          <span style={{ color: selectedCaseModal.status === 'Resolved' ? '#166534' : '#D97706', fontWeight: 800 }}>
                            {selectedCaseModal.status || 'Active Clinical Review'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* CARD C: CASE ACTIVITY HISTORY PANEL */}
                    <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '14px', padding: '16px', boxSizing: 'border-box' }}>
                      <h5 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0F172A', margin: '0 0 10px 0', borderBottom: '1px solid #E2E8F0', paddingBottom: '6px' }}>
                        📜 Case Activity History
                      </h5>
                      {caseTimelineList.length === 0 ? (
                        <p style={{ fontSize: '0.82rem', color: '#64748B', margin: 0 }}>No case activity recorded yet.</p>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.8rem', maxHeight: '130px', overflowY: 'auto' }}>
                          {caseTimelineList.map((t, tidx) => (
                            <div key={tidx} style={{ display: 'flex', flexDirection: 'column', borderLeft: '2px solid #059669', paddingLeft: '8px' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <strong style={{ color: '#0F172A' }}>{t.stage}</strong>
                                <span style={{ fontSize: '0.72rem', color: '#64748B' }}>{t.date}</span>
                              </div>
                              <span style={{ color: '#475569', fontSize: '0.76rem' }}>{t.details}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* CONNECTED WORKFLOW NAVIGATION BUTTONS */}
                  <div style={{ background: '#F1F5F9', border: '1px solid #E2E8F0', borderRadius: '14px', padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', boxSizing: 'border-box' }}>
                    <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#334155' }}>
                      🔗 Connected Clinical Modules:
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn-secondary-white-auto"
                        style={{ padding: '6px 12px', fontSize: '0.78rem', fontWeight: 700 }}
                        onClick={() => navigate('/veterinarian/animal-herd-health', { state: { search: selectedCaseModal.animalId } })}
                      >
                        🐄 View Animal History
                      </button>
                      <button
                        type="button"
                        className="btn-secondary-white-auto"
                        style={{ padding: '6px 12px', fontSize: '0.78rem', fontWeight: 700 }}
                        onClick={() => navigate('/veterinarian/diagnosis-treatment', { state: { search: selectedCaseModal.id || selectedCaseModal.caseId } })}
                      >
                        💊 Diagnosis & Prescription
                      </button>
                      <button
                        type="button"
                        className="btn-secondary-white-auto"
                        style={{ padding: '6px 12px', fontSize: '0.78rem', fontWeight: 700 }}
                        onClick={() => navigate('/veterinarian/laboratory-samples', { state: { search: selectedCaseModal.id || selectedCaseModal.caseId } })}
                      >
                        🧪 Lab Diagnostics
                      </button>
                      <button
                        type="button"
                        className="btn-secondary-white-auto"
                        style={{ padding: '6px 12px', fontSize: '0.78rem', fontWeight: 700 }}
                        onClick={() => navigate('/veterinarian/follow-ups', { state: { search: selectedCaseModal.id || selectedCaseModal.caseId } })}
                      >
                        📅 Scheduled Follow-ups
                      </button>
                      <button
                        type="button"
                        className="btn-secondary-white-auto"
                        style={{ padding: '6px 12px', fontSize: '0.78rem', fontWeight: 700 }}
                        onClick={() => navigate('/veterinarian/mortality', { state: { search: selectedCaseModal.id || selectedCaseModal.caseId } })}
                      >
                        ⚠️ Mortality Report
                      </button>
                    </div>
                  </div>
                </div>

                {/* 6. STICKY BOTTOM ACTION BAR (ALWAYS ACCESSIBLE) */}
                <div
                  style={{
                    position: 'sticky',
                    bottom: 0,
                    background: '#FFFFFF',
                    borderTop: '1px solid #E2E8F0',
                    padding: '14px 24px',
                    zIndex: 10,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    flexWrap: 'wrap',
                    boxSizing: 'border-box',
                  }}
                >
                  <button
                    type="button"
                    className="btn-secondary-white-auto"
                    style={{ color: '#DC2626', borderColor: '#FCA5A5', background: '#FEF2F2', fontWeight: 700 }}
                    onClick={() => handleSaveClinicalAction(selectedCaseModal.id || selectedCaseModal.caseId, 'Escalated')}
                  >
                    🚨 Escalate to Outbreak Unit
                  </button>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn-secondary-white-auto"
                      style={{ color: '#0284C7', borderColor: '#BAE6FD', background: '#F0F9FF', fontWeight: 700 }}
                      onClick={() => handleOpenAssignModal(selectedCaseModal)}
                    >
                      🧑‍⚕️ Assign to Para-vet
                    </button>
                    <button
                      type="button"
                      className="btn-secondary-white-auto"
                      style={{ color: '#7E22CE', borderColor: '#E9D5FF', background: '#FAF5FF', fontWeight: 700 }}
                      onClick={() => handleOpenReferLabModal(selectedCaseModal)}
                    >
                      🧪 Refer to Laboratory
                    </button>
                    <button
                      type="button"
                      className="btn-secondary-white-auto"
                      style={{ fontWeight: 700 }}
                      onClick={() => handleSaveClinicalAction(selectedCaseModal.id || selectedCaseModal.caseId, 'Treatment')}
                    >
                      💾 Save & Start Treatment
                    </button>
                    <button
                      type="button"
                      className="btn-primary-green-auto"
                      style={{ fontWeight: 800 }}
                      onClick={() => handleSaveClinicalAction(selectedCaseModal.id || selectedCaseModal.caseId, 'Resolved')}
                    >
                      ✅ Mark Case Resolved
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* MODAL 3: ASSIGN TO PARA-VETERINARY WORKER (WITH STRICT TALUKA HIERARCHY) */}
        {isAssignParavetOpen && selectedCaseModal && (
          <div
            className="modal-backdrop-overlay"
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(15, 23, 42, 0.65)',
              backdropFilter: 'blur(4px)',
              zIndex: 10000,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px',
            }}
            onClick={() => setIsAssignParavetOpen(false)}
          >
            <div
              className="modal-content-card"
              style={{
                background: '#FFFFFF',
                borderRadius: '18px',
                maxWidth: '560px',
                width: '100%',
                padding: '24px',
                boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
                border: '1px solid #BAE6FD',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#0369A1' }}>
                    🧑‍⚕️ Assign Case to Para-Veterinary Worker
                  </h3>
                  <p style={{ margin: '4px 0 0 0', fontSize: '0.82rem', color: '#64748B' }}>
                    Dispatch field actions, vitals assessment, and treatment follow-up.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAssignParavetOpen(false)}
                  style={{ background: 'none', border: 'none', fontSize: '1.2rem', cursor: 'pointer', color: '#64748B' }}
                >
                  ✕
                </button>
              </div>

              {/* LOCATION & HIERARCHY NOTICE */}
              <div style={{ background: '#F0F9FF', border: '1px solid #BAE6FD', borderRadius: '12px', padding: '12px 14px', marginBottom: '14px', fontSize: '0.83rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontWeight: 700, color: '#0369A1' }}>
                  <span>📍 Case Location: {selectedCaseModal.village || 'Local Village'}</span>
                  <span>🏛️ Taluka: {selectedCaseModal.taluka || selectedCaseModal.district || 'Current Taluka'}</span>
                </div>

                {paravetOptionsLoading ? (
                  <p style={{ margin: 0, color: '#0284C7', fontWeight: 600 }}>🔄 Finding eligible Para-veterinary workers in this taluka...</p>
                ) : paravetHierarchyInfo?.hierarchyLevel === 'SAME_VILLAGE' ? (
                  <p style={{ margin: 0, color: '#166534', fontWeight: 700, background: '#DCFCE7', padding: '6px 10px', borderRadius: '8px', border: '1px solid #86EFAC' }}>
                    📍 Primary Match: Found {paravetOptions.length} Para-veterinary Worker(s) in the <strong>SAME Village & SAME Taluka</strong>.
                  </p>
                ) : paravetHierarchyInfo?.hierarchyLevel === 'NEARBY_VILLAGE' ? (
                  <p style={{ margin: 0, color: '#B45309', fontWeight: 700, background: '#FEF3C7', padding: '6px 10px', borderRadius: '8px', border: '1px solid #FCD34D' }}>
                    ℹ️ Same-Taluka Fallback: No workers in village '{selectedCaseModal.village}'. Showing {paravetOptions.length} worker(s) from <strong>nearby villages within the SAME Taluka</strong>.
                  </p>
                ) : paravetOptions.length === 0 ? (
                  <p style={{ margin: 0, color: '#991B1B', fontWeight: 700, background: '#FEE2E2', padding: '6px 10px', borderRadius: '8px', border: '1px solid #FCA5A5' }}>
                    ⚠️ No Eligible Workers: No active Para-veterinary workers found in this taluka. Cross-taluka assignment is prohibited.
                  </p>
                ) : null}
              </div>

              {paravetError && (
                <div style={{ background: '#FEF2F2', border: '1px solid #FECDD3', color: '#991B1B', padding: '10px 12px', borderRadius: '10px', fontSize: '0.82rem', marginBottom: '12px', fontWeight: 700 }}>
                  ❌ {paravetError}
                </div>
              )}

              <form onSubmit={handleAssignToParavet} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div className="form-group">
                  <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 700 }}>
                    Select Para-Veterinary Worker (Same Taluka Hierarchy) *
                  </label>
                  {paravetOptions.length > 0 ? (
                    <select
                      className="form-input"
                      required
                      value={paravetAssignForm.paravetId}
                      onChange={(e) => {
                        const selectedId = e.target.value;
                        const match = paravetOptions.find(p => String(p.id) === String(selectedId));
                        setParavetAssignForm({
                          ...paravetAssignForm,
                          paravetId: selectedId,
                          paravetName: match?.fullName || '',
                        });
                      }}
                    >
                      <option value="">-- Choose authorized Para-veterinary Worker --</option>
                      {paravetOptions.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.fullName} — {p.village ? `Village: ${p.village}` : 'Assigned Area'} ({p.matchType}{p.distanceKm !== null ? ` • ${p.distanceKm} km` : ''})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      className="form-input"
                      placeholder="No para-vets available in this taluka"
                      disabled
                      value=""
                    />
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 700 }}>
                    Task Type *
                  </label>
                  <select
                    className="form-input"
                    value={paravetAssignForm.taskType}
                    onChange={(e) => setParavetAssignForm({ ...paravetAssignForm, taskType: e.target.value })}
                  >
                    <option value="Sample Collection & Vitals">Sample Collection & Vitals</option>
                    <option value="Medication Administration / Injections">Medication Administration / Injections</option>
                    <option value="Wound Dressing & Bandaging">Wound Dressing & Bandaging</option>
                    <option value="Follow-up Health Check">Follow-up Health Check</option>
                    <option value="Preventive Vaccination">Preventive Vaccination</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 700 }}>
                    Priority
                  </label>
                  <select
                    className="form-input"
                    value={paravetAssignForm.priority}
                    onChange={(e) => setParavetAssignForm({ ...paravetAssignForm, priority: e.target.value })}
                  >
                    <option value="Urgent">Urgent (Immediate Field Response)</option>
                    <option value="High">High (Within 24 hours)</option>
                    <option value="Normal">Normal (Routine Schedule)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 700 }}>
                    Specific Field Instructions & Clinical Protocol
                  </label>
                  <textarea
                    className="form-input"
                    style={{ height: '70px', padding: '10px' }}
                    placeholder="Specify injection dosage, sample collection tube, vitals measurement, or observations to report..."
                    value={paravetAssignForm.instructions}
                    onChange={(e) => setParavetAssignForm({ ...paravetAssignForm, instructions: e.target.value })}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                  <button
                    type="button"
                    className="btn-secondary-white-auto"
                    onClick={() => setIsAssignParavetOpen(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-primary-green-auto"
                    disabled={paravetOptions.length === 0 || paravetOptionsLoading}
                    style={{ background: '#0284C7', borderColor: '#0284C7', opacity: paravetOptions.length === 0 ? 0.6 : 1 }}
                  >
                    🚀 Dispatch Assignment
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 4: REFER SAMPLE TO LABORATORY (WITH STRICT TALUKA HIERARCHY) */}
        {isReferLabOpen && selectedCaseModal && (
          <div
            className="modal-backdrop-overlay"
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(15, 23, 42, 0.65)',
              backdropFilter: 'blur(4px)',
              zIndex: 10000,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px',
            }}
            onClick={() => setIsReferLabOpen(false)}
          >
            <div
              className="modal-content-card"
              style={{
                background: '#FFFFFF',
                borderRadius: '18px',
                maxWidth: '560px',
                width: '100%',
                padding: '24px',
                boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
                border: '1px solid #E9D5FF',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#7E22CE' }}>
                    🧪 Refer Sample to Diagnostic Laboratory
                  </h3>
                  <p style={{ margin: '4px 0 0 0', fontSize: '0.82rem', color: '#64748B' }}>
                    Transmit clinical specimens for pathogen screening, culture, or histopathology.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsReferLabOpen(false)}
                  style={{ background: 'none', border: 'none', fontSize: '1.2rem', cursor: 'pointer', color: '#64748B' }}
                >
                  ✕
                </button>
              </div>

              {/* LOCATION & HIERARCHY NOTICE */}
              <div style={{ background: '#FAF5FF', border: '1px solid #E9D5FF', borderRadius: '12px', padding: '12px 14px', marginBottom: '14px', fontSize: '0.83rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontWeight: 700, color: '#7E22CE' }}>
                  <span>📍 Case Location: {selectedCaseModal.village || 'Local Village'}</span>
                  <span>🏛️ Taluka: {selectedCaseModal.taluka || selectedCaseModal.district || 'Current Taluka'}</span>
                </div>

                {labOptionsLoading ? (
                  <p style={{ margin: 0, color: '#7E22CE', fontWeight: 600 }}>🔄 Finding eligible Diagnostic Laboratories in this taluka...</p>
                ) : labHierarchyInfo?.hierarchyLevel === 'SAME_VILLAGE' ? (
                  <p style={{ margin: 0, color: '#166534', fontWeight: 700, background: '#DCFCE7', padding: '6px 10px', borderRadius: '8px', border: '1px solid #86EFAC' }}>
                    📍 Primary Match: Found {labOptions.length} Diagnostic Laboratory in the <strong>SAME Village & SAME Taluka</strong>.
                  </p>
                ) : labHierarchyInfo?.hierarchyLevel === 'NEARBY_VILLAGE' ? (
                  <p style={{ margin: 0, color: '#B45309', fontWeight: 700, background: '#FEF3C7', padding: '6px 10px', borderRadius: '8px', border: '1px solid #FCD34D' }}>
                    ℹ️ Same-Taluka Fallback: No laboratory in village '{selectedCaseModal.village}'. Showing {labOptions.length} lab(s) from <strong>nearby villages within the SAME Taluka</strong>.
                  </p>
                ) : labOptions.length === 0 ? (
                  <p style={{ margin: 0, color: '#991B1B', fontWeight: 700, background: '#FEE2E2', padding: '6px 10px', borderRadius: '8px', border: '1px solid #FCA5A5' }}>
                    ⚠️ No Eligible Laboratories: No Diagnostic Laboratories registered in this taluka. Cross-taluka referral is prohibited.
                  </p>
                ) : null}
              </div>

              {labError && (
                <div style={{ background: '#FEF2F2', border: '1px solid #FECDD3', color: '#991B1B', padding: '10px 12px', borderRadius: '10px', fontSize: '0.82rem', marginBottom: '12px', fontWeight: 700 }}>
                  ❌ {labError}
                </div>
              )}

              <form onSubmit={handleReferToLab} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div className="form-group">
                  <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 700 }}>
                    Select Certified Diagnostic Laboratory (Same Taluka Hierarchy) *
                  </label>
                  {labOptions.length > 0 ? (
                    <select
                      className="form-input"
                      required
                      value={labReferForm.laboratoryId}
                      onChange={(e) => {
                        const selectedId = e.target.value;
                        const match = labOptions.find(l => String(l.id) === String(selectedId));
                        setLabReferForm({
                          ...labReferForm,
                          laboratoryId: selectedId,
                          labName: match?.labName || match?.fullName || '',
                        });
                      }}
                    >
                      <option value="">-- Choose certified Diagnostic Laboratory --</option>
                      {labOptions.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.labName} — {l.village ? `Village: ${l.village}` : 'Assigned Area'} ({l.matchType}{l.distanceKm !== null ? ` • ${l.distanceKm} km` : ''})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      className="form-input"
                      placeholder="No diagnostic laboratories available in this taluka"
                      disabled
                      value=""
                    />
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 700 }}>
                      Sample Type *
                    </label>
                    <select
                      className="form-input"
                      value={labReferForm.sampleType}
                      onChange={(e) => setLabReferForm({ ...labReferForm, sampleType: e.target.value })}
                    >
                      <option value="Blood">Blood (Whole/EDTA)</option>
                      <option value="Serum">Serum / Clotted Blood</option>
                      <option value="Milk">Milk (Quarter Sample)</option>
                      <option value="Nasal Swab">Nasal / Mucosal Swab</option>
                      <option value="Tissue Biopsy">Tissue Biopsy / Scraping</option>
                      <option value="Fecal">Fecal Specimen</option>
                      <option value="Urine">Urine</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 700 }}>
                      Priority
                    </label>
                    <select
                      className="form-input"
                      value={labReferForm.priority}
                      onChange={(e) => setLabReferForm({ ...labReferForm, priority: e.target.value })}
                    >
                      <option value="Urgent">Urgent (Immediate Processing)</option>
                      <option value="High">High (Within 24 hours)</option>
                      <option value="Normal">Normal (Standard Routine)</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 700 }}>
                    Diagnostic Test Requested *
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    placeholder="e.g. PCR Pathogen Screening / Culture & Antimicrobial Sensitivity"
                    value={labReferForm.testRequested}
                    onChange={(e) => setLabReferForm({ ...labReferForm, testRequested: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" style={{ fontSize: '0.84rem', fontWeight: 700 }}>
                    Clinical Indications & Specimen Notes
                  </label>
                  <textarea
                    className="form-input"
                    style={{ height: '65px', padding: '10px' }}
                    placeholder="Specify suspected organism, preservative used, or transport conditions..."
                    value={labReferForm.notes}
                    onChange={(e) => setLabReferForm({ ...labReferForm, notes: e.target.value })}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                  <button
                    type="button"
                    className="btn-secondary-white-auto"
                    onClick={() => setIsReferLabOpen(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-primary-green-auto"
                    disabled={labOptions.length === 0 || labOptionsLoading}
                    style={{ background: '#7E22CE', borderColor: '#7E22CE', opacity: labOptions.length === 0 ? 0.6 : 1 }}
                  >
                    🧪 Transmit Sample to Lab
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default VetHealthCases;
