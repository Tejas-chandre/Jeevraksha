import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import ParaveterinarySidebar from "../../components/paraveterinary/ParaveterinarySidebar";
import { useAuth } from "../../context/AuthContext";
import { intelligenceService } from "../../services/intelligenceService";

/* =========================================================
   ICONS
   Same visual style as the Para-veterinary Dashboard
========================================================= */

const ClipboardIcon = () => (
  <svg
    width="25"
    height="25"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="5" y="4" width="14" height="17" rx="2" />
    <path d="M9 4V2h6v2" />
    <path d="M9 9h6" />
    <path d="M9 13h6" />
    <path d="M9 17h4" />
  </svg>
);

const SparkleIcon = () => (
  <svg
    width="25"
    height="25"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8L12 2z" />
  </svg>
);

const RefreshIcon = () => (
  <svg
    width="25"
    height="25"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M20 11a8.1 8.1 0 0 0-14.9-3L3 11" />
    <path d="M3 5v6h6" />
    <path d="M4 13a8.1 8.1 0 0 0 14.9 3L21 13" />
    <path d="M21 19v-6h-6" />
  </svg>
);

const WarningIcon = () => (
  <svg
    width="25"
    height="25"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M10.3 3.5L2.2 18a2 2 0 0 0 1.7 3h16.2a2 2 0 0 0 1.7-3L13.7 3.5a2 2 0 0 0-3.4 0z" />
    <path d="M12 9v4" />
    <path d="M12 17h.01" />
  </svg>
);

const EscalateIcon = () => (
  <svg
    width="25"
    height="25"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M7 17L17 7" />
    <path d="M9 7h8v8" />
  </svg>
);

/* =========================================================
   ASSIGNED CASES
========================================================= */

