import React, { useState } from 'react';

const FarmInformation = ({ farmData, onUpdateFarm }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    farmName: farmData.farmName || '',
    village: farmData.village || '',
    taluka: farmData.taluka || '',
    district: farmData.district || '',
    state: farmData.state || '',
  });

  const totalLivestock = Object.values(farmData.livestockSummary || {}).reduce((a, b) => a + b, 0);

  const handleSubmit = (e) => {
    e.preventDefault();
    onUpdateFarm({
      ...farmData,
      ...formData,
      lastUpdated: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
    });
    setIsEditing(false);
  };

  return (
    <div className="dash-section-wrapper">
      {/* MAIN FARM PROFILE CARD */}
      <div className="farm-profile-hero-card">
        <div className="farm-hero-top flex-between">
          <div className="farm-hero-brand flex-align">
            <div className="farm-hero-icon-badge">🏡</div>
            <div>
              <div className="farm-id-badge-row flex-align">
                <span className="farm-id-badge">ID: {farmData.farmId || 'Not assigned'}</span>
                <span className="farm-status-online-dot">● Registered Farm</span>
              </div>
              <h2 className="farm-hero-name">{farmData.farmName}</h2>
            </div>
          </div>

          <button
            type="button"
            className="btn-edit-farm-details"
            onClick={() => {
              setFormData({
                farmName: farmData.farmName,
                village: farmData.village,
                taluka: farmData.taluka,
                district: farmData.district,
                state: farmData.state,
              });
              setIsEditing(true);
            }}
          >
            ✏️ Edit Farm Details
          </button>
        </div>

        <div className="farm-hero-location-row flex-align">
          <span className="loc-pin">📍</span>
          <span className="loc-text">
            {[farmData.village, farmData.taluka, farmData.district, farmData.state].filter(Boolean).join(', ')}
          </span>
        </div>

        {/* MINI SPECIES SUMMARY BREAKDOWN PILLS */}
        <div className="farm-mini-species-row">
          <div className="mini-species-pill">
            <span>🐄</span> <strong>{farmData.livestockSummary?.cattle || 0}</strong> Cattle
          </div>
          <div className="mini-species-pill">
            <span>🦬</span> <strong>{farmData.livestockSummary?.buffalo || 0}</strong> Buffalo
          </div>
          <div className="mini-species-pill">
            <span>🐐</span> <strong>{farmData.livestockSummary?.goat || 0}</strong> Goats
          </div>
          <div className="mini-species-pill">
            <span>🐑</span> <strong>{farmData.livestockSummary?.sheep || 0}</strong> Sheep
          </div>
          <div className="mini-species-pill">
            <span>🐔</span> <strong>{farmData.livestockSummary?.poultry || 0}</strong> Poultry
          </div>
        </div>

        <div className="farm-hero-footer flex-between">
          <div className="hero-stat-total">
            <span>Total Herd Population:</span> <strong>{totalLivestock} Animals & Birds</strong>
          </div>
          <div className="hero-stat-updated">
            <span>Last Updated:</span> <strong>{farmData.lastUpdated || 'Not updated yet'}</strong>
          </div>
        </div>
      </div>

      {/* 2-COLUMN FARM DETAILS GRID */}
      <div className="farm-details-grid-4">
        <div className="farm-detail-item-card">
          <div className="detail-item-icon">📍</div>
          <div className="detail-item-text">
            <span className="detail-item-lbl">Village</span>
            <strong className="detail-item-val">{farmData.village || 'Not set'}</strong>
          </div>
        </div>

        <div className="farm-detail-item-card">
          <div className="detail-item-icon">🗺️</div>
          <div className="detail-item-text">
            <span className="detail-item-lbl">Taluka / Block</span>
            <strong className="detail-item-val">{farmData.taluka || 'Not set'}</strong>
          </div>
        </div>

        <div className="farm-detail-item-card">
          <div className="detail-item-icon">🏛️</div>
          <div className="detail-item-text">
            <span className="detail-item-lbl">District</span>
            <strong className="detail-item-val">{farmData.district || 'Not set'}</strong>
          </div>
        </div>

        <div className="farm-detail-item-card">
          <div className="detail-item-icon">🌐</div>
          <div className="detail-item-text">
            <span className="detail-item-lbl">State</span>
            <strong className="detail-item-val">{farmData.state || 'Not set'}</strong>
          </div>
        </div>
      </div>

      {/* EDIT FARM DETAILS MODAL */}
      {isEditing && (
        <div className="modal-backdrop-overlay">
          <div className="modal-content-card">
            <div className="modal-header-block flex-between">
              <div>
                <h3 className="modal-title">Edit Farm Details</h3>
                <p className="modal-sub">Update registered farm name & location</p>
              </div>
              <button
                type="button"
                className="btn-close-modal"
                onClick={() => setIsEditing(false)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="modal-form-body">
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label">Farm Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.farmName}
                  onChange={(e) => setFormData({ ...formData, farmName: e.target.value })}
                  required
                />
              </div>

              <div className="form-grid-2" style={{ marginBottom: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Village *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.village}
                    onChange={(e) => setFormData({ ...formData, village: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Taluka / Tehsil / Block</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.taluka}
                    onChange={(e) => setFormData({ ...formData, taluka: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-grid-2" style={{ marginBottom: '1.5rem' }}>
                <div className="form-group">
                  <label className="form-label">District *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.district}
                    onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">State *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="modal-footer-actions">
                <button
                  type="button"
                  className="btn-modal-cancel"
                  onClick={() => setIsEditing(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="auth-submit-btn"
                  style={{ width: 'auto' }}
                >
                  Save Farm Details
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default FarmInformation;
