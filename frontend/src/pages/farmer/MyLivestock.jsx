import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import FarmerSidebar from '../../components/farmer/FarmerSidebar';
import AddLivestockModal from '../../components/farmer/AddLivestockModal';
import AnimalProfileModal from '../../components/farmer/AnimalProfileModal';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { farmerDataService } from '../../services/farmerDataService';

const CATEGORIES = [
  { id: 'Cattle', name: 'Cattle', icon: '🐄' },
  { id: 'Buffalo', name: 'Buffalo', icon: '🐃' },
  { id: 'Goat', name: 'Goat', icon: '🐐' },
  { id: 'Sheep', name: 'Sheep', icon: '🐑' },
  { id: 'Poultry', name: 'Poultry', icon: '🐔' },
];

const getAnimalCategory = (animal) => {
  if (!animal) return 'Cattle';

  const rawCat = String(animal.category || '').trim();
  if (['Cattle', 'Buffalo', 'Goat', 'Sheep', 'Poultry'].includes(rawCat)) {
    return rawCat;
  }

  const species = String(
    animal.species || animal.category || animal.animalType || ''
  ).toLowerCase();

  if (species.includes('buffalo')) return 'Buffalo';
  if (species.includes('goat')) return 'Goat';
  if (species.includes('sheep')) return 'Sheep';
  if (
    species.includes('poultry') ||
    species.includes('chicken') ||
    species.includes('hen') ||
    species.includes('bird')
  ) {
    return 'Poultry';
  }

  return 'Cattle';
};

