import React, { useEffect, useState } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { farmerDataService } from '../../services/farmerDataService';

const farmerNav = [
  { label: 'Overview', path: '/farmer/dashboard', icon: '📊' },
  { label: 'My Farm & Profile', path: '/farmer/profile', icon: '🌾' },
  { label: 'My Livestock', path: '/farmer/livestock', icon: '🐄' },
  { label: 'Treatment Records', path: '/farmer/health-records', icon: '🩺' },
  { label: 'Vaccination Records', path: '/farmer/vaccination', icon: '💉' },
  { label: 'Veterinary Visits', path: '/farmer/veterinary-assistance', icon: '🩺' },
];

const VeterinaryVisits = () => {
  const { user } = useAuth();
  const [visits, setVisits] = useState([]);

  useEffect(() => {
    if (user?.id) setVisits(farmerDataService.getAssistanceRequests(user.id));
  }, [user]);

  return (
    <DashboardLayout title="Veterinary On-Farm Visits" navItems={farmerNav}>
      <div className="dash-card">
        <h3>Scheduled & Past Veterinary Visits</h3>
        <table className="data-table" style={{ marginTop: '1rem' }}>
          <thead><tr><th>Visit Date</th><th>Attending Officer</th><th>Purpose</th><th>Findings / Advice</th><th>Status</th></tr></thead>
          <tbody>
            {visits.length ? visits.map((visit, index) => (
              <tr key={visit.id || visit._recordId || index}>
                <td>{visit.visitDate || visit.date || '—'}</td>
                <td>{visit.assignedProfessional || visit.veterinarian || visit.doctor || '—'}</td>
                <td>{visit.purpose || visit.reason || visit.requestType || '—'}</td>
                <td>{visit.findings || visit.advice || visit.notes || '—'}</td>
                <td><span className="badge">{visit.status || 'Recorded'}</span></td>
              </tr>
            )) : <tr><td colSpan="5"><div className="lab-empty">No veterinary visits are stored for this account.</div></td></tr>}
          </tbody>
        </table>
      </div>
    </DashboardLayout>
  );
};

export default VeterinaryVisits;
