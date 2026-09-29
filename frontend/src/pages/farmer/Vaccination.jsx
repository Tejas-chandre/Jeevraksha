import React, { useState, useEffect, useMemo } from 'react';
import FarmerSidebar from '../../components/farmer/FarmerSidebar';
import RecordVaccinationModal from '../../components/farmer/vaccination/RecordVaccinationModal';
import VaccinationDetailModal from '../../components/farmer/vaccination/VaccinationDetailModal';
import { useAuth } from '../../context/AuthContext';
import { farmerDataService } from '../../services/farmerDataService';
import './Vaccination.css';

const CATEGORIES = [
  { id: 'All', name: 'All Livestock', icon: '🐾' },
  { id: 'Cattle', name: 'Cattle', icon: '🐄' },
  { id: 'Buffalo', name: 'Buffalo', icon: '🐃' },
  { id: 'Goat', name: 'Goat', icon: '🐐' },
  { id: 'Sheep', name: 'Sheep', icon: '🐑' },
  { id: 'Poultry', name: 'Poultry', icon: '🐔' },
];

const SPECIES_CARDS = CATEGORIES.filter((c) => c.id !== 'All');

const VACCINE_LIST = [
  'All',
  'FMD (Foot & Mouth)',
  'Rabies Vaccine',
  'Brucellosis Vaccine',
  'Anthrax Spore Vaccine',
  'PPR (Peste des Petits)',
  'HS (Hemorrhagic Septicemia)',
  'Blackleg / Black Quarter',
];

