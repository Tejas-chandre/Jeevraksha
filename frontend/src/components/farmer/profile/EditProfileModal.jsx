import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';

const EditProfileModal = ({ profile = {}, onClose, onSave }) => {
  const [fullName, setFullName] = useState(profile.fullName || '');
  const [mobile, setMobile] = useState(profile.mobile || '');
  const [email, setEmail] = useState(profile.email || '');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setFullName(profile.fullName || '');
    setMobile(profile.mobile || '');
    setEmail(profile.email || '');
  }, [profile]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!fullName.trim()) return setErrorMsg('Full Name is required.');
    try {
      setSaving(true); setErrorMsg('');
      await Promise.resolve(onSave({ fullName: fullName.trim(), mobile: mobile.trim(), email: email.trim() }));
      onClose();
    } catch (error) { setErrorMsg(error?.message || 'Failed to save profile. Please try again.'); }
    finally { setSaving(false); }
  };

  return <div className="modal-backdrop-overlay" onClick={onClose}>
    <div className="modal-content-card" style={{ maxWidth: '560px' }} onClick={(event) => event.stopPropagation()}>
      <div className="modal-header-block flex-between" style={{ borderBottom: '1px solid #edf2ef', paddingBottom: '1rem' }}>
        <div><h3 className="modal-title">Edit Profile Information</h3><p className="modal-sub">Update your authenticated contact details. Your profile photo is managed from the profile card.</p></div>
        <button type="button" className="btn-close-modal" onClick={onClose} aria-label="Close"><X size={17} /></button>
      </div>
      {errorMsg && <div className="modal-error-message">{errorMsg}</div>}
      <form onSubmit={handleSubmit} className="modal-form-body" style={{ marginTop: '1rem' }}>
        <div className="hfilter-item-group"><label className="hfilter-label">Full Name *</label><input type="text" className="hsearch-field-input" value={fullName} onChange={(e) => setFullName(e.target.value)} required /></div>
        <div className="form-grid-2" style={{ marginTop: '1rem' }}>
          <div className="hfilter-item-group"><label className="hfilter-label">Mobile Number</label><input type="tel" className="hsearch-field-input" value={mobile} onChange={(e) => setMobile(e.target.value)} /></div>
          <div className="hfilter-item-group"><label className="hfilter-label">Email Address</label><input type="email" className="hsearch-field-input" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        </div>
        <div className="modal-footer-actions" style={{ marginTop: '1.25rem' }}><button type="button" className="btn-modal-cancel" onClick={onClose} disabled={saving}>Cancel</button><button type="submit" className="btn-primary-green-auto" disabled={saving}>{saving ? 'Saving…' : 'Save Changes'}</button></div>
      </form>
    </div>
  </div>;
};
export default EditProfileModal;
