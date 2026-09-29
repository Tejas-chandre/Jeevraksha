import React, { useEffect, useState } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { farmerDataService } from '../../services/farmerDataService';
import { apiFetch } from '../../services/apiClient';

const farmerNav = [
  { label: 'Overview', path: '/farmer/dashboard', icon: '📊' },
  { label: 'My Farm & Profile', path: '/farmer/profile', icon: '🌾' },
  { label: 'My Livestock', path: '/farmer/livestock', icon: '🐄' },
  { label: 'Treatment History', path: '/farmer/health-records', icon: '📜' },
];

const TreatmentHistory = () => {
  const { user } = useAuth();
  const [records, setRecords] = useState([]);

  useEffect(() => {
    const loadRecords = async () => {
      let healthRecs = farmerDataService.getHealthRecords(user?.id) || [];
      try {
        const data = await apiFetch('/ml/amu/history');
        if (data.success && Array.isArray(data.records) && data.records.length > 0) {
          const amuRecs = data.records.map(r => ({
            id: r.id,
            date: r.prescriptionDate || r.createdAt?.split('T')[0],
            animalTag: r.animalId,
            diagnosis: `AMU: ${r.status || 'Normal'} (Risk: ${r.riskScore || 15}/100)`,
            treatment: `${r.drug} (${r.doseMl}ml for ${r.treatmentDays} days)`,
            doctor: r.veterinarianName || 'Attending Veterinarian',
            amuStatus: r.status,
            mrlStatus: r.mrlStatus || 'Safe',
          }));
          setRecords([...amuRecs, ...healthRecs]);
          return;
        }
      } catch (err) {
        console.warn("Using local treatment history:", err);
      }
      setRecords(healthRecs);
    };
    if (user?.id) loadRecords();
  }, [user]);

  return (
    <DashboardLayout title="Treatment History" navItems={farmerNav}>
      <div className="dash-card">
        <h3>Historical Veterinary Treatments & AMU/MRL Assessments</h3>
        <table className="data-table" style={{ marginTop: '1rem' }}>
          <thead>
            <tr>
              <th>Date</th>
              <th>Animal Tag</th>
              <th>Diagnosis / Assessment</th>
              <th>Treatment & Medicine</th>
              <th>Attending Officer</th>
            </tr>
          </thead>
          <tbody>
            {records.length ? records.map((record, index) => (
              <tr key={record.id || record._recordId || index}>
                <td>{record.date || record.createdAt || '—'}</td>
                <td><strong style={{ color: '#059669' }}>{record.animalTag || record.animalId || '—'}</strong></td>
                <td>{record.diagnosis || record.issue || '—'}</td>
                <td>{record.treatment || record.treatmentDetails || record.medicine || '—'}</td>
                <td>{record.doctor || record.attendingOfficer || '—'}</td>
              </tr>
            )) : <tr><td colSpan="5"><div className="lab-empty">No treatment records are stored for this account.</div></td></tr>}
          </tbody>
        </table>
      </div>
    </DashboardLayout>
  );
};

export default TreatmentHistory;
