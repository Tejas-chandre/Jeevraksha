import React, { useEffect, useState } from 'react';
import { Bell, Globe2, LockKeyhole, Save, UserRound } from 'lucide-react';
import SystemLayout from './SystemLayout';
import { PageCard } from './SystemUI';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import systemDataService from '../../services/systemDataService';

export default function SystemSettings() {
  const { user } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const [notifications, setNotifications] = useState(true);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    systemDataService.settings()
      .then((x) => {
        const s = x.item || {};
        setNotifications(s.notifications !== false);

        const savedLanguage = typeof s.language === 'string' ? s.language.toLowerCase() : '';
        if (savedLanguage === 'english') setLanguage('en');
        else if (savedLanguage === 'hindi') setLanguage('hi');
        else if (savedLanguage === 'marathi') setLanguage('mr');

        setMaintenanceMode(!!s.maintenanceMode);
      })
      .catch(() => {});
  }, [setLanguage]);

  const save = async () => {
    setSaving(true);
    try {
      await systemDataService.saveSettings({ notifications, language, maintenanceMode });
      setMessage(t('settings.saved', 'Settings saved to MongoDB.'));
      setTimeout(() => setMessage(''), 2200);
    } finally {
      setSaving(false);
    }
  };

  return (
    <SystemLayout title={t('settings.title', 'System Settings')} subtitle={t('settings.subtitle', 'Manage platform-level preferences and administrator account settings.')}>
      {message && <div className="sys-info-strip">✓ {message}</div>}

      <PageCard title={t('settings.accountTitle', 'Administrator account')} description={t('settings.accountDescription', 'Identity is read from the authenticated session.')}>
        <div className="sys-account-grid">
          <div className="sys-readonly-field">
            <label>{t('settings.displayName', 'Display name')}</label>
            <div>{user?.fullName || user?.name || t('settings.authenticatedAdmin', 'Authenticated administrator')}</div>
          </div>
          <div className="sys-readonly-field">
            <label>{t('settings.email', 'Email')}</label>
            <div>{user?.email || '—'}</div>
          </div>
        </div>
      </PageCard>

      <PageCard title={t('settings.preferencesTitle', 'Platform preferences')} description={t('settings.preferencesDescription', 'These controls are persisted by the System Authority API.')}>
        <div className="sys-settings-list">
          <label className="sys-setting-row">
            <span className="sys-setting-icon"><Bell size={17} /></span>
            <span>
              <strong>{t('settings.notifications', 'Administrative notifications')}</strong>
              <small>{t('settings.notificationsHint', 'Receive important system-level notifications.')}</small>
            </span>
            <input type="checkbox" checked={notifications} onChange={(e) => setNotifications(e.target.checked)} />
          </label>

          <label className="sys-setting-row">
            <span className="sys-setting-icon"><Globe2 size={17} /></span>
            <span>
              <strong>{t('settings.defaultLanguage', 'Default language')}</strong>
              <small>{t('settings.defaultLanguageHint', 'Language preference for the administrator interface.')}</small>
            </span>
            <select value={language} onChange={(e) => setLanguage(e.target.value)}>
              <option value="en">English</option>
              <option value="hi">हिन्दी</option>
              <option value="mr">मराठी</option>
            </select>
          </label>

          <label className="sys-setting-row">
            <span className="sys-setting-icon"><LockKeyhole size={17} /></span>
            <span>
              <strong>{t('settings.maintenanceMode', 'Maintenance mode')}</strong>
              <small>{t('settings.maintenanceModeHint', 'Temporarily disable the public platform while preserving the remaining workspaces.')}</small>
            </span>
            <input type="checkbox" checked={maintenanceMode} onChange={(e) => setMaintenanceMode(e.target.checked)} />
          </label>
        </div>
      </PageCard>

      <PageCard title={t('settings.savePreferences', 'Save preferences')} description={t('settings.savePreferencesDescription', 'Changes are written to the backend and audit trail.')}>
        <button className="sys-primary-btn" type="button" onClick={save} disabled={saving}>
          <Save size={16} />
          {saving ? t('settings.saving', ' Saving…') : t('settings.saveChanges', ' Save changes')}
        </button>
        <div className="sys-save-note">
          <UserRound size={16} /> {t('settings.saveNote', 'Preferences are stored against the authenticated System Authority account.')}
        </div>
      </PageCard>
    </SystemLayout>
  );
}