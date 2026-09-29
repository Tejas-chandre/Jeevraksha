import React from 'react';
import DashboardLayout from '../../components/DashboardLayout';

const farmerNav = [
  { label: 'Overview', path: '/farmer/dashboard', icon: '📊' },
  { label: 'My Farm & Profile', path: '/farmer/profile', icon: '🌾' },
  { label: 'My Livestock', path: '/farmer/livestock', icon: '🐄' },
  { label: 'AMU Records', path: '/farmer/amu', icon: '💊' },
  { label: 'MRL Status', path: '/farmer/mrl', icon: '🧪' },
  { label: 'Treatment History', path: '/farmer/health-records', icon: '📜' },
];

const Livestock = () => {
  return (
    <DashboardLayout title="My Livestock Records" navItems={farmerNav}>
      <div className="dash-card">
        <div className="card-header-bar">
          <h3>Registered Animals</h3>
          <button className="btn-action-sm">+ Register New Animal</button>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Tag ID</th>
              <th>Species</th>
              <th>Breed</th>
              <th>Age / Weight</th>
              <th>Health Status</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>#TAG-CT-101</td>
              <td>Cow</td>
              <td>Gir</td>
              <td>4 yrs / 380 kg</td>
              <td><span className="badge success">Healthy</span></td>
            </tr>
            <tr>
              <td>#TAG-CT-102</td>
              <td>Cow</td>
              <td>Sahiwal</td>
              <td>3 yrs / 350 kg</td>
              <td><span className="badge success">Healthy</span></td>
            </tr>
            <tr>
              <td>#TAG-CT-105</td>
              <td>Cow</td>
              <td>HF Cross</td>
              <td>5 yrs / 420 kg</td>
              <td><span className="badge warning">Under Treatment</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </DashboardLayout>
  );
};

export default Livestock;
