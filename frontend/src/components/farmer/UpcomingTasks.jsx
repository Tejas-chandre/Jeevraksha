import React from 'react';
import { useNavigate } from 'react-router-dom';

const UpcomingTasks = ({ vaccinations = [] }) => {
  const navigate = useNavigate();

  const tasksData = vaccinations.filter(v => v.status === 'Upcoming' || v.status === 'Due Soon');

  return (
    <div className="dash-section-wrapper">
      <div className="section-title-block flex-between">
        <div>
          <h3 className="dash-section-title">Upcoming Tasks</h3>
          <p className="dash-section-subtitle">Preventive care and inspection schedule.</p>
        </div>
        <button
          type="button"
          className="btn-link-action"
          onClick={() => navigate('/farmer/vaccination')}
        >
          View All →
        </button>
      </div>

      {tasksData.length === 0 ? (
        <div style={{ background: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '16px', padding: '24px', textAlign: 'center', color: '#64748b' }}>
          No upcoming health or vaccination tasks scheduled.
        </div>
      ) : (
        <div className="upcoming-tasks-grid">
          {tasksData.map((task) => (
            <div key={task.id} className="task-card-item">
              <div className="task-card-top flex-between">
                <div className="flex-align">
                  <span className="task-icon-box">💉</span>
                  <span className="task-type-lbl">{task.vaccineName || 'Vaccination'}</span>
                </div>
                <span className="task-due-pill due-amber">{task.dueDate}</span>
              </div>

              <div className="task-card-main">
                <h4 className="task-title">{task.vaccineName} Due</h4>
                <p className="task-target-text">Target: <strong>{task.animalId}</strong></p>
              </div>

              <div className="task-card-action flex-between">
                <span className="task-id-text">{task.id}</span>
                <button
                  type="button"
                  className="btn-task-action"
                  onClick={() => navigate('/farmer/vaccination')}
                >
                  View →
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default UpcomingTasks;
