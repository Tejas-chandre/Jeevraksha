import { getCachedCollection, setCachedCollection } from '../../services/roleDataStore';
import { saveLaboratoryProfileRemote } from '../../services/laboratoryDataService';

// MongoDB-backed compatibility helpers for older laboratory components.
// Browser storage is intentionally not used as a profile source of truth.
export const getLaboratoryProfile = (userId, fallback = {}) => {
  const remote = getCachedCollection(userId, 'profile')[0] || {};
  return { ...fallback, ...remote };
};

export const getLaboratoryNotificationSettings = (userId) => {
  const remote = getCachedCollection(userId, 'profile')[0] || {};
  return remote.notifications && typeof remote.notifications === 'object'
    ? remote.notifications
    : {};
};

export const saveLaboratoryProfile = async (userId, form, notifications) => {
  if (!userId) throw new Error('Authentication is required.');
  const payload = { ...form, notifications, updatedAt: new Date().toISOString() };
  setCachedCollection(userId, 'profile', [payload], { status: 'saving' });
  const saved = await saveLaboratoryProfileRemote(userId, payload);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('jeevraksha:laboratory-profile-sync', { detail: { userId } }));
  }
  return saved;
};
