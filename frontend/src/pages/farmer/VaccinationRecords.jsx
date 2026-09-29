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

const VaccinationRecords = () => {
  const { user } = useAuth();
  const [records, setRecords] = useState([]);

  useEffect(() => {
    if (user?.id) setRecords(farmerDataService.getVaccinations(user.id));
  }, [user]);

  return (
    <DashboardLayout title="Livestock Vaccination Records" navItems={farmerNav}>
      <div className="dash-card">
        <h3>Herd Vaccination Schedule & Logs</h3>
        <table className="data-table" style={{ marginTop: '1rem' }}>
          <thead><tr><th>Date</th><th>Animal Tag / Herd</th><th>Vaccine Name</th><th>Dose / Batch</th><th>Administered By</th><th>Next Due Date</th></tr></thead>
          <tbody>
            {records.length ? records.map((record, index) => (
              <tr key={record.id || record._recordId || index}>
                <td>{record.date || record.administeredOn || '—'}</td>
                <td>{record.animalTag || record.animalId || record.herd || record.species || '—'}</td>
                <td>{record.vaccineName || record.vaccine || '—'}</td>
                <td>{record.dose || '—'}{record.batch ? ` / ${record.batch}` : ''}</td>
                <td>{record.administeredBy || record.doctor || record.paravet || '—'}</td>
                <td>{record.nextDueDate || record.dueDate || '—'}</td>
              </tr>
            )) : <tr><td colSpan="6"><div className="lab-empty">No vaccination records are stored for this account.</div></td></tr>}
          </tbody>
        </table>
      </div>
    </DashboardLayout>
  );
};

export default VaccinationRecords;
