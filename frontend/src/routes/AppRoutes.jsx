import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from '../components/ProtectedRoute';
import { ROLES } from '../services/authService';

// ============================================================
// AUTH PAGES
// ============================================================

import Login from '../pages/auth/Login';
import Signup from '../pages/auth/Signup';

// ============================================================
// LANDING PAGE
// ============================================================

import AppLanding from '../pages/landing/AppLanding';

// ============================================================
// FARMER PAGES
// ============================================================

import FarmerDashboard from '../pages/farmer/FarmerDashboard';
import MyLivestock from '../pages/farmer/MyLivestock';
import AnimalProfile from '../pages/farmer/AnimalProfile';
import MyFarmHerd from '../pages/farmer/MyFarmHerd';
import ReportHealthIssue from '../pages/farmer/ReportHealthIssue';
import MortalityReport from '../pages/farmer/MortalityReport';
import HealthRecords from '../pages/farmer/HealthRecords';
import FarmerAmu from '../pages/farmer/FarmerAmu';
import FarmerMrl from '../pages/farmer/FarmerMrl';
import FarmerAmuMrl from '../pages/farmer/FarmerAmuMrl';
import Vaccination from '../pages/farmer/Vaccination';
import VeterinaryAssistance from '../pages/farmer/VeterinaryAssistance';
import AlertsAdvisories from '../pages/farmer/AlertsAdvisories';
import FarmerProfile from '../pages/farmer/FarmerProfile';

// ============================================================
// PARAVETERINARY PAGES
// ============================================================

import ParaveterinaryDashboard from '../pages/paraveterinary/ParaveterinaryDashboard';
import AssignedCases from '../pages/paraveterinary/AssignedCases';
import FieldVisits from '../pages/paraveterinary/FieldVisits';
import HealthAssessment from '../pages/paraveterinary/HealthAssessment';
import SampleCollection from '../pages/paraveterinary/SampleCollection';
import VaccinationActivities from '../pages/paraveterinary/VaccinationActivities';
import MortalityReports from '../pages/paraveterinary/MortalityReports';
import Followups from '../pages/paraveterinary/Followups';
import AlertsAndRisk from '../pages/paraveterinary/AlertsAndRisk';
import ParavetProfile from '../pages/paraveterinary/ParavetProfile';
import AssignedFarms from '../pages/paraveterinary/AssignedFarms';
import AnimalRecords from '../pages/paraveterinary/AnimalRecords';
import TreatmentRecords from '../pages/paraveterinary/TreatmentRecords';
import ParavetVaccinationRecords from '../pages/paraveterinary/VaccinationRecords';

// ============================================================
// VETERINARIAN PAGES
// ============================================================

import VeterinarianDashboard from '../pages/veterinarian/VeterinarianDashboard';
import VetHealthCases from '../pages/veterinarian/VetHealthCases';
import VetAnimalHerdHealth from '../pages/veterinarian/VetAnimalHerdHealth';
import VetDiagnosisTreatment from '../pages/veterinarian/VetDiagnosisTreatment';
import VetAmuAssessment from '../pages/veterinarian/VetAmuAssessment';
import VetLaboratorySamples from '../pages/veterinarian/VetLaboratorySamples';
import VetVaccination from '../pages/veterinarian/VetVaccination';
import VetMortality from '../pages/veterinarian/VetMortality';
import VetDiseaseSurveillance from '../pages/veterinarian/VetDiseaseSurveillance';
import VetAlertsAndRisk from '../pages/veterinarian/VetAlertsAndRisk';
import VetFollowups from '../pages/veterinarian/VetFollowups';
import VetProfileSettings from '../pages/veterinarian/VetProfileSettings';
import AnimalHealth from '../pages/veterinarian/AnimalHealth';
import Diagnosis from '../pages/veterinarian/Diagnosis';
import Prescriptions from '../pages/veterinarian/Prescriptions';
import VetTreatmentHistory from '../pages/veterinarian/TreatmentHistory';

// ============================================================
// LABORATORY PAGES - NEW 7 PAGE STRUCTURE
// ============================================================

