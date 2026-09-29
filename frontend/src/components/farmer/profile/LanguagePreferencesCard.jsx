import React from 'react';
import { useLanguage } from '../../../context/LanguageContext';

const LanguagePreferencesCard = ({ onToastNotice }) => {
  const { language, setLanguage, t } = useLanguage();

  const handleLangChange = (e) => {
    const newLang = e.target.value;
    setLanguage(newLang);
    const langNames = { en: 'English', hi: 'हिन्दी', mr: 'मराठी' };
    if (onToastNotice) {
      onToastNotice(`Language preference updated to ${langNames[newLang] || newLang}.`);
    }
  };

  return (
    <div className="health-card-container" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="flex-between" style={{ marginBottom: '12px' }}>
        <div>
          <h4 className="health-card-section-heading" style={{ fontSize: '18px' }}>{t('nav.language', 'Language')}</h4>
          <p className="health-card-section-sub">Select your preferred language.</p>
        </div>
        <span style={{ fontSize: '1.5rem' }}>🌐</span>
      </div>

      <div className="hfilter-item-group" style={{ marginBottom: '12px' }}>
        <label className="hfilter-label">{t('nav.language', 'Preferred Language')}</label>
        <select
          className="hfilter-select"
          value={language}
          onChange={handleLangChange}
        >
          <option value="en">English</option>
          <option value="hi">Hindi (हिंदी)</option>
          <option value="mr">Marathi (मराठी)</option>
        </select>
      </div>

      <p style={{ fontSize: '12px', color: '#64748b', fontStyle: 'italic', background: '#f8fafc', padding: '8px 12px', borderRadius: '8px', border: '1px solid #f1f5f9', marginTop: 'auto' }}>
        "Important for multilingual advisories and communication."
      </p>
    </div>
  );
};

export default LanguagePreferencesCard;
