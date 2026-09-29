import React from 'react';

const weatherCards = [
  {
    icon: '🌧️',
    title: 'Heavy Rainfall',
    desc: 'Increased risk of foot infections, mud scald, and poor shelter humidity conditions.',
    bgColor: '#eff6ff',
    borderColor: '#bfdbfe',
    tips: ['Keep sheds elevated & dry', 'Ensure clean bedding', 'Check hooves for rot'],
  },
  {
    icon: '☀️',
    title: 'Heat Stress',
    desc: 'High temperature & humidity may reduce feed intake and cause heat exhaustion.',
    bgColor: '#fff7ed',
    borderColor: '#fed7aa',
    tips: ['Provide cool clean drinking water', 'Ensure continuous shade', 'Avoid midday grazing'],
  },
  {
    icon: '❄️',
    title: 'Cold Conditions',
    desc: 'Night time temperature drops increase vulnerability to pneumonia and respiratory distress.',
    bgColor: '#f1f5f9',
    borderColor: '#cbd5e1',
    tips: ['Block cold drafts at night', 'Use warm dry bedding', 'Increase caloric feed'],
  },
];

const WeatherAdvisoriesGrid = ({ onToastNotice }) => {
  return (
    <div className="dash-section-wrapper" style={{ marginBottom: '28px' }}>
      <div className="section-title-block" style={{ marginBottom: '14px' }}>
        <h3 className="dash-section-title">Weather-Based Advisories</h3>
        <p className="dash-section-subtitle">Weather conditions that may increase livestock health risks.</p>
      </div>

      <div className="weather-advisories-3grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '18px' }}>
        {weatherCards.map((w, idx) => (
          <div key={idx} className="weather-advisory-card" style={{ background: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '16px', padding: '20px', display: 'flex', flexDirection: 'column' }}>
            <div className="flex-align" style={{ gap: '0.85rem', marginBottom: '10px' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: w.bgColor, border: `1px solid ${w.borderColor}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px' }}>
                {w.icon}
              </div>
              <h4 style={{ fontSize: '17px', fontWeight: 700, color: '#102A43' }}>{w.title}</h4>
            </div>

            <p style={{ fontSize: '13px', color: '#475569', marginBottom: '14px', lineHeight: 1.5, flex: 1 }}>
              {w.desc}
            </p>

            <button
              type="button"
              className="btn-secondary-white-auto"
              style={{ width: '100%', height: '38px', fontSize: '13px' }}
              onClick={() => onToastNotice && onToastNotice(`Safety Tips for ${w.title}: ${w.tips.join(' • ')}`)}
            >
              Safety Tips →
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default WeatherAdvisoriesGrid;