import LaboratoryDashboard from '../pages/laboratory/LaboratoryDashboard';
import SampleManagement from '../pages/laboratory/SampleManagement';
import SampleTesting from '../pages/laboratory/SampleTesting';
import TestResultsReports from '../pages/laboratory/TestResultsReports';
import SampleTracking from '../pages/laboratory/SampleTracking';
import AlertsNotifications from '../pages/laboratory/AlertsNotifications';
import LabProfileSettings from '../pages/laboratory/LabProfileSettings';

// ============================================================
// GOVERNMENT PAGES
// ============================================================

import GovernmentDashboard from '../pages/government/GovernmentDashboard';
import DistrictOverview from '../pages/government/DistrictOverview';
import DiseaseSurveillance from '../pages/government/DiseaseSurveillance';
import RiskMap from '../pages/government/RiskMap';
import VaccinationPrograms from '../pages/government/VaccinationPrograms';
import TreatmentStatistics from '../pages/government/TreatmentStatistics';
import LaboratoryIntelligence from '../pages/government/LaboratoryIntelligence';
import FieldOperations from '../pages/government/FieldOperations';
import MortalityLoss from '../pages/government/MortalityLoss';
import Advisories from '../pages/government/Advisories';
import GovReports from '../pages/government/Reports';
import DataSourcesQuality from '../pages/government/DataSourcesQuality';
import GovernmentProfile from '../pages/government/GovernmentProfile';

// ============================================================
// SYSTEM AUTHORITY PAGES
// ============================================================

import SystemAuthorityDashboard from '../pages/system/SystemAuthorityDashboard';
import UserManagement from '../pages/system/UserManagement';
import RoleManagement from '../pages/system/RoleManagement';
import SystemMonitoring from '../pages/system/SystemMonitoring';
import AuditLogs from '../pages/system/AuditLogs';
import SystemSettings from '../pages/system/SystemSettings';
import SystemProfile from '../pages/system/SystemProfile';
// ============================================================
// DEALER PAGES
// ============================================================

import DealerDashboard from '../pages/dealer/DealerDashboard';
import DealerPurchaseMilk from '../pages/dealer/DealerPurchaseMilk';
import DealerPurchaseEggs from '../pages/dealer/DealerPurchaseEggs';
import DealerFarmers from '../pages/dealer/DealerFarmers';
import DealerMilkEggSafety from '../pages/dealer/DealerMilkEggSafety';
import DealerMilkSafety from '../pages/dealer/DealerMilkSafety';
import DealerPurchaseHistory from '../pages/dealer/DealerPurchaseHistory';
import DealerQualityRecords from '../pages/dealer/DealerQualityRecords';
import DealerPayments from '../pages/dealer/DealerPayments';
import DealerReports from '../pages/dealer/DealerReports';
import DealerAlerts from '../pages/dealer/DealerAlerts';
import DealerProfileSettings from '../pages/dealer/DealerProfileSettings';

// ============================================================
// APP ROUTES
// ============================================================

