import React from 'react';
import { useAuth } from '../../../context/AuthContext';
import { farmerDataService } from '../../../services/farmerDataService';

const Step2DeathDetails = ({ formData, updateFormData }) => {
  const { user } = useAuth();
  const registeredLivestock = farmerDataService.getLivestock(user?.id);

  const handleAnimalSelect = (e) => {
    const animalId = e.target.value;
    if (!animalId) {
      updateFormData({
        selectedAnimalId: '',
        selectedAnimalTag: '',
        species: 'Cattle',
        breed: '',
        gender: 'Female',
        age: '',
      });
      return;
    }

    const selected = registeredLivestock.find((a) => a.id === animalId);
    if (selected) {
      updateFormData({
        selectedAnimalId: selected.id,
        selectedAnimalTag: selected.tagNumber || selected.id,
        species: selected.category || 'Cattle',
        breed: selected.breed || '',
        gender: selected.gender || 'Female',
        age: selected.age || '',
      });
    }
  };

  return (
    <div className="mortality-step-card">
      <div className="step-card-header">
        <h3 className="step-card-title">2. Death Details & Location</h3>
        <p className="step-card-subtitle">
          Specify affected livestock details, date, time, location, and total deaths.
        </p>
      </div>

      {/* AFFECTED LIVESTOCK SPECIFIC FIELDS */}
      {formData.affectedType === 'single' && (
        <div className="form-sub-section">
          <h4 className="form-sub-title">Livestock Details</h4>

          <div className="form-group" style={{ marginBottom: '1rem' }}>
            <label className="form-label">Select Registered Animal (Optional)</label>
            <select
              className="form-input"
              value={formData.selectedAnimalId}
              onChange={handleAnimalSelect}
            >
              <option value="">-- Choose from Registered Livestock --</option>
              {registeredLivestock.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.id} - {item.name || item.species} ({item.category} • {item.breed})
                </option>
              ))}
            </select>
          </div>

          <div className="form-grid-2" style={{ marginBottom: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Animal ID / Tag Number *</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. #A102 or TAG-001"
                value={formData.selectedAnimalTag || formData.selectedAnimalId}
                onChange={(e) => updateFormData({ selectedAnimalTag: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Species *</label>
              <select
                className="form-input"
                value={formData.species}
                onChange={(e) => updateFormData({ species: e.target.value })}
                required
              >
                <option value="Cattle">Cattle</option>
                <option value="Buffalo">Buffalo</option>
                <option value="Goat">Goat</option>
                <option value="Sheep">Sheep</option>
                <option value="Poultry">Poultry</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div className="form-grid-3" style={{ marginBottom: '1.25rem' }}>
            <div className="form-group">
              <label className="form-label">Breed</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Gir / Holstein"
                value={formData.breed}
                onChange={(e) => updateFormData({ breed: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Gender</label>
              <select
                className="form-input"
                value={formData.gender}
                onChange={(e) => updateFormData({ gender: e.target.value })}
              >
                <option value="Female">Female</option>
                <option value="Male">Male</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Age</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. 3.4 yrs"
                value={formData.age}
                onChange={(e) => updateFormData({ age: e.target.value })}
              />
            </div>
          </div>
        </div>
      )}

      {formData.affectedType === 'multiple' && (
        <div className="form-sub-section" style={{ marginBottom: '1.25rem' }}>
          <h4 className="form-sub-title">Multiple Animals Affected</h4>
          <p className="form-sub-desc">Select animals or specify species details below.</p>
          <div className="form-group">
            <label className="form-label">Species Affected *</label>
            <select
              className="form-input"
              value={formData.species}
              onChange={(e) => updateFormData({ species: e.target.value })}
            >
              <option value="Cattle">Cattle</option>
              <option value="Buffalo">Buffalo</option>
              <option value="Goat">Goat</option>
              <option value="Sheep">Sheep</option>
              <option value="Poultry">Poultry</option>
            </select>
          </div>
        </div>
      )}

      {formData.affectedType === 'herd' && (
        <div className="form-sub-section" style={{ marginBottom: '1.25rem' }}>
          <h4 className="form-sub-title">Herd / Flock Details</h4>
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Species *</label>
              <select
                className="form-input"
                value={formData.species}
                onChange={(e) => updateFormData({ species: e.target.value })}
              >
                <option value="Cattle">Cattle</option>
                <option value="Buffalo">Buffalo</option>
                <option value="Goat">Goat</option>
                <option value="Sheep">Sheep</option>
                <option value="Poultry">Poultry</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Batch / Group ID (Optional)</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. BATCH-2026-04"
                value={formData.batchId}
                onChange={(e) => updateFormData({ batchId: e.target.value })}
              />
            </div>
          </div>
        </div>
      )}

      {/* DATE & TIME OF DEATH */}
      <div className="form-sub-section" style={{ marginBottom: '1.25rem' }}>
        <h4 className="form-sub-title">Date & Time of Death</h4>
        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label">Date of Death *</label>
            <input
              type="date"
              className="form-input"
              max={new Date().toISOString().split('T')[0]}
              value={formData.dateOfDeath}
              onChange={(e) => updateFormData({ dateOfDeath: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Time of Death *</label>
            <input
              type="time"
              className="form-input"
              disabled={formData.isTimeUnknown}
              value={formData.timeOfDeath}
              onChange={(e) => updateFormData({ timeOfDeath: e.target.value })}
            />
            <div className="form-checkbox-row flex-align" style={{ marginTop: '0.4rem' }}>
              <input
                type="checkbox"
                id="timeUnknownChk"
                checked={formData.isTimeUnknown}
                onChange={(e) => updateFormData({ isTimeUnknown: e.target.checked })}
              />
              <label htmlFor="timeUnknownChk" className="checkbox-lbl">Exact time is unknown (Approximate)</label>
            </div>
          </div>
        </div>
      </div>

      {/* LOCATION & NUMBER OF DEATHS */}
      <div className="form-sub-section">
        <h4 className="form-sub-title">Location & Number of Deaths</h4>
        <div className="form-grid-3" style={{ marginBottom: '1rem' }}>
          <div className="form-group">
            <label className="form-label">Farm Location Area</label>
            <select
              className="form-input"
              value={formData.locationArea}
              onChange={(e) => updateFormData({ locationArea: e.target.value })}
            >
              <option value="Shed / Stable">Shed / Stable</option>
              <option value="Open Field">Open Field</option>
              <option value="Grazing Pasture">Grazing Pasture</option>
              <option value="Enroute / Transit">Enroute / Transit</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Registered Village</label>
            <input
              type="text"
              className="form-input"
              value={formData.village ? `${formData.village}, ${formData.district}, ${formData.state}` : 'Registered Farm Sector'}
              disabled
            />
          </div>

          <div className="form-group">
            <label className="form-label">Number of Deaths *</label>
            <input
              type="number"
              className="form-input"
              min="1"
              disabled={formData.affectedType === 'single'}
              value={formData.affectedType === 'single' ? 1 : formData.numberOfDeaths}
              onChange={(e) => updateFormData({ numberOfDeaths: Math.max(1, parseInt(e.target.value) || 1) })}
              required
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Step2DeathDetails;
