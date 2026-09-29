import React, { useState, useEffect } from 'react';
import FarmerSidebar from '../../components/farmer/FarmerSidebar';
import MortalityStepProgress from '../../components/farmer/mortality-report/MortalityStepProgress';
import Step1AffectedLivestock from '../../components/farmer/mortality-report/Step1AffectedLivestock';
import Step2DeathDetails from '../../components/farmer/mortality-report/Step2DeathDetails';
import Step3SymptomsAndCause from '../../components/farmer/mortality-report/Step3SymptomsAndCause';
import Step4Evidence from '../../components/farmer/mortality-report/Step4Evidence';
import Step5Review from '../../components/farmer/mortality-report/Step5Review';
import MortalitySuccessScreen from '../../components/farmer/mortality-report/MortalitySuccessScreen';
import { getInitialMortalityForm } from '../../data/mortalityData';
import { useAuth } from '../../context/AuthContext';
import { farmerDataService } from '../../services/farmerDataService';
import './MortalityReport.css';

const MortalityReport = () => {
  const { user } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState(getInitialMortalityForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState(null);
  const [submittedReportId, setSubmittedReportId] = useState(null);
  const [submittedSyncState, setSubmittedSyncState] = useState('SYNCED');

  useEffect(() => {
    if (user?.id) {
      const storedFarm = farmerDataService.getFarm(user.id);
      const farmName = storedFarm?.farmName || user?.profile?.farmName || user?.farmName || '';
      const village = storedFarm?.village || user?.profile?.village || user?.profile?.villageArea || user?.village || '';
      const district = storedFarm?.district || user?.profile?.district || user?.district || '';
      const state = storedFarm?.state || user?.profile?.state || user?.state || '';
      const address = storedFarm?.address || user?.profile?.address || '';
      const pinCode = storedFarm?.pinCode || storedFarm?.pincode || user?.profile?.pincode || user?.profile?.pinCode || '';

      setFormData((prev) => ({
        ...prev,
        farmName: prev.farmName || farmName,
        village: prev.village || village,
        district: prev.district || district,
        state: prev.state || state,
        address: prev.address || address,
        pinCode: prev.pinCode || pinCode,
      }));
    }
  }, [user]);

  const updateFormData = (fields) => {
    setFormData((prev) => ({ ...prev, ...fields }));
  };

  const handleNext = () => {
    if (currentStep < 5) {
      setCurrentStep((prev) => prev + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleJumpToStep = (stepNum) => {
    setCurrentStep(stepNum);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitReport = async () => {
    setIsSubmitting(true);
    setSubmissionError(null);

    const activeUserId = user?.id || user?.email || 'farmer-session';

    const newReportRecord = {
      submittedAt: new Date().toISOString(),
      ...formData,
      selectedAnimalId: formData.selectedAnimalId || formData.selectedAnimalTag || '',
      selectedAnimalTag: formData.selectedAnimalTag || formData.selectedAnimalId || '',
    };

    try {
      const result = await farmerDataService.submitMortalityReport(activeUserId, newReportRecord);
      setSubmittedReportId(result?.report?.caseId || result?.report?.reportId || '');
      setSubmittedSyncState(result?.queued ? 'PENDING' : 'SYNCED');
      setCurrentStep(6);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      console.error('Mortality report submission failed:', error);
      setSubmissionError(
        error?.message || 'We could not submit the mortality report right now. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReportAnother = () => {
    setFormData(getInitialMortalityForm());
    setSubmittedReportId(null);
    setSubmissionError(null);
    setCurrentStep(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="farmer-dashboard-layout mortality-page-layout">
      {/* 1. Left Sidebar Navigation */}
      <FarmerSidebar />

      {/* 2. Main Content Area */}
      <main className="farmer-main-content">
        <div className="mortality-content-area">
          {/* PAGE HEADER CARD */}
          <div className="mortality-header-card">
            <div className="mortality-header-left">
              <h1 className="mortality-header-title">
                <span>🚨</span> Mortality Report
              </h1>
              <p className="mortality-header-sub">"Report livestock deaths quickly and accurately."</p>
              <p className="mortality-header-desc">
                Help JeevRaksha identify unusual mortality patterns and possible disease outbreaks across your region.
              </p>
            </div>
            <div className="mortality-surveillance-badge">
              <span className="badge-icon">🛡️</span>
              <div className="badge-text-col">
                <strong className="badge-title">Disease Surveillance</strong>
                <span className="badge-sub">Active Portal</span>
              </div>
            </div>
          </div>

          {/* 6-STEP PROGRESS INDICATOR */}
          {currentStep <= 5 && (
            <MortalityStepProgress
              currentStep={currentStep}
              onStepClick={handleJumpToStep}
            />
          )}

          {/* STEP CONTENT */}
          <div>
            {currentStep === 1 && (
              <Step1AffectedLivestock
                formData={formData}
                updateFormData={updateFormData}
                onNext={handleNext}
              />
            )}

            {currentStep === 2 && (
              <Step2DeathDetails
                formData={formData}
                updateFormData={updateFormData}
              />
            )}

            {currentStep === 3 && (
              <Step3SymptomsAndCause
                formData={formData}
                updateFormData={updateFormData}
                onNext={handleNext}
                onBack={handleBack}
              />
            )}

            {currentStep === 4 && (
              <Step4Evidence
                formData={formData}
                updateFormData={updateFormData}
                onNext={handleNext}
                onBack={handleBack}
              />
            )}

            {currentStep === 5 && (
              <Step5Review
                formData={formData}
                updateFormData={updateFormData}
                onEditStep={handleJumpToStep}
                onSubmit={handleSubmitReport}
                isSubmitting={isSubmitting}
                submissionError={submissionError}
                onBack={handleBack}
              />
            )}

            {currentStep === 6 && (
              <MortalitySuccessScreen
                reportId={submittedReportId}
                syncState={submittedSyncState}
                formData={formData}
                onReportAnother={handleReportAnother}
              />
            )}

            {/* STEP NAVIGATION BUTTONS (FOR STEP 2) */}
            {currentStep === 2 && (
              <div className="mortality-card-action-bar" style={{ background: '#FFFFFF', padding: '16px 24px', borderRadius: '16px', border: '1px solid #DDE7E3', marginTop: '16px' }}>
                <button
                  type="button"
                  className="btn-cancel-report"
                  onClick={handleBack}
                >
                  ← Back
                </button>

                <button
                  type="button"
                  className="btn-continue-report"
                  onClick={handleNext}
                >
                  Continue →
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default MortalityReport;
