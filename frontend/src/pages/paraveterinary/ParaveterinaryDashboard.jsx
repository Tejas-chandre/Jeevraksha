import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ClipboardList,
  MapPin,
  TestTube,
  TriangleAlert,
  Stethoscope,
  Syringe,
  RefreshCw,
  Bell,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  ChevronDown,
  ArrowUpRight,
  UsersRound,
  Activity,
  Plus,
  Navigation,
} from 'lucide-react';

import ParaveterinarySidebar from '../../components/paraveterinary/ParaveterinarySidebar';
import HeaderProfileDropdown from '../../components/common/HeaderProfileDropdown';
import { useAuth } from '../../context/AuthContext';
import { paravetDataService } from '../../services/paravetDataService';

import './ParaveterinaryDashboard.css';

const getGreeting = () => {
  const hour = new Date().getHours();

  if (hour >= 5 && hour < 12) return 'Good Morning';
  if (hour >= 12 && hour < 17) return 'Good Afternoon';
  if (hour >= 17 && hour < 21) return 'Good Evening';

  return 'Good Night';
};

const getPriorityClass = (priority) => {
  const value = String(priority || '').toLowerCase();

  if (value === 'critical') return 'priority-critical';
  if (value === 'high') return 'priority-high';
  if (value === 'medium') return 'priority-medium';

  return 'priority-low';
};

const getStatusClass = (status) => {
  const value = String(status || '').toLowerCase();

  if (value === 'completed') return 'status-completed';
  if (value === 'in progress') return 'status-progress';
  if (value === 'pending') return 'status-pending';

  return 'status-new';
};

const getTaskIcon = (type) => {
  const value = String(type || '').toLowerCase();

  if (value.includes('visit')) return <MapPin size={21} strokeWidth={2} />;
  if (value.includes('assessment')) {
    return <Stethoscope size={21} strokeWidth={2} />;
  }
  if (value.includes('sample')) {
    return <TestTube size={21} strokeWidth={2} />;
  }
  if (value.includes('vaccination')) {
    return <Syringe size={21} strokeWidth={2} />;
  }
  if (value.includes('follow')) {
    return <RefreshCw size={21} strokeWidth={2} />;
  }

  return <ClipboardList size={21} strokeWidth={2} />;
};

const ParaveterinaryDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [cases, setCases] = useState([]);
  const [visits, setVisits] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [samples, setSamples] = useState([]);
  const [vaccinations, setVaccinations] = useState([]);
  const [followups, setFollowups] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [farmers, setFarmers] = useState([]);
  const [animals, setAnimals] = useState([]);

  const [toastMessage, setToastMessage] = useState('');

  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;

    const loadData = () => {
      setCases(paravetDataService.getCases(userId) || []);
      setVisits(paravetDataService.getVisits(userId) || []);
      setAssessments(
        paravetDataService.getAssessments(userId) || []
      );
      setSamples(paravetDataService.getSamples(userId) || []);
      setVaccinations(
        paravetDataService.getVaccinations(userId) || []
      );
      setFollowups(
        paravetDataService.getFollowups(userId) || []
      );

      const savedAlerts =
        paravetDataService.getAlerts(userId) || [];

      setAlerts(
        savedAlerts.filter(
          (alert) => alert.checked !== true
        )
      );
      setFarmers(paravetDataService.getAssignedFarmers(userId) || []);
      setAnimals(paravetDataService.getAssignedAnimals(userId) || []);
    };

    loadData();

    const handleDataSync = (event) => {
      if (event?.detail?.userId !== userId) return;

      loadData();
    };

    window.addEventListener(
      'jeevraksha:data-sync',
      handleDataSync
    );

    return () => {
      window.removeEventListener(
        'jeevraksha:data-sync',
        handleDataSync
      );
    };
  }, [userId]);

  const showToast = (message) => {
    setToastMessage(message);

    window.setTimeout(() => {
      setToastMessage('');
    }, 3000);
  };

  const pendingVisits = useMemo(() => {
    return visits.filter(
      (visit) =>
        visit.status === 'Scheduled' ||
        visit.status === 'Pending'
    );
  }, [visits]);

  const samplesPending = useMemo(() => {
    return samples.filter(
      (sample) =>
        sample.status === 'Pending collection' ||
        sample.status === 'Pending'
    );
  }, [samples]);

  const highRiskCases = useMemo(() => {
    return cases.filter((item) => {
      const priority = String(
        item.priority || ''
      ).toLowerCase();

      return (
        priority === 'high' ||
        priority === 'critical'
      );
    });
  }, [cases]);

  const todayTasks = useMemo(() => {
    const tasks = [];

    pendingVisits.forEach((visit) => {
      tasks.push({
        id: `visit-${visit.id || visit._recordId}`,
        type: 'Field Visit',
        title:
          visit.farmerName ||
          visit.farmName ||
          'Assigned Farm',
        location:
          visit.village ||
          visit.location ||
          'Location not available',
        time:
          visit.scheduledTime ||
          visit.time ||
          'Scheduled',
        status:
          visit.status ||
          'Scheduled',
      });
    });

    assessments
      .filter(
        (assessment) =>
          assessment.status === 'Pending' ||
          assessment.status === 'Scheduled'
      )
      .forEach((assessment) => {
        tasks.push({
          id: `assessment-${assessment.id || assessment._recordId}`,
          type: 'Health Assessment',
          title:
            assessment.animalName ||
            assessment.animalTag ||
            assessment.farmerName ||
            'Assigned Assessment',
          location:
            assessment.village ||
            assessment.location ||
            'Location not available',
          time:
            assessment.scheduledTime ||
            assessment.time ||
            'Scheduled',
          status:
            assessment.status ||
            'Pending',
        });
      });

    samplesPending.forEach((sample) => {
      tasks.push({
        id: `sample-${sample.id || sample._recordId}`,
        type: 'Sample Collection',
        title:
          sample.animalName ||
          sample.animalTag ||
          sample.farmerName ||
          'Sample Collection',
        location:
          sample.village ||
          sample.location ||
          'Location not available',
        time:
          sample.scheduledTime ||
          sample.time ||
          'Pending',
        status:
          sample.status ||
          'Pending',
      });
    });

    vaccinations
      .filter(
        (vaccination) =>
          vaccination.status === 'Scheduled' ||
          vaccination.status === 'Pending'
      )
      .forEach((vaccination) => {
        tasks.push({
          id: `vaccination-${vaccination.id || vaccination._recordId}`,
          type: 'Vaccination',
          title:
            vaccination.farmerName ||
            vaccination.farmName ||
            'Vaccination Activity',
          location:
            vaccination.village ||
            vaccination.location ||
            'Location not available',
          time:
            vaccination.scheduledTime ||
            vaccination.time ||
            'Scheduled',
          status:
            vaccination.status ||
            'Scheduled',
        });
      });

    followups
      .filter(
        (followup) =>
          followup.status === 'Pending' ||
          followup.status === 'Scheduled'
      )
      .forEach((followup) => {
        tasks.push({
          id: `followup-${followup.id || followup._recordId}`,
          type: 'Follow-up',
          title:
            followup.farmerName ||
            followup.animalName ||
            'Follow-up Visit',
          location:
            followup.village ||
            followup.location ||
            'Location not available',
          time:
            followup.scheduledTime ||
            followup.time ||
            'Scheduled',
          status:
            followup.status ||
            'Pending',
        });
      });

    return tasks.slice(0, 5);
  }, [
    pendingVisits,
    assessments,
    samplesPending,
    vaccinations,
    followups,
  ]);

  const handleCheckAlert = async (alertId) => {
    if (!userId) return;

    const allAlerts =
      paravetDataService.getAlerts(userId) || [];

    const updatedAlerts = allAlerts.map((alert, index) => {
      const currentId =
        alert.id ||
        alert._recordId ||
        `alert-${index}`;

      if (currentId === alertId) {
        return {
          ...alert,
          checked: true,
          checkedAt: new Date().toISOString(),
        };
      }

      return alert;
    });

    try {
      await paravetDataService.saveAlerts(
        userId,
        updatedAlerts
      );

      setAlerts(
        updatedAlerts.filter(
          (alert) => alert.checked !== true
        )
      );

      showToast('Alert marked as checked.');
    } catch (error) {
      console.error(
        '[JeevRaksha] Unable to save alert status:',
        error
      );

      showToast(
        'Unable to save alert status. Please try again.'
      );
    }
  };

  const recentCases = useMemo(() => {
    return [...cases].slice(0, 5);
  }, [cases]);

  const userName =
    user?.fullName ||
    user?.name ||
    'Para-veterinary Worker';

  return (
    <div className="paravet-dashboard-layout">

      <ParaveterinarySidebar />

      <main className="paravet-dashboard-main">

        {/* HEADER */}

        <header className="paravet-dashboard-header">

          <div>
            <h1>
              {getGreeting()}, {userName}!
            </h1>

            <p>
              Here is your field work and important cases for today.
            </p>
          </div>

          <div className="paravet-header-actions">

            <div className="paravet-location">
              <MapPin
                size={18}
                strokeWidth={2}
              />

              <span>
                {user?.village ||
                  user?.location ||
                  'Assigned Field Area'}
              </span>
            </div>

            <button
              type="button"
              className="paravet-notification-button"
              onClick={() =>
                navigate('/paraveterinary/alerts')
              }
              aria-label="Open alerts"
            >
              <Bell
                size={20}
                strokeWidth={2}
              />

              {alerts.length > 0 && (
                <span className="notification-count">
                  {alerts.length}
                </span>
              )}
            </button>

            <HeaderProfileDropdown customOnNotice={showToast} />

          </div>
        </header>

        {toastMessage && (
          <div className="paravet-toast">
            {toastMessage}
          </div>
        )}

        <section className="paravet-command-strip">
          <div className="paravet-command-copy">
            <span className="paravet-command-eyebrow"><Activity size={14}/> FIELD COMMAND CENTRE</span>
            <h2>Capture → Verify → Refer → Follow up</h2>
            <p>Your assigned farmer network, urgent health cases and diagnostic tasks stay in one synchronized workflow.</p>
            <div className="paravet-command-actions">
              <button type="button" onClick={() => navigate('/paraveterinary/cases?new=1')}><Plus size={16}/> Log field case</button>
              <button type="button" className="secondary" onClick={() => navigate('/paraveterinary/visits')}><Navigation size={16}/> Open field visits</button>
            </div>
          </div>
          <div className="paravet-network-snapshot">
            <div><span><UsersRound size={18}/></span><strong>{farmers.length}</strong><small>Assigned farmers</small></div>
            <div><span>🐄</span><strong>{animals.length}</strong><small>Animals visible</small></div>
            <div><span>🧪</span><strong>{samplesPending.length}</strong><small>Samples pending</small></div>
          </div>
        </section>

        {/* SUMMARY CARDS */}

        <section className="paravet-summary-grid">

          <button
            type="button"
            className="paravet-summary-card green"
            onClick={() =>
              navigate('/paraveterinary/cases')
            }
          >
            <div className="summary-card-icon">
              <ClipboardList
                size={24}
                strokeWidth={2}
              />
            </div>

            <div>
              <span className="summary-number">
                {cases.length}
              </span>

              <span className="summary-label">
                Assigned Cases
              </span>
            </div>

            <span className="summary-arrow">
              <ArrowRight size={18} />
            </span>
          </button>

          <button
            type="button"
            className="paravet-summary-card blue"
            onClick={() =>
              navigate('/paraveterinary/visits')
            }
          >
            <div className="summary-card-icon">
              <MapPin
                size={24}
                strokeWidth={2}
              />
            </div>

            <div>
              <span className="summary-number">
                {pendingVisits.length}
              </span>

              <span className="summary-label">
                Pending Field Visits
              </span>
            </div>

            <span className="summary-arrow">
              <ArrowRight size={18} />
            </span>
          </button>

          <button
            type="button"
            className="paravet-summary-card purple"
            onClick={() =>
              navigate('/paraveterinary/samples')
            }
          >
            <div className="summary-card-icon">
              <TestTube
                size={24}
                strokeWidth={2}
              />
            </div>

            <div>
              <span className="summary-number">
                {samplesPending.length}
              </span>

              <span className="summary-label">
                Samples Pending
              </span>
            </div>

            <span className="summary-arrow">
              <ArrowRight size={18} />
            </span>
          </button>

          <button
            type="button"
            className="paravet-summary-card red"
            onClick={() =>
              navigate(
                '/paraveterinary/cases?priority=High'
              )
            }
          >
            <div className="summary-card-icon">
              <TriangleAlert
                size={24}
                strokeWidth={2}
              />
            </div>

            <div>
              <span className="summary-number">
                {highRiskCases.length}
              </span>

              <span className="summary-label">
                High-Risk Cases
              </span>
            </div>

            <span className="summary-arrow">
              <ArrowRight size={18} />
            </span>
          </button>

        </section>

        {/* MAIN TWO-COLUMN AREA */}

        <section className="paravet-main-grid">

          {/* TODAY'S FIELD TASKS */}

          <div className="paravet-panel">

            <div className="paravet-panel-header">

              <div>
                <h2>
                  Today's Field Tasks
                </h2>

                <p>
                  Your important work for today
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  navigate('/paraveterinary/visits')
                }
              >
                View All →
              </button>

            </div>

            {todayTasks.length === 0 ? (

              <div className="paravet-empty-state">

                <span>
                  <ClipboardList
                    size={30}
                    strokeWidth={2}
                  />
                </span>

                <strong>
                  No field tasks for today
                </strong>

                <p>
                  New assigned work will appear here.
                </p>

              </div>

            ) : (

              <div className="field-task-list">

                {todayTasks.map((task) => (

                  <div
                    className="field-task"
                    key={task.id}
                  >

                    <div className="task-icon">
                      {getTaskIcon(task.type)}
                    </div>

                    <div className="task-content">

                      <strong>
                        {task.type}
                      </strong>

                      <span>
                        {task.title}
                      </span>

                      <small>
                        <MapPin
                          size={13}
                          strokeWidth={2}
                        />

                        {task.location}
                      </small>

                    </div>

                    <div className="task-right">

                      <strong>
                        {task.time}
                      </strong>

                      <span
                        className={getStatusClass(
                          task.status
                        )}
                      >
                        {task.status}
                      </span>

                    </div>

                  </div>

                ))}

              </div>

            )}

          </div>

          {/* HIGH PRIORITY ALERTS */}

          <div className="paravet-panel">

            <div className="paravet-panel-header">

              <div>
                <h2>
                  High-Priority Alerts
                </h2>

                <p>
                  Alerts requiring your attention
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  navigate('/paraveterinary/alerts')
                }
              >
                View All →
              </button>

            </div>

            {alerts.length === 0 ? (

              <div className="paravet-empty-state">

                <span>
                  <CheckCircle2
                    size={30}
                    strokeWidth={2}
                  />
                </span>

                <strong>
                  No pending alerts
                </strong>

                <p>
                  All important alerts have been checked.
                </p>

              </div>

            ) : (

              <div className="alert-list">

                {alerts.slice(0, 4).map(
                  (alert, index) => {

                    const alertId =
                      alert.id ||
                      alert._recordId ||
                      `alert-${index}`;

                    return (
                      <div
                        className="priority-alert"
                        key={alertId}
                      >

                        <div
                          className={`alert-icon ${getPriorityClass(
                            alert.priority
                          )}`}
                        >
                          <TriangleAlert
                            size={20}
                            strokeWidth={2}
                          />
                        </div>

                        <div className="alert-content">

                          <strong>
                            {alert.title ||
                              alert.type ||
                              'Field Alert'}
                          </strong>

                          <p>
                            {alert.message ||
                              alert.description ||
                              alert.details ||
                              'Important field information requires your attention.'}
                          </p>

                          {alert.location && (
                            <small>
                              <MapPin
                                size={13}
                                strokeWidth={2}
                              />

                              {alert.location}
                            </small>
                          )}

                        </div>

                        <button
                          type="button"
                          className="check-alert-button"
                          onClick={() =>
                            handleCheckAlert(
                              alertId
                            )
                          }
                        >
                          <CheckCircle2
                            size={14}
                            strokeWidth={2}
                          />

                          Checked
                        </button>

                      </div>
                    );
                  }
                )}

              </div>

            )}

          </div>

        </section>

        {/* RECENT ASSIGNED CASES */}

        <section className="paravet-panel recent-cases-panel">

          <div className="paravet-panel-header">

            <div>
              <h2>
                Recent Assigned Cases
              </h2>

              <p>
                Latest cases assigned to you
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                navigate('/paraveterinary/cases')
              }
            >
              View All →
            </button>

          </div>

          {recentCases.length === 0 ? (

            <div className="paravet-empty-state">

              <span>
                <ClipboardList
                  size={30}
                  strokeWidth={2}
                />
              </span>

              <strong>
                No assigned cases
              </strong>

              <p>
                New cases assigned by the system or veterinarian
                will appear here.
              </p>

            </div>

          ) : (

            <div className="recent-cases-table-wrapper">

              <table className="recent-cases-table">

                <thead>

                  <tr>
                    <th>Case ID</th>
                    <th>Animal / Herd</th>
                    <th>Health Issue</th>
                    <th>Location</th>
                    <th>Priority</th>
                    <th>Status</th>
                  </tr>

                </thead>

                <tbody>

                  {recentCases.map(
                    (caseItem, index) => {

                      const caseId = caseItem.caseId || caseItem.data?.caseId || '';
                      const rowKey = caseId || caseItem._recordId || `row-${index}`;

                      return (
                        <tr
                          key={rowKey}
                          onClick={() =>
                            navigate(
                              '/paraveterinary/cases'
                            )
                          }
                        >

                          <td>
                            <strong>
                              {caseId || 'Canonical ID unavailable'}
                            </strong>
                          </td>

                          <td>
                            {caseItem.animalTag ||
                              caseItem.animalName ||
                              caseItem.species ||
                              'Livestock'}
                          </td>

                          <td>
                            {caseItem.healthIssue ||
                              caseItem.reportedIssue ||
                              caseItem.problem ||
                              'Health assessment'}
                          </td>

                          <td>
                            {caseItem.village ||
                              caseItem.location ||
                              'Location not available'}
                          </td>

                          <td>
                            <span
                              className={`table-badge ${getPriorityClass(
                                caseItem.priority
                              )}`}
                            >
                              {caseItem.priority ||
                                'Normal'}
                            </span>
                          </td>

                          <td>
                            <span
                              className={`table-badge ${getStatusClass(
                                caseItem.status
                              )}`}
                            >
                              {caseItem.status ||
                                'New'}
                            </span>
                          </td>

                        </tr>
                      );
                    }
                  )}

                </tbody>

              </table>

            </div>

          )}

        </section>

        {/* FOOTER */}

        <footer className="paravet-dashboard-footer">

          <span>
            <ShieldCheck
              size={16}
              strokeWidth={2}
            />

            JEEVRAKSHA — Together for Healthy Livestock,
            Strong Farmers
          </span>

          <span>
            RG Raksha
          </span>

        </footer>

      </main>


    </div>
  );
};

export default ParaveterinaryDashboard;