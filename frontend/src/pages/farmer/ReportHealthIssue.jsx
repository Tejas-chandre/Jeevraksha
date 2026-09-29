import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import FarmerSidebar from '../../components/farmer/FarmerSidebar';
import ReportProgress from '../../components/farmer/health-report/ReportProgress';
import AffectedLivestockStep from '../../components/farmer/health-report/AffectedLivestockStep';
import SymptomSelector from '../../components/farmer/health-report/SymptomSelector';
import SymptomDetailsStep from '../../components/farmer/health-report/SymptomDetailsStep';
import IoTReportCaptureCard from '../../components/farmer/health-report/IoTReportCaptureCard';
import EvidenceUploader from '../../components/farmer/health-report/EvidenceUploader';
import LocationStep from '../../components/farmer/health-report/LocationStep';
import ReviewReport from '../../components/farmer/health-report/ReviewReport';
import SubmitConfirmation from '../../components/farmer/health-report/SubmitConfirmation';
import ReportSuccess from '../../components/farmer/health-report/ReportSuccess';
import { INITIAL_REPORT_STATE } from '../../data/healthReportData';
import { useAuth } from '../../context/AuthContext';
import { farmerDataService } from '../../services/farmerDataService';

const ReportHealthIssue = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  // Report state
  const [currentStep, setCurrentStep] = useState(1);
  const [reportState, setReportState] = useState(INITIAL_REPORT_STATE);

  useEffect(() => {
    if (!user?.id) return;

    let cancelled = false;

    const loadDraftAndFarm = async () => {
      try {
        const savedDraft = farmerDataService.getHealthReportDraft(user.id);

        if (!cancelled && savedDraft) {
          setReportState(savedDraft);
        }

        // Always refresh farmer data here so the report form gets the
        // latest registered farm details from MongoDB, even after a
        // previous page/cache was opened before the farm was updated.
        const data = await farmerDataService.hydrate(user.id);
        if (cancelled) return;

        const farm =
          Array.isArray(data?.farm) && data.farm.length
            ? data.farm[0]
            : farmerDataService.getFarm(user.id);

        if (!farm) return;

        setReportState((current) => ({
          ...current,
          location: {
            ...current.location,
            farmName: current.location?.farmName || farm.farmName || '',
            village: current.location?.village || farm.village || '',
            district: current.location?.district || farm.district || '',
            state: current.location?.state || farm.state || '',
          },
        }));
      } catch (error) {
        // Farm auto-fill is helpful but must never prevent the report page
        // from opening. Validation will handle missing required fields.
        console.error('[Farmer Health Report] Failed to load farm details:', error);
      }
    };

    loadDraftAndFarm();

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [submittedCaseId, setSubmittedCaseId] = useState('');
  const [submittedSyncState, setSubmittedSyncState] = useState('SYNCED');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [draftMessage, setDraftMessage] = useState('');
  const [validationError, setValidationError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Auto save draft indicator
  const handleSaveDraft = () => {
    if (user?.id) farmerDataService.saveHealthReportDraft(user.id, reportState);
    setDraftMessage('Draft saved successfully!');
    setTimeout(() => setDraftMessage(''), 3000);
  };

  const isStep1Valid = Boolean(
    reportState.groupCategory &&
    Array.isArray(reportState.selectedAnimalIds) &&
    reportState.selectedAnimalIds.length > 0
  );

  // Validation per step
  const validateStep = (step) => {
    setValidationError('');
    if (step === 1) {
      if (!isStep1Valid) {
        setValidationError(
          'Please select a species category and choose an affected animal from your registered livestock.'
        );
        return false;
      }
    } else if (step === 2) {
      if (reportState.symptoms.length === 0) {
        setValidationError('Please select at least one symptom.');
        return false;
      }
    } else if (step === 3) {
      if (!reportState.symptomStartDate) {
        setValidationError('Please select the symptom start date.');
        return false;
      }
    } else if (step === 4) {
      if (
        !reportState.location.farmName ||
        !reportState.location.village ||
        !reportState.location.district ||
        !reportState.location.state
      ) {
        setValidationError('Please fill in all location details.');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      if (currentStep < 5) {
        setCurrentStep((prev) => prev + 1);
      } else if (currentStep === 5) {
        setIsSubmitModalOpen(true);
      }
    }
  };

  const handleBack = () => {
    setValidationError('');
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  const handleFinalSubmit = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setValidationError('');
    const finalReport = {
      ...reportState,
      status: 'Submitted',
      createdAt: new Date().toISOString().split('T')[0],
    };

    try {
      let savedCaseId = '';
      let syncState = 'SYNCED';
      if (user?.id) {
        const result = await farmerDataService.submitHealthReport(user.id, finalReport);
        savedCaseId = result?.report?.caseId || '';
        syncState = result?.queued ? 'PENDING' : 'SYNCED';
        farmerDataService.clearHealthReportDraft(user.id);
      }
      setSubmittedCaseId(savedCaseId);
      setSubmittedSyncState(syncState);
    } catch (error) {
      setValidationError(error?.message || 'Could not submit the health report. Please try again.');
      setIsSubmitModalOpen(false);
      return;
    } finally {
      setIsSubmitting(false);
    }

    setIsSubmitModalOpen(false);
    setIsSubmitted(true);
  };

  const handleReportAnother = () => {
    setReportState(INITIAL_REPORT_STATE);
    setIsSubmitted(false);
    setCurrentStep(1);
  };

  return (
    <div className="farmer-dashboard-layout">
      {/* Sidebar with active menu item: Report Health Issue */}
      <FarmerSidebar />

      <main className="farmer-main-content">
        <header className="farmer-top-header flex-between">
          <div>
            <h1 className="farmer-header-title">Report Health Issue</h1>
            <p className="farmer-header-desc">
              Report a health problem affecting your livestock. Provide the symptoms and available evidence so the veterinary team can assess the case.
            </p>
          </div>
          {!isSubmitted && (
            <div className="draft-actions-header">
              {draftMessage && <span className="draft-toast">{draftMessage}</span>}
              <button className="btn-save-draft" onClick={handleSaveDraft}>
                💾 Save Draft
              </button>
            </div>
          )}
        </header>

        {isSubmitted ? (
          <ReportSuccess
            caseId={submittedCaseId}
            syncState={submittedSyncState}
            onReportAnother={handleReportAnother}
          />
        ) : (
          <>
            {/* Step Progress Indicator */}
            <ReportProgress
              currentStep={currentStep}
              onStepClick={(step) => setCurrentStep(step)}
            />

            {/* Validation Error Alert */}
            {validationError && (
              <div className="alert-card alert-danger">
                <span className="alert-card-icon">⚠️</span>
                <p className="alert-card-msg">{validationError}</p>
              </div>
            )}

            {/* Active Step Content */}
            {currentStep === 1 && (
              <AffectedLivestockStep
                affectedType={reportState.affectedType}
                setAffectedType={(type) => setReportState((current) => ({ ...current, affectedType: type }))}
                selectedAnimalIds={reportState.selectedAnimalIds}
                setSelectedAnimalIds={(ids) => setReportState((current) => ({ ...current, selectedAnimalIds: ids }))}
                groupCategory={reportState.groupCategory}
                setGroupCategory={(cat) => {
                  console.log('[JeevRaksha] reportState.groupCategory:', cat);
                  setReportState((current) => ({ ...current, groupCategory: cat }));
                }}
              />
            )}

            {currentStep === 2 && (
              <>
                <SymptomSelector
                  species={reportState.groupCategory}
                  symptoms={reportState.symptoms}
                  setSymptoms={(syms) => setReportState({ ...reportState, symptoms: syms })}
                  otherSymptomText={reportState.otherSymptomText}
                  setOtherSymptomText={(txt) => setReportState({ ...reportState, otherSymptomText: txt })}
                />
                <IoTReportCaptureCard
                  selectedAnimalIds={reportState.selectedAnimalIds}
                  species={reportState.groupCategory}
                  iotMonitoring={reportState.iotMonitoring}
                  setIotMonitoring={(value) => setReportState((current) => ({ ...current, iotMonitoring: typeof value === 'function' ? value(current.iotMonitoring) : value }))}
                />
              </>
            )}

            {currentStep === 3 && (
              <SymptomDetailsStep
                symptomStartDate={reportState.symptomStartDate}
                setSymptomStartDate={(d) => setReportState({ ...reportState, symptomStartDate: d })}
                symptomNoticedTime={reportState.symptomNoticedTime}
                setSymptomNoticedTime={(t) => setReportState({ ...reportState, symptomNoticedTime: t })}
                severity={reportState.severity}
                setSeverity={(s) => setReportState({ ...reportState, severity: s })}
                additionalInfo={reportState.additionalInfo}
                setAdditionalInfo={(info) => setReportState({ ...reportState, additionalInfo: info })}
              />
            )}

            {currentStep === 4 && (
              <>
                <EvidenceUploader
                  evidenceFiles={reportState.evidenceFiles}
                  setEvidenceFiles={(files) => setReportState({ ...reportState, evidenceFiles: files })}
                />
                <LocationStep
                  location={reportState.location}
                  setLocation={(loc) => setReportState({ ...reportState, location: loc })}
                />
              </>
            )}

            {currentStep === 5 && (
              <ReviewReport
                reportData={reportState}
                onJumpToStep={(step) => setCurrentStep(step)}
              />
            )}

            {/* Step Navigation Controls */}
            <div className="step-navigation-bar">
              <button
                type="button"
                className="btn-cancel"
                onClick={() => navigate('/farmer/dashboard')}
              >
                Cancel Report
              </button>

              <div className="nav-buttons-right">
                {currentStep > 1 && (
                  <button type="button" className="btn-step-back" onClick={handleBack}>
                    ← Back
                  </button>
                )}

                <button
                  type="button"
                  className="auth-submit-btn"
                  style={{
                    width: 'auto',
                    opacity: currentStep === 1 && !isStep1Valid ? 0.6 : 1,
                    cursor: currentStep === 1 && !isStep1Valid ? 'not-allowed' : 'pointer',
                  }}
                  disabled={currentStep === 1 && !isStep1Valid}
                  onClick={handleNext}
                >
                  {currentStep === 5 ? 'Review & Submit Report →' : 'Next Step →'}
                </button>
              </div>
            </div>
          </>
        )}
      </main>

      {/* Confirmation Modal before submission */}
      <SubmitConfirmation
        isOpen={isSubmitModalOpen}
        onClose={() => setIsSubmitModalOpen(false)}
        onConfirm={handleFinalSubmit}
        isSubmitting={isSubmitting}
      />
    </div>
  );
};

export default ReportHealthIssue;
