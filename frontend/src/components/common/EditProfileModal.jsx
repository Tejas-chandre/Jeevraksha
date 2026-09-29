import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';

const EditProfileModal = ({ isOpen, onClose, onSuccessNotice }) => {
  const { user, updateProfile } = useAuth();

  const [fullName, setFullName] = useState(user?.fullName || user?.name || '');
  const [mobile, setMobile] = useState(user?.mobile || user?.phone || '');
  const [email, setEmail] = useState(user?.email || '');
  const [assignedArea, setAssignedArea] = useState(user?.assignedArea || user?.village || user?.location || '');
  const [district, setDistrict] = useState(user?.district || '');

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleSave = async (e) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setErrorMsg('Full Name is required.');
      return;
    }

    try {
      setSaving(true);
      setErrorMsg('');

      const updatedPayload = {
        fullName: fullName.trim(),
        name: fullName.trim(),
        mobile: mobile.trim(),
        phone: mobile.trim(),
        email: email.trim(),
        assignedArea: assignedArea.trim(),
        village: assignedArea.trim(),
        location: assignedArea.trim(),
        district: district.trim(),
      };

      if (updateProfile) {
        await updateProfile(updatedPayload);
      }

      setSaving(false);
      if (onSuccessNotice) {
        onSuccessNotice('✓ Profile updated successfully!');
      }
      onClose();
    } catch (err) {
      setSaving(false);
      setErrorMsg(err?.message || 'Failed to update profile. Please try again.');
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(15, 23, 42, 0.55)',
        backdropFilter: 'blur(4px)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: '#FFFFFF',
          borderRadius: '20px',
          width: '100%',
          maxWidth: '520px',
          padding: '28px',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
          border: '1px solid #DDE7E3',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex-between" style={{ marginBottom: '20px', paddingBottom: '14px', borderBottom: '1px solid #F1F7F4' }}>
          <div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
              ✏️ Edit Profile
            </h3>
            <span style={{ fontSize: '0.84rem', color: '#64748B' }}>
              Update your account details and assigned field sector
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: '#F1F5F9',
              border: 'none',
              borderRadius: '50%',
              width: '32px',
              height: '32px',
              cursor: 'pointer',
              fontWeight: '700',
              color: '#64748B',
            }}
          >
            ✕
          </button>
        </div>

        {errorMsg && (
          <div
            style={{
              background: '#FEF2F2',
              border: '1px solid #FECDD3',
              color: '#991B1B',
              padding: '10px 14px',
              borderRadius: '10px',
              fontSize: '0.85rem',
              fontWeight: '600',
              marginBottom: '16px',
            }}
          >
            ⚠️ {errorMsg}
          </div>
        )}

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: '700', color: '#0F172A', marginBottom: '6px' }}>
              Full Name *
            </label>
            <input
              type="text"
              className="hsearch-field-input"
              style={{ width: '100%', height: '42px', padding: '0 14px', borderRadius: '10px', border: '1px solid #CBD5E1' }}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Tejas Chandre"
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: '700', color: '#0F172A', marginBottom: '6px' }}>
                Mobile Number
              </label>
              <input
                type="tel"
                className="hsearch-field-input"
                style={{ width: '100%', height: '42px', padding: '0 14px', borderRadius: '10px', border: '1px solid #CBD5E1' }}
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="+91 98765 43210"
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: '700', color: '#0F172A', marginBottom: '6px' }}>
                Email Address
              </label>
              <input
                type="email"
                className="hsearch-field-input"
                style={{ width: '100%', height: '42px', padding: '0 14px', borderRadius: '10px', border: '1px solid #CBD5E1' }}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@jeevraksha.gov.in"
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: '700', color: '#0F172A', marginBottom: '6px' }}>
                Field Sector / Area / Location
              </label>
              <input
                type="text"
                className="hsearch-field-input"
                style={{ width: '100%', height: '42px', padding: '0 14px', borderRadius: '10px', border: '1px solid #CBD5E1' }}
                value={assignedArea}
                onChange={(e) => setAssignedArea(e.target.value)}
                placeholder="e.g. Field Sector 4"
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: '700', color: '#0F172A', marginBottom: '6px' }}>
                District
              </label>
              <input
                type="text"
                className="hsearch-field-input"
                style={{ width: '100%', height: '42px', padding: '0 14px', borderRadius: '10px', border: '1px solid #CBD5E1' }}
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="e.g. Pune"
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '10px' }}>
            <button
              type="button"
              className="btn-secondary-white-auto"
              style={{ height: '42px', padding: '0 20px' }}
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary-green-auto"
              style={{ height: '42px', padding: '0 24px' }}
              disabled={saving}
            >
              {saving ? '⏳ Saving Changes...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditProfileModal;