const AssignedCases = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();

  const [cases, setCases] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");

  const [statusFilter, setStatusFilter] = useState(
    searchParams.get("status") || "All"
  );

  const [priorityFilter, setPriorityFilter] = useState(
    searchParams.get("priority") || "All"
  );

  const [selectedCase, setSelectedCase] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const toUiCase = (item) => {
    const rawStatus = item?.status || "REPORTED";
    const status = ["REPORTED", "TRIAGED", "ASSIGNED"].includes(rawStatus)
      ? "New"
      : ["RECOVERED", "CLOSED"].includes(rawStatus)
        ? "Completed"
        : rawStatus === "CONTAINMENT"
          ? "Escalated"
          : "In Progress";
    const priority = String(item?.priority || "MEDIUM").toLowerCase();
    const data = item?.data || {};
    return {
      ...item,
      id: item?.caseId,
      caseId: item?.caseId,
      farmerName: data.farmerName || data.ownerName || "Farmer",
      village: item?.location?.village || data.location?.village || data.farm?.village || "",
      animalId: item?.animalIds?.[0] || data.animalId || "",
      species: item?.species || data.groupCategory || data.species || "",
      reportedIssue: data.otherSymptomText || data.reportedIssue || (item?.symptoms || []).join(", "),
      symptoms: Array.isArray(item?.symptoms) ? item.symptoms.join(", ") : item?.symptoms,
      priority: priority === "high" ? "High" : priority === "low" ? "Low" : priority === "inconclusive" ? "Medium" : "Medium",
      status,
      canonicalStatus: rawStatus,
      assignedDate: item?.createdAt ? new Date(item.createdAt).toLocaleDateString("en-IN") : "",
    };
  };

  /* =========================================================
     LOAD CASES
  ========================================================= */

  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;
    setIsLoading(true);
    setLoadError("");
    intelligenceService.cases({ limit: 100 })
      .then((result) => {
        if (cancelled) return;
        setCases((result?.items || []).map(toUiCase));
      })
      .catch((error) => {
        if (!cancelled) setLoadError(error?.message || "Could not load assigned cases.");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => { cancelled = true; };
  }, [user]);

  /* =========================================================
     URL FILTER SYNC
  ========================================================= */

  useEffect(() => {
    setStatusFilter(searchParams.get("status") || "All");
    setPriorityFilter(searchParams.get("priority") || "All");
  }, [searchParams]);

  /* =========================================================
     UPDATE FILTERS
  ========================================================= */

  const updateFilters = (status, priority) => {
    setStatusFilter(status);
    setPriorityFilter(priority);
    setSearchTerm("");

    const params = new URLSearchParams();

    if (status !== "All") {
      params.set("status", status);
    }

    if (priority !== "All") {
      params.set("priority", priority);
    }

    const query = params.toString();

    navigate(
      query
        ? `/paraveterinary/cases?${query}`
        : "/paraveterinary/cases"
    );
  };

  /* =========================================================
     SUMMARY CARD CLICK
  ========================================================= */

  const handleSummaryCardClick = (type) => {
    switch (type) {
      case "total":
        updateFilters("All", "All");
        break;

      case "new":
        updateFilters("New", "All");
        break;

      case "progress":
        updateFilters("In Progress", "All");
        break;

      case "highRisk":
        updateFilters("All", "High");
        break;

      case "escalated":
        updateFilters("Escalated", "All");
        break;

      default:
        updateFilters("All", "All");
    }
  };

  /* =========================================================
     UPDATE STATUS
  ========================================================= */

  const handleUpdateStatus = async (caseId, newStatus) => {
    const serverStatus = newStatus === "Completed" ? "FOLLOW_UP" : "FIELD_REVIEW";
    try {
      const updated = await intelligenceService.transitionCase(caseId, serverStatus, `Para-veterinary action: ${newStatus}`);
      const mapped = toUiCase(updated);
      setCases((current) => current.map((item) => item.caseId === caseId ? mapped : item));
      setSelectedCase((previous) => previous?.caseId === caseId ? mapped : previous);
    } catch (error) {
      setLoadError(error?.message || "Could not update case status.");
    }
  };

  const handleEscalate = async (caseId) => {
    try {
      await intelligenceService.verifyCase(caseId, { action: "ESCALATE", reason: "Escalated by para-veterinary worker after field review." });
      setCases((current) => current.map((item) => item.caseId === caseId ? { ...item, status: "Escalated" } : item));
      setSelectedCase((previous) => previous?.caseId === caseId ? { ...previous, status: "Escalated" } : previous);
    } catch (error) {
      setLoadError(error?.message || "Could not escalate the case.");
    }
  };

  /* =========================================================
     FILTERED CASES
  ========================================================= */

  const filteredCases = useMemo(() => {
    return cases.filter((item) => {
      if (
        statusFilter !== "All" &&
        item.status !== statusFilter
      ) {
        return false;
      }

      if (
        priorityFilter !== "All" &&
        item.priority !== priorityFilter
      ) {
        return false;
      }

      if (searchTerm.trim()) {
        const query = searchTerm
          .trim()
          .toLowerCase();

        const searchableText = [
          item.id,
          item.farmerName,
          item.village,
          item.animalId,
          item.species,
          item.reportedIssue,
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
    cases,
    searchTerm,
    statusFilter,
    priorityFilter,
  ]);

  /* =========================================================
     COUNTS
  ========================================================= */

  const totalCases = cases.length;

  const newCases = cases.filter(
    (item) => item.status === "New"
  ).length;

  const inProgressCases = cases.filter(
    (item) => item.status === "In Progress"
  ).length;

  const highRiskCases = cases.filter(
    (item) =>
      item.priority === "High" ||
      item.priority === "Urgent"
  ).length;

  const escalatedCases = cases.filter(
    (item) => item.status === "Escalated"
  ).length;

  /* =========================================================
     SUMMARY CARD
  ========================================================= */

  const SummaryCard = ({
    type,
    icon,
    title,
    value,
    active,
  }) => {
    return (
      <button
        type="button"
        className={`jr-case-summary-card ${
          active ? "active" : ""
        }`}
        onClick={() =>
          handleSummaryCardClick(type)
        }
        aria-label={`View ${title}`}
      >
        <div className="jr-case-card-icon">
          {icon}
        </div>

        <div className="jr-case-card-content">
          <div className="jr-case-card-value">
            {value}
          </div>

          <div className="jr-case-card-title">
            {title}
          </div>
        </div>

        <div className="jr-case-card-arrow">
          →
        </div>
      </button>
    );
  };

  /* =========================================================
     RESET
  ========================================================= */

  const resetFilters = () => {
    setSearchTerm("");
    updateFilters("All", "All");
  };

  /* =========================================================
     PAGE
  ========================================================= */

  return (
    <>
      <style>{`

        /* =====================================================
           PAGE
        ===================================================== */

        .jr-assigned-cases-page {
          min-height: 100vh;
          background: #f5faf7;
        }

        .jr-assigned-cases-main {
          min-height: 100vh;
        }

        /* =====================================================
           SUMMARY CARDS
           Matched to Dashboard proportions
        ===================================================== */

        .jr-case-summary-grid {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 18px;
          margin-bottom: 24px;
        }

        .jr-case-summary-card {
          position: relative;
          width: 100%;
          min-height: 140px;
          padding: 22px 20px;
          border: 1px solid #dfe7e3;
          border-radius: 18px;
          background: #ffffff;

          display: flex;
          align-items: center;
          gap: 15px;

          text-align: left;
          cursor: pointer;

          transition:
            transform 0.18s ease,
            box-shadow 0.18s ease,
            border-color 0.18s ease;

          font-family: inherit;
        }

        .jr-case-summary-card:hover {
          transform: translateY(-2px);
          box-shadow:
            0 10px 25px rgba(15, 23, 42, 0.08);
          border-color: #00a651;
        }

        .jr-case-summary-card:focus-visible {
          outline: 3px solid rgba(0, 166, 81, 0.18);
          outline-offset: 2px;
        }

        .jr-case-summary-card.active {
          border-color: #00a651;
          box-shadow:
            0 8px 22px rgba(0, 166, 81, 0.10);
        }

        /* =====================================================
           ICON
           Larger + proper line icon like Dashboard
        ===================================================== */

        .jr-case-card-icon {
          width: 56px;
          height: 56px;

          flex-shrink: 0;

          border-radius: 50%;

          display: flex;
          align-items: center;
          justify-content: center;

          background: #e8f7ef;
          color: #102a43;
        }

        .jr-case-card-icon svg {
          width: 25px;
          height: 25px;
        }

        /* Different subtle icon backgrounds */

        .jr-case-summary-card:nth-child(2)
          .jr-case-card-icon {
          background: #e8f7ef;
        }

        .jr-case-summary-card:nth-child(3)
          .jr-case-card-icon {
          background: #e8f7ef;
        }

        .jr-case-summary-card:nth-child(4)
          .jr-case-card-icon {
          background: #f0eafe;
        }

        .jr-case-summary-card:nth-child(5)
          .jr-case-card-icon {
          background: #e8f7ef;
        }

        /* =====================================================
           CARD TEXT
        ===================================================== */

        .jr-case-card-content {
          min-width: 0;
        }

        .jr-case-card-value {
          font-size: 27px;
          line-height: 1.05;
          font-weight: 800;
          color: #102a43;
        }

        .jr-case-card-title {
          margin-top: 7px;
          font-size: 15px;
          line-height: 1.25;
          font-weight: 700;
          color: #52667a;
        }

        .jr-case-card-arrow {
          position: absolute;
          right: 18px;
          bottom: 16px;

          color: #00a651;

          font-size: 24px;
          line-height: 1;
          font-weight: 500;
        }

        /* =====================================================
           CASE LIST
        ===================================================== */

        .jr-case-list-card {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 18px;
          overflow: hidden;
          box-shadow:
            0 5px 18px rgba(15, 23, 42, 0.04);
        }

        .jr-case-list-header {
          padding: 20px 24px;

          display: flex;
          align-items: center;
          justify-content: space-between;

          gap: 16px;

          border-bottom: 1px solid #e5e7eb;
        }

        .jr-case-list-title {
          margin: 0;
          color: #102a43;
          font-size: 18px;
          font-weight: 800;
        }

        .jr-case-list-subtitle {
          margin: 5px 0 0;
          color: #64748b;
          font-size: 13px;
        }

        .jr-case-count {
          padding: 7px 12px;
          border-radius: 999px;
          background: #eaf8f0;
          color: #008c45;
          font-size: 12px;
          font-weight: 800;
          white-space: nowrap;
        }

        /* =====================================================
           EMPTY
        ===================================================== */

        .jr-case-empty {
          padding: 70px 24px;
          text-align: center;
        }

        .jr-case-empty-icon {
          width: 62px;
          height: 62px;
          margin: 0 auto 14px;

          border-radius: 50%;

          display: flex;
          align-items: center;
          justify-content: center;

          background: #eaf8f0;
          color: #102a43;
        }

        .jr-case-empty-icon svg {
          width: 30px;
          height: 30px;
        }

        .jr-case-empty h3 {
          margin: 0 0 7px;
          color: #102a43;
          font-size: 20px;
        }

        .jr-case-empty p {
          margin: 0 0 20px;
          color: #64748b;
          font-size: 14px;
        }

        /* =====================================================
           TABLE
        ===================================================== */

        .jr-case-table-wrap {
          width: 100%;
          overflow-x: auto;
        }

        .jr-case-table {
          width: 100%;
          border-collapse: collapse;
          min-width: 1000px;
        }

        .jr-case-table th {
          padding: 13px 18px;
          background: #f8fafc;
          color: #64748b;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 0.04em;
          text-align: left;
          white-space: nowrap;
        }

        .jr-case-table td {
          padding: 17px 18px;
          border-top: 1px solid #edf2f7;
          color: #334155;
          font-size: 13px;
          vertical-align: middle;
        }

        .jr-case-table tbody tr:hover {
          background: #fbfefc;
        }

        .jr-case-id {
          color: #102a43;
          font-weight: 800;
        }

        .jr-case-primary {
          color: #102a43;
          font-weight: 750;
        }

        .jr-case-secondary {
          display: block;
          margin-top: 4px;
          color: #64748b;
          font-size: 12px;
        }

        /* =====================================================
           BADGES
        ===================================================== */

        .jr-case-badge {
          display: inline-flex;
          align-items: center;
          padding: 6px 10px;
          border-radius: 999px;
          font-size: 11px;
          font-weight: 800;
          white-space: nowrap;
        }

        .jr-case-badge.green {
          background: #eaf8f0;
          color: #008c45;
        }

        .jr-case-badge.blue {
          background: #eaf3ff;
          color: #2563eb;
        }

        .jr-case-badge.red {
          background: #fff0f0;
          color: #dc2626;
        }

        .jr-case-badge.orange {
          background: #fff7e8;
          color: #c56a00;
        }

        /* =====================================================
           VIEW BUTTON
        ===================================================== */

        .jr-case-view-btn {
          border: 1px solid #00a651;
          background: #ffffff;
          color: #008c45;
          border-radius: 9px;
          padding: 8px 12px;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
        }

        .jr-case-view-btn:hover {
          background: #eaf8f0;
        }

        /* =====================================================
           MODAL
        ===================================================== */

        .jr-case-modal-overlay {
          position: fixed;
          inset: 0;
          z-index: 10000;

          background: rgba(15, 23, 42, 0.62);

          display: flex;
          align-items: center;
          justify-content: center;

          padding: 20px;
        }

        .jr-case-modal {
          width: min(650px, 100%);
          max-height: 90vh;

          overflow-y: auto;

          background: #ffffff;
          border-radius: 20px;

          box-shadow:
            0 25px 70px rgba(15, 23, 42, 0.25);
        }

        .jr-case-modal-header {
          padding: 22px 24px;

          border-bottom: 1px solid #e5e7eb;

          display: flex;
          justify-content: space-between;
          gap: 15px;
        }

        .jr-case-modal-header h3 {
          margin: 0;
          color: #102a43;
          font-size: 20px;
          font-weight: 800;
        }

        .jr-case-close {
          width: 34px;
          height: 34px;

          border: none;
          border-radius: 9px;

          background: #f1f5f9;
          color: #334155;

          cursor: pointer;
          font-size: 18px;
        }

        .jr-case-modal-body {
          padding: 24px;
        }

        .jr-case-detail-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }

        .jr-case-detail {
          padding: 14px;
          border-radius: 12px;
          background: #f8fafc;
        }

        .jr-case-detail.full {
          grid-column: 1 / -1;
        }

        .jr-case-detail-label {
          display: block;
          margin-bottom: 5px;
          color: #64748b;
          font-size: 11px;
          font-weight: 800;
          text-transform: uppercase;
        }

        .jr-case-detail-value {
          color: #102a43;
          font-size: 14px;
          font-weight: 700;
        }

        /* =====================================================
           ACTIONS
        ===================================================== */

        .jr-case-actions {
          margin-top: 22px;
          padding-top: 20px;
          border-top: 1px solid #e5e7eb;
        }

        .jr-case-actions h4 {
          margin: 0 0 12px;
          color: #102a43;
          font-size: 14px;
        }

        .jr-case-action-grid {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }

        .jr-case-action {
          border: 1px solid #dbe4ec;
          background: #ffffff;
          color: #102a43;

          border-radius: 9px;
          padding: 9px 12px;

          font-size: 12px;
          font-weight: 750;

          cursor: pointer;
        }

        .jr-case-action:hover {
          background: #f8fafc;
        }

        .jr-case-action.primary {
          background: #00a651;
          border-color: #00a651;
          color: #ffffff;
        }

        .jr-case-action.danger {
          border-color: #fecaca;
          color: #dc2626;
        }

        /* =====================================================
           RESPONSIVE
        ===================================================== */

        @media (max-width: 1250px) {
          .jr-case-summary-grid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
        }

        @media (max-width: 850px) {
          .jr-case-summary-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .jr-case-detail-grid {
            grid-template-columns: 1fr;
          }

          .jr-case-detail.full {
            grid-column: auto;
          }
        }

        @media (max-width: 520px) {
          .jr-case-summary-grid {
            grid-template-columns: 1fr;
          }

          .jr-case-list-header {
            align-items: flex-start;
            flex-direction: column;
          }
        }

      `}</style>

      <div className="farmer-dashboard-layout jr-assigned-cases-page">

        <ParaveterinarySidebar />

        <main className="farmer-main-content jr-assigned-cases-main">

          {/* =====================================================
              HEADER
          ===================================================== */}

          <header
            className="farmer-top-header flex-between"
            style={{
              marginBottom: "24px",
            }}
          >
            <div>
              <h1 className="farmer-header-title">
                📋 Assigned Cases
              </h1>

              <p className="farmer-header-sub">
                View livestock-health cases assigned
                for field verification and action.
              </p>
            </div>

            <span className="jr-case-count">Canonical assigned-case queue</span>
          </header>

          {/* =====================================================
              SUMMARY CARDS
          ===================================================== */}

          <div className="jr-case-summary-grid">

            <SummaryCard
              type="total"
              icon={<ClipboardIcon />}
              value={totalCases}
              title="Total Cases"
              active={
                statusFilter === "All" &&
                priorityFilter === "All"
              }
            />

            <SummaryCard
              type="new"
              icon={<SparkleIcon />}
              value={newCases}
              title="New Cases"
              active={statusFilter === "New"}
            />

            <SummaryCard
              type="progress"
              icon={<RefreshIcon />}
              value={inProgressCases}
              title="In Progress"
              active={
                statusFilter === "In Progress"
              }
            />

            <SummaryCard
              type="highRisk"
              icon={<WarningIcon />}
              value={highRiskCases}
              title="High Risk"
              active={priorityFilter === "High"}
            />

            <SummaryCard
              type="escalated"
              icon={<EscalateIcon />}
              value={escalatedCases}
              title="Escalated to Vet"
              active={
                statusFilter === "Escalated"
              }
            />

          </div>

          {/* =====================================================
              SEARCH + FILTERS
          ===================================================== */}

          <div
            className="health-card-container"
            style={{
              marginBottom: "24px",
            }}
          >
            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "2fr 1fr 1fr auto",
                gap: "14px",
              }}
            >

              <input
                type="text"
                className="form-input"
                placeholder="Search by Case ID, Farmer, Village, or Animal ID..."
                value={searchTerm}
                onChange={(e) =>
                  setSearchTerm(e.target.value)
                }
              />

              <select
                className="form-input"
                value={statusFilter}
                onChange={(e) =>
                  updateFilters(
                    e.target.value,
                    priorityFilter
                  )
                }
              >
                <option value="All">
                  All Statuses
                </option>

                <option value="New">
                  New
                </option>

                <option value="Pending Visit">
                  Pending Visit
                </option>

                <option value="In Progress">
                  In Progress
                </option>

                <option value="Completed">
                  Completed
                </option>

                <option value="Escalated">
                  Escalated
                </option>
              </select>

              <select
                className="form-input"
                value={priorityFilter}
                onChange={(e) =>
                  updateFilters(
                    statusFilter,
                    e.target.value
                  )
                }
              >
                <option value="All">
                  All Priorities
                </option>

                <option value="High">
                  High / Urgent
                </option>

                <option value="Medium">
                  Medium
                </option>

                <option value="Low">
                  Low
                </option>
              </select>

              <button
                type="button"
                className="btn-secondary-white-auto"
                onClick={resetFilters}
              >
                Reset Filters
              </button>

            </div>
          </div>

          {/* =====================================================
              CASE LIST
          ===================================================== */}

          <div className="jr-case-list-card">

            <div className="jr-case-list-header">

              <div>
                <h3 className="jr-case-list-title">
                  Assigned Cases
                </h3>

                <p className="jr-case-list-subtitle">
                  Select a case to view details and
                  take action.
                </p>
              </div>

              <span className="jr-case-count">
                {filteredCases.length} cases found
              </span>

            </div>

            {loadError && (
              <div className="alert-card alert-danger" style={{ margin: "18px 24px" }}>{loadError}</div>
            )}

            {isLoading ? (
              <div className="jr-case-empty"><p>Loading assigned cases…</p></div>
            ) : filteredCases.length === 0 ? (

              <div className="jr-case-empty">

                <div className="jr-case-empty-icon">
                  <ClipboardIcon />
                </div>

                <h3>
                  No cases assigned yet
                </h3>

                <p>
                  No livestock-health cases currently
                  match your search or filter criteria.
                </p>

                <p>New official cases are created only through the shared JeevRaksha reporting/event pipeline.</p>

              </div>

            ) : (

              <div className="jr-case-table-wrap">

                <table className="jr-case-table">

                  <thead>
                    <tr>
                      <th>CASE ID</th>
                      <th>FARMER & VILLAGE</th>
                      <th>ANIMAL</th>
                      <th>HEALTH ISSUE</th>
                      <th>PRIORITY</th>
                      <th>STATUS</th>
                      <th>ACTION</th>
                    </tr>
                  </thead>

                  <tbody>

                    {filteredCases.map((item) => (

                      <tr key={item.id}>

                        <td>
                          <span className="jr-case-id">
                            {item.id}
                          </span>
                        </td>

                        <td>
                          <span className="jr-case-primary">
                            {item.farmerName || "—"}
                          </span>

                          <span className="jr-case-secondary">
                            {item.village || "—"}
                          </span>
                        </td>

                        <td>
                          <span className="jr-case-primary">
                            {item.animalId || "Not tagged"}
                          </span>

                          <span className="jr-case-secondary">
                            {item.species || "—"}
                          </span>
                        </td>

                        <td>
                          {item.reportedIssue || "—"}
                        </td>

                        <td>
                          <span
                            className={`jr-case-badge ${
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

                        <td>
                          <span
                            className={`jr-case-badge ${
                              item.status === "Completed"
                                ? "green"
                                : item.status === "Escalated"
                                ? "red"
                                : item.status === "New"
                                ? "orange"
                                : "blue"
                            }`}
                          >
                            {item.status || "New"}
                          </span>
                        </td>

                        <td>
                          <button
                            type="button"
                            className="jr-case-view-btn"
                            onClick={() =>
                              setSelectedCase(item)
                            }
                          >
                            View & Actions →
                          </button>
                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>

            )}

          </div>

        </main>
      </div>

      {/* =====================================================
          CASE DETAILS MODAL
      ===================================================== */}

      {selectedCase && (

        <div
          className="jr-case-modal-overlay"
          onMouseDown={(e) => {
            if (
              e.target === e.currentTarget
            ) {
              setSelectedCase(null);
            }
          }}
        >

          <div className="jr-case-modal">

            <div className="jr-case-modal-header">

              <div>
                <h3>
                  Case Details
                </h3>

                <div
                  style={{
                    marginTop: "7px",
                  }}
                >
                  <span className="jr-case-badge blue">
                    {selectedCase.id}
                  </span>
                </div>
              </div>

              <button
                type="button"
                className="jr-case-close"
                onClick={() =>
                  setSelectedCase(null)
                }
              >
                ✕
              </button>

            </div>

            <div className="jr-case-modal-body">

              <div className="jr-case-detail-grid">

                <div className="jr-case-detail">
                  <span className="jr-case-detail-label">
                    Farmer
                  </span>

                  <span className="jr-case-detail-value">
                    {selectedCase.farmerName || "—"}
                  </span>
                </div>

                <div className="jr-case-detail">
                  <span className="jr-case-detail-label">
                    Village
                  </span>

                  <span className="jr-case-detail-value">
                    {selectedCase.village || "—"}
                  </span>
                </div>

                <div className="jr-case-detail">
                  <span className="jr-case-detail-label">
                    Animal ID
                  </span>

                  <span className="jr-case-detail-value">
                    {selectedCase.animalId || "Not tagged"}
                  </span>
                </div>

                <div className="jr-case-detail">
                  <span className="jr-case-detail-label">
                    Species
                  </span>

                  <span className="jr-case-detail-value">
                    {selectedCase.species || "—"}
                  </span>
                </div>

                <div className="jr-case-detail">
                  <span className="jr-case-detail-label">
                    Priority
                  </span>

                  <span className="jr-case-detail-value">
                    {selectedCase.priority || "Medium"}
                  </span>
                </div>

                <div className="jr-case-detail">
                  <span className="jr-case-detail-label">
                    Status
                  </span>

                  <span className="jr-case-detail-value">
                    {selectedCase.status || "New"}
                  </span>
                </div>

                <div className="jr-case-detail full">
                  <span className="jr-case-detail-label">
                    Reported Health Issue
                  </span>

                  <span className="jr-case-detail-value">
                    {selectedCase.reportedIssue || "—"}
                  </span>
                </div>

                {selectedCase.symptoms && (
                  <div className="jr-case-detail full">
                    <span className="jr-case-detail-label">
                      Symptoms
                    </span>

                    <span className="jr-case-detail-value">
                      {selectedCase.symptoms}
                    </span>
                  </div>
                )}

                <div className="jr-case-detail">
                  <span className="jr-case-detail-label">
                    Assigned Date
                  </span>

                  <span className="jr-case-detail-value">
                    {selectedCase.assignedDate || "—"}
                  </span>
                </div>

              </div>

              {/* =================================================
                  ACTIONS
              ================================================= */}

              <div className="jr-case-actions">

                <h4>
                  Field Actions
                </h4>

                <div className="jr-case-action-grid">

                  <button
                    type="button"
                    className="jr-case-action primary"
                    onClick={() => {
                      void handleUpdateStatus(
                        selectedCase.id,
                        "In Progress"
                      );

                      setSelectedCase(null);

                      navigate(
                        "/paraveterinary/visits"
                      );
                    }}
                  >
                    🚐 Start Field Visit
                  </button>

                  <button
                    type="button"
                    className="jr-case-action"
                    onClick={() => {
                      void handleUpdateStatus(
                        selectedCase.id,
                        "In Progress"
                      );

                      setSelectedCase(null);

                      navigate(
                        "/paraveterinary/assessments"
                      );
                    }}
                  >
                    🩺 Health Assessment
                  </button>

                  <button
                    type="button"
                    className="jr-case-action"
                    onClick={() => {
                      void handleUpdateStatus(
                        selectedCase.id,
                        "In Progress"
                      );

                      setSelectedCase(null);

                      navigate(
                        "/paraveterinary/samples"
                      );
                    }}
                  >
                    🧪 Collect Sample
                  </button>

                  <button
                    type="button"
                    className="jr-case-action danger"
                    onClick={() => { void handleEscalate(selectedCase.id); }}
                  >
                    ↗ Escalate to Veterinarian
                  </button>

                  <button
                    type="button"
                    className="jr-case-action"
                    onClick={() => {
                      void handleUpdateStatus(
                        selectedCase.id,
                        "Completed"
                      );

                      setSelectedCase(null);
                    }}
                  >
                    ✓ Mark Completed
                  </button>

                </div>

              </div>

            </div>

          </div>

        </div>

      )}

    </>
  );
};

export default AssignedCases;