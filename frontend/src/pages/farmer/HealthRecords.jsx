import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import FarmerSidebar from '../../components/farmer/FarmerSidebar';
import HealthSummaryCards from '../../components/farmer/health-records/HealthSummaryCards';
import HealthSearchBar from '../../components/farmer/health-records/HealthSearchBar';
import HealthFilterPanel from '../../components/farmer/health-records/HealthFilterPanel';
import HealthRecordsTable from '../../components/farmer/health-records/HealthRecordsTable';
import HealthRecordDetailModal from '../../components/farmer/health-records/HealthRecordDetailModal';
import ExportDownloadSection from '../../components/farmer/health-records/ExportDownloadSection';
import { useAuth } from '../../context/AuthContext';
import { farmerDataService } from '../../services/farmerDataService';

const isDeceased = (animal) => {
  const status = String(animal?.status || '').trim().toLowerCase();
  const healthStatus = String(animal?.healthStatus || '').trim().toLowerCase();
  return ['deceased', 'dead'].includes(status) || ['deceased', 'dead'].includes(healthStatus);
};

const getAnimalKeys = (animal) => [
  animal?._recordId,
  animal?.id,
  animal?.animalId,
  animal?.tagNumber,
  animal?.billaNumber,
  animal?.tagId,
].filter(Boolean).map(String);

const getRecordKeys = (record) => [
  record?._recordId,
  record?.animalId,
  record?.tagNumber,
  record?.animalTag,
  record?.billaNumber,
].filter(Boolean).map(String);

const normalizeMortalityRecord = (report) => ({
  ...report,
  id: report?.reportId || report?.id || report?._recordId,
  reportId: report?.reportId || report?.id,
  caseId: report?.reportId || report?.caseId,
  date: report?.dateOfDeath || report?.createdAt?.slice?.(0, 10) || '',
  time: report?.isTimeUnknown ? 'Time unknown' : (report?.timeOfDeath || 'Unknown'),
  animalId: report?.selectedAnimalId || report?.selectedAnimalIds?.[0] || report?.batchId || 'Group',
  animalName: report?.animalName || '',
  animalTag: report?.selectedAnimalTag || report?.animalTag || report?.tagNumber || report?.billaNumber || '',
  tagNumber: report?.selectedAnimalTag || report?.animalTag || report?.tagNumber || report?.billaNumber || '',
  category: report?.species || report?.groupCategory || 'Livestock',
  species: report?.species || report?.groupCategory || 'Livestock',
  recordType: 'Mortality',
  details: report?.additionalNotes || `Mortality reported: ${report?.numberOfDeaths || 1} death(s).`,
  issue: 'Mortality',
  diagnosis: report?.probableCause || 'Cause under investigation',
  recordedBy: report?.farmerName ? 'Farmer' : (report?.recordedBy || 'Farmer'),
  status: report?.status || 'Submitted',
  symptoms: Array.isArray(report?.symptoms) ? report.symptoms : [],
  evidence: Array.isArray(report?.evidenceFiles) ? report.evidenceFiles : [],
  createdAt: report?.submittedAt || report?.createdAt,
});