const formatDate = (dateStr) => {
  if (!dateStr) return 'Not available';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return String(dateStr);
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const getDaysDifference = (targetDateStr) => {
  if (!targetDateStr) return null;
  const target = new Date(targetDateStr);
  if (Number.isNaN(target.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffTime = target.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

const Vaccination = () => {
  const { user } = useAuth();
  const [livestock, setLivestock] = useState([]);
  const [vaxRecords, setVaxRecords] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [vaccineFilter, setVaccineFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('All');

  // Modals
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [preselectedAnimal, setPreselectedAnimal] = useState(null);
  const [selectedDetailRecord, setSelectedDetailRecord] = useState(null);

  // Fetch only the data required by this page.
  // IMPORTANT: do not call farmerDataService.hydrate() here because it
  // refreshes every farmer collection and can keep this page in a loading
  // state while unrelated requests (health, mortality, alerts, etc.) run.
  useEffect(() => {
    let cancelled = false;

    const fetchData = async () => {
      const userId = user?.id;
      if (!userId) {
        if (!cancelled) {
          setLivestock([]);
          setVaxRecords([]);
          setIsLoading(false);
        }
        return;
      }

      setIsLoading(true);
      setFetchError(null);

      try {
        // These are the only two backend resources needed for the page.
        const [animalsResult, vaccinationResult] = await Promise.allSettled([
          farmerDataService.refreshLivestock(userId),
          farmerDataService.fetchVaccinations(userId),
        ]);

        if (cancelled) return;

        const animals =
          animalsResult.status === 'fulfilled'
            ? (Array.isArray(animalsResult.value) ? animalsResult.value : [])
            : (farmerDataService.getLivestock(userId) || []);

        const vaccinations =
          vaccinationResult.status === 'fulfilled'
            ? (Array.isArray(vaccinationResult.value) ? vaccinationResult.value : [])
            : (farmerDataService.getVaccinations(userId) || []);

        setLivestock(animals);
        setVaxRecords(vaccinations);

        if (animalsResult.status === 'rejected' && vaccinationResult.status === 'rejected') {
          throw animalsResult.reason || vaccinationResult.reason || new Error('Unable to load vaccination data.');
        }
      } catch (err) {
        if (cancelled) return;
        console.error('Error loading vaccination data:', err);
        setFetchError('We couldn\'t retrieve your vaccination records. Please try again.');
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    fetchData();

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // Combine livestock with vaccination status
  const livestockWithVax = useMemo(() => {
    return livestock.map((animal) => {
      const animalIdVal = animal._recordId || animal.id;
      const tagVal = animal.billaNumber || animal.tagNumber || animal.tagId;

      // Find vaccination record matching this animal
      const matchingRecords = vaxRecords.filter(
        (rec) =>
          (rec.animalRecordId && String(rec.animalRecordId) === String(animalIdVal)) ||
          (rec.animalId && String(rec.animalId) === String(animalIdVal)) ||
          (rec.tagNumber && String(rec.tagNumber) === String(tagVal))
      );
      const matchingRecord = matchingRecords.sort(
        (a, b) => new Date(b.date || b.createdAt || 0) - new Date(a.date || a.createdAt || 0)
      )[0] || null;

      let status = 'Not Vaccinated';
      if (matchingRecord) {
        const days = getDaysDifference(matchingRecord.nextDueDate);
        if (days !== null && days < 0) {
          status = 'Overdue';
        } else if (days !== null && days <= 30) {
          status = 'Due Soon';
        } else {
          status = matchingRecord.status || 'Up to Date';
        }
      }

      return {
        ...animal,
        animalIdVal,
        tagVal: tagVal || 'N/A',
        vaccineRecord: matchingRecord || null,
        vaccineName: matchingRecord?.vaccineName || 'N/A',
        lastVaccinationDate: matchingRecord?.date || null,
        nextDueDate: matchingRecord?.nextDueDate || null,
        vaxStatus: status,
      };
    });
  }, [livestock, vaxRecords]);

  // Category stats calculation
  const categoryStats = useMemo(() => {
    const stats = {};
    CATEGORIES.forEach((cat) => {
      stats[cat.id] = { total: 0, vaccinated: 0, dueSoon: 0, overdue: 0 };
    });

    livestockWithVax.forEach((item) => {
      const cat = item.category || item.species || 'Other';
      if (!stats[cat]) {
        stats[cat] = { total: 0, vaccinated: 0, dueSoon: 0, overdue: 0 };
      }

      stats.All.total += 1;
      stats[cat].total += 1;

      if (item.vaccineRecord) {
        stats.All.vaccinated += 1;
        stats[cat].vaccinated += 1;
      }
      if (item.vaxStatus === 'Due Soon') {
        stats.All.dueSoon += 1;
        stats[cat].dueSoon += 1;
      } else if (item.vaxStatus === 'Overdue') {
        stats.All.overdue += 1;
        stats[cat].overdue += 1;
      }
    });

    return stats;
  }, [livestockWithVax]);

  // Summary counts
  const overallTotal = categoryStats.All?.total || 0;
  const overallVaccinated = categoryStats.All?.vaccinated || 0;
  const overallDueSoon = categoryStats.All?.dueSoon || 0;
  const overallOverdue = categoryStats.All?.overdue || 0;
  const overallCoverage = overallTotal > 0 ? Math.round((overallVaccinated / overallTotal) * 100) : 0;

  // Filtered records
  const filteredLivestock = useMemo(() => {
    return livestockWithVax.filter((item) => {
      // 1. Category filter
      if (selectedCategory !== 'All') {
        const itemCat = item.category || item.species;
        if (itemCat !== selectedCategory) return false;
      }

      // 2. Status filter
      if (statusFilter !== 'All' && item.vaxStatus !== statusFilter) {
        return false;
      }

      // 3. Vaccine name filter
      if (vaccineFilter !== 'All') {
        const itemVax = (item.vaccineName || '').toLowerCase();
        const targetVax = vaccineFilter.toLowerCase();
        if (!itemVax.includes(targetVax)) return false;
      }

      // 4. Date range filter
      if (dateFilter !== 'All' && item.nextDueDate) {
        const days = getDaysDifference(item.nextDueDate);
        if (dateFilter === 'Past Due' && (days === null || days >= 0)) return false;
        if (dateFilter === 'Next 7 Days' && (days === null || days < 0 || days > 7)) return false;
        if (dateFilter === 'Next 30 Days' && (days === null || days < 0 || days > 30)) return false;
      }

      // 5. Search query
      if (searchTerm.trim() !== '') {
        const q = searchTerm.toLowerCase();
        const matchName = (item.name || '').toLowerCase().includes(q);
        const matchId = (item.animalIdVal || '').toLowerCase().includes(q);
        const matchTag = (item.tagVal || '').toLowerCase().includes(q);
        const matchBreed = (item.breed || '').toLowerCase().includes(q);
        const matchVax = (item.vaccineName || '').toLowerCase().includes(q);

        if (!matchName && !matchId && !matchTag && !matchBreed && !matchVax) {
          return false;
        }
      }

      return true;
    });
  }, [livestockWithVax, selectedCategory, statusFilter, vaccineFilter, dateFilter, searchTerm]);

  // Upcoming & Overdue lists
  const upcomingList = useMemo(() => {
    return livestockWithVax
      .filter((i) => i.vaxStatus === 'Due Soon' || i.vaxStatus === 'Up to Date')
      .filter((i) => i.nextDueDate && getDaysDifference(i.nextDueDate) >= 0)
      .sort((a, b) => new Date(a.nextDueDate) - new Date(b.nextDueDate))
      .slice(0, 5);
  }, [livestockWithVax]);

  const overdueList = useMemo(() => {
    return livestockWithVax.filter((i) => i.vaxStatus === 'Overdue');
  }, [livestockWithVax]);

  // Save new vaccination record
  const handleSaveVaccination = async (newRecord) => {
    const userId = user?.id;
    if (!userId) throw new Error('Authentication is required to save vaccination.');
    const saved = await farmerDataService.createVaccination(userId, newRecord);
    setVaxRecords((current) => [saved, ...current.filter((item) => String(item.id) !== String(saved.id))]);
  };

  const handleClearFilters = () => {
    setSelectedCategory('All');
    setSearchTerm('');
    setStatusFilter('All');
    setVaccineFilter('All');
    setDateFilter('All');
  };

  const activeCategoryStats = categoryStats[selectedCategory] || {
    total: 0,
    vaccinated: 0,
    dueSoon: 0,
    overdue: 0,
  };

  return (
    <div className="farmer-dashboard-layout vaccination-page-layout">
      {/* 1. Left Sidebar Navigation */}
      <FarmerSidebar />

      {/* 2. Main Content Area */}
      <main className="farmer-main-content">
        <div className="vaccination-content-area">

          {/* ========================================================
             1. PAGE HEADER
             ======================================================== */}
          <div className="vaccination-header-card">
            <div className="vaccination-header-left">
              <h1 className="vaccination-header-title">
                <span>💉</span> Vaccination Management
              </h1>
              <p className="vaccination-header-sub">
                "Track, schedule and manage livestock vaccinations across your farm."
              </p>
              <p className="vaccination-header-desc">
                Monitor vaccination coverage, upcoming doses and overdue vaccinations to keep your herd protected.
              </p>
            </div>

            <div className="vaccination-header-actions">
              <div className="vaccination-coverage-badge">
                <span className="badge-icon">🛡️</span>
                <div className="badge-text-col">
                  <span className="badge-label">VACCINATION COVERAGE</span>
                  <strong className="badge-percent">{overallCoverage}%</strong>
                  <span className="badge-sub">Based on {overallTotal} registered livestock</span>
                </div>
              </div>

              <button
                type="button"
                className="btn-primary-record-vax"
                onClick={() => {
                  setPreselectedAnimal(null);
                  setIsRecordModalOpen(true);
                }}
              >
                + Record Vaccination
              </button>
            </div>
          </div>

          {/* SKELETON / LOADING STATE */}
          {isLoading ? (
            <div style={{ padding: '40px 0', textAlign: 'center', background: '#FFFFFF', borderRadius: '18px', border: '1px solid #DDE7E3' }}>
              <div style={{ fontSize: '2rem', marginBottom: '10px' }}>⏳</div>
              <strong style={{ color: '#0F172A', fontSize: '1.1rem', display: 'block' }}>
                Loading Livestock Vaccination Data...
              </strong>
              <p style={{ color: '#64748B', fontSize: '0.86rem' }}>
                Fetching immunization records and registered livestock status.
              </p>
            </div>
          ) : fetchError ? (
            /* ERROR STATE */
            <div style={{ padding: '30px', background: '#FEF2F2', border: '1px solid #FCA5A5', borderRadius: '18px', textAlign: 'center' }}>
              <span style={{ fontSize: '2rem' }}>⚠️</span>
              <h3 style={{ color: '#991B1B', margin: '8px 0 4px 0', fontSize: '1.15rem' }}>
                Unable to load vaccination data
              </h3>
              <p style={{ color: '#7F1D1D', fontSize: '0.88rem', marginBottom: '16px' }}>
                {fetchError}
              </p>
              <button
                type="button"
                className="btn-primary-record-vax"
                onClick={() => window.location.reload()}
              >
                Try Again
              </button>
            </div>
          ) : (
            <>
              {/* ========================================================
                 2. VACCINATION SUMMARY (4-CARD ROW)
                 ======================================================== */}
              <div className="vax-summary-grid">
                {/* CARD 1: TOTAL VACCINATED */}
                <div className="vax-summary-card protected">
                  <div className="icon-box">💉</div>
                  <div className="meta-col">
                    <span className="card-lbl">TOTAL VACCINATED</span>
                    <div className="card-num">{overallVaccinated}</div>
                    <p className="card-desc">Livestock protected</p>
                  </div>
                </div>

                {/* CARD 2: UPCOMING */}
                <div className="vax-summary-card upcoming">
                  <div className="icon-box">📅</div>
                  <div className="meta-col">
                    <span className="card-lbl">UPCOMING</span>
                    <div className="card-num">{overallDueSoon}</div>
                    <p className="card-desc">Vaccinations due soon</p>
                  </div>
                </div>

                {/* CARD 3: OVERDUE */}
                <div className="vax-summary-card overdue">
                  <div className="icon-box">⚠️</div>
                  <div className="meta-col">
                    <span className="card-lbl">OVERDUE</span>
                    <div className="card-num">{overallOverdue}</div>
                    <p className="card-desc">Requires attention</p>
                  </div>
                </div>

                {/* CARD 4: COVERAGE */}
                <div className="vax-summary-card coverage">
                  <div className="icon-box">🛡️</div>
                  <div className="meta-col">
                    <span className="card-lbl">COVERAGE</span>
                    <div className="card-num">{overallCoverage}%</div>
                    <p className="card-desc">Overall herd protection</p>
                  </div>
                </div>
              </div>



              {/* ========================================================
                 4. LIVESTOCK CATEGORY SELECTOR CARDS
                 ======================================================== */}
              <div className="vax-categories-section">
                <div style={{ marginBottom: '4px' }}>
                  <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                    Livestock Vaccination
                  </h2>
                  <p style={{ fontSize: '0.86rem', color: '#64748B', margin: '2px 0 0' }}>
                    Select a species to view vaccination status and records.
                  </p>
                </div>

                <div className="vax-categories-grid">
                  {SPECIES_CARDS.map((cat) => {
                    const cStat = categoryStats[cat.id] || { total: 0, vaccinated: 0 };
                    const isSel = selectedCategory === cat.id;
                    const catCoverage = cStat.total > 0 ? Math.round((cStat.vaccinated / cStat.total) * 100) : 0;

                    return (
                      <div
                        key={cat.id}
                        className={`category-vax-card ${isSel ? 'selected' : ''}`}
                        onClick={() => setSelectedCategory(cat.id)}
                      >
                        <div>
                          <div className="card-top">
                            <span className="animal-emoji">{cat.icon}</span>
                            <span className="reg-count-badge">
                              {cStat.total} registered
                            </span>
                          </div>

                          <h3 className="species-name">{cat.name}</h3>
                          <p className="vax-stat-sub">
                            {cStat.vaccinated} vaccinated
                          </p>
                        </div>

                        <div>
                          <div className="mini-progress-track">
                            <div
                              className="mini-progress-fill"
                              style={{ width: `${catCoverage}%` }}
                            />
                          </div>
                          <span className="view-link">
                            {catCoverage}% • View {cat.name} →
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* ========================================================
                 5. SELECTED CATEGORY SUBHEADER
                 ======================================================== */}
              {selectedCategory !== 'All' && (
                <div style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', borderRadius: '16px', padding: '16px 22px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <strong style={{ fontSize: '0.8rem', color: '#047857', letterSpacing: '0.05em', textTransform: 'uppercase', display: 'block' }}>
                      {selectedCategory} VACCINATION STATUS
                    </strong>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0F172A', margin: '2px 0 0' }}>
                      Farmer: {user?.fullName || user?.name || 'Farmer'}
                    </h3>
                  </div>

                  <div style={{ display: 'flex', gap: '16px', fontSize: '0.84rem' }}>
                    <div><span style={{ color: '#64748B' }}>Registered: </span><strong style={{ color: '#0F172A' }}>{activeCategoryStats.total}</strong></div>
                    <div><span style={{ color: '#64748B' }}>Vaccinated: </span><strong style={{ color: '#059669' }}>{activeCategoryStats.vaccinated}</strong></div>
                    <div><span style={{ color: '#64748B' }}>Due: </span><strong style={{ color: '#D97706' }}>{activeCategoryStats.dueSoon}</strong></div>
                    <div><span style={{ color: '#64748B' }}>Overdue: </span><strong style={{ color: '#DC2626' }}>{activeCategoryStats.overdue}</strong></div>
                  </div>
                </div>
              )}

              {/* ========================================================
                 8. SEARCH & FILTERS TOOLBAR
                 ======================================================== */}
              <div className="vax-toolbar-card">
                <div className="vax-toolbar-grid">
                  {/* SEARCH INPUT */}
                  <div className="vax-search-input-wrap">
                    <span className="search-icon">🔍</span>
                    <input
                      type="text"
                      placeholder="Search animal ID, tag ID, name, breed, or vaccine..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>

                  {/* SPECIES FILTER */}
                  <select
                    className="vax-filter-select"
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        Species: {c.name}
                      </option>
                    ))}
                  </select>

                  {/* STATUS FILTER */}
                  <select
                    className="vax-filter-select"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="All">Status: All</option>
                    <option value="Up to Date">🟢 Up to Date</option>
                    <option value="Due Soon">🟡 Due Soon</option>
                    <option value="Overdue">🔴 Overdue</option>
                    <option value="Not Vaccinated">⚪ Not Vaccinated</option>
                  </select>

                  {/* VACCINE FILTER */}
                  <select
                    className="vax-filter-select"
                    value={vaccineFilter}
                    onChange={(e) => setVaccineFilter(e.target.value)}
                  >
                    {VACCINE_LIST.map((v) => (
                      <option key={v} value={v}>
                        Vaccine: {v}
                      </option>
                    ))}
                  </select>

                  {/* DATE RANGE FILTER */}
                  <select
                    className="vax-filter-select"
                    value={dateFilter}
                    onChange={(e) => setDateFilter(e.target.value)}
                  >
                    <option value="All">Due Date: All</option>
                    <option value="Next 7 Days">Next 7 Days</option>
                    <option value="Next 30 Days">Next 30 Days</option>
                    <option value="Past Due">Past Due</option>
                  </select>

                  {/* CLEAR BUTTON */}
                  <button
                    type="button"
                    className="btn-clear-vax-filters"
                    onClick={handleClearFilters}
                  >
                    Clear Filters
                  </button>
                </div>
              </div>

              {/* ========================================================
                 9 & 10. UPCOMING & OVERDUE ATTENTION PANELS
                 ======================================================== */}
              <div className="vax-attention-grid">
                {/* UPCOMING VACCINATIONS */}
                <div className="vax-attention-card">
                  <div className="card-head">
                    <h4><span>📅</span> Upcoming Vaccinations</h4>
                    <span style={{ fontSize: '0.78rem', color: '#2563EB', fontWeight: 800, background: '#EFF6FF', padding: '2px 10px', borderRadius: '999px' }}>
                      {upcomingList.length} Scheduled
                    </span>
                  </div>

                  {upcomingList.length === 0 ? (
                    <p style={{ fontSize: '0.84rem', color: '#64748B', margin: 0, fontStyle: 'italic' }}>
                      No upcoming vaccinations scheduled in the near future.
                    </p>
                  ) : (
                    <div className="vax-attention-list">
                      {upcomingList.map((item) => {
                        const daysLeft = getDaysDifference(item.nextDueDate);
                        return (
                          <div key={item.animalIdVal} className="vax-attention-item">
                            <div>
                              <strong style={{ fontSize: '0.88rem', color: '#0F172A', display: 'block' }}>
                                {item.name || `${item.category || item.species} • Tag ${item.tagVal}`}
                              </strong>
                              <span style={{ fontSize: '0.78rem', color: '#64748B' }}>
                                {item.vaccineName} • Due {formatDate(item.nextDueDate)}
                              </span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span style={{ fontSize: '0.76rem', background: '#FEF9C3', color: '#854D0E', padding: '3px 8px', borderRadius: '6px', fontWeight: 700 }}>
                                {daysLeft !== null ? `${daysLeft} days left` : 'Due soon'}
                              </span>
                              <button
                                type="button"
                                className="btn-view-vax-record"
                                onClick={() => {
                                  if (item.vaccineRecord) {
                                    setSelectedDetailRecord(item.vaccineRecord);
                                  } else {
                                    setPreselectedAnimal(item);
                                    setIsRecordModalOpen(true);
                                  }
                                }}
                              >
                                View →
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* OVERDUE VACCINATIONS */}
                <div className={`vax-attention-card ${overdueList.length > 0 ? 'overdue-border' : ''}`}>
                  <div className="card-head">
                    <h4><span>⚠️</span> Overdue Vaccinations</h4>
                    <span style={{ fontSize: '0.78rem', color: overdueList.length > 0 ? '#DC2626' : '#059669', fontWeight: 800, background: overdueList.length > 0 ? '#FEF2F2' : '#ECFDF5', padding: '2px 10px', borderRadius: '999px' }}>
                      {overdueList.length > 0 ? `${overdueList.length} Requires Action` : 'All Clear'}
                    </span>
                  </div>

                  {overdueList.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '16px 0' }}>
                      <span style={{ fontSize: '1.6rem', color: '#059669', display: 'block', marginBottom: '4px' }}>✓</span>
                      <strong style={{ color: '#0F172A', fontSize: '0.92rem', display: 'block' }}>
                        All vaccinations are up to date
                      </strong>
                      <p style={{ color: '#64748B', fontSize: '0.8rem', margin: '2px 0 0' }}>
                        No overdue vaccinations require attention.
                      </p>
                    </div>
                  ) : (
                    <div className="vax-attention-list">
                      {overdueList.map((item) => {
                        const daysOverdue = Math.abs(getDaysDifference(item.nextDueDate) || 0);
                        return (
                          <div key={item.animalIdVal} className="vax-attention-item overdue-item">
                            <div>
                              <strong style={{ fontSize: '0.88rem', color: '#0F172A', display: 'block' }}>
                                {item.name || `${item.category || item.species} • Tag ${item.tagVal}`}
                              </strong>
                              <span style={{ fontSize: '0.78rem', color: '#7F1D1D' }}>
                                {item.vaccineName} • Was due {formatDate(item.nextDueDate)}
                              </span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span style={{ fontSize: '0.76rem', background: '#FEF2F2', color: '#991B1B', padding: '3px 8px', borderRadius: '6px', fontWeight: 800 }}>
                                🔴 {daysOverdue} days overdue
                              </span>
                              <button
                                type="button"
                                className="btn-primary-record-vax"
                                style={{ padding: '4px 10px', fontSize: '0.76rem' }}
                                onClick={() => {
                                  setPreselectedAnimal(item);
                                  setIsRecordModalOpen(true);
                                }}
                              >
                                Record →
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* ========================================================
                 6. ANIMAL VACCINATION RECORDS TABLE
                 ======================================================== */}
              <div className="vax-records-container">
                <div className="vax-records-header">
                  <div>
                    <h3>Livestock Vaccination Records</h3>
                    <span style={{ fontSize: '0.82rem', color: '#64748B' }}>
                      Showing {filteredLivestock.length} of {livestockWithVax.length} registered animals
                    </span>
                  </div>

                  {filteredLivestock.length !== livestockWithVax.length && (
                    <button
                      type="button"
                      className="btn-clear-vax-filters"
                      onClick={handleClearFilters}
                    >
                      Clear Active Filters
                    </button>
                  )}
                </div>

                {filteredLivestock.length === 0 ? (
                  /* EMPTY STATE */
                  <div style={{ textAlign: 'center', padding: '40px 20px' }}>
                    <div style={{ fontSize: '2.5rem', marginBottom: '10px' }}>💉</div>
                    <h4 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0F172A', margin: '0 0 6px 0' }}>
                      No vaccination records found
                    </h4>
                    <p style={{ fontSize: '0.86rem', color: '#64748B', margin: '0 0 16px 0' }}>
                      {selectedCategory !== 'All'
                        ? `No registered ${selectedCategory.toLowerCase()} found matching your current filter criteria.`
                        : 'No livestock records match your current filter search.'}
                    </p>
                    <button
                      type="button"
                      className="btn-primary-record-vax"
                      onClick={() => {
                        setPreselectedAnimal(null);
                        setIsRecordModalOpen(true);
                      }}
                    >
                      + Record Vaccination
                    </button>
                  </div>
                ) : (
                  <div className="vax-table-wrapper">
                    <table className="vax-custom-table">
                      <thead>
                        <tr>
                          <th>Animal</th>
                          <th>Animal ID</th>
                          <th>Tag ID</th>
                          <th>Breed</th>
                          <th>Age</th>
                          <th>Last Vaccination</th>
                          <th>Next Due Date</th>
                          <th>Vaccination Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredLivestock.map((item) => {
                          const speciesVal = item.category || item.species || 'Cattle';
                          const emoji = speciesVal === 'Cattle' ? '🐄' : speciesVal === 'Buffalo' ? '🐃' : speciesVal === 'Goat' ? '🐐' : speciesVal === 'Sheep' ? '🐑' : '🐔';

                          return (
                            <tr key={item.animalIdVal}>
                              <td>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <span style={{ fontSize: '1.2rem' }}>{emoji}</span>
                                  <div>
                                    <strong style={{ display: 'block', color: '#0F172A', fontSize: '0.88rem' }}>
                                      {item.name || speciesVal}
                                    </strong>
                                    <span style={{ fontSize: '0.74rem', color: '#64748B' }}>
                                      {speciesVal}
                                    </span>
                                  </div>
                                </div>
                              </td>

                              {/* ANIMAL ID (SEPARATE FIELD) */}
                              <td style={{ fontFamily: 'monospace', fontWeight: 700, color: '#334155' }}>
                                {item.animalIdVal || 'Not available'}
                              </td>

                              {/* TAG ID (SEPARATE FIELD) */}
                              <td style={{ fontWeight: 700, color: '#047857' }}>
                                {item.tagVal || 'Not available'}
                              </td>

                              <td>{item.breed || 'Not available'}</td>
                              <td>{item.age ? `${item.age} yrs` : 'Not available'}</td>

                              <td>
                                {item.lastVaccinationDate ? (
                                  <div>
                                    <span style={{ display: 'block', fontWeight: 700 }}>{formatDate(item.lastVaccinationDate)}</span>
                                    <span style={{ fontSize: '0.74rem', color: '#64748B' }}>{item.vaccineName}</span>
                                  </div>
                                ) : (
                                  <span style={{ color: '#94A3B8', fontStyle: 'italic' }}>Not available</span>
                                )}
                              </td>

                              <td>
                                {item.nextDueDate ? (
                                  <span style={{ fontWeight: 700, color: item.vaxStatus === 'Overdue' ? '#DC2626' : '#0F172A' }}>
                                    {formatDate(item.nextDueDate)}
                                  </span>
                                ) : (
                                  <span style={{ color: '#94A3B8', fontStyle: 'italic' }}>Not available</span>
                                )}
                              </td>

                              <td>
                                {item.vaxStatus === 'Up to Date' && <span className="vax-status-badge up-to-date">🟢 Up to Date</span>}
                                {item.vaxStatus === 'Due Soon' && <span className="vax-status-badge due-soon">🟡 Due Soon</span>}
                                {item.vaxStatus === 'Overdue' && <span className="vax-status-badge overdue">🔴 Overdue</span>}
                                {item.vaxStatus === 'Not Vaccinated' && <span className="vax-status-badge not-vaccinated">⚪ Not Vaccinated</span>}
                              </td>

                              <td>
                                <button
                                  type="button"
                                  className="btn-view-vax-record"
                                  onClick={() => {
                                    if (item.vaccineRecord) {
                                      setSelectedDetailRecord(item.vaccineRecord);
                                    } else {
                                      // If no vax record yet, open record modal for this animal
                                      setPreselectedAnimal(item);
                                      setIsRecordModalOpen(true);
                                    }
                                  }}
                                >
                                  {item.vaccineRecord ? 'View Record' : '+ Add Record'}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}

        </div>
      </main>

      {/* RECORD VACCINATION MODAL */}
      {isRecordModalOpen && (
        <RecordVaccinationModal
          isOpen={isRecordModalOpen}
          onClose={() => setIsRecordModalOpen(false)}
          onSave={handleSaveVaccination}
          registeredLivestock={livestock}
          initialAnimal={preselectedAnimal}
        />
      )}

      {/* VACCINATION DETAIL MODAL */}
      {selectedDetailRecord && (
        <VaccinationDetailModal
          record={selectedDetailRecord}
          onClose={() => setSelectedDetailRecord(null)}
          allRecords={vaxRecords}
        />
      )}
    </div>
  );
};

export default Vaccination;