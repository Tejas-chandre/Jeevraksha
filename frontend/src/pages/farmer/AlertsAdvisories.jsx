import React, { useState, useEffect } from 'react';
import FarmerSidebar from '../../components/farmer/FarmerSidebar';
import AlertSummaryCards from '../../components/farmer/alerts/AlertSummaryCards';
import AlertFilterBar from '../../components/farmer/alerts/AlertFilterBar';
import PriorityAlertsGrid from '../../components/farmer/alerts/PriorityAlertsGrid';
import DiseaseAlertsTableCard from '../../components/farmer/alerts/DiseaseAlertsTableCard';
import AreaRiskAndNearbyCasesCard from '../../components/farmer/alerts/AreaRiskAndNearbyCasesCard';
import WeatherAdvisoriesGrid from '../../components/farmer/alerts/WeatherAdvisoriesGrid';
import VaccinationAdvisoriesCard from '../../components/farmer/alerts/VaccinationAdvisoriesCard';
import PreventiveAdvisoriesGrid from '../../components/farmer/alerts/PreventiveAdvisoriesGrid';
import DiseaseRiskMapCard from '../../components/farmer/alerts/DiseaseRiskMapCard';
import AlertDetailModal from '../../components/farmer/alerts/AlertDetailModal';
import AlertPreferencesCard from '../../components/farmer/alerts/AlertPreferencesCard';
import AlertHistoryTableCard from '../../components/farmer/alerts/AlertHistoryTableCard';
import AlertsProcessFlowCard from '../../components/farmer/alerts/AlertsProcessFlowCard';
import QuickActionsNavGrid from '../../components/farmer/alerts/QuickActionsNavGrid';
import { useAuth } from '../../context/AuthContext';
import { farmerDataService } from '../../services/farmerDataService';