const MyLivestock = () => {
  const { user } = useAuth();
  const { t } = useLanguage();

  const userId = user?.id;
  const farmerName = user?.fullName || user?.name || 'Tejas Chandre';

  /*
   * Synchronously read from local cache for instant 0ms rendering.
   */
  const [livestockList, setLivestockList] = useState(() => {
    if (!userId) return [];
    return farmerDataService.getLivestock(userId) || [];
  });

  const [farmInfo, setFarmInfo] = useState(() => {
    if (!userId) return null;
    return farmerDataService.getFarm(userId) || null;
  });

  const [loading, setLoading] = useState(() => {
    if (!userId) return false;
    const cached = farmerDataService.getLivestock(userId);
    return !Array.isArray(cached) || cached.length === 0;
  });

  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  /* Category selection - default Cattle */
  const [selectedCategory, setSelectedCategory] = useState('Cattle');

  /* Filters & Search */
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [selectedGender, setSelectedGender] = useState('All');
  const [selectedBreed, setSelectedBreed] = useState('All');
  const [showFilterPanel, setShowFilterPanel] = useState(false);

  /* Modals & Notifications */
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedAnimalForModal, setSelectedAnimalForModal] = useState(null);
  const [toastNotification, setToastNotification] = useState('');

  const isFetchingRef = useRef(false);

  /* ============================================================
     DATA HYDRATION
     ============================================================ */

  const loadLivestock = useCallback(
    async (showLoader = false) => {
      if (!userId) {
        setLivestockList([]);
        setFarmInfo(null);
        setLoading(false);
        return;
      }

      if (isFetchingRef.current) return;

      try {
        isFetchingRef.current = true;
        const currentCache = farmerDataService.getLivestock(userId) || [];

        if (showLoader && currentCache.length === 0) {
          setLoading(true);
        } else {
          setRefreshing(true);
        }

        setError('');

        const data = await farmerDataService.hydrate(userId);

        const livestockSource = Array.isArray(data?.livestock)
          ? data.livestock
          : farmerDataService.getLivestock(userId) || [];

        const livestock = livestockSource.filter((animal) => {
          const status = String(animal?.status || '').toLowerCase();
          const healthStatus = String(animal?.healthStatus || '').toLowerCase();
          return status !== 'deceased' && healthStatus !== 'deceased';
        });

        const farm =
          Array.isArray(data?.farm) && data.farm.length
            ? data.farm[0]
            : farmerDataService.getFarm(userId);

        setLivestockList(livestock);
        setFarmInfo(farm || null);

        setSelectedAnimalForModal((current) => {
          if (!current) return null;
          return (
            livestock.find(
              (animal) =>
                animal._recordId === current._recordId ||
                animal.id === current.id
            ) || null
          );
        });
      } catch (err) {
        console.error('[Farmer MyLivestock] Failed to load livestock:', err);
        const cached = farmerDataService.getLivestock(userId) || [];
        if (cached.length > 0) {
          setLivestockList(
            cached.filter((animal) => {
              const status = String(animal?.status || '').toLowerCase();
              const healthStatus = String(animal?.healthStatus || '').toLowerCase();
              return status !== 'deceased' && healthStatus !== 'deceased';
            })
          );
        }
        setError(err?.message || 'Unable to load livestock from the server.');
      } finally {
        isFetchingRef.current = false;
        setLoading(false);
        setRefreshing(false);
      }
    },
    [userId]
  );

  useEffect(() => {
    const cached = userId ? farmerDataService.getLivestock(userId) : [];
    const hasData = Array.isArray(cached) && cached.length > 0;
    loadLivestock(!hasData);
  }, [userId, loadLivestock]);

  /* Cross-page data sync listener */
  useEffect(() => {
    if (!userId) return undefined;

    const handleDataSync = (event) => {
      const detail = event?.detail;
      if (!detail) return;
      if (detail.userId && detail.userId !== userId) return;

      // Do not re-hydrate here.
      // hydrate() itself dispatches jeevraksha:data-sync,
      // which otherwise creates a request loop.
      if (
        detail.collection === 'livestock' ||
        detail.collection === 'health_reports' ||
        detail.collection === 'health_records' ||
        detail.collection === 'mortality_reports' ||
        detail.collection === 'vaccinations' ||
        detail.collection === 'all'
      ) {
        const cached = farmerDataService.getLivestock(userId) || [];
        setLivestockList(
          cached.filter((animal) => {
            const status = String(animal?.status || '').toLowerCase();
            const healthStatus = String(animal?.healthStatus || '').toLowerCase();
            return status !== 'deceased' && healthStatus !== 'deceased';
          })
        );
      }
    };

    window.addEventListener('jeevraksha:data-sync', handleDataSync);
    return () => {
      window.removeEventListener('jeevraksha:data-sync', handleDataSync);
    };
  }, [userId]);

  /* Tab visibility listener */
  useEffect(() => {
    if (!userId) return undefined;

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        loadLivestock(false);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [userId, loadLivestock]);

  /* ============================================================
     CATEGORY CALCULATIONS
     ============================================================ */

  const categoryCounts = useMemo(() => {
    const counts = { Cattle: 0, Buffalo: 0, Goat: 0, Sheep: 0, Poultry: 0 };
    livestockList.forEach((animal) => {
      const cat = getAnimalCategory(animal);
      if (counts[cat] !== undefined) {
        if (cat === 'Poultry') {
          const qty = Number(
            animal.quantity ??
            animal.numberOfBirds ??
            animal.flockCount ??
            animal.count ??
            1
          );
          counts.Poultry += Number.isFinite(qty) && qty > 0 ? qty : 1;
        } else {
          counts[cat] += 1;
        }
      }
    });
    return counts;
  }, [livestockList]);

  const categoryAnimals = useMemo(() => {
    return livestockList.filter(
      (animal) => getAnimalCategory(animal) === selectedCategory
    );
  }, [livestockList, selectedCategory]);

  const categoryStats = useMemo(() => {
    let total = 0;
    let healthy = 0;
    let treatment = 0;
    let issues = 0;

    categoryAnimals.forEach((animal) => {
      const cat = getAnimalCategory(animal);
      const qty = cat === 'Poultry'
        ? Number(animal.quantity ?? animal.numberOfBirds ?? animal.flockCount ?? animal.count ?? 1)
        : 1;
      const countToAdd = Number.isFinite(qty) && qty > 0 ? qty : 1;
      total += countToAdd;

      const status = String(
        animal.healthStatus || animal.healthCondition || 'Healthy'
      ).toLowerCase();

      if (status.includes('treatment') || status.includes('sick')) {
        treatment += countToAdd;
      } else if (
        status.includes('attention') ||
        status.includes('critical') ||
        status.includes('urgent')
      ) {
        issues += countToAdd;
      } else {
        healthy += countToAdd;
      }
    });

    return { total, healthy, treatment, issues };
  }, [categoryAnimals]);

  const availableBreeds = useMemo(() => {
    const breeds = new Set();
    categoryAnimals.forEach((animal) => {
      if (animal.breed) breeds.add(animal.breed);
      if (animal.breedName) breeds.add(animal.breedName);
    });
    return Array.from(breeds);
  }, [categoryAnimals]);

  /* ============================================================
     FILTERED ANIMALS IN SELECTED CATEGORY
     ============================================================ */

  const filteredAnimals = useMemo(() => {
    return categoryAnimals.filter((animal) => {
      /* Health Status */
      if (selectedStatus !== 'All') {
        const status = String(
          animal.healthStatus || animal.healthCondition || 'Healthy'
        ).toLowerCase();

        if (selectedStatus === 'Healthy' && !status.includes('healthy') && (status.includes('treatment') || status.includes('critical') || status.includes('attention'))) {
          return false;
        }
        if (
          selectedStatus === 'Under Treatment' &&
          !status.includes('treatment') &&
          !status.includes('sick')
        ) {
          return false;
        }
        if (
          selectedStatus === 'Health Issues' &&
          !status.includes('attention') &&
          !status.includes('critical') &&
          !status.includes('urgent')
        ) {
          return false;
        }
      }

      /* Gender */
      if (selectedGender !== 'All' && selectedCategory !== 'Poultry') {
        const gender = String(animal.gender || '').toLowerCase();
        if (selectedGender.toLowerCase() !== gender) {
          return false;
        }
      }

      /* Breed */
      if (selectedBreed !== 'All') {
        const breed = String(animal.breed || animal.breedName || '').toLowerCase();
        if (selectedBreed.toLowerCase() !== breed) {
          return false;
        }
      }

      /* Search Query */
      if (searchTerm.trim() !== '') {
        const query = searchTerm.trim().toLowerCase();

        const matchId = String(animal._recordId || animal.id || '')
          .toLowerCase()
          .includes(query);

        const matchTag = String(
          animal.billaNumber || animal.tagNumber || animal.tagId || ''
        )
          .toLowerCase()
          .includes(query);

        const matchName = String(
          animal.name || animal.flockName || animal.batchName || ''
        )
          .toLowerCase()
          .includes(query);

        const matchBreed = String(animal.breed || animal.breedName || '')
          .toLowerCase()
          .includes(query);

        const matchBlock = String(animal.blockName || animal.blockId || '')
          .toLowerCase()
          .includes(query);

        if (!matchId && !matchTag && !matchName && !matchBreed && !matchBlock) {
          return false;
        }
      }

      return true;
    });
  }, [
    categoryAnimals,
    selectedStatus,
    selectedGender,
    selectedBreed,
    searchTerm,
    selectedCategory,
  ]);

  /* ============================================================
     ACTION HANDLERS
     ============================================================ */

  const handleClearFilters = () => {
    setSelectedStatus('All');
    setSelectedGender('All');
    setSelectedBreed('All');
    setSearchTerm('');
  };

  const handleAddSuccess = async () => {
    await loadLivestock(false);
  };

  const handleEditAnimal = (animal) => {
    setSelectedAnimalForModal(animal);
  };

  const handleDeleteAnimal = async (animal) => {
    if (!userId || !animal) return;

    const identifier =
      animal.billaNumber ||
      animal.tagNumber ||
      animal.batchName ||
      animal.id ||
      'this livestock record';

    const confirmed = window.confirm(
      `Are you sure you want to delete ${identifier}?\n\nThis will permanently remove the record.`
    );

    if (!confirmed) return;

    try {
      setError('');
      await farmerDataService.deleteAnimal(
        userId,
        animal._recordId || animal.id
      );
      await loadLivestock(false);

      setSelectedAnimalForModal((current) => {
        if (!current) return null;
        const deleted =
          current._recordId === animal._recordId || current.id === animal.id;
        return deleted ? null : current;
      });
    } catch (err) {
      console.error('[Farmer MyLivestock] Delete failed:', err);
      setError(err?.message || 'Unable to delete the livestock record.');
    }
  };

  const handleViewProfile = (animal) => {
    setSelectedAnimalForModal(animal);
  };

  /* Helper formatters */
  const getBilla = (animal) => {
    return (
      animal.billaNumber ||
      animal.tagNumber ||
      animal.tagId ||
      animal.earTag ||
      '—'
    );
  };

  const getAnimalId = (animal) => {
    return (
      animal._recordId ||
      animal.recordId ||
      animal._id ||
      animal.id ||
      '—'
    );
  };

  const getDisplayName = (animal) => {
    if (selectedCategory === 'Poultry' || getAnimalCategory(animal) === 'Poultry') {
      const block = animal.blockName || animal.blockId || animal.block || '';
      const qty = animal.quantity ?? animal.count ?? animal.flockCount ?? animal.numberOfBirds ?? 0;
      if (block) {
        return `${block} — ${qty} birds`;
      }
      return (
        animal.flockName ||
        animal.batchName ||
        (qty ? `Flock — ${qty} birds` : 'Poultry Flock')
      );
    }
    return (
      animal.name ||
      `${selectedCategory} • Billa ${getBilla(animal)}`
    );
  };

  const getAgeDisplay = (animal) => {
    if (selectedCategory === 'Poultry') {
      const count =
        animal.quantity ??
        animal.count ??
        animal.flockCount ??
        animal.numberOfBirds ??
        0;
      return `${count} birds`;
    }
    let rawAge =
      animal.age !== undefined && animal.age !== null && String(animal.age).trim() !== ''
        ? String(animal.age)
        : animal.ageRange || animal.ageGroup || '';

    if (!rawAge) return 'Not specified';

    // Clean up any duplicate "years years" or "year years"
    rawAge = rawAge
      .replace(/years\s*years/gi, 'years')
      .replace(/year\s*years/gi, 'years')
      .trim();

    // If rawAge already contains "year" or "years", return it as is
    if (/years?/i.test(rawAge)) {
      return rawAge;
    }

    const unit = animal.ageUnit || 'years';
    return `${rawAge} ${unit}`;
  };

  const getFormattedDate = (dateStr) => {
    if (!dateStr) return 'Not available';
    const parsed = new Date(dateStr);
    if (Number.isNaN(parsed.getTime())) return String(dateStr);
    return parsed.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const currentCategoryObj =
    CATEGORIES.find((cat) => cat.id === selectedCategory) || CATEGORIES[0];

  /* ============================================================
     RENDER
     ============================================================ */

  return (
    <div
      className="farmer-dashboard-layout my-livestock-page"
      style={{
        background: '#F4F7F5',
        minHeight: '100vh',
      }}
    >
      <FarmerSidebar />

      <main className="farmer-main-content my-livestock-main">
        {/* ======================================================
            PAGE HEADER
        ====================================================== */}

        <header
          className="my-livestock-page-header"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '24px',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div>
            <h1
              style={{
                fontSize: '1.6rem',
                fontWeight: 800,
                color: '#0F172A',
                margin: 0,
              }}
            >
              {t('dashboard.navMyLivestock', 'My Livestock')}
            </h1>

            <p
              style={{
                margin: '4px 0 0 0',
                color: '#64748B',
                fontSize: '0.9rem',
              }}
            >
              View, search and manage livestock registered on your farm.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {refreshing && (
              <span
                style={{
                  color: '#059669',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                }}
              >
                Updating…
              </span>
            )}

            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              style={{
                background: '#059669',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '10px',
                padding: '10px 18px',
                fontSize: '0.88rem',
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(5,150,105,0.2)',
                transition: 'all 0.2s ease',
              }}
            >
              ➕ {t('dashboard.addLivestock', 'Add Livestock')}
            </button>
          </div>
        </header>

        {/* ======================================================
            ERROR BANNER
        ====================================================== */}

        {error && (
          <div
            role="alert"
            style={{
              marginBottom: '20px',
              background: '#FEF2F2',
              border: '1px solid #FCA5A5',
              color: '#B91C1C',
              borderRadius: '12px',
              padding: '12px 16px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <span>⚠️ {error}</span>
            <button
              type="button"
              onClick={() => loadLivestock(false)}
              style={{
                border: '1px solid #FCA5A5',
                background: '#FFFFFF',
                color: '#B91C1C',
                borderRadius: '8px',
                padding: '6px 12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Retry
            </button>
          </div>
        )}

        {/* ======================================================
            1. LIVESTOCK CATEGORY SELECTOR (TOP HORIZONTAL BAR)
        ====================================================== */}

        <div className="my-livestock-category-section">
          <div style={{ marginBottom: '12px' }}>
            <h2
              style={{
                fontSize: '1rem',
                fontWeight: 800,
                color: '#64748B',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                margin: 0,
              }}
            >
              Livestock Categories
            </h2>
          </div>

          <div
            className="my-livestock-category-grid"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
              gap: '14px',
            }}
          >
            {CATEGORIES.map((cat) => {
              const isActive = selectedCategory === cat.id;
              const count = categoryCounts[cat.id] || 0;

              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat.id);
                    handleClearFilters();
                  }}
                  style={{
                    background: isActive ? '#ECFDF5' : '#FFFFFF',
                    border: `2px solid ${isActive ? '#059669' : '#DDE7E3'}`,
                    borderRadius: '14px',
                    padding: '14px 16px',
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    boxShadow: isActive
                      ? '0 6px 16px rgba(5,150,105,0.14)'
                      : '0 2px 6px rgba(15,23,42,0.02)',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '1.6rem' }}>{cat.icon}</span>
                    <span
                      style={{
                        fontSize: '0.95rem',
                        fontWeight: 700,
                        color: isActive ? '#047857' : '#0F172A',
                      }}
                    >
                      {cat.name}
                    </span>
                  </div>

                  <span
                    style={{
                      background: isActive ? '#059669' : '#F1F5F9',
                      color: isActive ? '#FFFFFF' : '#475569',
                      borderRadius: '999px',
                      padding: '4px 10px',
                      fontSize: '0.8rem',
                      fontWeight: 800,
                      minWidth: '24px',
                      textAlign: 'center',
                    }}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ======================================================
            2. SELECTED CATEGORY SUMMARY PANEL
        ====================================================== */}

        <div className="my-livestock-summary-section">
          <div style={{ marginBottom: '12px' }}>
            <h2
              style={{
                fontSize: '1.15rem',
                fontWeight: 800,
                color: '#0F172A',
                margin: 0,
              }}
            >
              {selectedCategory} Overview
            </h2>
          </div>

          <div
            className="my-livestock-summary-grid"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
              gap: '16px',
            }}
          >
            {/* Total Category Card */}
            <div
              style={{
                background: '#FFFFFF',
                border: '1px solid #DDE7E3',
                borderRadius: '14px',
                padding: '16px 18px',
                boxShadow: '0 2px 6px rgba(15,23,42,0.03)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '8px',
                }}
              >
                <span style={{ fontSize: '1.3rem' }}>{currentCategoryObj.icon}</span>
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    color: '#059669',
                    background: '#ECFDF5',
                    padding: '3px 8px',
                    borderRadius: '999px',
                  }}
                >
                  Registered
                </span>
              </div>
              <strong style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0F172A', display: 'block' }}>
                {categoryStats.total}
              </strong>
              <span style={{ fontSize: '0.8rem', color: '#64748B', display: 'block', marginTop: '2px' }}>
                Total {selectedCategory}
              </span>
            </div>

            {/* Healthy Card */}
            <div
              style={{
                background: '#FFFFFF',
                border: '1px solid #DDE7E3',
                borderRadius: '14px',
                padding: '16px 18px',
                boxShadow: '0 2px 6px rgba(15,23,42,0.03)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '8px',
                }}
              >
                <span style={{ fontSize: '1.3rem' }}>🟢</span>
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    color: '#047857',
                    background: '#F0FDF4',
                    padding: '3px 8px',
                    borderRadius: '999px',
                  }}
                >
                  Healthy
                </span>
              </div>
              <strong style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0F172A', display: 'block' }}>
                {categoryStats.healthy}
              </strong>
              <span style={{ fontSize: '0.8rem', color: '#64748B', display: 'block', marginTop: '2px' }}>
                Healthy {selectedCategory}
              </span>
            </div>

            {/* Under Treatment Card */}
            <div
              style={{
                background: '#FFFFFF',
                border: '1px solid #DDE7E3',
                borderRadius: '14px',
                padding: '16px 18px',
                boxShadow: '0 2px 6px rgba(15,23,42,0.03)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '8px',
                }}
              >
                <span style={{ fontSize: '1.3rem' }}>🟠</span>
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    color: '#B45309',
                    background: '#FFFBEB',
                    padding: '3px 8px',
                    borderRadius: '999px',
                  }}
                >
                  Care
                </span>
              </div>
              <strong style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0F172A', display: 'block' }}>
                {categoryStats.treatment}
              </strong>
              <span style={{ fontSize: '0.8rem', color: '#64748B', display: 'block', marginTop: '2px' }}>
                Under Treatment
              </span>
            </div>

            {/* Health Issues Card */}
            <div
              style={{
                background: '#FFFFFF',
                border: '1px solid #DDE7E3',
                borderRadius: '14px',
                padding: '16px 18px',
                boxShadow: '0 2px 6px rgba(15,23,42,0.03)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '8px',
                }}
              >
                <span style={{ fontSize: '1.3rem' }}>🔴</span>
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    color: '#B91C1C',
                    background: '#FEF2F2',
                    padding: '3px 8px',
                    borderRadius: '999px',
                  }}
                >
                  Attention
                </span>
              </div>
              <strong style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0F172A', display: 'block' }}>
                {categoryStats.issues}
              </strong>
              <span style={{ fontSize: '0.8rem', color: '#64748B', display: 'block', marginTop: '2px' }}>
                Health Issues
              </span>
            </div>
          </div>
        </div>

        {/* ======================================================
            3. REGISTERED ANIMALS & FARMER INFO BANNER
        ====================================================== */}

        <div className="my-livestock-records-section">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '16px',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <div>
              <h2
                style={{
                  fontSize: '1.25rem',
                  fontWeight: 800,
                  color: '#0F172A',
                  margin: 0,
                }}
              >
                Registered {selectedCategory}
              </h2>

              <p
                style={{
                  fontSize: '0.84rem',
                  color: '#64748B',
                  margin: '3px 0 0',
                }}
              >
                Animals registered under this category and farmer.
              </p>
            </div>

            {/* Farmer Information Badge */}
            <div
              style={{
                background: '#ECFDF5',
                border: '1px solid #A7F3D0',
                borderRadius: '12px',
                padding: '8px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              <span style={{ fontSize: '1.1rem' }}>👤</span>
              <div>
                <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#047857', display: 'block', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  FARMER
                </span>
                <strong style={{ fontSize: '0.88rem', color: '#065F46' }}>
                  {farmerName}
                </strong>
              </div>
            </div>
          </div>

          {/* ======================================================
              4. SEARCH & FILTER TOOLBAR
          ====================================================== */}

          <div
            className="my-livestock-toolbar-card"
            style={{
              background: '#FFFFFF',
              border: '1px solid #DDE7E3',
              borderRadius: '16px',
              padding: '16px 20px',
              marginBottom: '20px',
              boxShadow: '0 2px 8px rgba(15,23,42,0.03)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              {/* Search Bar */}
              <div style={{ flex: 1, minWidth: '240px', position: 'relative' }}>
                <span
                  style={{
                    position: 'absolute',
                    left: '14px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: '#64748B',
                    fontSize: '1rem',
                  }}
                >
                  🔍
                </span>
                <input
                  type="text"
                  placeholder="Search by Animal ID, Tag ID, name, breed..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 14px 10px 42px',
                    borderRadius: '10px',
                    border: '1px solid #CBD5E1',
                    fontSize: '0.88rem',
                    outline: 'none',
                    boxSizing: 'border-box',
                    transition: 'border-color 0.2s ease',
                  }}
                />
              </div>

              {/* Filter Button */}
              <button
                type="button"
                onClick={() => setShowFilterPanel(!showFilterPanel)}
                style={{
                  background: showFilterPanel ? '#ECFDF5' : '#F8FAFC',
                  color: showFilterPanel ? '#047857' : '#334155',
                  border: `1px solid ${showFilterPanel ? '#A7F3D0' : '#CBD5E1'}`,
                  borderRadius: '10px',
                  padding: '10px 16px',
                  fontSize: '0.88rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <span>⚙</span> Filter {showFilterPanel ? '▲' : '▼'}
              </button>

              {(searchTerm || selectedStatus !== 'All' || selectedGender !== 'All' || selectedBreed !== 'All') && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  style={{
                    background: 'transparent',
                    color: '#B91C1C',
                    border: 'none',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Clear Filters
                </button>
              )}
            </div>

            {/* Collapsible Filter Panel */}
            {showFilterPanel && (
              <div
                style={{
                  marginTop: '16px',
                  paddingTop: '16px',
                  borderTop: '1px solid #F1F5F9',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                  gap: '14px',
                }}
              >
                {/* Health Status Filter */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                    Health Status
                  </label>
                  <select
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      border: '1px solid #CBD5E1',
                      fontSize: '0.84rem',
                      outline: 'none',
                      background: '#FFFFFF',
                    }}
                  >
                    <option value="All">All Health Statuses</option>
                    <option value="Healthy">Healthy</option>
                    <option value="Under Treatment">Under Treatment</option>
                    <option value="Health Issues">Health Issues</option>
                  </select>
                </div>

                {/* Gender Filter (Not applicable to poultry) */}
                {selectedCategory !== 'Poultry' && (
                  <div>
                    <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                      Gender
                    </label>
                    <select
                      value={selectedGender}
                      onChange={(e) => setSelectedGender(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        borderRadius: '8px',
                        border: '1px solid #CBD5E1',
                        fontSize: '0.84rem',
                        outline: 'none',
                        background: '#FFFFFF',
                      }}
                    >
                      <option value="All">All Genders</option>
                      <option value="Female">Female</option>
                      <option value="Male">Male</option>
                    </select>
                  </div>
                )}

                {/* Breed Filter */}
                {availableBreeds.length > 0 && (
                  <div>
                    <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                      Breed
                    </label>
                    <select
                      value={selectedBreed}
                      onChange={(e) => setSelectedBreed(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        borderRadius: '8px',
                        border: '1px solid #CBD5E1',
                        fontSize: '0.84rem',
                        outline: 'none',
                        background: '#FFFFFF',
                      }}
                    >
                      <option value="All">All Breeds</option>
                      {availableBreeds.map((br) => (
                        <option key={br} value={br}>{br}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ======================================================
              5. ANIMAL CARDS LIST / SKELETON / EMPTY STATE
          ====================================================== */}

          {loading ? (
            /* Skeleton Loading State */
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
              }}
            >
              <style>{`
                @keyframes livestockSkeletonPulse {
                  0% { opacity: 0.6; }
                  50% { opacity: 1; }
                  100% { opacity: 0.6; }
                }
              `}</style>
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  style={{
                    height: '140px',
                    background: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: '14px',
                    padding: '20px',
                    animation: 'livestockSkeletonPulse 1.5s ease-in-out infinite',
                  }}
                />
              ))}
            </div>
          ) : error && filteredAnimals.length === 0 ? (
            /* Database / API Error State */
            <div
              style={{
                background: '#FEF2F2',
                border: '1px solid #F87171',
                borderRadius: '16px',
                padding: '48px 20px',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: '3rem', marginBottom: '12px' }}>⚠️</div>
              <h3
                style={{
                  fontSize: '1.15rem',
                  fontWeight: 800,
                  color: '#991B1B',
                  margin: '0 0 6px',
                }}
              >
                Unable to load livestock data.
              </h3>
              <p
                style={{
                  fontSize: '0.86rem',
                  color: '#B91C1C',
                  margin: '0 0 20px',
                  maxWidth: '420px',
                  marginLeft: 'auto',
                  marginRight: 'auto',
                }}
              >
                {error || 'An error occurred while connecting to the database.'}
              </p>
              <button
                type="button"
                onClick={() => loadLivestock(true)}
                style={{
                  background: '#DC2626',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '10px',
                  padding: '10px 20px',
                  fontSize: '0.88rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(220,38,38,0.2)',
                }}
              >
                🔄 Retry Connection
              </button>
            </div>
          ) : filteredAnimals.length === 0 ? (
            /* Genuine Empty State */
            <div
              style={{
                background: '#FFFFFF',
                border: '1px dashed #CBD5E1',
                borderRadius: '16px',
                padding: '48px 20px',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: '3rem', marginBottom: '12px' }}>
                {currentCategoryObj.icon}
              </div>

              <h3
                style={{
                  fontSize: '1.15rem',
                  fontWeight: 800,
                  color: '#0F172A',
                  margin: '0 0 6px',
                }}
              >
                No {selectedCategory} Registered
              </h3>

              <p
                style={{
                  fontSize: '0.86rem',
                  color: '#64748B',
                  margin: '0 0 20px',
                  maxWidth: '420px',
                  marginLeft: 'auto',
                  marginRight: 'auto',
                  lineHeight: 1.4,
                }}
              >
                There are currently no {selectedCategory.toLowerCase()} registered under this farmer.
              </p>

              <button
                type="button"
                onClick={() => setIsAddModalOpen(true)}
                style={{
                  background: '#059669',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '10px',
                  padding: '10px 20px',
                  fontSize: '0.88rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(5,150,105,0.2)',
                }}
              >
                ➕ Add {selectedCategory}
              </button>
            </div>
          ) : (
            /* Hybrid Animal Cards List */
            <div
              className="my-livestock-animal-list"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
              }}
            >
              {filteredAnimals.map((animal) => {
                const status = String(
                  animal.healthStatus || animal.healthCondition || 'Healthy'
                );

                const isHealthy =
                  status.toLowerCase().includes('healthy') &&
                  !status.toLowerCase().includes('treatment') &&
                  !status.toLowerCase().includes('critical');

                const isTreatment =
                  status.toLowerCase().includes('treatment') ||
                  status.toLowerCase().includes('sick');

                return (
                  <div
                    key={animal._recordId || animal.id}
                    className="my-livestock-animal-card"
                    style={{
                      background: '#FFFFFF',
                      border: '1px solid #DDE7E3',
                      borderRadius: '14px',
                      padding: '18px 20px',
                      boxShadow: '0 2px 6px rgba(15,23,42,0.03)',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    {/* Card Header Row */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: '14px',
                        borderBottom: '1px solid #F1F7F4',
                        paddingBottom: '12px',
                        flexWrap: 'wrap',
                        gap: '10px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ fontSize: '1.4rem' }}>{currentCategoryObj.icon}</span>
                        <div>
                          <strong style={{ fontSize: '1rem', color: '#0F172A', display: 'block' }}>
                            {getDisplayName(animal)}
                          </strong>
                          <span style={{ fontSize: '0.78rem', color: '#64748B' }}>
                            {selectedCategory}
                          </span>
                        </div>
                      </div>

                      <span
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 800,
                          padding: '4px 10px',
                          borderRadius: '999px',
                          background: isHealthy
                            ? '#ECFDF5'
                            : isTreatment
                              ? '#FFFBEB'
                              : '#FEF2F2',
                          color: isHealthy
                            ? '#047857'
                            : isTreatment
                              ? '#B45309'
                              : '#B91C1C',
                          border: `1px solid ${isHealthy
                              ? '#A7F3D0'
                              : isTreatment
                                ? '#FDE68A'
                                : '#FCA5A5'
                            }`,
                        }}
                      >
                        {isHealthy
                          ? '🟢 Healthy'
                          : isTreatment
                            ? '🟠 Under Treatment'
                            : '🔴 Health Issue'}
                      </span>
                    </div>

                    {/* Card Details Grid - 6 Column Responsive Layout */}
                    <div className="farmer-animal-card-grid">
                      {/* 1. Animal ID */}
                      <div className="farmer-animal-card-col">
                        <span className="card-field-label">Animal ID</span>
                        <strong className="card-field-id-val">
                          {getAnimalId(animal)}
                        </strong>
                      </div>

                      {/* 2. Tag ID / Block */}
                      <div className="farmer-animal-card-col">
                        <span className="card-field-label">
                          {selectedCategory === 'Poultry' ? 'Block / Section' : 'Tag ID'}
                        </span>
                        <strong className="card-field-tag-val">
                          {selectedCategory === 'Poultry'
                            ? animal.blockName || animal.blockId || getBilla(animal)
                            : getBilla(animal)}
                        </strong>
                      </div>

                      {/* 3. Breed */}
                      <div className="farmer-animal-card-col">
                        <span className="card-field-label">Breed</span>
                        <strong className="card-field-val">
                          {animal.breed || animal.breedName || 'Not specified'}
                        </strong>
                      </div>

                      {/* 4. Gender */}
                      <div className="farmer-animal-card-col">
                        <span className="card-field-label">Gender</span>
                        <strong className="card-field-val">
                          {selectedCategory === 'Poultry'
                            ? '—'
                            : animal.gender || 'Not specified'}
                        </strong>
                      </div>

                      {/* 5. Age / Quantity */}
                      <div className="farmer-animal-card-col">
                        <span className="card-field-label">
                          {selectedCategory === 'Poultry' ? 'Quantity' : 'Age'}
                        </span>
                        <strong className="card-field-val">
                          {getAgeDisplay(animal)}
                        </strong>
                      </div>

                      {/* 6. Last Updated */}
                      <div className="farmer-animal-card-col">
                        <span className="card-field-label">Last Updated</span>
                        <strong className="card-field-val" style={{ fontWeight: 600 }}>
                          {getFormattedDate(animal.updatedAt || animal.createdAt)}
                        </strong>
                      </div>
                    </div>

                    {/* Card Actions Row */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-end',
                        gap: '10px',
                        paddingTop: '12px',
                        borderTop: '1px solid #F1F7F4',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => handleViewProfile(animal)}
                        style={{
                          background: '#ECFDF5',
                          color: '#047857',
                          border: '1px solid #A7F3D0',
                          borderRadius: '8px',
                          padding: '6px 14px',
                          fontSize: '0.82rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        View Profile →
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* ========================================================
          ADD LIVESTOCK MODAL
      ======================================================== */}

      <AddLivestockModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAddSuccess={handleAddSuccess}
        existingData={livestockList}
      />

      {/* SUCCESS TOAST NOTIFICATION */}
      {toastNotification && (
        <div
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            background: '#ECFDF5',
            border: '1px solid #A7F3D0',
            color: '#047857',
            padding: '12px 22px',
            borderRadius: '12px',
            fontWeight: 800,
            fontSize: '0.88rem',
            boxShadow: '0 8px 20px rgba(5, 150, 105, 0.2)',
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          ✓ {toastNotification}
        </div>
      )}

      {/* ========================================================
          ANIMAL PROFILE MODAL
      ======================================================== */}

      <AnimalProfileModal
        item={selectedAnimalForModal}
        isOpen={Boolean(selectedAnimalForModal)}
        onClose={() => setSelectedAnimalForModal(null)}
        onDeleteSuccess={(deletedId) => {
          setLivestockList((prev) =>
            prev.filter(
              (a) => a._recordId !== deletedId && a.id !== deletedId
            )
          );
          setSelectedAnimalForModal(null);
          setToastNotification('Animal deleted successfully.');
          setTimeout(() => setToastNotification(''), 4000);
        }}
        farmInfo={farmInfo}
      />
    </div>
  );
};

export default MyLivestock;