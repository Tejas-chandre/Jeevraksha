import React, { useState } from 'react';

const ManageLivestock = ({
  item,
  isEditOpen,
  isDeactivateOpen,
  onCloseEdit,
  onCloseDeactivate,
  onSaveEdit,
  onConfirmDeactivate,
}) => {
  const isBatch = item.registrationType === 'batch' || item.category === 'Poultry';

  const [editForm, setEditForm] = useState({
    name: item.blockName || item.name || item.batchName || '',
    blockName: item.blockName || item.blockId || '',
    breed: item.breed || '',
    healthStatus: item.healthStatus || 'Healthy',
    location: item.location || '',
    numberOfBirds: item.numberOfBirds ?? item.quantity ?? item.count ?? '',
  });

  const handleEditSubmit = (e) => {
    e.preventDefault();
    const updated = {
      ...item,
      breed: editForm.breed,
      healthStatus: editForm.healthStatus,
      location: editForm.location,
      lastUpdated: new Date().toISOString().split('T')[0],
    };

    if (isBatch) {
      const blockTitle = editForm.blockName.trim() || editForm.name.trim() || 'Block A';
      const numBirds = Number(editForm.numberOfBirds) || 0;
      updated.blockName = blockTitle;
      updated.blockId = blockTitle.toUpperCase().replace(/\s+/g, '-');
      updated.billaNumber = blockTitle;
      updated.tagNumber = blockTitle;
      updated.tagId = blockTitle;
      updated.quantity = numBirds;
      updated.numberOfBirds = numBirds;
      updated.flockCount = numBirds;
      updated.batchName = `${blockTitle} — ${numBirds} birds`;
      updated.flockName = `${blockTitle} (${numBirds} birds)`;
      updated.name = `${blockTitle} (${editForm.breed || item.breed || 'Poultry'})`;
    } else {
      updated.name = editForm.name;
    }

    onSaveEdit(updated);
    onCloseEdit();
  };

  const handleDeactivateSubmit = () => {
    const deactivated = {
      ...item,
      healthStatus: 'Inactive',
      lastUpdated: new Date().toISOString().split('T')[0],
    };
    onConfirmDeactivate(deactivated);
    onCloseDeactivate();
  };

  return (
    <>
      {/* EDIT BASIC INFORMATION MODAL */}
      {isEditOpen && (
        <div className="modal-backdrop-overlay">
          <div className="modal-content-card">
            <div className="modal-header-bar">
              <div>
                <h3 className="modal-title">Edit Basic Information ({item.id})</h3>
                <p className="modal-sub">Update registered details for this record</p>
              </div>
              <button className="modal-close-btn" onClick={onCloseEdit}>✕</button>
            </div>

            <form onSubmit={handleEditSubmit} className="modal-form-body">
              <div className="form-group">
                <label className="form-label">{isBatch ? 'Block / Section Name' : 'Animal Name'}</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value, blockName: e.target.value })}
                  placeholder={isBatch ? 'e.g. Block A' : 'e.g. Ganga'}
                  required
                />
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">Breed</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.breed}
                    onChange={(e) => setEditForm({ ...editForm, breed: e.target.value })}
                  />
                </div>

                {isBatch && (
                  <div className="form-group">
                    <label className="form-label">Number of Birds</label>
                    <input
                      type="number"
                      className="form-input"
                      value={editForm.numberOfBirds}
                      onChange={(e) => setEditForm({ ...editForm, numberOfBirds: e.target.value })}
                      required
                    />
                  </div>
                )}
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">Current Health Status</label>
                  <select
                    className="form-input"
                    value={editForm.healthStatus}
                    onChange={(e) => setEditForm({ ...editForm, healthStatus: e.target.value })}
                  >
                    <option value="Healthy">Healthy</option>
                    <option value="Under Observation">Under Observation</option>
                    <option value="Under Treatment">Under Treatment</option>
                    <option value="High Risk">High Risk</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Shed / Location</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.location}
                    onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                  />
                </div>
              </div>

              <div className="modal-actions-footer">
                <button type="button" className="btn-cancel" onClick={onCloseEdit}>
                  Cancel
                </button>
                <button type="submit" className="auth-submit-btn" style={{ width: 'auto' }}>
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DEACTIVATE CONFIRMATION DIALOG */}
      {isDeactivateOpen && (
        <div className="modal-backdrop-overlay">
          <div className="modal-content-card">
            <div className="modal-header-bar">
              <div>
                <h3 className="modal-title" style={{ color: '#dc2626' }}>Deactivate {isBatch ? 'Batch' : 'Animal'} ({item.id})</h3>
                <p className="modal-sub">Confirm record deactivation</p>
              </div>
              <button className="modal-close-btn" onClick={onCloseDeactivate}>✕</button>
            </div>

            <div className="deactivate-confirm-body">
              <p style={{ fontSize: '0.95rem', color: '#334155', lineHeight: '1.6' }}>
                Are you sure you want to deactivate <strong>{item.id} - {item.name || item.batchName}</strong>?
              </p>
              <div className="alert-card alert-warning" style={{ margin: '1rem 0' }}>
                <span className="alert-card-icon">⚠️</span>
                <p className="alert-card-msg">
                  Deactivation will set this record's health status to <strong>Inactive</strong>. All historical health, vaccination, and treatment records will be preserved. Inactive records remain searchable when selecting <em>Health Status = Inactive</em>.
                </p>
              </div>

              <div className="modal-actions-footer">
                <button type="button" className="btn-cancel" onClick={onCloseDeactivate}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="auth-submit-btn"
                  style={{ width: 'auto', backgroundColor: '#dc2626' }}
                  onClick={handleDeactivateSubmit}
                >
                  Confirm Deactivation
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ManageLivestock;
