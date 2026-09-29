import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import ParaveterinarySidebar from "../../components/paraveterinary/ParaveterinarySidebar";
import { useAuth } from "../../context/AuthContext";
import { paravetDataService } from "../../services/paravetDataService";

/* ============================================================
   FIELD VISITS
   ============================================================ */

const FieldVisits = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [visits, setVisits] = useState([]);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");

  const [activeMetric, setActiveMetric] = useState("all");

  const [isAddVisitOpen, setIsAddVisitOpen] = useState(false);
  const [selectedVisit, setSelectedVisit] = useState(null);

  const [newVisitForm, setNewVisitForm] = useState({
    caseId: "",
    farmerName: "",
    village: "",
    animalId: "",
    visitType: "Health assessment",
    priority: "Medium",
    scheduledDate: new Date().toISOString().split("T")[0],
    scheduledTime: "10:00 AM",
    reason: "",
  });

  /* ============================================================
     LOAD VISITS
     ============================================================ */

  useEffect(() => {
    if (!user?.id) return;

    const data = paravetDataService.getVisits(user.id);

    setVisits(Array.isArray(data) ? data : []);
  }, [user]);

  /* ============================================================
     CREATE VISIT
     ============================================================ */

  const handleCreateVisit = (e) => {
    e.preventDefault();

    if (!newVisitForm.farmerName || !newVisitForm.village) {
      return;
    }

    const newRecord = {
      id: `VST-${Math.floor(1000 + Math.random() * 9000)}`,
      ...newVisitForm,
      status: "Scheduled",
      createdAt: new Date().toISOString().split("T")[0],
    };

    const updated = [newRecord, ...visits];

    setVisits(updated);

    if (user?.id) {
      paravetDataService.saveVisits(user.id, updated);
    }

    setIsAddVisitOpen(false);

    setNewVisitForm({
      caseId: "",
      farmerName: "",
      village: "",
      animalId: "",
      visitType: "Health assessment",
      priority: "Medium",
      scheduledDate: new Date().toISOString().split("T")[0],
      scheduledTime: "10:00 AM",
      reason: "",
    });

    setActiveMetric("all");
    setStatusFilter("All");
    setTypeFilter("All");
    setSearchTerm("");
  };

  /* ============================================================
     UPDATE STATUS
     ============================================================ */

  const handleUpdateStatus = (visitId, newStatus) => {
    const updated = visits.map((visit) =>
      visit.id === visitId
        ? {
            ...visit,
            status: newStatus,
          }
        : visit
    );

    setVisits(updated);

    if (user?.id) {
      paravetDataService.saveVisits(user.id, updated);
    }

    setSelectedVisit((previous) =>
      previous && previous.id === visitId
        ? {
            ...previous,
            status: newStatus,
          }
        : previous
    );
  };

  /* ============================================================
     COUNTS
     ============================================================ */

  const today = new Date().toISOString().split("T")[0];

  const total = visits.length;

  const todayCount = visits.filter(
    (visit) => visit.scheduledDate === today
  ).length;

  const pendingCount = visits.filter(
    (visit) =>
      visit.status === "Scheduled" ||
      visit.status === "Pending"
  ).length;

  const inProgressCount = visits.filter(
    (visit) => visit.status === "In Progress"
  ).length;

  const completedCount = visits.filter(
    (visit) => visit.status === "Completed"
  ).length;

  /* ============================================================
     METRIC CLICK
     ============================================================ */

  const handleMetricClick = (metric) => {
    setSearchTerm("");
    setTypeFilter("All");

    switch (metric) {
      case "all":
        setActiveMetric("all");
        setStatusFilter("All");
        break;

      case "today":
        setActiveMetric("today");
        setStatusFilter("All");
        break;

      case "pending":
        setActiveMetric("pending");
        setStatusFilter("All");
        break;

      case "progress":
        setActiveMetric("progress");
        setStatusFilter("In Progress");
        break;

      case "completed":
        setActiveMetric("completed");
        setStatusFilter("Completed");
        break;

      default:
        setActiveMetric("all");
        setStatusFilter("All");
    }
  };

  /* ============================================================
     FILTERED VISITS
     ============================================================ */

  const filteredVisits = useMemo(() => {
    return visits.filter((item) => {
      /* Status filter */
      if (
        statusFilter !== "All" &&
        item.status !== statusFilter
      ) {
        return false;
      }

      /* Visit type filter */
      if (
        typeFilter !== "All" &&
        item.visitType !== typeFilter
      ) {
        return false;
      }

      /* Metric filters */
      if (activeMetric === "today") {
        if (item.scheduledDate !== today) {
          return false;
        }
      }

      if (activeMetric === "pending") {
        if (
          item.status !== "Scheduled" &&
          item.status !== "Pending"
        ) {
          return false;
        }
      }

      if (activeMetric === "progress") {
        if (item.status !== "In Progress") {
          return false;
        }
      }

      if (activeMetric === "completed") {
        if (item.status !== "Completed") {
          return false;
        }
      }

      /* Search */
      if (searchTerm.trim()) {
        const query = searchTerm.trim().toLowerCase();

        const searchableText = [
          item.id,
          item.caseId,
          item.farmerName,
          item.village,
          item.animalId,
          item.visitType,
          item.reason,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        if (!searchableText.includes(query)) {
          return false;
        }
      }

      return true;
    });
  }, [
    visits,
    searchTerm,
    statusFilter,
    typeFilter,
    activeMetric,
    today,
  ]);

  /* ============================================================
     RESET
     ============================================================ */

  const handleReset = () => {
    setSearchTerm("");
    setStatusFilter("All");
    setTypeFilter("All");
    setActiveMetric("all");
  };

  /* ============================================================
     SVG ICONS
     ============================================================ */

  const Icons = {
    visits: (
      <svg
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="4" y="5" width="16" height="15" rx="2" />
        <path d="M8 3v4M16 3v4M4 9h16" />
        <path d="M8 13h3M8 16h5" />
      </svg>
    ),

    today: (
      <svg
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="4" y="5" width="16" height="15" rx="2" />
        <path d="M8 3v4M16 3v4M4 9h16" />
        <path d="M8 13h.01M12 13h.01M16 13h.01M8 16h.01M12 16h.01" />
      </svg>
    ),

    pending: (
      <svg
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 7v5l3 2" />
      </svg>
    ),

    progress: (
      <svg
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M4 12a8 8 0 1 0 2.34-5.66" />
        <path d="M4 5v7h7" />
      </svg>
    ),

    completed: (
      <svg
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="8.5" />
        <path d="m8.5 12 2.3 2.3 4.7-5" />
      </svg>
    ),

    location: (
      <svg
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </svg>
    ),

    vehicle: (
      <svg
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M5 17h14" />
        <path d="m6 17-1-5 2-5h10l2 5-1 5" />
        <path d="M7 7h10" />
        <circle cx="7.5" cy="17" r="1.5" />
        <circle cx="16.5" cy="17" r="1.5" />
      </svg>
    ),

    close: (
      <svg
        viewBox="0 0 24 24"
        width="19"
        height="19"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="m7 7 10 10M17 7 7 17" />
      </svg>
    ),

    arrow: (
      <svg
        viewBox="0 0 24 24"
        width="19"
        height="19"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M5 12h13" />
        <path d="m13 6 6 6-6 6" />
      </svg>
    ),
  };

  /* ============================================================
     SUMMARY CARD
     ============================================================ */

  const SummaryCard = ({
    metric,
    icon,
    value,
    title,
    tone,
  }) => {
    const isActive = activeMetric === metric;

    return (
      <button
        type="button"
        className={`jr-visit-summary-card ${tone} ${
          isActive ? "active" : ""
        }`}
        onClick={() => handleMetricClick(metric)}
        aria-label={`View ${title}`}
        aria-pressed={isActive}
      >
        <div className="jr-visit-card-icon">
          {icon}
        </div>

        <div className="jr-visit-card-content">
          <div className="jr-visit-card-value">
            {value}
          </div>

          <div className="jr-visit-card-title">
            {title}
          </div>
        </div>

        <div className="jr-visit-card-arrow">
          {Icons.arrow}
        </div>
      </button>
    );
  };

  /* ============================================================
     PAGE
     ============================================================ */

  return (
    <>
      <style>{`
        /* =====================================================
           FIELD VISITS PAGE
           ===================================================== */

        .jr-field-visits-page {
          min-height: 100vh;
          background: #f5faf7;
        }

        .jr-field-visits-main {
          min-height: 100vh;
        }

        /* =====================================================
           SUMMARY CARDS
           ===================================================== */

        .jr-visit-summary-grid {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 18px;
          margin-bottom: 24px;
        }

        .jr-visit-summary-card {
          position: relative;
          width: 100%;
          min-height: 140px;
          padding: 20px;
          border: 1px solid #e2e8f0;
          border-radius: 18px;
          background: #ffffff;

          display: flex;
          align-items: center;
          gap: 14px;

          text-align: left;
          font-family: inherit;
          cursor: pointer;

          transition:
            transform 0.18s ease,
            box-shadow 0.18s ease,
            border-color 0.18s ease,
            background 0.18s ease;
        }

        .jr-visit-summary-card:hover {
          transform: translateY(-3px);
          border-color: #00a651;
          box-shadow: 0 10px 25px rgba(15, 23, 42, 0.08);
        }

        .jr-visit-summary-card:focus-visible {
          outline: 3px solid rgba(0, 166, 81, 0.2);
          outline-offset: 2px;
        }

        .jr-visit-summary-card.active {
          border-color: #00a651;
          box-shadow: 0 8px 24px rgba(0, 166, 81, 0.14);
          background: #fcfffd;
        }

        /* =====================================================
           ICON BOX
           ===================================================== */

        .jr-visit-card-icon {
          width: 46px;
          height: 46px;
          min-width: 46px;

          border-radius: 13px;

          display: flex;
          align-items: center;
          justify-content: center;

          background: #eaf8f0;
          color: #00a651;
        }

        .jr-visit-summary-card.blue .jr-visit-card-icon {
          background: #edf4ff;
          color: #2563eb;
        }

        .jr-visit-summary-card.amber .jr-visit-card-icon {
          background: #fff8e8;
          color: #d97706;
        }

        .jr-visit-summary-card.orange .jr-visit-card-icon {
          background: #fff2e8;
          color: #ea580c;
        }

        .jr-visit-summary-card.completed .jr-visit-card-icon {
          background: #eef6ff;
          color: #2563eb;
        }

        /* =====================================================
           CARD TEXT
           ===================================================== */

        .jr-visit-card-content {
          min-width: 0;
        }

        .jr-visit-card-value {
          color: #102a43;
          font-size: 25px;
          line-height: 1.1;
          font-weight: 800;
        }

        .jr-visit-card-title {
          margin-top: 6px;
          color: #52667a;
          font-size: 14px;
          line-height: 1.25;
          font-weight: 700;
        }

        .jr-visit-card-arrow {
          position: absolute;
          top: 14px;
          right: 16px;

          display: flex;
          align-items: center;
          justify-content: center;

          color: #94a3b8;
        }

        .jr-visit-summary-card:hover .jr-visit-card-arrow,
        .jr-visit-summary-card.active .jr-visit-card-arrow {
          color: #00a651;
        }

        /* =====================================================
           VISIT TABLE
           ===================================================== */

        .jr-field-visits-table-card {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 18px;
          overflow: hidden;
          box-shadow: 0 5px 18px rgba(15, 23, 42, 0.04);
        }

        .jr-field-visits-table-header {
          padding: 20px 24px;

          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;

          border-bottom: 1px solid #e5e7eb;
        }

        .jr-field-visits-table-title {
          margin: 0;
          color: #102a43;
          font-size: 18px;
          font-weight: 800;
        }

        .jr-field-visits-table-subtitle {
          margin: 5px 0 0;
          color: #64748b;
          font-size: 13px;
        }

        .jr-field-visits-count {
          padding: 7px 12px;
          border-radius: 999px;
          background: #eaf8f0;
          color: #008c45;
          font-size: 12px;
          font-weight: 800;
          white-space: nowrap;
        }

        .jr-field-visits-table-wrap {
          width: 100%;
          overflow-x: auto;
        }

        .jr-field-visits-table {
          width: 100%;
          min-width: 1050px;
          border-collapse: collapse;
        }

        .jr-field-visits-table th {
          padding: 13px 18px;
          background: #f8fafc;
          color: #64748b;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 0.04em;
          text-align: left;
          white-space: nowrap;
        }

        .jr-field-visits-table td {
          padding: 17px 18px;
          border-top: 1px solid #edf2f7;
          color: #334155;
          font-size: 13px;
          vertical-align: middle;
        }

        .jr-field-visits-table tbody tr {
          transition: background 0.15s ease;
        }

        .jr-field-visits-table tbody tr:hover {
          background: #fbfefc;
        }

        .jr-visit-id {
          color: #102a43;
          font-weight: 800;
        }

        .jr-visit-primary {
          display: block;
          color: #102a43;
          font-weight: 750;
        }

        .jr-visit-secondary {
          display: block;
          margin-top: 4px;
          color: #64748b;
          font-size: 12px;
        }

        .jr-visit-type-pill {
          display: inline-flex;
          align-items: center;

          max-width: 220px;
          padding: 6px 10px;

          border-radius: 999px;

          background: #f1f5f9;
          color: #475569;

          font-size: 11px;
          font-weight: 750;
        }

        /* =====================================================
           BADGES
           ===================================================== */

        .jr-visit-badge {
          display: inline-flex;
          align-items: center;
          justify-content: center;

          padding: 6px 10px;
          border-radius: 999px;

          font-size: 11px;
          font-weight: 800;
          white-space: nowrap;
        }

        .jr-visit-badge.green {
          background: #eaf8f0;
          color: #008c45;
        }

        .jr-visit-badge.blue {
          background: #eaf3ff;
          color: #2563eb;
        }

        .jr-visit-badge.orange {
          background: #fff3e6;
          color: #c56a00;
        }

        .jr-visit-badge.red {
          background: #fff0f0;
          color: #dc2626;
        }

        /* =====================================================
           ACTION BUTTONS
           ===================================================== */

        .jr-visit-action-row {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 7px;
          flex-wrap: wrap;
        }

        .jr-visit-view-btn {
          height: 34px;
          padding: 0 11px;

          border: 1px solid #dbe4ec;
          border-radius: 9px;

          background: #ffffff;
          color: #102a43;

          font-size: 12px;
          font-weight: 800;

          cursor: pointer;
          transition: all 0.16s ease;
        }

        .jr-visit-view-btn:hover {
          background: #f8fafc;
          border-color: #00a651;
          color: #008c45;
        }

        .jr-visit-start-btn,
        .jr-visit-complete-btn {
          height: 34px;
          padding: 0 12px;

          border: 1px solid #00a651;
          border-radius: 9px;

          background: #00a651;
          color: #ffffff;

          font-size: 12px;
          font-weight: 800;

          cursor: pointer;
          transition: all 0.16s ease;
        }

        .jr-visit-start-btn:hover {
          background: #008c45;
        }

        .jr-visit-complete-btn {
          background: #0284c7;
          border-color: #0284c7;
        }

        .jr-visit-complete-btn:hover {
          background: #0369a1;
        }

        /* =====================================================
           EMPTY STATE
           ===================================================== */

        .jr-visit-empty {
          padding: 70px 24px;
          text-align: center;
        }

        .jr-visit-empty-icon {
          width: 68px;
          height: 68px;
          margin: 0 auto 16px;

          border-radius: 20px;

          display: flex;
          align-items: center;
          justify-content: center;

          background: #eaf8f0;
          color: #00a651;
        }

        .jr-visit-empty-icon svg {
          width: 34px;
          height: 34px;
        }

        .jr-visit-empty h3 {
          margin: 0 0 7px;
          color: #102a43;
          font-size: 20px;
          font-weight: 800;
        }

        .jr-visit-empty p {
          margin: 0 auto 20px;
          max-width: 550px;
          color: #64748b;
          font-size: 14px;
          line-height: 1.6;
        }

        /* =====================================================
           MODAL
           ===================================================== */

        .jr-visit-modal-overlay {
          position: fixed;
          inset: 0;
          z-index: 10000;

          display: flex;
          align-items: center;
          justify-content: center;

          padding: 20px;

          background: rgba(15, 23, 42, 0.62);
        }

        .jr-visit-modal {
          width: min(650px, 100%);
          max-height: 90vh;
          overflow-y: auto;

          background: #ffffff;
          border-radius: 20px;

          box-shadow: 0 25px 70px rgba(15, 23, 42, 0.25);
        }

        .jr-visit-modal-header {
          padding: 22px 24px;

          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 15px;

          border-bottom: 1px solid #e5e7eb;
        }

        .jr-visit-modal-header h3 {
          margin: 0;
          color: #102a43;
          font-size: 20px;
          font-weight: 800;
        }

        .jr-visit-modal-header p {
          margin: 6px 0 0;
          color: #64748b;
          font-size: 13px;
        }

        .jr-visit-close {
          width: 36px;
          height: 36px;

          border: none;
          border-radius: 9px;

          background: #f1f5f9;
          color: #334155;

          display: flex;
          align-items: center;
          justify-content: center;

          cursor: pointer;
        }

        .jr-visit-close:hover {
          background: #e2e8f0;
        }

        .jr-visit-modal-body {
          padding: 24px;
        }

        .jr-visit-detail-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }

        .jr-visit-detail {
          padding: 14px;
          border-radius: 12px;
          background: #f8fafc;
        }

        .jr-visit-detail.full {
          grid-column: 1 / -1;
        }

        .jr-visit-detail-label {
          display: block;
          margin-bottom: 5px;

          color: #64748b;
          font-size: 11px;
          font-weight: 800;
          text-transform: uppercase;
        }

        .jr-visit-detail-value {
          color: #102a43;
          font-size: 14px;
          font-weight: 700;
          line-height: 1.5;
        }

        .jr-visit-modal-actions {
          margin-top: 22px;
          padding-top: 20px;
          border-top: 1px solid #e5e7eb;
        }

        .jr-visit-modal-actions h4 {
          margin: 0 0 12px;
          color: #102a43;
          font-size: 14px;
        }

        .jr-visit-modal-action-row {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }

        .jr-visit-modal-action {
          height: 38px;
          padding: 0 14px;

          border: 1px solid #dbe4ec;
          border-radius: 9px;

          background: #ffffff;
          color: #102a43;

          font-size: 12px;
          font-weight: 800;

          cursor: pointer;
        }

        .jr-visit-modal-action:hover {
          background: #f8fafc;
        }

        .jr-visit-modal-action.primary {
          background: #00a651;
          border-color: #00a651;
          color: #ffffff;
        }

        .jr-visit-modal-action.primary:hover {
          background: #008c45;
        }

        .jr-visit-modal-action.complete {
          background: #0284c7;
          border-color: #0284c7;
          color: #ffffff;
        }

        .jr-visit-modal-action.complete:hover {
          background: #0369a1;
        }

        .jr-visit-modal-action.danger {
          border-color: #fecaca;
          color: #dc2626;
        }

        /* =====================================================
           RESPONSIVE
           ===================================================== */

        @media (max-width: 1200px) {
          .jr-visit-summary-grid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
        }

        @media (max-width: 900px) {
          .jr-visit-summary-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 760px) {
          .jr-visit-detail-grid {
            grid-template-columns: 1fr;
          }

          .jr-visit-detail.full {
            grid-column: auto;
          }

          .jr-field-visits-table-header {
            align-items: flex-start;
            flex-direction: column;
          }
        }

        @media (max-width: 560px) {
          .jr-visit-summary-grid {
            grid-template-columns: 1fr;
          }

          .jr-visit-summary-card {
            min-height: 100px;
          }
        }
      `}</style>

      <div className="farmer-dashboard-layout jr-field-visits-page">
        {/* ====================================================
            SIDEBAR
            ==================================================== */}

        <ParaveterinarySidebar />

        {/* ====================================================
            MAIN
            ==================================================== */}

        <main className="farmer-main-content jr-field-visits-main">
          {/* ==================================================
              HEADER
              ================================================== */}

          <header
            className="farmer-top-header flex-between"
            style={{
              marginBottom: "24px",
            }}
          >
            <div>
              <h1 className="farmer-header-title">
                <span
                  style={{
                    display: "inline-flex",
                    marginRight: "9px",
                    color: "#00a651",
                    verticalAlign: "middle",
                  }}
                >
                  {Icons.vehicle}
                </span>
                Field Visits
              </h1>

              <p className="farmer-header-sub">
                Schedule, track and complete farm visits for
                livestock verification and care.
              </p>
            </div>

            <button
              type="button"
              className="btn-primary-green-auto"
              onClick={() => setIsAddVisitOpen(true)}
            >
              + Schedule Field Visit
            </button>
          </header>

          {/* ==================================================
              SUMMARY CARDS
              ================================================== */}

          <div className="jr-visit-summary-grid">
            <SummaryCard
              metric="all"
              icon={Icons.visits}
              value={total}
              title="Total Field Visits"
              tone="green"
            />

            <SummaryCard
              metric="today"
              icon={Icons.today}
              value={todayCount}
              title="Today's Visits"
              tone="blue"
            />

            <SummaryCard
              metric="pending"
              icon={Icons.pending}
              value={pendingCount}
              title="Pending Visits"
              tone="amber"
            />

            <SummaryCard
              metric="progress"
              icon={Icons.progress}
              value={inProgressCount}
              title="In Progress"
              tone="orange"
            />

            <SummaryCard
              metric="completed"
              icon={Icons.completed}
              value={completedCount}
              title="Completed Visits"
              tone="completed"
            />
          </div>

          {/* ==================================================
              SEARCH + FILTERS
              ================================================== */}

          <div
            className="health-card-container"
            style={{
              marginBottom: "24px",
            }}
          >
            <div
              className="jr-visit-filter-grid"
              style={{
                display: "grid",
                gridTemplateColumns: "2fr 1fr 1fr auto",
                gap: "14px",
              }}
            >
              <input
                type="text"
                className="form-input"
                placeholder="Search by Visit ID, Farmer, Village, or Animal ID..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setActiveMetric("all");
                }}
              />

              <select
                className="form-input"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setActiveMetric("all");
                }}
              >
                <option value="All">All Statuses</option>
                <option value="Scheduled">Scheduled</option>
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>

              <select
                className="form-input"
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value);
                  setActiveMetric("all");
                }}
              >
                <option value="All">All Visit Types</option>
                <option value="New case visit">
                  New case visit
                </option>
                <option value="Health assessment">
                  Health assessment
                </option>
                <option value="Verification visit">
                  Verification visit
                </option>
                <option value="Follow-up visit">
                  Follow-up visit
                </option>
                <option value="Sample collection visit">
                  Sample collection visit
                </option>
                <option value="Vaccination visit">
                  Vaccination visit
                </option>
              </select>

              <button
                type="button"
                className="btn-secondary-white-auto"
                onClick={handleReset}
              >
                Reset
              </button>
            </div>
          </div>

          {/* ==================================================
              VISITS LIST
              ================================================== */}

          {filteredVisits.length === 0 ? (
            <div className="jr-field-visits-table-card">
              <div className="jr-visit-empty">
                <div className="jr-visit-empty-icon">
                  {Icons.vehicle}
                </div>

                <h3>
                  {visits.length === 0
                    ? "No field visits scheduled"
                    : "No visits match your filters"}
                </h3>

                <p>
                  {visits.length === 0
                    ? "You currently have no scheduled or completed field visits recorded."
                    : "Try changing your search or filters to find the field visit you are looking for."}
                </p>

                {visits.length === 0 ? (
                  <button
                    type="button"
                    className="btn-primary-green-auto"
                    onClick={() => setIsAddVisitOpen(true)}
                  >
                    + Schedule Field Visit
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn-secondary-white-auto"
                    onClick={handleReset}
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="jr-field-visits-table-card">
              {/* TABLE HEADER */}

              <div className="jr-field-visits-table-header">
                <div>
                  <h3 className="jr-field-visits-table-title">
                    Field Visits
                  </h3>

                  <p className="jr-field-visits-table-subtitle">
                    Select a visit to view details and take
                    action.
                  </p>
                </div>

                <span className="jr-field-visits-count">
                  {filteredVisits.length} visits found
                </span>
              </div>

              {/* TABLE */}

              <div className="jr-field-visits-table-wrap">
                <table className="jr-field-visits-table">
                  <thead>
                    <tr>
                      <th>VISIT ID</th>
                      <th>FARMER & LOCATION</th>
                      <th>VISIT TYPE</th>
                      <th>PRIORITY</th>
                      <th>DATE & TIME</th>
                      <th>STATUS</th>
                      <th style={{ textAlign: "right" }}>
                        ACTION
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredVisits.map((item) => (
                      <tr key={item.id}>
                        {/* VISIT ID */}

                        <td>
                          <span className="jr-visit-id">
                            {item.id}
                          </span>

                          {item.caseId && (
                            <span className="jr-visit-secondary">
                              Case: {item.caseId}
                            </span>
                          )}
                        </td>

                        {/* FARMER */}

                        <td>
                          <span className="jr-visit-primary">
                            {item.farmerName || "—"}
                          </span>

                          <span className="jr-visit-secondary">
                            {item.village || "—"}
                          </span>
                        </td>

                        {/* TYPE */}

                        <td>
                          <span className="jr-visit-type-pill">
                            {item.visitType || "General visit"}
                          </span>
                        </td>

                        {/* PRIORITY */}

                        <td>
                          <span
                            className={`jr-visit-badge ${
                              item.priority === "High" ||
                              item.priority === "Urgent"
                                ? "red"
                                : item.priority === "Medium"
                                ? "orange"
                                : "blue"
                            }`}
                          >
                            {item.priority || "Medium"}
                          </span>
                        </td>

                        {/* DATE */}

                        <td>
                          <span className="jr-visit-primary">
                            {item.scheduledDate || "—"}
                          </span>

                          <span className="jr-visit-secondary">
                            {item.scheduledTime || "—"}
                          </span>
                        </td>

                        {/* STATUS */}

                        <td>
                          <span
                            className={`jr-visit-badge ${
                              item.status === "Completed"
                                ? "green"
                                : item.status === "Cancelled"
                                ? "red"
                                : item.status === "In Progress"
                                ? "orange"
                                : "blue"
                            }`}
                          >
                            {item.status || "Scheduled"}
                          </span>
                        </td>

                        {/* ACTION */}

                        <td>
                          <div className="jr-visit-action-row">
                            <button
                              type="button"
                              className="jr-visit-view-btn"
                              onClick={() =>
                                setSelectedVisit(item)
                              }
                            >
                              View
                            </button>

                            {item.status === "Scheduled" ||
                            item.status === "Pending" ? (
                              <button
                                type="button"
                                className="jr-visit-start-btn"
                                onClick={() =>
                                  handleUpdateStatus(
                                    item.id,
                                    "In Progress"
                                  )
                                }
                              >
                                Start
                              </button>
                            ) : null}

                            {item.status === "In Progress" ? (
                              <button
                                type="button"
                                className="jr-visit-complete-btn"
                                onClick={() =>
                                  handleUpdateStatus(
                                    item.id,
                                    "Completed"
                                  )
                                }
                              >
                                Complete
                              </button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ========================================================
          SCHEDULE VISIT MODAL
          ======================================================== */}

      {isAddVisitOpen && (
        <div
          className="jr-visit-modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setIsAddVisitOpen(false);
            }
          }}
        >
          <div className="jr-visit-modal">
            <div className="jr-visit-modal-header">
              <div>
                <h3>Schedule Field Visit</h3>
                <p>
                  Create a new field visit for livestock
                  verification and care.
                </p>
              </div>

              <button
                type="button"
                className="jr-visit-close"
                onClick={() =>
                  setIsAddVisitOpen(false)
                }
                aria-label="Close"
              >
                {Icons.close}
              </button>
            </div>

            <div className="jr-visit-modal-body">
              <form onSubmit={handleCreateVisit}>
                {/* FARMER */}

                <div
                  className="form-group"
                  style={{ marginBottom: "14px" }}
                >
                  <label className="form-label">
                    Farmer Name *
                  </label>

                  <input
                    type="text"
                    className="form-input"
                    required
                    value={newVisitForm.farmerName}
                    onChange={(e) =>
                      setNewVisitForm({
                        ...newVisitForm,
                        farmerName: e.target.value,
                      })
                    }
                    placeholder="e.g. Ramesh Patil"
                  />
                </div>

                {/* VILLAGE + ANIMAL */}

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "1fr 1fr",
                    gap: "12px",
                    marginBottom: "14px",
                  }}
                >
                  <div>
                    <label className="form-label">
                      Village / Location *
                    </label>

                    <input
                      type="text"
                      className="form-input"
                      required
                      value={newVisitForm.village}
                      onChange={(e) =>
                        setNewVisitForm({
                          ...newVisitForm,
                          village: e.target.value,
                        })
                      }
                      placeholder="e.g. Sinnar"
                    />
                  </div>

                  <div>
                    <label className="form-label">
                      Animal ID
                    </label>

                    <input
                      type="text"
                      className="form-input"
                      value={newVisitForm.animalId}
                      onChange={(e) =>
                        setNewVisitForm({
                          ...newVisitForm,
                          animalId: e.target.value,
                        })
                      }
                      placeholder="e.g. COW-102"
                    />
                  </div>
                </div>

                {/* VISIT TYPE + PRIORITY */}

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "1fr 1fr",
                    gap: "12px",
                    marginBottom: "14px",
                  }}
                >
                  <div>
                    <label className="form-label">
                      Visit Type
                    </label>

                    <select
                      className="form-input"
                      value={newVisitForm.visitType}
                      onChange={(e) =>
                        setNewVisitForm({
                          ...newVisitForm,
                          visitType: e.target.value,
                        })
                      }
                    >
                      <option value="New case visit">
                        New case visit
                      </option>

                      <option value="Health assessment">
                        Health assessment
                      </option>

                      <option value="Verification visit">
                        Verification visit
                      </option>

                      <option value="Follow-up visit">
                        Follow-up visit
                      </option>

                      <option value="Sample collection visit">
                        Sample collection visit
                      </option>

                      <option value="Vaccination visit">
                        Vaccination visit
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="form-label">
                      Priority
                    </label>

                    <select
                      className="form-input"
                      value={newVisitForm.priority}
                      onChange={(e) =>
                        setNewVisitForm({
                          ...newVisitForm,
                          priority: e.target.value,
                        })
                      }
                    >
                      <option value="High">
                        High
                      </option>

                      <option value="Medium">
                        Medium
                      </option>

                      <option value="Low">
                        Low
                      </option>
                    </select>
                  </div>
                </div>

                {/* DATE + TIME */}

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "1fr 1fr",
                    gap: "12px",
                    marginBottom: "14px",
                  }}
                >
                  <div>
                    <label className="form-label">
                      Date *
                    </label>

                    <input
                      type="date"
                      className="form-input"
                      required
                      value={
                        newVisitForm.scheduledDate
                      }
                      onChange={(e) =>
                        setNewVisitForm({
                          ...newVisitForm,
                          scheduledDate:
                            e.target.value,
                        })
                      }
                    />
                  </div>

                  <div>
                    <label className="form-label">
                      Time
                    </label>

                    <input
                      type="text"
                      className="form-input"
                      value={
                        newVisitForm.scheduledTime
                      }
                      onChange={(e) =>
                        setNewVisitForm({
                          ...newVisitForm,
                          scheduledTime:
                            e.target.value,
                        })
                      }
                      placeholder="10:00 AM"
                    />
                  </div>
                </div>

                {/* REASON */}

                <div
                  className="form-group"
                  style={{ marginBottom: "8px" }}
                >
                  <label className="form-label">
                    Visit Reason
                  </label>

                  <textarea
                    className="form-input"
                    rows="3"
                    value={newVisitForm.reason}
                    onChange={(e) =>
                      setNewVisitForm({
                        ...newVisitForm,
                        reason: e.target.value,
                      })
                    }
                    placeholder="Describe the purpose of this field visit..."
                    style={{
                      resize: "vertical",
                      minHeight: "90px",
                    }}
                  />
                </div>

                {/* FORM ACTIONS */}

                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    gap: "12px",
                    marginTop: "22px",
                  }}
                >
                  <button
                    type="button"
                    className="btn-secondary-white-auto"
                    onClick={() =>
                      setIsAddVisitOpen(false)
                    }
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="btn-primary-green-auto"
                  >
                    Save & Schedule Visit
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          VISIT DETAILS MODAL
          ======================================================== */}

      {selectedVisit && (
        <div
          className="jr-visit-modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setSelectedVisit(null);
            }
          }}
        >
          <div className="jr-visit-modal">
            {/* HEADER */}

            <div className="jr-visit-modal-header">
              <div>
                <h3>Field Visit Details</h3>

                <p>
                  {selectedVisit.id}
                </p>
              </div>

              <button
                type="button"
                className="jr-visit-close"
                onClick={() =>
                  setSelectedVisit(null)
                }
                aria-label="Close"
              >
                {Icons.close}
              </button>
            </div>

            {/* BODY */}

            <div className="jr-visit-modal-body">
              <div className="jr-visit-detail-grid">
                {/* FARMER */}

                <div className="jr-visit-detail">
                  <span className="jr-visit-detail-label">
                    Farmer
                  </span>

                  <span className="jr-visit-detail-value">
                    {selectedVisit.farmerName || "—"}
                  </span>
                </div>

                {/* LOCATION */}

                <div className="jr-visit-detail">
                  <span className="jr-visit-detail-label">
                    Village / Location
                  </span>

                  <span className="jr-visit-detail-value">
                    {selectedVisit.village || "—"}
                  </span>
                </div>

                {/* ANIMAL */}

                <div className="jr-visit-detail">
                  <span className="jr-visit-detail-label">
                    Animal ID
                  </span>

                  <span className="jr-visit-detail-value">
                    {selectedVisit.animalId ||
                      "Not tagged"}
                  </span>
                </div>

                {/* CASE */}

                <div className="jr-visit-detail">
                  <span className="jr-visit-detail-label">
                    Case ID
                  </span>

                  <span className="jr-visit-detail-value">
                    {selectedVisit.caseId || "—"}
                  </span>
                </div>

                {/* VISIT TYPE */}

                <div className="jr-visit-detail">
                  <span className="jr-visit-detail-label">
                    Visit Type
                  </span>

                  <span className="jr-visit-detail-value">
                    {selectedVisit.visitType ||
                      "General visit"}
                  </span>
                </div>

                {/* PRIORITY */}

                <div className="jr-visit-detail">
                  <span className="jr-visit-detail-label">
                    Priority
                  </span>

                  <span className="jr-visit-detail-value">
                    {selectedVisit.priority ||
                      "Medium"}
                  </span>
                </div>

                {/* DATE */}

                <div className="jr-visit-detail">
                  <span className="jr-visit-detail-label">
                    Scheduled Date
                  </span>

                  <span className="jr-visit-detail-value">
                    {selectedVisit.scheduledDate ||
                      "—"}
                  </span>
                </div>

                {/* TIME */}

                <div className="jr-visit-detail">
                  <span className="jr-visit-detail-label">
                    Scheduled Time
                  </span>

                  <span className="jr-visit-detail-value">
                    {selectedVisit.scheduledTime ||
                      "—"}
                  </span>
                </div>

                {/* STATUS */}

                <div className="jr-visit-detail">
                  <span className="jr-visit-detail-label">
                    Status
                  </span>

                  <span className="jr-visit-detail-value">
                    {selectedVisit.status ||
                      "Scheduled"}
                  </span>
                </div>

                {/* CREATED */}

                <div className="jr-visit-detail">
                  <span className="jr-visit-detail-label">
                    Created Date
                  </span>

                  <span className="jr-visit-detail-value">
                    {selectedVisit.createdAt ||
                      "—"}
                  </span>
                </div>

                {/* REASON */}

                {selectedVisit.reason && (
                  <div className="jr-visit-detail full">
                    <span className="jr-visit-detail-label">
                      Visit Reason
                    </span>

                    <span className="jr-visit-detail-value">
                      {selectedVisit.reason}
                    </span>
                  </div>
                )}
              </div>

              {/* ACTIONS */}

              <div className="jr-visit-modal-actions">
                <h4>Visit Actions</h4>

                <div className="jr-visit-modal-action-row">
                  {(selectedVisit.status ===
                    "Scheduled" ||
                    selectedVisit.status ===
                      "Pending") && (
                    <button
                      type="button"
                      className="jr-visit-modal-action primary"
                      onClick={() =>
                        handleUpdateStatus(
                          selectedVisit.id,
                          "In Progress"
                        )
                      }
                    >
                      Start Visit
                    </button>
                  )}

                  {selectedVisit.status ===
                    "In Progress" && (
                    <button
                      type="button"
                      className="jr-visit-modal-action complete"
                      onClick={() =>
                        handleUpdateStatus(
                          selectedVisit.id,
                          "Completed"
                        )
                      }
                    >
                      Complete Visit
                    </button>
                  )}

                  <button
                    type="button"
                    className="jr-visit-modal-action"
                    onClick={() => {
                      setSelectedVisit(null);
                      navigate(
                        "/paraveterinary/assessments"
                      );
                    }}
                  >
                    Health Assessment
                  </button>

                  <button
                    type="button"
                    className="jr-visit-modal-action"
                    onClick={() => {
                      setSelectedVisit(null);
                      navigate(
                        "/paraveterinary/samples"
                      );
                    }}
                  >
                    Collect Sample
                  </button>

                  {selectedVisit.status !==
                    "Completed" &&
                    selectedVisit.status !==
                      "Cancelled" && (
                      <button
                        type="button"
                        className="jr-visit-modal-action danger"
                        onClick={() =>
                          handleUpdateStatus(
                            selectedVisit.id,
                            "Cancelled"
                          )
                        }
                      >
                        Cancel Visit
                      </button>
                    )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default FieldVisits;