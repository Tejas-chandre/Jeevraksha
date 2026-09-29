import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import ParaveterinarySidebar from '../../components/paraveterinary/ParaveterinarySidebar';
import { useAuth } from '../../context/AuthContext';
import { paravetDataService } from '../../services/paravetDataService';

/* ============================================================
   ICON COMPONENT
   ============================================================ */

const SummaryIcon = ({ type }) => {
  const icons = {
    total: (
      <svg
        viewBox="0 0 24 24"
        width="25"
        height="25"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <rect x="4" y="4" width="16" height="16" rx="2" />
        <path d="M8 9h8M8 13h5M8 17h3" />
      </svg>
    ),

    healthy: (
      <svg
        viewBox="0 0 24 24"
        width="25"
        height="25"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <circle cx="12" cy="12" r="8" />
        <path d="m8 12 2.5 2.5L16 9" />
      </svg>
    ),

    monitoring: (
      <svg
        viewBox="0 0 24 24"
        width="25"
        height="25"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="M12 3v4M12 17v4M3 12h4M17 12h4" />
        <circle cx="12" cy="12" r="5" />
        <path d="M12 9v3l2 1" />
      </svg>
    ),

    sample: (
      <svg
        viewBox="0 0 24 24"
        width="25"
        height="25"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="M9 3h6" />
        <path d="M10 3v7l-4.5 7.5A2.5 2.5 0 0 0 7.6 21h8.8a2.5 2.5 0 0 0 2.1-3.5L14 10V3" />
        <path d="M8 16h8" />
      </svg>
    ),

    escalation: (
      <svg
        viewBox="0 0 24 24"
        width="25"
        height="25"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="M12 3 21 20H3L12 3Z" />
        <path d="M12 9v5" />
        <circle
          cx="12"
          cy="17"
          r=".8"
          fill="currentColor"
        />
      </svg>
    ),
  };

  return icons[type];
};

/* ============================================================
   HEALTH ASSESSMENT PAGE
   ============================================================ */

