import React, { useState, useEffect } from 'react';
import ParaveterinarySidebar from '../../components/paraveterinary/ParaveterinarySidebar';
import { useAuth } from '../../context/AuthContext';
import { paravetDataService } from '../../services/paravetDataService';

const AlertsAndRisk = () => {
  const { user } = useAuth();
  const [alerts, setAlerts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [severityFilter, setSeverityFilter] = useState('All');
  const [isReportAlertOpen, setIsReportAlertOpen] = useState(false);

  const [form, setForm] = useState({
    title: '',
    alertType: 'Disease alert',
    village: '',
    severity: 'High Risk',
    description: '',
  });

  useEffect(() => {
    if (user?.id) {
      setAlerts(paravetDataService.getAlerts(user.id));
    }
  }, [user]);

  const handleSaveAlert = (e) => {
    e.preventDefault();
    if (!form.title || !form.village) return;

    const newRecord = {
      id: `ALT-${Math.floor(1000 + Math.random() * 9000)}`,
      ...form,
      reportedDate: new Date().toISOString().split('T')[0],
      status: 'Active',
    };

    const updated = [newRecord, ...alerts];
    setAlerts(updated);
    if (user?.id) paravetDataService.saveAlerts(user.id, updated);
    setIsReportAlertOpen(false);
  };

  const handleVerifyAlert = (id) => {
    const updated = alerts.map(a => a.id === id ? { ...a, status: 'Verified' } : a);
    setAlerts(updated);
    if (user?.id) paravetDataService.saveAlerts(user.id, updated);
  };

  const filteredAlerts = alerts.filter(item => {
    if (severityFilter !== 'All' && item.severity !== severityFilter) return false;
    if (searchTerm.trim() !== '') {
      const q = searchTerm.toLowerCase();
      const mTitle = item.title ? item.title.toLowerCase().includes(q) : false;
      const mVillage = item.village ? item.village.toLowerCase().includes(q) : false;
      if (!mTitle && !mVillage) return false;
    }
    return true;
  });

  const total = alerts.length;
  const highRisk = alerts.filter(a => a.severity === 'High Risk' || a.severity === 'High').length;
  const activeCount = alerts.filter(a => a.status === 'Active').length;

  return (
    <div className="farmer-dashboard-layout" style={{ background: '#F5FAF7', minHeight: '100vh' }}>
      <ParaveterinarySidebar />

      <main className="farmer-main-content">
        <header className="farmer-top-header flex-between" style={{ marginBottom: '24px' }}>
          <div>
            <h1 className="farmer-header-title">⚠️ Disease Alerts & Risk Monitoring</h1>
            <p className="farmer-header-sub">Monitor local disease risk areas, verify field alerts and respond to outbreak warnings.</p>
          </div>
          <button type="button" className="btn-primary-green-auto" onClick={() => setIsReportAlertOpen(true)}>
            + Verify / Report Risk Alert
          </button>
        </header>

        {/* METRICS */}
        <div className="farmer-summary-cards-grid" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', marginBottom: '24px' }}>
          <div className="summary-card-item card-green">
            <div className="card-body">
              <span className="card-value">{total}</span>
              <span className="card-title">Total Risk Alerts</span>
            </div>
          </div>
          <div className="summary-card-item card-red">
            <div className="card-body">
              <span className="card-value">{highRisk}</span>
              <span className="card-title">High Risk Alerts</span>
            </div>
          </div>
          <div className="summary-card-item card-amber">
            <div className="card-body">
              <span className="card-value">{activeCount}</span>
              <span className="card-title">Active Field Alerts</span>
            </div>
          </div>
          <div className="summary-card-item card-blue">
            <div className="card-body">
              <span className="card-value">{alerts.filter(a => a.status === 'Verified').length}</span>
              <span className="card-title">Verified Alerts</span>
            </div>
          </div>
        </div>

        {/* FILTERS */}
        <div className="health-card-container" style={{ marginBottom: '24px' }}>
          <div className="search-filters-combined-grid" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '16px' }}>
            <input
              type="text"
              className="form-input"
              placeholder="Search alerts by title or village..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <select className="form-input" value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)}>
              <option value="All">All Risk Levels</option>
              <option value="High Risk">High Risk</option>
              <option value="Medium Risk">Medium Risk</option>
              <option value="Low Risk">Low Risk</option>
            </select>
            <button type="button" className="btn-secondary-white-auto" onClick={() => { setSearchTerm(''); setSeverityFilter('All'); }}>
              Reset Filters
            </button>
          </div>
        </div>

        {/* TABLE OR EMPTY STATE */}
        {filteredAlerts.length === 0 ? (
          <div className="health-card-container" style={{ textAlign: 'center', padding: '48px 24px' }}>
            <span style={{ fontSize: '48px', display: 'block', marginBottom: '12px' }}>⚠️</span>
            <h3 style={{ fontSize: '20px', fontWeight: 800, color: '#102A43', marginBottom: '6px' }}>No active alerts</h3>
            <p style={{ fontSize: '14px', color: '#64748b', marginBottom: '20px' }}>
              No local livestock disease alerts or outbreak warnings logged for your field sector.
            </p>
            <button type="button" className="btn-primary-green-auto" onClick={() => setIsReportAlertOpen(true)}>
              + Verify / Report Risk Alert
            </button>
          </div>
        ) : (
          <div className="health-table-card-container">
            <div className="desktop-table-container">
              <table className="farmer-data-table">
                <thead>
                  <tr>
                    <th>ALERT ID</th>
                    <th>ALERT TITLE & VILLAGE</th>
                    <th>ALERT TYPE</th>
                    <th>RISK LEVEL</th>
                    <th>REPORTED DATE</th>
                    <th>STATUS</th>
                    <th style={{ textAlign: 'right' }}>ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAlerts.map((item) => (
                    <tr key={item.id} className="table-data-row">
                      <td><strong style={{ color: '#102A43' }}>{item.id}</strong></td>
                      <td>
                        <strong style={{ color: '#102A43', display: 'block' }}>{item.title}</strong>
                        <span style={{ fontSize: '12px', color: '#64748b' }}>{item.village}</span>
                      </td>
                      <td><span className="hrec-by-pill">{item.alertType}</span></td>
                      <td>
                        <span className={`rtype-badge ${item.severity === 'High Risk' ? 'rtype-red' : 'rtype-orange'}`}>
                          {item.severity}
                        </span>
                      </td>
                      <td>{item.reportedDate}</td>
                      <td>
                        <span className={`rtype-badge ${item.status === 'Verified' ? 'rtype-green' : 'rtype-blue'}`}>
                          {item.status}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        {item.status !== 'Verified' && (
                          <button type="button" className="btn-primary-green-auto" style={{ height: '32px', fontSize: '12px' }} onClick={() => handleVerifyAlert(item.id)}>
                            Verify Alert
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* MODAL */}
        {isReportAlertOpen && (
          <div className="modal-backdrop-overlay flex-align" style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', zIndex: 9999, justifyContent: 'center' }}>
            <div className="modal-content-card" style={{ background: '#ffffff', borderRadius: '18px', width: '90%', maxWidth: '520px', padding: '28px' }}>
              <div className="flex-between" style={{ marginBottom: '18px' }}>
                <h3 style={{ fontSize: '20px', fontWeight: 800, color: '#102A43' }}>Report Risk Alert</h3>
                <button type="button" style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer' }} onClick={() => setIsReportAlertOpen(false)}>✕</button>
              </div>

              <form onSubmit={handleSaveAlert}>
                <div className="form-group" style={{ marginBottom: '12px' }}>
                  <label className="form-label">Alert Title / Risk Description *</label>
                  <input type="text" className="form-input" required value={form.title} onChange={e => setForm({...form, title: e.target.value})} placeholder="e.g. Suspected FMD Outbreak in Cluster B" />
                </div>

                <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                  <div>
                    <label className="form-label">Village / Location *</label>
                    <input type="text" className="form-input" required value={form.village} onChange={e => setForm({...form, village: e.target.value})} placeholder="e.g. Sinnar" />
                  </div>
                  <div>
                    <label className="form-label">Alert Type</label>
                    <select className="form-input" value={form.alertType} onChange={e => setForm({...form, alertType: e.target.value})}>
                      <option value="Disease alert">Disease alert</option>
                      <option value="Mortality alert">Mortality alert</option>
                      <option value="Outbreak alert">Outbreak alert</option>
                      <option value="Vaccination alert">Vaccination alert</option>
                      <option value="Environmental alert">Environmental alert</option>
                      <option value="Animal movement alert">Animal movement alert</option>
                    </select>
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: '18px' }}>
                  <label className="form-label">Risk Level *</label>
                  <select className="form-input" value={form.severity} onChange={e => setForm({...form, severity: e.target.value})}>
                    <option value="High Risk">High Risk</option>
                    <option value="Medium Risk">Medium Risk</option>
                    <option value="Low Risk">Low Risk</option>
                  </select>
                </div>

                <div className="flex-align" style={{ justifyContent: 'flex-end', gap: '12px' }}>
                  <button type="button" className="btn-secondary-white-auto" onClick={() => setIsReportAlertOpen(false)}>Cancel</button>
                  <button type="submit" className="btn-primary-green-auto">Save & Broadcast Alert</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default AlertsAndRisk;
