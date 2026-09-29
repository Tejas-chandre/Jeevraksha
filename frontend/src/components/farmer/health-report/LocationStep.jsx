import React from 'react';

const LocationStep = ({ location, setLocation }) => {
  return (
    <div className="report-step-card" style={{ marginTop: '1.5rem' }}>
      <h2 className="step-heading">Location of Affected Livestock</h2>
      <p className="step-subheading">Confirm location for field veterinary assignment.</p>

      <div className="form-grid-2">
        <div className="form-group">
          <label className="form-label">Farm Name *</label>
          <input
            type="text"
            className="form-input"
            value={location.farmName}
            onChange={(e) => setLocation({ ...location, farmName: e.target.value })}
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label">Village / Locality *</label>
          <input
            type="text"
            className="form-input"
            value={location.village}
            onChange={(e) => setLocation({ ...location, village: e.target.value })}
            required
          />
        </div>
      </div>

      <div className="form-grid-2">
        <div className="form-group">
          <label className="form-label">District *</label>
          <input
            type="text"
            className="form-input"
            value={location.district}
            onChange={(e) => setLocation({ ...location, district: e.target.value })}
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label">State *</label>
          <input
            type="text"
            className="form-input"
            value={location.state}
            onChange={(e) => setLocation({ ...location, state: e.target.value })}
            required
          />
        </div>
      </div>
    </div>
  );
};

export default LocationStep;
