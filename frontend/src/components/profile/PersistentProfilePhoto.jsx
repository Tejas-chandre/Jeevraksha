import React, { useEffect, useRef, useState } from 'react';
import { authService } from '../../services/authService';

const initials = (name = '') => String(name).trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || 'JR';

export default function PersistentProfilePhoto({ name = '', editable = true, size = 112, onChanged }) {
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  const load = async () => {
    try {
      const blob = await authService.getProfilePhoto();
      const next = URL.createObjectURL(blob);
      setUrl((old) => { if (old) URL.revokeObjectURL(old); return next; });
    } catch (e) {
      if (e?.status !== 404) setError(e.message || 'Could not load profile photo.');
      setUrl((old) => { if (old) URL.revokeObjectURL(old); return ''; });
    }
  };

  useEffect(() => {
    load();
    return () => setUrl((old) => { if (old) URL.revokeObjectURL(old); return ''; });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const choose = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { setError('Use a JPEG, PNG or WEBP image.'); return; }
    if (file.size > 2 * 1024 * 1024) { setError('Profile photo must be 2 MB or smaller.'); return; }
    try {
      setBusy(true); setError('');
      await authService.uploadProfilePhoto(file);
      await load();
      onChanged?.();
    } catch (e) { setError(e.message || 'Profile photo upload failed.'); }
    finally { setBusy(false); }
  };

  const remove = async () => {
    try {
      setBusy(true); setError('');
      await authService.removeProfilePhoto();
      setUrl((old) => { if (old) URL.revokeObjectURL(old); return ''; });
      onChanged?.();
    } catch (e) { setError(e.message || 'Could not remove profile photo.'); }
    finally { setBusy(false); }
  };

  return <div style={{ display: 'grid', gap: 10, justifyItems: 'center' }}>
    <div style={{ width: size, height: size, borderRadius: '50%', overflow: 'hidden', display: 'grid', placeItems: 'center', background: '#e7f5eb', border: '4px solid #fff', boxShadow: '0 8px 24px rgba(15, 23, 42, .12)', fontWeight: 800, fontSize: Math.max(20, size * .25), color: '#176b3a' }}>
      {url ? <img src={url} alt={`${name || 'User'} profile`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : initials(name)}
    </div>
    {editable && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={choose} />
      <button type="button" disabled={busy} onClick={() => inputRef.current?.click()}>{busy ? 'Saving…' : url ? 'Change photo' : 'Upload photo'}</button>
      {url && <button type="button" disabled={busy} onClick={remove}>Remove</button>}
    </div>}
    {error && <small role="alert" style={{ color: '#b42318', maxWidth: 300, textAlign: 'center' }}>{error}</small>}
  </div>;
}
