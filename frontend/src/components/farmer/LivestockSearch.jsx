import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../../context/LanguageContext';

const LivestockSearch = ({
  searchTerm,
  setSearchTerm,
  selectedCategory,
  setSelectedCategory,
  selectedStatus,
  setSelectedStatus,
  selectedGender,
  setSelectedGender,
  onClearFilters,
}) => {
  const { t } = useLanguage();
  const [isPanelOpen, setIsPanelOpen] = useState(false);

  // Draft filter states (before user clicks "Apply Filters")
  const [draftCategory, setDraftCategory] = useState(selectedCategory);
  const [draftStatus, setDraftStatus] = useState(selectedStatus);
  const [draftGender, setDraftGender] = useState(selectedGender);

  const panelRef = useRef(null);
  const filterBtnRef = useRef(null);

  // Sync draft filters whenever external selected filter states change
  useEffect(() => {
    setDraftCategory(selectedCategory);
    setDraftStatus(selectedStatus);
    setDraftGender(selectedGender);
  }, [selectedCategory, selectedStatus, selectedGender]);

  // Calculate active filter count (excluding default 'All' options)
  const activeFilterCount =
    (selectedCategory !== 'All' ? 1 : 0) +
    (selectedStatus !== 'All' ? 1 : 0) +
    (selectedGender !== 'All' ? 1 : 0);

  // Handle Close Panel on Escape Key or Click Outside
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsPanelOpen(false);
      }
    };

    const handleClickOutside = (e) => {
      if (
        panelRef.current &&
        !panelRef.current.contains(e.target) &&
        filterBtnRef.current &&
        !filterBtnRef.current.contains(e.target)
      ) {
        setIsPanelOpen(false);
      }
    };

    if (isPanelOpen) {
      document.addEventListener('keydown', handleKeyDown);
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isPanelOpen]);

  const handleApply = () => {
    setSelectedCategory(draftCategory);
    setSelectedStatus(draftStatus);
    setSelectedGender(draftGender);
    setIsPanelOpen(false);
  };

  const handleClear = () => {
    setDraftCategory('All');
    setDraftStatus('All');
    setDraftGender('All');
    onClearFilters();
    setIsPanelOpen(false);
  };

  const selectStyle = (isActive) => ({
    height: '44px',
    width: '100%',
    padding: '0 32px 0 12px',
    border: isActive ? '1.5px solid #059669' : '1.5px solid #CBD5E1',
    borderRadius: '10px',
    fontSize: '0.85rem',
    fontWeight: isActive ? '700' : '600',
    color: isActive ? '#065F46' : '#102A43',
    background: isActive ? '#F0FDF4' : '#FFFFFF',
    outline: 'none',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
  });

  return (
    <div className="search-filter-card-wrapper" style={{ position: 'relative', width: '100%' }}>
      {/* 1. PRIMARY CONTROL BAR (SEARCH INPUT + FILTER BUTTON) */}
      <div
        className="primary-search-filter-bar"
        style={{
          display: 'flex',
          gap: '12px',
          alignItems: 'center',
          width: '100%',
        }}
      >
        {/* Large Search Input */}
        <div style={{ position: 'relative', flex: 1 }}>
          <span
            style={{
              position: 'absolute',
              left: '16px',
              top: '50%',
              transform: 'translateY(-50%)',
              fontSize: '1.05rem',
              color: '#64748B',
              pointerEvents: 'none',
            }}
          >
            🔍
          </span>
          <input
            type="text"
            className="search-field-input-modern"
            placeholder={t('dashboard.searchPlaceholder', 'Search by Animal ID, Tag ID, species...')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              width: '100%',
              height: '48px',
              paddingLeft: '44px',
              paddingRight: searchTerm ? '40px' : '16px',
              border: searchTerm ? '1.5px solid #059669' : '1.5px solid #CBD5E1',
              borderRadius: '12px',
              fontSize: '0.92rem',
              fontWeight: 500,
              color: '#102A43',
              background: '#FFFFFF',
              outline: 'none',
              transition: 'all 0.2s ease',
              boxShadow: '0 2px 4px rgba(0,0,0,0.02)',
            }}
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              title="Clear search"
              style={{
                position: 'absolute',
                right: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                background: '#F1F5F9',
                border: 'none',
                borderRadius: '999px',
                width: '24px',
                height: '24px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.75rem',
                color: '#64748B',
                cursor: 'pointer',
              }}
            >
              ✕
            </button>
          )}
        </div>

        {/* Filter Toggle Button */}
        <button
          ref={filterBtnRef}
          type="button"
          className="btn-toggle-filter-popover"
          onClick={() => setIsPanelOpen((prev) => !prev)}
          style={{
            height: '48px',
            padding: '0 20px',
            borderRadius: '12px',
            fontSize: '0.9rem',
            fontWeight: 700,
            cursor: 'pointer',
            border: activeFilterCount > 0 || isPanelOpen ? '1.5px solid #059669' : '1.5px solid #CBD5E1',
            background: activeFilterCount > 0 || isPanelOpen ? '#ECFDF5' : '#FFFFFF',
            color: activeFilterCount > 0 || isPanelOpen ? '#059669' : '#334155',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            transition: 'all 0.2s ease',
            whiteSpace: 'nowrap',
            boxShadow: '0 2px 4px rgba(0,0,0,0.02)',
          }}
        >
          <span style={{ fontSize: '1rem' }}>🎛️</span>
          <span>
            {t('dashboard.filterBtn', 'Filter')}
            {activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </span>
        </button>
      </div>

      {/* 2. COMPACT COLLAPSIBLE FILTER POPOVER PANEL */}
      {isPanelOpen && (
        <div
          ref={panelRef}
          className="filter-popover-panel-card"
          style={{
            marginTop: '12px',
            background: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: '16px',
            padding: '20px',
            boxShadow: '0 10px 25px -5px rgba(0,0,0,0.08), 0 8px 10px -6px rgba(0,0,0,0.03)',
            animation: 'fadeInSlideDown 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          {/* Popover Header */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '16px',
              paddingBottom: '10px',
              borderBottom: '1px solid #F1F5F9',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '1rem', color: '#059669' }}>🎛️</span>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 800, color: '#102A43', margin: 0 }}>
                {t('dashboard.filtersTitle', 'Filters')}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setIsPanelOpen(false)}
              style={{
                background: '#F1F5F9',
                border: 'none',
                borderRadius: '999px',
                width: '26px',
                height: '26px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.8rem',
                color: '#64748B',
                cursor: 'pointer',
              }}
            >
              ✕
            </button>
          </div>

          {/* 3 Dropdown Inputs */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '16px',
              marginBottom: '20px',
            }}
          >
            {/* Category Dropdown */}
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  color: '#334155',
                  marginBottom: '6px',
                }}
              >
                {t('dashboard.labelCategory', 'Category')}
              </label>
              <select
                style={selectStyle(draftCategory !== 'All')}
                value={draftCategory}
                onChange={(e) => setDraftCategory(e.target.value)}
              >
                <option value="All">{t('dashboard.allCategories', 'All Categories')}</option>
                <option value="Cattle">Cattle</option>
                <option value="Buffalo">Buffalo</option>
                <option value="Goat">Goat</option>
                <option value="Sheep">Sheep</option>
                <option value="Poultry">Poultry</option>
              </select>
            </div>

            {/* Health Status Dropdown */}
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  color: '#334155',
                  marginBottom: '6px',
                }}
              >
                {t('dashboard.labelHealthStatus', 'Health Status')}
              </label>
              <select
                style={selectStyle(draftStatus !== 'All')}
                value={draftStatus}
                onChange={(e) => setDraftStatus(e.target.value)}
              >
                <option value="All">{t('dashboard.allStatuses', 'All Health Statuses')}</option>
                <option value="Healthy">Healthy</option>
                <option value="Under Observation">Under Observation</option>
                <option value="Under Treatment">Under Treatment</option>
                <option value="High Risk">High Risk</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            {/* Gender Dropdown */}
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  color: '#334155',
                  marginBottom: '6px',
                }}
              >
                {t('dashboard.labelGender', 'Gender')}
              </label>
              <select
                style={selectStyle(draftGender !== 'All')}
                value={draftGender}
                onChange={(e) => setDraftGender(e.target.value)}
              >
                <option value="All">{t('dashboard.allGenders', 'All Genders')}</option>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Not Specified">Not Specified</option>
              </select>
            </div>
          </div>

          {/* Action Footer Buttons */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingTop: '14px',
              borderTop: '1px solid #F1F5F9',
            }}
          >
            <button
              type="button"
              onClick={handleClear}
              style={{
                height: '40px',
                padding: '0 16px',
                borderRadius: '10px',
                fontSize: '0.85rem',
                fontWeight: 700,
                cursor: 'pointer',
                border: '1.5px solid #CBD5E1',
                background: '#FFFFFF',
                color: '#64748B',
                transition: 'all 0.2s ease',
              }}
            >
              🧹 {t('dashboard.clearFiltersBtn', 'Clear Filters')}
            </button>

            <button
              type="button"
              onClick={handleApply}
              style={{
                height: '40px',
                padding: '0 20px',
                borderRadius: '10px',
                fontSize: '0.85rem',
                fontWeight: 700,
                cursor: 'pointer',
                border: 'none',
                background: '#059669',
                color: '#FFFFFF',
                boxShadow: '0 2px 4px rgba(5, 150, 105, 0.2)',
                transition: 'all 0.2s ease',
              }}
            >
              ✓ {t('dashboard.applyFiltersBtn', 'Apply Filters')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default LivestockSearch;
