import React, { useState } from 'react';

const EditFarmModal = ({ farm, onClose, onSave }) => {
  const [farmName, setFarmName] = useState(farm.farmName || '');
  const [village, setVillage] = useState(farm.village || '');
  const [taluka, setTaluka] = useState(farm.taluka || '');
  const [district, setDistrict] = useState(farm.district || '');
  const [state, setState] = useState(farm.state || '');
  const [location, setLocation] = useState(farm.location || '');

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      farmName,
      village,
      taluka,
      district,
      state,
      location,
    });
    onClose();
  };

  return (
    <div className="modal-backdrop-overlay">
      <div className="modal-content-card" style={{ maxWidth: '580px' }}>
        <div className="modal-header-block flex-between" style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '1rem' }}>
          <div>
            <h3 className="modal-title">Edit Farm Information</h3>
            <p className="modal-sub">Update registered farm location and details</p>
          </div>
          <button type="button" className="btn-close-modal" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form-body" style={{ marginTop: '1rem' }}>
          <div className="hfilter-item-group" style={{ marginBottom: '1rem' }}>
            <label className="hfilter-label">Farm Name *</label>
            <input
              type="text"
              className="hsearch-field-input"
              value={farmName}
              onChange={(e) => setFarmName(e.target.value)}
              required
            />
          </div>

          <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
            <div className="hfilter-item-group">
              <label className="hfilter-label">Village *</label>
              <input
                type="text"
                className="hsearch-field-input"
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                required
              />
            </div>

            <div className="hfilter-item-group">
              <label className="hfilter-label">Taluka *</label>
              <input
                type="text"
                className="hsearch-field-input"
                value={taluka}
                onChange={(e) => setTaluka(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
            <div className="hfilter-item-group">
              <label className="hfilter-label">District *</label>
              <input
                type="text"
                className="hsearch-field-input"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                required
              />
            </div>

            <div className="hfilter-item-group">
              <label className="hfilter-label">State *</label>
              <input
                type="text"
                className="hsearch-field-input"
                value={state}
                onChange={(e) => setState(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="hfilter-item-group" style={{ marginBottom: '1.5rem' }}>
            <label className="hfilter-label">Farm Coordinates (GPS)</label>
            <input
              type="text"
              className="hsearch-field-input"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>

          <div className="modal-footer-actions flex-between">
            <button type="button" className="btn-modal-cancel" onClick={onClose}>
              Cancel
            </button>

            <button type="submit" className="btn-primary-green-auto">
              Save Farm Details
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditFarmModal;
