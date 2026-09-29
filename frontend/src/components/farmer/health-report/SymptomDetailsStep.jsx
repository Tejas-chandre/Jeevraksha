import React from 'react';
import { CircleCheck, AlertTriangle, Siren } from 'lucide-react';

const SymptomDetailsStep = ({ symptomStartDate, setSymptomStartDate, symptomNoticedTime, setSymptomNoticedTime, severity, setSeverity, additionalInfo, setAdditionalInfo }) => {
  const severityOptions = [
    { id: 'mild', icon: CircleCheck, label: 'Mild', desc: 'Animal is mostly active.' },
    { id: 'moderate', icon: AlertTriangle, label: 'Needs attention', desc: 'Animal is clearly affected.' },
    { id: 'severe', icon: Siren, label: 'Serious / emergency', desc: 'Animal is very sick or struggling.' },
  ];
  const times = ['Today', 'Yesterday', '2–3 days ago', 'More than 3 days ago', 'Not sure'];
  return <div className="report-step-card farmer-report-friendly-card">
    <div className="farmer-report-title-row"><div><span className="farmer-eyebrow">STEP 3</span><h2 className="step-heading">How long and how serious?</h2><p className="step-subheading">Choose the closest answer.</p></div></div>
    <label className="farmer-option-label">When did you first notice it?</label>
    <div className="farmer-pill-grid">{times.map((time) => <button type="button" key={time} className={`farmer-pill ${symptomNoticedTime === time ? 'selected' : ''}`} onClick={() => setSymptomNoticedTime(time)}>{time}</button>)}</div>
    <input type="date" value={symptomStartDate} max={new Date().toISOString().split('T')[0]} onChange={(e) => setSymptomStartDate(e.target.value)} className="farmer-hidden-date" aria-label="Symptom start date" />
    <label className="farmer-option-label">How serious does it look?</label>
    <div className="farmer-severity-grid">{severityOptions.map((option) => <button type="button" key={option.id} className={`farmer-severity-card ${severity === option.id ? 'selected' : ''}`} onClick={() => setSeverity(option.id)}><span className="farmer-severity-icon"><option.icon size={22} strokeWidth={2.2} /></span><strong>{option.label}</strong><small>{option.desc}</small></button>)}</div>
    {severity === 'severe' && <div className="farmer-danger-banner">🚨 This may need urgent veterinary attention. Submit the report now and contact a veterinary worker if available.</div>}
    <div className="farmer-optional-note"><strong>Optional helper note:</strong><textarea rows="3" maxLength={500} value={additionalInfo} onChange={(e) => setAdditionalInfo(e.target.value)} placeholder="A helper can add a short note if needed." /></div>
  </div>;
};
export default SymptomDetailsStep;