const AlertsAdvisories = () => {
  const { user } = useAuth();
  const [alertsList, setAlertsList] = useState([]);
  const [vaccinations, setVaccinations] = useState([]);
  const [toastMessage, setToastMessage] = useState('');
  const [selectedAlert, setSelectedAlert] = useState(null);

  useEffect(() => {
    if (user?.id) {
      const data = farmerDataService.getAlerts(user.id);
      setAlertsList(data);
      setVaccinations(farmerDataService.getVaccinations(user.id));
    }
  }, [user]);

  // Filters State
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [severityFilter, setSeverityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortOrder, setSortOrder] = useState('Latest');

  const triggerToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

  const handleMarkAsRead = (alertId) => {
    const updated = alertsList.map((item) =>
      item.id === alertId ? { ...item, status: 'Read' } : item
    );
    setAlertsList(updated);
    if (user?.id) {
      farmerDataService.saveAlerts(user.id, updated);
    }
    triggerToast(`Alert marked as read.`);
  };

  const handleClearFilters = () => {
    setSearchTerm('');
    setTypeFilter('All');
    setSeverityFilter('All');
    setStatusFilter('All');
    setSortOrder('Latest');
    triggerToast('Filters reset.');
  };

  // Filtered Priority Alerts
  const filteredPriorityAlerts = alertsList.filter((item) => {
    if (severityFilter !== 'All' && item.severity !== severityFilter) return false;
    if (statusFilter !== 'All' && item.status !== statusFilter) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      return (
        (item.title && item.title.toLowerCase().includes(q)) ||
        (item.location && item.location.toLowerCase().includes(q)) ||
        (item.affectedSpecies && item.affectedSpecies.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const summaryData = {
    highPriority: alertsList.filter(a => a.severity === 'High').length,
    mediumPriority: alertsList.filter(a => a.severity === 'Medium' || a.severity === 'Warning').length,
    generalAdvisories: alertsList.filter(a => a.severity === 'Info').length,
    unreadAlerts: alertsList.filter(a => a.status === 'Unread').length,
  };

  return (
    <div className="farmer-dashboard-layout" style={{ background: '#F5FAF7', minHeight: '100vh' }}>
      {/* 1. Left Sidebar Navigation */}
      <FarmerSidebar />

      {/* 2. Main Content Area */}
      <main className="farmer-main-content" style={{ padding: 0 }}>
        <div className="alerts-page-wrapper">
          {/* HEADER HERO CARD */}
          <header className="vet-hero-header-card flex-between" style={{ marginBottom: '28px' }}>
            <div className="flex-align" style={{ gap: '1.25rem' }}>
              <div className="hero-icon-circle-green">🔔</div>
              <div>
                <h1 className="vet-hero-title">Alerts & Advisories</h1>
                <p className="vet-hero-subtitle">
                  Stay informed about disease risks, local outbreaks, vaccination reminders and weather-related threats.
                </p>
              </div>
            </div>

            <div className="status-indicator-badge flex-align">
              <span className="dot-green">🟢</span>
              <span>Monitoring Active</span>
            </div>
          </header>

          {/* TOAST ALERTS */}
          {toastMessage && (
            <div className="toast-notification-badge flex-align" style={{ background: '#dcfce7', color: '#15803d', border: '1.5px solid #bbf7d0', padding: '0.75rem 1.25rem', borderRadius: '12px', fontWeight: 700, marginBottom: '20px' }}>
              🔔 {toastMessage}
            </div>
          )}

          {/* 3. ALERT SUMMARY (4 CARDS) */}
          <AlertSummaryCards summary={summaryData} />

          {/* 4. ALERT FILTER BAR */}
          <AlertFilterBar
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            typeFilter={typeFilter}
            setTypeFilter={setTypeFilter}
            severityFilter={severityFilter}
            setSeverityFilter={setSeverityFilter}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            sortOrder={sortOrder}
            setSortOrder={setSortOrder}
            onClearFilters={handleClearFilters}
          />

          {/* 5. PRIORITY ALERTS (2-COLUMN GRID) */}
          {alertsList.length === 0 ? (
            <div style={{ background: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '16px', padding: '40px 20px', textAlign: 'center', margin: '24px 0', color: '#64748b' }}>
              <span style={{ fontSize: '3rem', display: 'block', marginBottom: '8px' }}>🔔</span>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#102A43', marginBottom: '4px' }}>No active alerts or advisories</h3>
              <p style={{ fontSize: '14px' }}>Your area currently has no high-risk disease warnings or active outbreak alerts.</p>
            </div>
          ) : (
            <>
              <PriorityAlertsGrid
                alerts={filteredPriorityAlerts}
                onViewAlertDetail={(alt) => setSelectedAlert(alt)}
                onMarkAsRead={handleMarkAsRead}
              />

              <DiseaseAlertsTableCard
                alerts={filteredPriorityAlerts}
                onViewAlertDetail={(alt) => setSelectedAlert(alt)}
              />
            </>
          )}

          {/* 7. AREA RISK ALERTS & NEARBY REPORTED CASES */}
          <AreaRiskAndNearbyCasesCard
            nearbyCases={[]}
            onToastNotice={triggerToast}
          />

          {/* 8. WEATHER-BASED ADVISORIES */}
          <WeatherAdvisoriesGrid onToastNotice={triggerToast} />

          {/* 9. VACCINATION ADVISORIES */}
          <VaccinationAdvisoriesCard vaccinations={vaccinations} />

          {/* 10. PREVENTIVE ADVISORIES */}
          <PreventiveAdvisoriesGrid />

          {/* 11. DISEASE RISK MAP */}
          <DiseaseRiskMapCard alerts={alertsList} onToastNotice={triggerToast} />

          {/* 13. ALERT PREFERENCES */}
          <AlertPreferencesCard onToastNotice={triggerToast} />

          {/* 14. ALERT HISTORY */}
          <AlertHistoryTableCard
            history={alertsList}
            onViewAlertDetail={(alt) => setSelectedAlert(alt)}
            onToastNotice={triggerToast}
          />

          {/* 15. BASIC USER FLOW VISUAL */}
          <AlertsProcessFlowCard />

          {/* 16. QUICK ACTIONS */}
          <QuickActionsNavGrid />
        </div>
      </main>

      {/* 12. ALERT DETAIL MODAL */}
      {selectedAlert && (
        <AlertDetailModal
          alert={selectedAlert}
          onClose={() => setSelectedAlert(null)}
          onContactVet={() => triggerToast('Connecting to District Vet Office...')}
        />
      )}
    </div>
  );
};

export default AlertsAdvisories;