const HealthRecords = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const userId = user?.id;

  const [activeTab, setActiveTab] = useState('health');
  const [healthRecords, setHealthRecords] = useState([]);
  const [mortalityRecords, setMortalityRecords] = useState([]);
  const [livestock, setLivestock] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [selectedRecordDetail, setSelectedRecordDetail] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLivestock, setSelectedLivestock] = useState('All');
  const [selectedRecordType, setSelectedRecordType] = useState('All');
  const [selectedDateRange, setSelectedDateRange] = useState('All');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!userId) {
        setHealthRecords([]);
        setMortalityRecords([]);
        setLivestock([]);
        return;
      }
      try {
        const [freshLivestock, freshHealth, freshMortality] = await Promise.all([
          farmerDataService.refreshLivestock(userId),
          farmerDataService.refreshHealthRecords(userId),
          farmerDataService.refreshMortalityReports(userId),
        ]);
        if (cancelled) return;
        setLivestock(Array.isArray(freshLivestock) ? freshLivestock : []);
        setHealthRecords(Array.isArray(freshHealth) ? freshHealth : []);
        setMortalityRecords((freshMortality || []).map(normalizeMortalityRecord));
      } catch (error) {
        console.error('[Farmer HealthRecords] Failed to load:', error);
        if (!cancelled) {
          setLivestock(farmerDataService.getLivestock(userId) || []);
          setHealthRecords(farmerDataService.getHealthRecords(userId) || []);
          setMortalityRecords((farmerDataService.getMortalityReports(userId) || []).map(normalizeMortalityRecord));
        }
      }
    };
    load();
    return () => { cancelled = true; };
  }, [userId]);

  useEffect(() => {
    const handler = (event) => {
      if (!userId || event?.detail?.userId !== userId) return;
      if (['livestock', 'health_records', 'mortality_reports', 'all'].includes(event?.detail?.collection)) {
        setLivestock(farmerDataService.getLivestock(userId) || []);
        setHealthRecords(farmerDataService.getHealthRecords(userId) || []);
        setMortalityRecords((farmerDataService.getMortalityReports(userId) || []).map(normalizeMortalityRecord));
      }
    };
    window.addEventListener('jeevraksha:data-sync', handler);
    return () => window.removeEventListener('jeevraksha:data-sync', handler);
  }, [userId]);

  const activeAnimals = useMemo(
    () => livestock.filter((animal) => !isDeceased(animal)),
    [livestock]
  );

  const activeAnimalKeySet = useMemo(() => {
    const set = new Set();
    activeAnimals.forEach((animal) => getAnimalKeys(animal).forEach((key) => set.add(key)));
    return set;
  }, [activeAnimals]);

  const visibleHealthRecords = useMemo(() => {
    return healthRecords.filter((record) => {
      const type = String(record?.recordType || '').toLowerCase();
      const issue = String(record?.issue || '').toLowerCase();
      if (type === 'mortality' || issue === 'mortality') return false;
      const keys = getRecordKeys(record);
      // Keep group records; for animal-specific records show only currently living animals.
      if (keys.length && !keys.some((key) => activeAnimalKeySet.has(key))) return false;
      return true;
    });
  }, [healthRecords, activeAnimalKeySet]);

  const sourceRecords = activeTab === 'health' ? visibleHealthRecords : mortalityRecords;

  const filteredRecords = useMemo(() => sourceRecords.filter((item) => {
    if (selectedLivestock !== 'All' && item.category !== selectedLivestock) return false;
    if (selectedRecordType !== 'All' && item.recordType !== selectedRecordType) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const haystack = [item.animalId, item.animalTag, item.tagNumber, item.animalName, item.details, item.issue, item.diagnosis]
        .filter(Boolean).join(' ').toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  }), [sourceRecords, selectedLivestock, selectedRecordType, searchTerm]);

  useEffect(() => {
    const visible = new Set(filteredRecords.map((record) => String(record.id)));
    setSelectedIds((current) => current.filter((id) => visible.has(String(id))));
  }, [filteredRecords]);

  const handleClearFilters = () => {
    setSearchTerm('');
    setSelectedLivestock('All');
    setSelectedRecordType('All');
    setSelectedDateRange('All');
    setSelectedIds([]);
  };

  const handleViewAnimalProfile = (record) => {
    const animalId = record?._recordId || record?.animalId;
    if (!animalId) return;
    navigate(`/farmer/livestock/${encodeURIComponent(animalId)}`);
  };

  const allSelected = filteredRecords.length > 0 && filteredRecords.every((record) => selectedIds.includes(String(record.id)));

  const toggleAll = () => {
    if (allSelected) setSelectedIds([]);
    else setSelectedIds(filteredRecords.map((record) => String(record.id)));
  };

  const toggleOne = (record) => {
    const id = String(record.id);
    setSelectedIds((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  };

  return (
    <div className="farmer-dashboard-layout" style={{ background: '#F5FAF7', minHeight: '100vh' }}>
      <FarmerSidebar />
      <main className="farmer-main-content" style={{ padding: 0 }}>
        <div className="health-records-page-wrapper">
          <header className="health-header-card" style={{ marginBottom: '24px' }}>
            <h1 className="health-header-title">🩺 Health & Mortality Records</h1>
            <p className="health-header-subtitle">Complete health history of your livestock</p>
            <p className="health-header-desc">Active health records stay separate from mortality history so deceased livestock does not appear as active again.</p>
          </header>

          <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', background: '#fff', padding: '8px', borderRadius: '14px', border: '1px solid #DDE7E3' }}>
            <button type="button" onClick={() => { setActiveTab('health'); setSelectedIds([]); }} style={{ flex: 1, border: 0, borderRadius: '10px', padding: '12px 16px', cursor: 'pointer', fontWeight: 800, background: activeTab === 'health' ? '#059669' : '#F0FDF4', color: activeTab === 'health' ? '#fff' : '#047857' }}>
              🩺 Health Records ({visibleHealthRecords.length})
            </button>
            <button type="button" onClick={() => { setActiveTab('mortality'); setSelectedIds([]); }} style={{ flex: 1, border: 0, borderRadius: '10px', padding: '12px 16px', cursor: 'pointer', fontWeight: 800, background: activeTab === 'mortality' ? '#B91C1C' : '#FEF2F2', color: activeTab === 'mortality' ? '#fff' : '#991B1B' }}>
              ⚰️ Mortality Records ({mortalityRecords.length})
            </button>
          </div>

          {activeTab === 'health' && <HealthSummaryCards records={visibleHealthRecords} onSelectTypeFilter={setSelectedRecordType} />}
          <HealthSearchBar searchTerm={searchTerm} setSearchTerm={setSearchTerm} />
          <HealthFilterPanel selectedLivestock={selectedLivestock} setSelectedLivestock={setSelectedLivestock} selectedRecordType={selectedRecordType} setSelectedRecordType={setSelectedRecordType} selectedDateRange={selectedDateRange} setSelectedDateRange={setSelectedDateRange} onClearFilters={handleClearFilters} />

          <HealthRecordsTable
            records={filteredRecords}
            isMortality={activeTab === 'mortality'}
            selectedIds={selectedIds}
            allSelected={allSelected}
            onToggleAll={toggleAll}
            onToggleOne={toggleOne}
            onViewRecord={setSelectedRecordDetail}
            onViewAnimalProfile={activeTab === 'health' ? handleViewAnimalProfile : undefined}
            onClearFilters={handleClearFilters}
          />

          <ExportDownloadSection records={filteredRecords} selectedIds={selectedIds} />
        </div>
      </main>

      {selectedRecordDetail && (
        <HealthRecordDetailModal record={selectedRecordDetail} onClose={() => setSelectedRecordDetail(null)} onViewAnimalProfile={activeTab === 'health' ? handleViewAnimalProfile : undefined} />
      )}
    </div>
  );
};

export default HealthRecords;
