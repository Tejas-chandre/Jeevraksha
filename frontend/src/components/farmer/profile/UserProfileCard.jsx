import React from 'react';
import { CheckCircle2, Pencil } from 'lucide-react';
import PersistentProfilePhoto from '../../profile/PersistentProfilePhoto';

const UserProfileCard = ({ profile = {}, onOpenEditProfile }) => {
  return (
    <div className="health-card-container" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="flex-between" style={{ marginBottom: '16px' }}>
        <h3 className="dash-section-title" style={{ fontSize: '18px', fontWeight: 700 }}>My Profile</h3>
        <span className="rtype-badge rtype-green" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
          <CheckCircle2 size={14} /> Verified Owner
        </span>
      </div>

      <div className="flex-align" style={{ gap: '1.25rem', marginBottom: '1.25rem' }}>
        <div className="avatar-wrapper-relative" style={{ position: 'relative' }}>
          <PersistentProfilePhoto name={profile.fullName} size={78} editable />
        </div>

        <div>
          <h4 style={{ fontSize: '20px', fontWeight: 800, color: '#102A43', marginBottom: '2px' }}>
            {profile.fullName || 'Farmer Profile'}
          </h4>
          <span className="farm-id-badge" style={{ fontSize: '12px' }}>
            User ID: {profile.userId || 'N/A'}
          </span>
        </div>
      </div>

      <div className="profile-info-fields-stack flex-col" style={{ gap: '10px', marginBottom: '1.25rem', flex: 1 }}>
        <div className="detail-field-row flex-between">
          <span style={{ fontSize: '13px', color: '#64748b' }}>Full Name</span>
          <strong style={{ fontSize: '14px', color: '#102A43' }}>{profile.fullName || 'Not added'}</strong>
        </div>
        <div className="detail-field-row flex-between">
          <span style={{ fontSize: '13px', color: '#64748b' }}>Mobile Number</span>
          <strong style={{ fontSize: '14px', color: '#102A43' }}>{profile.mobile || 'Not added'}</strong>
        </div>
        <div className="detail-field-row flex-between">
          <span style={{ fontSize: '13px', color: '#64748b' }}>Email Address</span>
          <strong style={{ fontSize: '14px', color: '#102A43' }}>{profile.email || 'Not added'}</strong>
        </div>
      </div>

      <button type="button" className="btn-primary-green-auto" style={{ width: '100%', minHeight: '42px' }} onClick={onOpenEditProfile}>
        <Pencil size={15} style={{ verticalAlign: 'middle', marginRight: 7 }} />
        Edit Profile
      </button>
    </div>
  );
};

export default UserProfileCard;