const AppRoutes = () => {
  return (
    <Routes>

      {/* ======================================================
          PUBLIC ROUTES
      ====================================================== */}

      <Route path="/" element={<AppLanding />} />

      <Route path="/login" element={<Login />} />

      <Route path="/signup" element={<Signup />} />


      {/* ======================================================
          FARMER ROUTES
      ====================================================== */}

      <Route
        path="/farmer/dashboard"
        element={
          <ProtectedRoute allowedRoles={[ROLES.FARMER]}>
            <FarmerDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/farmer/livestock"
        element={
          <ProtectedRoute allowedRoles={[ROLES.FARMER]}>
            <MyLivestock />
          </ProtectedRoute>
        }
      />

      <Route
        path="/farmer/livestock/:id"
        element={
          <ProtectedRoute allowedRoles={[ROLES.FARMER]}>
            <AnimalProfile />
          </ProtectedRoute>
        }
      />

      <Route
        path="/farmer/farm-herd"
        element={
          <ProtectedRoute allowedRoles={[ROLES.FARMER]}>
            <MyFarmHerd />
          </ProtectedRoute>
        }
      />

      <Route
        path="/farmer/report-health-issue"
        element={
          <ProtectedRoute allowedRoles={[ROLES.FARMER]}>
            <ReportHealthIssue />
          </ProtectedRoute>
        }
      />

      <Route
        path="/farmer/mortality-report"
        element={
          <ProtectedRoute allowedRoles={[ROLES.FARMER]}>
            <MortalityReport />
          </ProtectedRoute>
        }
      />

      <Route
        path="/farmer/health-records"
        element={
          <ProtectedRoute allowedRoles={[ROLES.FARMER]}>
            <HealthRecords />
          </ProtectedRoute>
        }
      />

      <Route
        path="/farmer/amu"
        element={
          <ProtectedRoute allowedRoles={[ROLES.FARMER]}>
            <FarmerAmu />
          </ProtectedRoute>
        }
      />

      <Route
        path="/farmer/mrl"
        element={
          <ProtectedRoute allowedRoles={[ROLES.FARMER]}>
            <FarmerMrl />
          </ProtectedRoute>
        }
      />

      <Route
        path="/farmer/amu-mrl"
        element={<Navigate to="/farmer/amu" replace />}
      />

      <Route
        path="/farmer/vaccination"
        element={
          <ProtectedRoute allowedRoles={[ROLES.FARMER]}>
            <Vaccination />
          </ProtectedRoute>
        }
      />

      <Route
        path="/farmer/veterinary-assistance"
        element={
          <ProtectedRoute allowedRoles={[ROLES.FARMER]}>
            <VeterinaryAssistance />
          </ProtectedRoute>
        }
      />

      <Route
        path="/farmer/alerts"
        element={
          <ProtectedRoute allowedRoles={[ROLES.FARMER]}>
            <AlertsAdvisories />
          </ProtectedRoute>
        }
      />

      <Route
        path="/farmer/alerts-advisories"
        element={
          <ProtectedRoute allowedRoles={[ROLES.FARMER]}>
            <AlertsAdvisories />
          </ProtectedRoute>
        }
      />

      <Route
        path="/farmer/profile"
        element={
          <ProtectedRoute allowedRoles={[ROLES.FARMER]}>
            <FarmerProfile />
          </ProtectedRoute>
        }
      />


      {/* ======================================================
          PARAVETERINARY WORKER ROUTES
      ====================================================== */}

      <Route
        path="/paraveterinary/dashboard"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PARAVETERINARY]}>
            <ParaveterinaryDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/paraveterinary/cases"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PARAVETERINARY]}>
            <AssignedCases />
          </ProtectedRoute>
        }
      />


      <Route
        path="/paraveterinary/assigned-cases"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PARAVETERINARY]}>
            <AssignedCases />
          </ProtectedRoute>
        }
      />

      <Route
        path="/paraveterinary/visits"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PARAVETERINARY]}>
            <FieldVisits />
          </ProtectedRoute>
        }
      />

      <Route
        path="/paraveterinary/field-visits"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PARAVETERINARY]}>
            <FieldVisits />
          </ProtectedRoute>
        }
      />

      <Route
        path="/paraveterinary/farms"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PARAVETERINARY]}>
            <FieldVisits />
          </ProtectedRoute>
        }
      />

      <Route
        path="/paraveterinary/assessments"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PARAVETERINARY]}>
            <HealthAssessment />
          </ProtectedRoute>
        }
      />

      <Route
        path="/paraveterinary/health-assessment"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PARAVETERINARY]}>
            <HealthAssessment />
          </ProtectedRoute>
        }
      />

      <Route
        path="/paraveterinary/animals"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PARAVETERINARY]}>
            <HealthAssessment />
          </ProtectedRoute>
        }
      />

      <Route
        path="/paraveterinary/samples"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PARAVETERINARY]}>
            <SampleCollection />
          </ProtectedRoute>
        }
      />

      <Route
        path="/paraveterinary/sample-collection"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PARAVETERINARY]}>
            <SampleCollection />
          </ProtectedRoute>
        }
      />

      <Route
        path="/paraveterinary/vaccinations"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PARAVETERINARY]}>
            <VaccinationActivities />
          </ProtectedRoute>
        }
      />

      <Route
        path="/paraveterinary/vaccination-activities"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PARAVETERINARY]}>
            <VaccinationActivities />
          </ProtectedRoute>
        }
      />

      <Route
        path="/paraveterinary/treatments"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PARAVETERINARY]}>
            <VaccinationActivities />
          </ProtectedRoute>
        }
      />

      <Route
        path="/paraveterinary/mortality"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PARAVETERINARY]}>
            <MortalityReports />
          </ProtectedRoute>
        }
      />

      <Route
        path="/paraveterinary/mortality-reports"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PARAVETERINARY]}>
            <MortalityReports />
          </ProtectedRoute>
        }
      />

      <Route
        path="/paraveterinary/follow-ups"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PARAVETERINARY]}>
            <Followups />
          </ProtectedRoute>
        }
      />

      <Route
        path="/paraveterinary/alerts"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PARAVETERINARY]}>
            <AlertsAndRisk />
          </ProtectedRoute>
        }
      />

      <Route
        path="/paraveterinary/alerts-risk"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PARAVETERINARY]}>
            <AlertsAndRisk />
          </ProtectedRoute>
        }
      />

      <Route
        path="/paraveterinary/profile"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PARAVETERINARY]}>
            <ParavetProfile />
          </ProtectedRoute>
        }
      />

      <Route
        path="/paraveterinary/profile-settings"
        element={
          <ProtectedRoute allowedRoles={[ROLES.PARAVETERINARY]}>
            <ParavetProfile />
          </ProtectedRoute>
        }
      />


      {/* ======================================================
          VETERINARIAN ROUTES
      ====================================================== */}

      <Route
        path="/veterinarian/dashboard"
        element={
          <ProtectedRoute allowedRoles={[ROLES.VETERINARIAN]}>
            <VeterinarianDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/veterinarian/health-cases"
        element={
          <ProtectedRoute allowedRoles={[ROLES.VETERINARIAN]}>
            <VetHealthCases />
          </ProtectedRoute>
        }
      />

      <Route
        path="/veterinarian/cases"
        element={
          <ProtectedRoute allowedRoles={[ROLES.VETERINARIAN]}>
            <VetHealthCases />
          </ProtectedRoute>
        }
      />

      <Route
        path="/veterinarian/health"
        element={
          <ProtectedRoute allowedRoles={[ROLES.VETERINARIAN]}>
            <VetHealthCases />
          </ProtectedRoute>
        }
      />

      <Route
        path="/veterinarian/animal-herd-health"
        element={
          <ProtectedRoute allowedRoles={[ROLES.VETERINARIAN]}>
            <VetAnimalHerdHealth />
          </ProtectedRoute>
        }
      />

      <Route
        path="/veterinarian/animals"
        element={
          <ProtectedRoute allowedRoles={[ROLES.VETERINARIAN]}>
            <VetAnimalHerdHealth />
          </ProtectedRoute>
        }
      />

      <Route
        path="/veterinarian/herd-health"
        element={
          <ProtectedRoute allowedRoles={[ROLES.VETERINARIAN]}>
            <VetAnimalHerdHealth />
          </ProtectedRoute>
        }
      />

      <Route
        path="/veterinarian/diagnosis-treatment"
        element={
          <ProtectedRoute allowedRoles={[ROLES.VETERINARIAN]}>
            <VetDiagnosisTreatment />
          </ProtectedRoute>
        }
      />

      <Route
        path="/veterinarian/diagnosis"
        element={
          <ProtectedRoute allowedRoles={[ROLES.VETERINARIAN]}>
            <VetDiagnosisTreatment />
          </ProtectedRoute>
        }
      />

      <Route
        path="/veterinarian/prescriptions"
        element={
          <ProtectedRoute allowedRoles={[ROLES.VETERINARIAN]}>
            <VetDiagnosisTreatment />
          </ProtectedRoute>
        }
      />

      <Route
        path="/veterinarian/amu"
        element={
          <ProtectedRoute allowedRoles={[ROLES.VETERINARIAN]}>
            <VetAmuAssessment />
          </ProtectedRoute>
        }
      />

      <Route
        path="/veterinarian/amu-assessment"
        element={
          <ProtectedRoute allowedRoles={[ROLES.VETERINARIAN]}>
            <VetAmuAssessment />
          </ProtectedRoute>
        }
      />

      <Route
        path="/veterinarian/laboratory-samples"
        element={
          <ProtectedRoute allowedRoles={[ROLES.VETERINARIAN]}>
            <VetLaboratorySamples />
          </ProtectedRoute>
        }
      />

      <Route
        path="/veterinarian/laboratory"
        element={
          <ProtectedRoute allowedRoles={[ROLES.VETERINARIAN]}>
            <VetLaboratorySamples />
          </ProtectedRoute>
        }
      />

      <Route
        path="/veterinarian/samples"
        element={
          <ProtectedRoute allowedRoles={[ROLES.VETERINARIAN]}>
            <VetLaboratorySamples />
          </ProtectedRoute>
        }
      />

      <Route
        path="/veterinarian/vaccination"
        element={
          <ProtectedRoute allowedRoles={[ROLES.VETERINARIAN]}>
            <VetVaccination />
          </ProtectedRoute>
        }
      />

      <Route
        path="/veterinarian/mortality"
        element={
          <ProtectedRoute allowedRoles={[ROLES.VETERINARIAN]}>
            <VetMortality />
          </ProtectedRoute>
        }
      />

      <Route
        path="/veterinarian/disease-surveillance"
        element={
          <ProtectedRoute allowedRoles={[ROLES.VETERINARIAN]}>
            <VetDiseaseSurveillance />
          </ProtectedRoute>
        }
      />

      <Route
        path="/veterinarian/surveillance"
        element={
          <ProtectedRoute allowedRoles={[ROLES.VETERINARIAN]}>
            <VetDiseaseSurveillance />
          </ProtectedRoute>
        }
      />

      <Route
        path="/veterinarian/alerts"
        element={
          <ProtectedRoute allowedRoles={[ROLES.VETERINARIAN]}>
            <VetAlertsAndRisk />
          </ProtectedRoute>
        }
      />

      <Route
        path="/veterinarian/follow-ups"
        element={
          <ProtectedRoute allowedRoles={[ROLES.VETERINARIAN]}>
            <VetFollowups />
          </ProtectedRoute>
        }
      />

      <Route
        path="/veterinarian/history"
        element={
          <ProtectedRoute allowedRoles={[ROLES.VETERINARIAN]}>
            <VetFollowups />
          </ProtectedRoute>
        }
      />

      <Route
        path="/veterinarian/profile"
        element={
          <ProtectedRoute allowedRoles={[ROLES.VETERINARIAN]}>
            <VetProfileSettings />
          </ProtectedRoute>
        }
      />


      {/* ======================================================
          LABORATORY OFFICER ROUTES
          NEW 7-PAGE STRUCTURE
      ====================================================== */}

      <Route
        path="/laboratory/dashboard"
        element={
          <ProtectedRoute allowedRoles={[ROLES.LABORATORY]}>
            <LaboratoryDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/laboratory/sample-management"
        element={
          <ProtectedRoute allowedRoles={[ROLES.LABORATORY]}>
            <SampleManagement />
          </ProtectedRoute>
        }
      />

      <Route
        path="/laboratory/sample-testing"
        element={
          <ProtectedRoute allowedRoles={[ROLES.LABORATORY]}>
            <SampleTesting />
          </ProtectedRoute>
        }
      />

      <Route
        path="/laboratory/results-reports"
        element={
          <ProtectedRoute allowedRoles={[ROLES.LABORATORY]}>
            <TestResultsReports />
          </ProtectedRoute>
        }
      />

      <Route
        path="/laboratory/sample-tracking"
        element={
          <ProtectedRoute allowedRoles={[ROLES.LABORATORY]}>
            <SampleTracking />
          </ProtectedRoute>
        }
      />

      <Route
        path="/laboratory/alerts-notifications"
        element={
          <ProtectedRoute allowedRoles={[ROLES.LABORATORY]}>
            <AlertsNotifications />
          </ProtectedRoute>
        }
      />

      <Route
        path="/laboratory/profile-settings"
        element={
          <ProtectedRoute allowedRoles={[ROLES.LABORATORY]}>
            <LabProfileSettings />
          </ProtectedRoute>
        }
      />


      {/* ======================================================
          GOVERNMENT VETERINARY AUTHORITY ROUTES
      ====================================================== */}

      <Route
        path="/government/dashboard"
        element={
          <ProtectedRoute allowedRoles={[ROLES.GOVERNMENT]}>
            <GovernmentDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/government/district"
        element={
          <ProtectedRoute allowedRoles={[ROLES.GOVERNMENT]}>
            <DistrictOverview />
          </ProtectedRoute>
        }
      />

      <Route
        path="/government/surveillance"
        element={
          <ProtectedRoute allowedRoles={[ROLES.GOVERNMENT]}>
            <DiseaseSurveillance />
          </ProtectedRoute>
        }
      />

      <Route
        path="/government/risk-map"
        element={
          <ProtectedRoute allowedRoles={[ROLES.GOVERNMENT]}>
            <RiskMap />
          </ProtectedRoute>
        }
      />

      <Route
        path="/government/vaccinations"
        element={
          <ProtectedRoute allowedRoles={[ROLES.GOVERNMENT]}>
            <VaccinationPrograms />
          </ProtectedRoute>
        }
      />

      <Route
        path="/government/treatments"
        element={
          <ProtectedRoute allowedRoles={[ROLES.GOVERNMENT]}>
            <TreatmentStatistics />
          </ProtectedRoute>
        }
      />

      <Route
        path="/government/laboratory"
        element={
          <ProtectedRoute allowedRoles={[ROLES.GOVERNMENT]}>
            <LaboratoryIntelligence />
          </ProtectedRoute>
        }
      />

      <Route
        path="/government/field-operations"
        element={
          <ProtectedRoute allowedRoles={[ROLES.GOVERNMENT]}>
            <FieldOperations />
          </ProtectedRoute>
        }
      />

      <Route
        path="/government/mortality"
        element={
          <ProtectedRoute allowedRoles={[ROLES.GOVERNMENT]}>
            <MortalityLoss />
          </ProtectedRoute>
        }
      />

      <Route
        path="/government/advisories"
        element={
          <ProtectedRoute allowedRoles={[ROLES.GOVERNMENT]}>
            <Advisories />
          </ProtectedRoute>
        }
      />

      <Route
        path="/government/data-quality"
        element={
          <ProtectedRoute allowedRoles={[ROLES.GOVERNMENT]}>
            <DataSourcesQuality />
          </ProtectedRoute>
        }
      />

      <Route
        path="/government/profile"
        element={
          <ProtectedRoute allowedRoles={[ROLES.GOVERNMENT]}>
            <GovernmentProfile />
          </ProtectedRoute>
        }
      />

      <Route
        path="/government/reports"
        element={
          <ProtectedRoute allowedRoles={[ROLES.GOVERNMENT]}>
            <GovReports />
          </ProtectedRoute>
        }
      />


      {/* ======================================================
          SYSTEM AUTHORITY ROUTES
      ====================================================== */}

      <Route
        path="/system/dashboard"
        element={
          <ProtectedRoute allowedRoles={[ROLES.SYSTEM]}>
            <SystemAuthorityDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/system/users"
        element={
          <ProtectedRoute allowedRoles={[ROLES.SYSTEM]}>
            <UserManagement />
          </ProtectedRoute>
        }
      />

      <Route
        path="/system/roles"
        element={
          <ProtectedRoute allowedRoles={[ROLES.SYSTEM]}>
            <RoleManagement />
          </ProtectedRoute>
        }
      />

      <Route
        path="/system/monitoring"
        element={
          <ProtectedRoute allowedRoles={[ROLES.SYSTEM]}>
            <SystemMonitoring />
          </ProtectedRoute>
        }
      />

      <Route
        path="/system/audit"
        element={
          <ProtectedRoute allowedRoles={[ROLES.SYSTEM]}>
            <AuditLogs />
          </ProtectedRoute>
        }
      />

      <Route
        path="/system/settings"
        element={
          <ProtectedRoute allowedRoles={[ROLES.SYSTEM]}>
            <SystemSettings />
          </ProtectedRoute>
        }
      />

      <Route
        path="/system/profile"
        element={
          <ProtectedRoute allowedRoles={[ROLES.SYSTEM]}>
            <SystemProfile />
          </ProtectedRoute>
        }
      />


      {/* ======================================================
          DEALER & DASHBOARD ALIAS ROUTES
      ====================================================== */}

      <Route
        path="/dealer-dashboard"
        element={
          <ProtectedRoute allowedRoles={[ROLES.DEALER]}>
            <DealerDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/farmer-dashboard"
        element={
          <ProtectedRoute allowedRoles={[ROLES.FARMER]}>
            <FarmerDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/veterinarian-dashboard"
        element={
          <ProtectedRoute allowedRoles={[ROLES.VETERINARIAN]}>
            <VeterinarianDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/support-authority-dashboard"
        element={
          <ProtectedRoute allowedRoles={[ROLES.GOVERNMENT]}>
            <GovernmentDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin-dashboard"
        element={
          <ProtectedRoute allowedRoles={[ROLES.SYSTEM]}>
            <SystemAuthorityDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/dealer/dashboard"
        element={
          <ProtectedRoute allowedRoles={[ROLES.DEALER]}>
            <DealerDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/dealer/purchase-milk"
        element={
          <ProtectedRoute allowedRoles={[ROLES.DEALER]}>
            <DealerPurchaseMilk />
          </ProtectedRoute>
        }
      />

      <Route
        path="/dealer/purchase-eggs"
        element={
          <ProtectedRoute allowedRoles={[ROLES.DEALER]}>
            <DealerPurchaseEggs />
          </ProtectedRoute>
        }
      />

      <Route
        path="/dealer/farmers"
        element={
          <ProtectedRoute allowedRoles={[ROLES.DEALER]}>
            <DealerFarmers />
          </ProtectedRoute>
        }
      />

      <Route
        path="/dealer/milk-egg-safety"
        element={
          <ProtectedRoute allowedRoles={[ROLES.DEALER]}>
            <DealerMilkSafety />
          </ProtectedRoute>
        }
      />

      <Route
        path="/dealer/milk-safety"
        element={
          <ProtectedRoute allowedRoles={[ROLES.DEALER]}>
            <DealerMilkSafety />
          </ProtectedRoute>
        }
      />

      <Route
        path="/dealer/farmer/:farmerId"
        element={
          <ProtectedRoute allowedRoles={[ROLES.DEALER]}>
            <DealerMilkSafety />
          </ProtectedRoute>
        }
      />

      <Route
        path="/dealer/purchase-history"
        element={
          <ProtectedRoute allowedRoles={[ROLES.DEALER]}>
            <DealerPurchaseHistory />
          </ProtectedRoute>
        }
      />

      <Route
        path="/dealer/quality-records"
        element={
          <ProtectedRoute allowedRoles={[ROLES.DEALER]}>
            <DealerQualityRecords />
          </ProtectedRoute>
        }
      />

      <Route
        path="/dealer/payments"
        element={
          <ProtectedRoute allowedRoles={[ROLES.DEALER]}>
            <DealerPayments />
          </ProtectedRoute>
        }
      />

      <Route
        path="/dealer/reports"
        element={
          <ProtectedRoute allowedRoles={[ROLES.DEALER]}>
            <DealerReports />
          </ProtectedRoute>
        }
      />

      <Route
        path="/dealer/alerts"
        element={
          <ProtectedRoute allowedRoles={[ROLES.DEALER]}>
            <DealerAlerts />
          </ProtectedRoute>
        }
      />

      <Route
        path="/dealer/profile"
        element={
          <ProtectedRoute allowedRoles={[ROLES.DEALER]}>
            <DealerProfileSettings />
          </ProtectedRoute>
        }
      />


      {/* ======================================================
          CATCH-ALL FALLBACK
      ====================================================== */}

      <Route path="*" element={<Navigate to="/" replace />} />

    </Routes>
  );
};

export default AppRoutes;