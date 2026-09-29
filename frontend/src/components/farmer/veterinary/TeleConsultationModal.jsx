import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { farmerDataService } from '../../../services/farmerDataService';
import { farmerLivestockList } from '../../../data/veterinaryAssistanceData';

const TeleConsultationModal = ({ onClose, onSubmitConsultation }) => {
  const { user } = useAuth();
  const [animal, setAnimal] = useState(farmerLivestockList[0]);
  const [issue, setIssue] = useState('Fever');
  const [symptoms, setSymptoms] = useState('');
  const [preferredTime, setPreferredTime] = useState('Immediate / Tele-Call');
  const [fileUploaded, setFileUploaded] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    const storedFarm = user?.id ? farmerDataService.getFarm(user.id) : null;
    const locParts = [
      storedFarm?.farmName || user?.profile?.farmName,
      storedFarm?.village || user?.profile?.village || user?.profile?.villageArea,
      storedFarm?.district || user?.profile?.district,
      storedFarm?.state || user?.profile?.state,
    ].filter(Boolean);
    const loc = locParts.length > 0 ? locParts.join(', ') : (storedFarm?.address || user?.profile?.address || 'Registered Farm Location');

    const newReq = {
      id: `VA-00${Math.floor(100 + Math.random() * 900)}`,
      animalId: animal,
      species: animal.split(' ')[0],
      healthIssue: issue,
      description: symptoms || 'Tele-consultation requested.',
      assistanceType: 'Tele-Consultation',
      location: loc,
      requestedDate: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      preferredTime,
      assignedProfessional: 'Ramesh Patil',
      professionalRole: 'Paraveterinary Worker',
      status: 'Pending',
      notes: fileUploaded ? 'Photo attached for diagnosis.' : 'No media attached.',
    };

    onSubmitConsultation(newReq);
    onClose();
  };

  return (
    <div className="modal-backdrop-overlay">
      <div className="modal-content-card" style={{ maxWidth: '600px' }}>
        <div className="modal-header-block flex-between" style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '1rem' }}>
          <div>
            <span className="farm-id-badge" style={{ marginBottom: '0.4rem', display: 'inline-block' }}>
              Remote Clinical Support
            </span>
            <h3 className="modal-title">Request Tele-Consultation</h3>
            <p className="modal-sub">Consult a veterinarian or paravet via phone or video call.</p>
          </div>
          <button type="button" className="btn-close-modal" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form-body" style={{ marginTop: '1rem' }}>
          <div className="hfilter-item-group" style={{ marginBottom: '1rem' }}>
            <label className="hfilter-label">Select Animal *</label>
            <select
              className="hfilter-select"
              value={animal}
              onChange={(e) => setAnimal(e.target.value)}
            >
              {farmerLivestockList.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </div>

          <div className="hfilter-item-group" style={{ marginBottom: '1rem' }}>
            <label className="hfilter-label">Health Issue *</label>
            <select
              className="hfilter-select"
              value={issue}
              onChange={(e) => setIssue(e.target.value)}
            >
              <option value="Fever">Fever</option>
              <option value="Loss of appetite">Loss of appetite</option>
              <option value="Injury">Injury</option>
              <option value="Skin lesions">Skin lesions</option>
              <option value="Respiratory problem">Respiratory problem</option>
              <option value="General Checkup">General Checkup</option>
            </select>
          </div>

          <div className="hfilter-item-group" style={{ marginBottom: '1rem' }}>
            <label className="hfilter-label">Describe Symptoms *</label>
            <textarea
              className="hsearch-field-input"
              style={{ height: '80px', padding: '0.75rem 1rem', borderRadius: '12px', resize: 'vertical' }}
              placeholder="Describe symptoms, behavior or physical condition..."
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              required
            />
          </div>

          <div className="hfilter-item-group" style={{ marginBottom: '1rem' }}>
            <label className="hfilter-label">Upload Photo (Optional)</label>
            <div className="file-dropzone-box" style={{ padding: '1rem', textAlign: 'center', border: '1.5px dashed #cbd5e1', borderRadius: '12px', background: '#f8fafc', cursor: 'pointer' }} onClick={() => setFileUploaded(!fileUploaded)}>
              <span style={{ fontSize: '1.5rem' }}>📷</span>
              <p style={{ fontSize: '0.85rem', color: '#64748b' }}>
                {fileUploaded ? '✅ Photo attached: symptom_photo.jpg' : 'Click to attach photo of affected animal/lesions'}
              </p>
            </div>
          </div>

          <div className="hfilter-item-group" style={{ marginBottom: '1.5rem' }}>
            <label className="hfilter-label">Preferred Time *</label>
            <select
              className="hfilter-select"
              value={preferredTime}
              onChange={(e) => setPreferredTime(e.target.value)}
            >
              <option value="Immediate / Tele-Call">Immediate / Tele-Call</option>
              <option value="Today Evening (04:00 PM - 07:00 PM)">Today Evening (04:00 PM - 07:00 PM)</option>
              <option value="Tomorrow Morning (09:00 AM - 12:00 PM)">Tomorrow Morning (09:00 AM - 12:00 PM)</option>
            </select>
          </div>

          <div className="modal-footer-actions flex-between">
            <button type="button" className="btn-modal-cancel" onClick={onClose}>
              Cancel
            </button>

            <button type="submit" className="btn-view-record-primary" style={{ padding: '0.65rem 1.25rem' }}>
              Request Tele-Consultation →
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TeleConsultationModal;
