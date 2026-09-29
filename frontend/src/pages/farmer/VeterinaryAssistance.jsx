import React, { useState, useEffect } from 'react';
import FarmerSidebar from '../../components/farmer/FarmerSidebar';
import RequestAssistanceForm from '../../components/farmer/veterinary/RequestAssistanceForm';

import EmergencyAssistanceCard from '../../components/farmer/veterinary/EmergencyAssistanceCard';
import MyAssistanceRequestsTable from '../../components/farmer/veterinary/MyAssistanceRequestsTable';
import RequestDetailModal from '../../components/farmer/veterinary/RequestDetailModal';
import TeleConsultationModal from '../../components/farmer/veterinary/TeleConsultationModal';
import { useAuth } from '../../context/AuthContext';
import { farmerDataService } from '../../services/farmerDataService';

const VeterinaryAssistance = () => {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [toastMessage, setToastMessage] = useState('');
  const [initialAssistanceType, setInitialAssistanceType] = useState('Farm Visit');
  const [selectedProfessional, setSelectedProfessional] = useState(null);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      if (!user?.id) return;
      try {
        const data = await farmerDataService.fetchAssistanceRequests(user.id);
        if (mounted) setRequests(data);
      } catch (error) {
        console.error('[JeevRaksha] Failed to load veterinary assistance requests:', error);
        if (mounted) setRequests([]);
      }
    };
    load();
    return () => { mounted = false; };
  }, [user?.id]);

  // Modals
  const [selectedRequestDetail, setSelectedRequestDetail] = useState(null);
  const [showTeleConsultModal, setShowTeleConsultModal] = useState(false);

  const handleAddNewRequest = async (newRecord) => {
    if (!user?.id) throw new Error('Authentication is required.');
    const saved = await farmerDataService.createAssistanceRequest(user.id, newRecord);
    setRequests((current) => [saved, ...current.filter((item) => String(item.id) !== String(saved.id))]);
    triggerToast(`Request ${saved.id} submitted successfully`);
    return saved;
  };

  const triggerToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

  const scrollToForm = (assistanceType = 'Farm Visit') => {
    setInitialAssistanceType(assistanceType);
    const element = document.getElementById('request-assistance-form-section');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const scrollToNearby = () => {
    const element = document.getElementById('nearby-professionals-section');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="farmer-dashboard-layout" style={{ background: '#F5FAF7', minHeight: '100vh' }}>
      {/* 1. Left Sidebar Navigation */}
      <FarmerSidebar />

      {/* 2. Main Content Area */}
      <main className="farmer-main-content" style={{ padding: 0 }}>
        <div className="vet-page-wrapper">
          {/* HEADER HERO CARD */}
          <header className="vet-hero-header-card flex-between" style={{ marginBottom: '28px' }}>
            <div className="flex-align" style={{ gap: '1.25rem' }}>
              <div className="hero-icon-circle-green">🩺</div>
              <div>
                <h1 className="vet-hero-title">Veterinary Assistance</h1>
                <p className="vet-hero-subtitle">
                  Get professional veterinary help for your livestock whenever you need it.
                </p>
              </div>
            </div>

            <div className="status-indicator-badge flex-align">
              <span className="dot-green">🟢</span>
              <span>Support Available</span>
            </div>
          </header>

          {/* TOAST ALERTS */}
          {toastMessage && (
            <div className="toast-notification-badge flex-align" style={{ background: '#dcfce7', color: '#15803d', border: '1.5px solid #bbf7d0', padding: '0.75rem 1.25rem', borderRadius: '12px', fontWeight: 700, marginBottom: '20px' }}>
              🔔 {toastMessage}
            </div>
          )}



          {/* 3. REQUEST ASSISTANCE SECTION (FULL WIDTH MAIN FORM CARD) */}
          <div id="request-assistance-form-section" style={{ marginBottom: '28px', width: '100%' }}>
            <RequestAssistanceForm
              onSubmitNewRequest={handleAddNewRequest}
              initialAssistanceType={initialAssistanceType}
              selectedProfessional={selectedProfessional}
            />
          </div>



          {/* 5. EMERGENCY VETERINARY ASSISTANCE */}
          <EmergencyAssistanceCard
            onToastNotice={(msg) => triggerToast(msg)}
          />

          {/* 6. MY ASSISTANCE REQUESTS TABLE */}
          <MyAssistanceRequestsTable
            requests={requests}
            onViewRequestDetail={(req) => setSelectedRequestDetail(req)}
          />
        </div>
      </main>

      {/* REQUEST DETAILS MODAL */}
      {selectedRequestDetail && (
        <RequestDetailModal
          request={selectedRequestDetail}
          onClose={() => setSelectedRequestDetail(null)}
          onContactProf={(profName) => triggerToast(`Connecting with ${profName}...`)}
        />
      )}

      {/* TELE-CONSULTATION MODAL */}
      {showTeleConsultModal && (
        <TeleConsultationModal
          onClose={() => setShowTeleConsultModal(false)}
          onSubmitConsultation={(newReq) => handleAddNewRequest(newReq)}
        />
      )}
    </div>
  );
};

export default VeterinaryAssistance;
