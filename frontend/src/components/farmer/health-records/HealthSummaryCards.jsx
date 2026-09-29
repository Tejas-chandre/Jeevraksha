import React from 'react';
import { ClipboardList, Syringe, Pill, FlaskConical, Stethoscope } from 'lucide-react';

const HealthSummaryCards = ({ records = [], onSelectTypeFilter }) => {
  const total = records.length;
  const vax = records.filter((r) => r.recordType === 'Vaccination').length;
  const treat = records.filter((r) => r.recordType === 'Treatment').length;
  const lab = records.filter((r) => r.recordType === 'Laboratory Report').length;
  const vet = records.filter((r) => r.recordType === 'Veterinary Visit').length;

  return (
    <div className="dash-section-wrapper" style={{ marginBottom: '24px' }}>
      <div className="section-title-block" style={{ marginBottom: '12px' }}>
        <h3 className="dash-section-title">HEALTH SUMMARY</h3>
        <p className="dash-section-subtitle">Real-time breakdown of all medical and clinical events.</p>
      </div>

      <div className="health-summary-5cards-grid">
        {/* CARD 1: TOTAL RECORDS */}
        <div
          className="hsummary-card"
          onClick={() => onSelectTypeFilter && onSelectTypeFilter('All')}
        >
          <div className="hsummary-icon-box hicon-navy"><ClipboardList size={19} /></div>
          <div className="hsummary-number">{total}</div>
          <div className="hsummary-title">Total Records</div>
          <div className="hsummary-desc">All health events</div>
        </div>

        {/* CARD 2: VACCINATIONS */}
        <div
          className="hsummary-card"
          onClick={() => onSelectTypeFilter && onSelectTypeFilter('Vaccination')}
        >
          <div className="hsummary-icon-box hicon-green"><Syringe size={19} /></div>
          <div className="hsummary-number green-text">{vax}</div>
          <div className="hsummary-title">Vaccinations</div>
          <div className="hsummary-desc">Vaccination records</div>
        </div>

        {/* CARD 3: TREATMENTS */}
        <div
          className="hsummary-card"
          onClick={() => onSelectTypeFilter && onSelectTypeFilter('Treatment')}
        >
          <div className="hsummary-card-body">
            <div className="hsummary-icon-box hicon-amber"><Pill size={19} /></div>
            <div className="hsummary-number amber-text">{treat}</div>
            <div className="hsummary-title">Treatments</div>
            <div className="hsummary-desc">Treatment records</div>
          </div>
        </div>

        {/* CARD 4: LAB REPORTS */}
        <div
          className="hsummary-card"
          onClick={() => onSelectTypeFilter && onSelectTypeFilter('Laboratory Report')}
        >
          <div className="hsummary-icon-box hicon-indigo"><FlaskConical size={19} /></div>
          <div className="hsummary-number indigo-text">{lab}</div>
          <div className="hsummary-title">Lab Reports</div>
          <div className="hsummary-desc">Laboratory reports</div>
        </div>

        {/* CARD 5: VET VISITS */}
        <div
          className="hsummary-card"
          onClick={() => onSelectTypeFilter && onSelectTypeFilter('Veterinary Visit')}
        >
          <div className="hsummary-icon-box hicon-purple"><Stethoscope size={19} /></div>
          <div className="hsummary-number purple-text">{vet}</div>
          <div className="hsummary-title">Vet Visits</div>
          <div className="hsummary-desc">Veterinary visits</div>
        </div>
      </div>
    </div>
  );
};

export default HealthSummaryCards;
