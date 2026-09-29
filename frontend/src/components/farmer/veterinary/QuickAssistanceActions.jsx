import React from 'react';

const QuickAssistanceActions = ({
  onRequestFarmVisit,
  onStartConsultation,
  onFindNearby,
  onEmergencyHelp,
}) => {
  return (
    <div className="dash-section-wrapper" style={{ marginBottom: '28px' }}>
      <div className="section-title-block" style={{ marginBottom: '14px' }}>
        <h3 className="dash-section-title" style={{ fontSize: '22px', fontWeight: 700 }}>How can we help?</h3>
        <p className="dash-section-subtitle" style={{ fontSize: '15px', color: '#64748B' }}>Choose the type of veterinary assistance you need.</p>
      </div>

      <div className="quick-vet-actions-4grid">
        {/* CARD 1 */}
        <div className="vet-action-card">
          <div className="vet-card-icon-box vicon-green">🩺</div>
          <h4 className="vet-card-title">Request Veterinary Visit</h4>
          <p className="vet-card-desc">Request a veterinarian to visit your farm.</p>
          <button
            type="button"
            className="btn-primary-green-auto"
            onClick={onRequestFarmVisit}
          >
            Request Farm Visit
          </button>
        </div>

        {/* CARD 2 */}
        <div className="vet-action-card">
          <div className="vet-card-icon-box vicon-blue">💻</div>
          <h4 className="vet-card-title">Tele-Consultation</h4>
          <p className="vet-card-desc">Consult a veterinarian remotely for quick guidance.</p>
          <button
            type="button"
            className="btn-secondary-white-auto"
            onClick={onStartConsultation}
          >
            Start Consultation
          </button>
        </div>

        {/* CARD 3 */}
        <div className="vet-action-card">
          <div className="vet-card-icon-box vicon-indigo">📍</div>
          <h4 className="vet-card-title">Find Nearby Veterinarians</h4>
          <p className="vet-card-desc">Find available veterinarians and field workers near you.</p>
          <button
            type="button"
            className="btn-secondary-white-auto"
            onClick={onFindNearby}
          >
            Find Nearby
          </button>
        </div>

        {/* CARD 4: EMERGENCY */}
        <div className="vet-action-card emergency-accent-card">
          <div className="vet-card-icon-box vicon-red">🚨</div>
          <h4 className="vet-card-title" style={{ color: '#991b1b' }}>Emergency Assistance</h4>
          <p className="vet-card-desc" style={{ color: '#b91c1c' }}>Get quick assistance for serious livestock cases.</p>
          <button
            type="button"
            className="btn-danger-red-auto"
            onClick={onEmergencyHelp}
          >
            Emergency Help
          </button>
        </div>
      </div>
    </div>
  );
};

export default QuickAssistanceActions;
