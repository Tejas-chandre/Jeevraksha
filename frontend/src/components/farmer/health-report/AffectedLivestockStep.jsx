import React from 'react';
import LivestockSelector from './LivestockSelector';

const AffectedLivestockStep = ({
  selectedAnimalIds,
  setSelectedAnimalIds,
  groupCategory,
  setGroupCategory,
}) => {
  return (
    <div className="report-step-card farmer-report-friendly-card">
      <div className="farmer-report-title-row" style={{ marginBottom: '20px' }}>
        <div>
          <span className="farmer-eyebrow">STEP 1</span>
          <h2 className="step-heading">First, select the species group</h2>
          <p className="step-subheading">
            Choose the species group experiencing the health issue.
          </p>
        </div>
        <span className="farmer-tap-hint">👆 Tap to select</span>
      </div>

      <LivestockSelector
        affectedType="group"
        selectedAnimalIds={selectedAnimalIds}
        setSelectedAnimalIds={setSelectedAnimalIds}
        groupCategory={groupCategory}
        setGroupCategory={setGroupCategory}
      />
    </div>
  );
};

export default AffectedLivestockStep;