const HealthAssessment = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [assessments, setAssessments] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [outcomeFilter, setOutcomeFilter] = useState('All');
  const [isNewAssessmentOpen, setIsNewAssessmentOpen] =
    useState(false);

  const initialForm = {
    caseId: '',
    farmerName: '',
    village: '',
    animalId: '',
    species: 'Cattle',
    ageSex: '3 yrs / Female',
    affectedCount: 1,
    visibleSymptoms: '',
    behaviorActivity: 'Normal',
    appetiteFeed: 'Normal Intake',
    temperature: '101.5°F',
    generalCondition: 'Normal',
    outcome: 'Healthy',
    notes: '',
  };

  const [form, setForm] = useState(initialForm);

  /* ============================================================
     LOAD ASSESSMENTS
     ============================================================ */

  useEffect(() => {
    if (user?.id) {
      const saved =
        paravetDataService.getAssessments(user.id);

      setAssessments(saved || []);
    }
  }, [user]);

  /* ============================================================
     SAVE ASSESSMENT
     ============================================================ */

  const handleSaveAssessment = (e) => {
    e.preventDefault();

    if (!form.farmerName || !form.visibleSymptoms) {
      return;
    }

    const newRecord = {
      id: `ASM-${Math.floor(1000 + Math.random() * 9000)}`,
      ...form,
      date: new Date().toISOString().split('T')[0],
      assessor:
        user?.fullName || 'Para-vet Worker',
      status: 'Completed',
    };

    const updated = [newRecord, ...assessments];

    setAssessments(updated);

    if (user?.id) {
      paravetDataService.saveAssessments(
        user.id,
        updated
      );
    }

    setIsNewAssessmentOpen(false);
    setForm(initialForm);
  };

  /* ============================================================
     SUMMARY COUNTS
     ============================================================ */

  const total = assessments.length;

  const healthyCount = assessments.filter(
    (a) => a.outcome === 'Healthy'
  ).length;

  const attentionCount = assessments.filter(
    (a) =>
      a.outcome === 'Requires monitoring' ||
      a.outcome === 'Suspected health issue'
  ).length;

  const sampleRequiredCount = assessments.filter(
    (a) =>
      a.outcome ===
      'Requires sample collection'
  ).length;

  const highRiskCount = assessments.filter(
    (a) =>
      a.outcome === 'High-risk condition' ||
      a.outcome ===
        'Requires Veterinarian attention'
  ).length;

  /* ============================================================
     SUMMARY CARD FILTER
     ============================================================ */

  const handleSummaryCardClick = (filterType) => {
    setSearchTerm('');

    switch (filterType) {
      case 'total':
        setOutcomeFilter('All');
        break;

      case 'healthy':
        setOutcomeFilter('Healthy');
        break;

      case 'monitoring':
        setOutcomeFilter('Needs Monitoring');
        break;

      case 'sample':
        setOutcomeFilter(
          'Requires sample collection'
        );
        break;

      case 'escalation':
        setOutcomeFilter('Escalation Required');
        break;

      default:
        setOutcomeFilter('All');
    }
  };

  /* ============================================================
     FILTER DATA
     ============================================================ */

  const filteredAssessments =
    assessments.filter((item) => {
      if (outcomeFilter === 'Healthy') {
        if (item.outcome !== 'Healthy') {
          return false;
        }
      }

      if (outcomeFilter === 'Needs Monitoring') {
        if (
          item.outcome !==
            'Requires monitoring' &&
          item.outcome !==
            'Suspected health issue'
        ) {
          return false;
        }
      }

      if (
        outcomeFilter ===
        'Requires sample collection'
      ) {
        if (
          item.outcome !==
          'Requires sample collection'
        ) {
          return false;
        }
      }

      if (
        outcomeFilter ===
        'Escalation Required'
      ) {
        if (
          item.outcome !==
            'High-risk condition' &&
          item.outcome !==
            'Requires Veterinarian attention'
        ) {
          return false;
        }
      }

      if (searchTerm.trim() !== '') {
        const q = searchTerm
          .toLowerCase()
          .trim();

        const mId = item.id
          ? item.id
              .toLowerCase()
              .includes(q)
          : false;

        const mFarmer = item.farmerName
          ? item.farmerName
              .toLowerCase()
              .includes(q)
          : false;

        const mAnimal = item.animalId
          ? item.animalId
              .toLowerCase()
              .includes(q)
          : false;

        const mVillage = item.village
          ? item.village
              .toLowerCase()
              .includes(q)
          : false;

        if (
          !mId &&
          !mFarmer &&
          !mAnimal &&
          !mVillage
        ) {
          return false;
        }
      }

      return true;
    });

  /* ============================================================
     RESET FILTERS
     ============================================================ */

  const handleResetFilters = () => {
    setSearchTerm('');
    setOutcomeFilter('All');
  };

  /* ============================================================
     RENDER
     ============================================================ */

  return (
    <div
      className="farmer-dashboard-layout"
      style={{
        background: '#F5FAF7',
        minHeight: '100vh',
      }}
    >

      {/* ======================================================
         INLINE CSS
         NO CSS FILE REQUIRED
         ====================================================== */}

      <style>{`

        * {
          box-sizing: border-box;
        }

        /* ======================================================
           MAIN CONTENT
           ====================================================== */

        .health-assessment-page {
          width: 100%;
          max-width: 100%;
          overflow-x: hidden;
        }

        /* ======================================================
           SUMMARY GRID
           ====================================================== */

        .health-summary-grid {
          width: 100%;
          display: grid;
          grid-template-columns:
            repeat(5, minmax(0, 1fr));
          gap: 20px;
          margin-bottom: 28px;
        }

        /* ======================================================
           SUMMARY CARD
           ====================================================== */

        .health-summary-card {
          width: 100%;
          min-width: 0;
          height: 140px;

          position: relative;

          display: flex;
          align-items: center;

          padding: 22px 38px 22px 18px;

          gap: 14px;

          background: #ffffff;

          border: 1px solid #DCE8E2;

          border-radius: 20px;

          cursor: pointer;

          text-align: left;

          box-shadow:
            0 7px 22px
            rgba(15, 23, 42, 0.045);

          transition:
            transform 0.18s ease,
            box-shadow 0.18s ease,
            border-color 0.18s ease;

          overflow: hidden;
        }

        .health-summary-card:hover {
          transform: translateY(-2px);

          box-shadow:
            0 10px 28px
            rgba(15, 23, 42, 0.08);

          border-color: #B7D9C7;
        }

        .health-summary-card.active {
          border-color: #00A651;

          box-shadow:
            0 10px 28px
            rgba(0, 166, 81, 0.10);
        }

        /* ======================================================
           SUMMARY ICON
           ====================================================== */

        .health-summary-icon {
          width: 52px;
          height: 52px;

          min-width: 52px;
          min-height: 52px;

          flex-shrink: 0;

          display: flex;
          align-items: center;
          justify-content: center;

          border-radius: 16px;
        }

        .health-summary-icon.green {
          background: #E8F7EF;
          color: #00A651;
        }

        .health-summary-icon.yellow {
          background: #FFF7E6;
          color: #D97706;
        }

        .health-summary-icon.orange {
          background: #FFF1E8;
          color: #EA580C;
        }

        .health-summary-icon.red {
          background: #FFF0F0;
          color: #DC2626;
        }

        /* ======================================================
           SUMMARY INFORMATION
           ====================================================== */

        .health-summary-info {
          min-width: 0;

          flex: 1;

          display: flex;
          flex-direction: column;

          justify-content: center;

          overflow: hidden;
        }

        .health-summary-number {
          margin: 0 0 7px 0;

          color: #0B2B4A;

          font-size: 38px;

          line-height: 1;

          font-weight: 800;

          white-space: nowrap;
        }

        .health-summary-label {
          margin: 0;

          color: #49627A;

          font-size: 15px;

          line-height: 1.25;

          font-weight: 600;

          /*
             IMPORTANT FIX:
             Allow labels to wrap naturally instead
             of overflowing the card.
          */

          white-space: normal;

          overflow-wrap: break-word;

          word-break: normal;

          max-width: 145px;
        }

        /* ======================================================
           ARROW
           ====================================================== */

        .health-summary-arrow {
          position: absolute;

          top: 21px;

          right: 17px;

          font-size: 21px;

          line-height: 1;

          color: #94A3B8;

          font-weight: 500;

          pointer-events: none;
        }

        .health-summary-card.active
        .health-summary-arrow {
          color: #00A651;
        }

        /* ======================================================
           FILTER CARD
           ====================================================== */

        .health-filter-card {
          width: 100%;

          background: #ffffff;

          border: 1px solid #DCE8E2;

          border-radius: 18px;

          padding: 20px;

          margin-bottom: 28px;

          box-shadow:
            0 5px 18px
            rgba(15, 23, 42, 0.035);
        }

        .health-filter-grid {
          width: 100%;

          display: grid;

          grid-template-columns:
            minmax(0, 2fr)
            minmax(220px, 1fr)
            auto;

          gap: 14px;

          align-items: center;
        }

        .health-filter-grid .form-input {
          width: 100%;
          min-width: 0;
        }

        /* ======================================================
           EMPTY STATE
           ====================================================== */

        .health-empty-card {
          width: 100%;

          background: #ffffff;

          border: 1px solid #DCE8E2;

          border-radius: 18px;

          min-height: 310px;

          padding: 48px 24px;

          display: flex;

          flex-direction: column;

          align-items: center;

          justify-content: center;

          text-align: center;

          box-shadow:
            0 5px 18px
            rgba(15, 23, 42, 0.035);
        }

        .health-empty-icon {
          width: 64px;
          height: 64px;

          border-radius: 18px;

          background: #EEF8F2;

          display: flex;
          align-items: center;
          justify-content: center;

          color: #5B2BAA;

          margin-bottom: 17px;
        }

        .health-empty-title {
          margin: 0 0 7px 0;

          color: #102A43;

          font-size: 20px;

          line-height: 1.3;

          font-weight: 800;
        }

        .health-empty-text {
          margin: 0 0 20px 0;

          color: #64748B;

          font-size: 14px;

          line-height: 1.5;
        }

        /* ======================================================
           TABLE
           ====================================================== */

        .health-table-card {
          width: 100%;

          background: #ffffff;

          border: 1px solid #DCE8E2;

          border-radius: 18px;

          overflow: hidden;

          box-shadow:
            0 5px 18px
            rgba(15, 23, 42, 0.035);
        }

        .health-table-scroll {
          width: 100%;

          overflow-x: auto;
        }

        .health-table {
          width: 100%;

          min-width: 1050px;

          border-collapse: collapse;
        }

        .health-table th {
          padding: 15px 16px;

          background: #F8FBF9;

          border-bottom: 1px solid #E4ECE7;

          color: #526B84;

          font-size: 11px;

          font-weight: 800;

          letter-spacing: 0.04em;

          text-align: left;

          white-space: nowrap;
        }

        .health-table td {
          padding: 16px;

          border-bottom: 1px solid #EEF2F0;

          color: #49627A;

          font-size: 13px;

          vertical-align: middle;
        }

        .health-table tbody tr:last-child td {
          border-bottom: none;
        }

        .health-table tbody tr:hover {
          background: #FBFDFC;
        }

        /* ======================================================
           BADGES
           ====================================================== */

        .health-badge {
          display: inline-flex;

          align-items: center;

          justify-content: center;

          padding: 6px 10px;

          border-radius: 999px;

          font-size: 11px;

          font-weight: 700;

          line-height: 1.2;

          white-space: normal;

          max-width: 180px;

          text-align: center;
        }

        .health-badge-green {
          background: #E8F7EF;
          color: #008A43;
        }

        .health-badge-orange {
          background: #FFF1E8;
          color: #C2410C;
        }

        .health-badge-red {
          background: #FFF0F0;
          color: #DC2626;
        }

        /* ======================================================
           MODAL
           ====================================================== */

        .health-modal-overlay {
          position: fixed;

          inset: 0;

          z-index: 9999;

          background:
            rgba(15, 23, 42, 0.62);

          display: flex;

          align-items: center;

          justify-content: center;

          padding: 20px;
        }

        .health-modal {
          width: 100%;

          max-width: 680px;

          max-height: 92vh;

          overflow-y: auto;

          background: #ffffff;

          border-radius: 20px;

          padding: 28px;

          box-shadow:
            0 25px 70px
            rgba(15, 23, 42, 0.25);
        }

        .health-modal-header {
          display: flex;

          align-items: center;

          justify-content: space-between;

          gap: 15px;

          margin-bottom: 20px;
        }

        .health-modal-title {
          margin: 0;

          color: #102A43;

          font-size: 21px;

          line-height: 1.3;

          font-weight: 800;
        }

        .health-modal-close {
          width: 36px;
          height: 36px;

          border: none;

          background: #F5F7F8;

          color: #526B84;

          border-radius: 10px;

          font-size: 18px;

          cursor: pointer;

          display: flex;

          align-items: center;

          justify-content: center;
        }

        .health-form-grid-2 {
          display: grid;

          grid-template-columns:
            repeat(2, minmax(0, 1fr));

          gap: 13px;

          margin-bottom: 13px;
        }

        .health-form-grid-3 {
          display: grid;

          grid-template-columns:
            repeat(3, minmax(0, 1fr));

          gap: 13px;

          margin-bottom: 13px;
        }

        .health-form-group {
          margin-bottom: 15px;
        }

        .health-form-label {
          display: block;

          margin-bottom: 7px;

          color: #102A43;

          font-size: 13px;

          font-weight: 700;
        }

        .health-modal textarea {
          width: 100%;

          min-height: 72px;

          resize: vertical;
        }

        .health-modal-actions {
          display: flex;

          justify-content: flex-end;

          align-items: center;

          gap: 12px;

          margin-top: 22px;
        }

        /* ======================================================
           LARGE DESKTOP
           ====================================================== */

        @media (min-width: 1450px) {

          .health-summary-grid {
            gap: 22px;
          }

          .health-summary-card {
            height: 164px;

            padding-left: 20px;

            padding-right: 40px;
          }

          .health-summary-label {
            font-size: 15px;

            max-width: 155px;
          }
        }

        /* ======================================================
           NORMAL LAPTOP / DESKTOP
           ====================================================== */

        @media (max-width: 1250px) {

          .health-summary-grid {
            gap: 14px;
          }

          .health-summary-card {
            height: 155px;

            padding:
              18px
              32px
              18px
              14px;

            gap: 10px;

            border-radius: 17px;
          }

          .health-summary-icon {
            width: 46px;
            height: 46px;

            min-width: 46px;
            min-height: 46px;

            border-radius: 14px;
          }

          .health-summary-icon svg {
            width: 22px;
            height: 22px;
          }

          .health-summary-number {
            font-size: 33px;
          }

          .health-summary-label {
            font-size: 13px;

            max-width: 125px;
          }

          .health-summary-arrow {
            top: 19px;

            right: 13px;

            font-size: 18px;
          }
        }

        /* ======================================================
           TABLET
           ====================================================== */

        @media (max-width: 1000px) {

          .health-summary-grid {
            grid-template-columns:
              repeat(2, minmax(0, 1fr));

            gap: 16px;
          }

          .health-summary-card {
            height: 145px;

            padding: 18px 38px 18px 18px;
          }

          .health-summary-label {
            max-width: 170px;

            font-size: 14px;
          }

          .health-filter-grid {
            grid-template-columns: 1fr 1fr;
          }

          .health-filter-grid button {
            width: 100%;
          }
        }

        /* ======================================================
           MOBILE
           ====================================================== */

        @media (max-width: 650px) {

          .health-summary-grid {
            grid-template-columns: 1fr;

            gap: 13px;
          }

          .health-summary-card {
            height: 118px;

            padding: 16px 45px 16px 16px;

            border-radius: 16px;
          }

          .health-summary-icon {
            width: 50px;
            height: 50px;

            min-width: 50px;
            min-height: 50px;
          }

          .health-summary-number {
            font-size: 31px;

            margin-bottom: 5px;
          }

          .health-summary-label {
            font-size: 14px;

            max-width: 220px;
          }

          .health-filter-grid {
            grid-template-columns: 1fr;

            gap: 12px;
          }

          .health-filter-card {
            padding: 15px;
          }

          .health-modal-overlay {
            padding: 10px;
          }

          .health-modal {
            padding: 20px;

            border-radius: 16px;
          }

          .health-form-grid-2,
          .health-form-grid-3 {
            grid-template-columns: 1fr;
          }

          .health-modal-actions {
            flex-direction: column-reverse;

            align-items: stretch;
          }

          .health-modal-actions button {
            width: 100%;
          }
        }

      `}</style>

      <ParaveterinarySidebar />

      <main className="farmer-main-content health-assessment-page">

        {/* ======================================================
           HEADER
           ====================================================== */}

        <header
          className="farmer-top-header flex-between"
          style={{
            marginBottom: '28px',
          }}
        >

          <div>
            <h1 className="farmer-header-title">
              🩺 Health Assessment
            </h1>

            <p className="farmer-header-sub">
              Examine animals and herds during field
              visits to record symptoms, vitals and
              health conditions.
            </p>
          </div>

          <button
            type="button"
            className="btn-primary-green-auto"
            onClick={() =>
              setIsNewAssessmentOpen(true)
            }
          >
            + Conduct Health Assessment
          </button>

        </header>

        {/* ======================================================
           SUMMARY CARDS
           ====================================================== */}

        <div className="health-summary-grid">

          {/* TOTAL */}

          <button
            type="button"
            className={`health-summary-card ${
              outcomeFilter === 'All'
                ? 'active'
                : ''
            }`}
            onClick={() =>
              handleSummaryCardClick('total')
            }
          >

            <div
              className="
                health-summary-icon
                green
              "
            >
              <SummaryIcon type="total" />
            </div>

            <div className="health-summary-info">

              <div className="health-summary-number">
                {total}
              </div>

              <div className="health-summary-label">
                Total Assessment
              </div>

            </div>

            <span className="health-summary-arrow">
              →
            </span>

          </button>

          {/* HEALTHY */}

          <button
            type="button"
            className={`health-summary-card ${
              outcomeFilter === 'Healthy'
                ? 'active'
                : ''
            }`}
            onClick={() =>
              handleSummaryCardClick('healthy')
            }
          >

            <div
              className="
                health-summary-icon
                green
              "
            >
              <SummaryIcon type="healthy" />
            </div>

            <div className="health-summary-info">

              <div className="health-summary-number">
                {healthyCount}
              </div>

              <div className="health-summary-label">
                Healthy Herd
              </div>

            </div>

            <span className="health-summary-arrow">
              →
            </span>

          </button>

          {/* MONITORING */}

          <button
            type="button"
            className={`health-summary-card ${
              outcomeFilter ===
              'Needs Monitoring'
                ? 'active'
                : ''
            }`}
            onClick={() =>
              handleSummaryCardClick(
                'monitoring'
              )
            }
          >

            <div
              className="
                health-summary-icon
                yellow
              "
            >
              <SummaryIcon type="monitoring" />
            </div>

            <div className="health-summary-info">

              <div className="health-summary-number">
                {attentionCount}
              </div>

              <div className="health-summary-label">
                Needs Monitoring
              </div>

            </div>

            <span className="health-summary-arrow">
              →
            </span>

          </button>

          {/* SAMPLE */}

          <button
            type="button"
            className={`health-summary-card ${
              outcomeFilter ===
              'Requires sample collection'
                ? 'active'
                : ''
            }`}
            onClick={() =>
              handleSummaryCardClick('sample')
            }
          >

            <div
              className="
                health-summary-icon
                orange
              "
            >
              <SummaryIcon type="sample" />
            </div>

            <div className="health-summary-info">

              <div className="health-summary-number">
                {sampleRequiredCount}
              </div>

              <div className="health-summary-label">
                Sample Required
              </div>

            </div>

            <span className="health-summary-arrow">
              →
            </span>

          </button>

          {/* ESCALATION */}

          <button
            type="button"
            className={`health-summary-card ${
              outcomeFilter ===
              'Escalation Required'
                ? 'active'
                : ''
            }`}
            onClick={() =>
              handleSummaryCardClick(
                'escalation'
              )
            }
          >

            <div
              className="
                health-summary-icon
                red
              "
            >
              <SummaryIcon type="escalation" />
            </div>

            <div className="health-summary-info">

              <div className="health-summary-number">
                {highRiskCount}
              </div>

              <div className="health-summary-label">
                Escalation Required
              </div>

            </div>

            <span className="health-summary-arrow">
              →
            </span>

          </button>

        </div>

        {/* ======================================================
           FILTERS
           ====================================================== */}

        <div className="health-filter-card">

          <div className="health-filter-grid">

            <input
              type="text"
              className="form-input"
              placeholder="
                Search assessment by ID, Farmer, or Animal ID...
              "
              value={searchTerm}
              onChange={(e) =>
                setSearchTerm(e.target.value)
              }
            />

            <select
              className="form-input"
              value={outcomeFilter}
              onChange={(e) =>
                setOutcomeFilter(
                  e.target.value
                )
              }
            >

              <option value="All">
                All Assessment Outcomes
              </option>

              <option value="Healthy">
                Healthy
              </option>

              <option value="Suspected health issue">
                Suspected health issue
              </option>

              <option value="Requires monitoring">
                Requires monitoring
              </option>

              <option value="Requires sample collection">
                Requires sample collection
              </option>

              <option value="High-risk condition">
                High-risk condition
              </option>

              <option value="Requires Veterinarian attention">
                Requires Veterinarian attention
              </option>

              <option value="Needs Monitoring">
                Needs Monitoring
              </option>

              <option value="Escalation Required">
                Escalation Required
              </option>

            </select>

            <button
              type="button"
              className="btn-secondary-white-auto"
              onClick={handleResetFilters}
              style={{
                minWidth: '130px',
                height: '46px',
              }}
            >
              Reset Filters
            </button>

          </div>

        </div>

        {/* ======================================================
           EMPTY STATE
           ====================================================== */}

        {filteredAssessments.length === 0 ? (

          <div className="health-empty-card">

            <div className="health-empty-icon">
              <SummaryIcon type="monitoring" />
            </div>

            <h3 className="health-empty-title">
              No health assessments available
            </h3>

            <p className="health-empty-text">
              No clinical field health assessments
              have been logged for assigned livestock
              yet.
            </p>

            <button
              type="button"
              className="btn-primary-green-auto"
              onClick={() =>
                setIsNewAssessmentOpen(true)
              }
            >
              + Conduct Health Assessment
            </button>

          </div>

        ) : (

          /* ====================================================
             ASSESSMENT TABLE
             ==================================================== */

          <div className="health-table-card">

            <div className="health-table-scroll">

              <table className="health-table">

                <thead>

                  <tr>

                    <th>
                      ASSESSMENT ID
                    </th>

                    <th>
                      FARMER & VILLAGE
                    </th>

                    <th>
                      ANIMAL & SPECIES
                    </th>

                    <th>
                      OBSERVED SYMPTOMS
                    </th>

                    <th>
                      ASSESSMENT OUTCOME
                    </th>

                    <th>
                      DATE
                    </th>

                    <th
                      style={{
                        textAlign: 'right',
                      }}
                    >
                      ACTION
                    </th>

                  </tr>

                </thead>

                <tbody>

                  {filteredAssessments.map(
                    (item) => {

                      const isVetEscalation =
                        item.outcome.includes(
                          'Veterinarian'
                        ) ||
                        item.outcome.includes(
                          'High-risk'
                        );

                      const isSample =
                        item.outcome ===
                        'Requires sample collection';

                      return (
                        <tr
                          key={item.id}
                        >

                          {/* ID */}

                          <td>

                            <strong
                              style={{
                                color:
                                  '#102A43',
                              }}
                            >
                              {item.id}
                            </strong>

                          </td>

                          {/* FARMER */}

                          <td>

                            <strong
                              style={{
                                display:
                                  'block',
                                color:
                                  '#102A43',
                                marginBottom:
                                  '3px',
                              }}
                            >
                              {item.farmerName}
                            </strong>

                            <span
                              style={{
                                fontSize:
                                  '12px',
                                color:
                                  '#64748B',
                              }}
                            >
                              {item.village}
                            </span>

                          </td>

                          {/* ANIMAL */}

                          <td>

                            <strong
                              style={{
                                display:
                                  'block',
                                color:
                                  '#102A43',
                                marginBottom:
                                  '3px',
                              }}
                            >
                              {item.animalId}
                            </strong>

                            <span
                              style={{
                                fontSize:
                                  '12px',
                                color:
                                  '#64748B',
                              }}
                            >
                              {item.species}
                            </span>

                          </td>

                          {/* SYMPTOMS */}

                          <td>
                            {item.visibleSymptoms}
                          </td>

                          {/* OUTCOME */}

                          <td>

                            <span
                              className={`health-badge ${
                                item.outcome ===
                                'Healthy'
                                  ? 'health-badge-green'
                                  : isVetEscalation
                                  ? 'health-badge-red'
                                  : 'health-badge-orange'
                              }`}
                            >
                              {item.outcome}
                            </span>

                          </td>

                          {/* DATE */}

                          <td>
                            {item.date}
                          </td>

                          {/* ACTION */}

                          <td
                            style={{
                              textAlign:
                                'right',
                            }}
                          >

                            {isSample && (

                              <button
                                type="button"
                                className="btn-primary-green-auto"
                                style={{
                                  height:
                                    '34px',
                                  fontSize:
                                    '12px',
                                  padding:
                                    '0 13px',
                                }}
                                onClick={() =>
                                  navigate(
                                    '/paraveterinary/samples'
                                  )
                                }
                              >
                                Collect Sample
                              </button>

                            )}

                            {isVetEscalation && (

                              <button
                                type="button"
                                className="btn-primary-green-auto"
                                style={{
                                  height:
                                    '34px',
                                  fontSize:
                                    '12px',
                                  padding:
                                    '0 13px',
                                  background:
                                    '#EF4444',
                                }}
                                onClick={() =>
                                  navigate(
                                    '/paraveterinary/cases'
                                  )
                                }
                              >
                                Escalate to Vet
                              </button>

                            )}

                          </td>

                        </tr>
                      );
                    }
                  )}

                </tbody>

              </table>

            </div>

          </div>

        )}

        {/* ======================================================
           NEW HEALTH ASSESSMENT MODAL
           ====================================================== */}

        {isNewAssessmentOpen && (

          <div className="health-modal-overlay">

            <div className="health-modal">

              {/* HEADER */}

              <div className="health-modal-header">

                <h3 className="health-modal-title">
                  Conduct Field Health Assessment
                </h3>

                <button
                  type="button"
                  className="health-modal-close"
                  onClick={() =>
                    setIsNewAssessmentOpen(
                      false
                    )
                  }
                >
                  ✕
                </button>

              </div>

              {/* FORM */}

              <form
                onSubmit={
                  handleSaveAssessment
                }
              >

                {/* FARMER */}

                <div className="health-form-grid-2">

                  <div>

                    <label className="health-form-label">
                      Farmer Name *
                    </label>

                    <input
                      type="text"
                      className="form-input"
                      required
                      value={
                        form.farmerName
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          farmerName:
                            e.target.value,
                        })
                      }
                      placeholder="e.g. Ramesh Patil"
                    />

                  </div>

                  <div>

                    <label className="health-form-label">
                      Village *
                    </label>

                    <input
                      type="text"
                      className="form-input"
                      required
                      value={
                        form.village
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          village:
                            e.target.value,
                        })
                      }
                      placeholder="e.g. Sinnar"
                    />

                  </div>

                </div>

                {/* ANIMAL */}

                <div className="health-form-grid-3">

                  <div>

                    <label className="health-form-label">
                      Animal Tag / ID *
                    </label>

                    <input
                      type="text"
                      className="form-input"
                      required
                      value={
                        form.animalId
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          animalId:
                            e.target.value,
                        })
                      }
                      placeholder="e.g. TAG-001"
                    />

                  </div>

                  <div>

                    <label className="health-form-label">
                      Species *
                    </label>

                    <select
                      className="form-input"
                      value={
                        form.species
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          species:
                            e.target.value,
                        })
                      }
                    >

                      <option value="Cattle">
                        Cattle
                      </option>

                      <option value="Buffalo">
                        Buffalo
                      </option>

                      <option value="Goat">
                        Goat
                      </option>

                      <option value="Sheep">
                        Sheep
                      </option>

                      <option value="Poultry">
                        Poultry
                      </option>

                      <option value="Pig">
                        Pig
                      </option>

                      <option value="Other">
                        Other
                      </option>

                    </select>

                  </div>

                  <div>

                    <label className="health-form-label">
                      Affected Count
                    </label>

                    <input
                      type="number"
                      className="form-input"
                      min="1"
                      value={
                        form.affectedCount
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          affectedCount:
                            parseInt(
                              e.target.value,
                              10
                            ) || 1,
                        })
                      }
                    />

                  </div>

                </div>

                {/* SYMPTOMS */}

                <div className="health-form-group">

                  <label className="health-form-label">
                    Observed Field Symptoms *
                  </label>

                  <textarea
                    className="form-input"
                    required
                    value={
                      form.visibleSymptoms
                    }
                    onChange={(e) =>
                      setForm({
                        ...form,
                        visibleSymptoms:
                          e.target.value,
                      })
                    }
                    placeholder="
                      Describe fever, discharge, coughing,
                      lameness, appetite...
                    "
                  />

                </div>

                {/* VITALS */}

                <div className="health-form-grid-3">

                  <div>

                    <label className="health-form-label">
                      Body Temp / Vitals
                    </label>

                    <input
                      type="text"
                      className="form-input"
                      value={
                        form.temperature
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          temperature:
                            e.target.value,
                        })
                      }
                      placeholder="101.5°F"
                    />

                  </div>

                  <div>

                    <label className="health-form-label">
                      Appetite / Intake
                    </label>

                    <input
                      type="text"
                      className="form-input"
                      value={
                        form.appetiteFeed
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          appetiteFeed:
                            e.target.value,
                        })
                      }
                      placeholder="Reduced Intake"
                    />

                  </div>

                  <div>

                    <label className="health-form-label">
                      General Condition
                    </label>

                    <input
                      type="text"
                      className="form-input"
                      value={
                        form.generalCondition
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          generalCondition:
                            e.target.value,
                        })
                      }
                      placeholder="Lethargic"
                    />

                  </div>

                </div>

                {/* OUTCOME */}

                <div className="health-form-group">

                  <label className="health-form-label">
                    Assessment Outcome *
                  </label>

                  <select
                    className="form-input"
                    value={
                      form.outcome
                    }
                    onChange={(e) =>
                      setForm({
                        ...form,
                        outcome:
                          e.target.value,
                      })
                    }
                  >

                    <option value="Healthy">
                      Healthy
                    </option>

                    <option value="Suspected health issue">
                      Suspected health issue
                    </option>

                    <option value="Requires monitoring">
                      Requires monitoring
                    </option>

                    <option value="Requires sample collection">
                      Requires sample collection
                    </option>

                    <option value="High-risk condition">
                      High-risk condition
                    </option>

                    <option value="Requires Veterinarian attention">
                      Requires Veterinarian attention
                    </option>

                  </select>

                </div>

                {/* ACTIONS */}

                <div className="health-modal-actions">

                  <button
                    type="button"
                    className="btn-secondary-white-auto"
                    onClick={() =>
                      setIsNewAssessmentOpen(
                        false
                      )
                    }
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="btn-primary-green-auto"
                  >
                    Save Health Assessment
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

export default HealthAssessment;