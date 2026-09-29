import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import FarmerSidebar from '../../components/farmer/FarmerSidebar';
import AnimalProfileHeader from '../../components/farmer/AnimalProfileHeader';
import ManageLivestock from '../../components/farmer/ManageLivestock';
import { useAuth } from '../../context/AuthContext';
import { farmerDataService } from '../../services/farmerDataService';

const formatDate = (dateStr) => {
  if (!dateStr) return 'Not available';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return String(dateStr);
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const getHealthBadge = (status = 'Healthy') => {
  const s = String(status).toLowerCase();
  if (s.includes('healthy') || s.includes('recovered')) {
    return (
      <span style={{ background: '#ECFDF5', color: '#047857', border: '1px solid #A7F3D0', padding: '4px 12px', borderRadius: '999px', fontSize: '0.8rem', fontWeight: 800 }}>
        🟢 Healthy
      </span>
    );
  }
  if (s.includes('treatment') || s.includes('sick') || s.includes('observation')) {
    return (
      <span style={{ background: '#FFFBEB', color: '#B45309', border: '1px solid #FDE68A', padding: '4px 12px', borderRadius: '999px', fontSize: '0.8rem', fontWeight: 800 }}>
        🟠 Under Treatment
      </span>
    );
  }
  return (
    <span style={{ background: '#FEF2F2', color: '#B91C1C', border: '1px solid #FCA5A5', padding: '4px 12px', borderRadius: '999px', fontSize: '0.8rem', fontWeight: 800 }}>
      🔴 Critical / Sick
    </span>
  );
};

const AnimalProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [livestockList, setLivestockList] = useState([]);
  const [historyData, setHistoryData] = useState(null);
  const [loadingHistory, setLoadingHistory] = useState(true);

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeactivateOpen, setIsDeactivateOpen] = useState(false);

  useEffect(() => {
    if (user?.id) {
      const data = farmerDataService.getLivestock(user.id);
      setLivestockList(data || []);
    }
  }, [user]);

  useEffect(() => {
    if (id) {
      setLoadingHistory(true);
      farmerDataService.getAnimalHistory(id)
        .then((res) => {
          if (res) setHistoryData(res);
        })
        .catch((err) => console.warn('[AnimalProfile] History fetch failed:', err))
        .finally(() => setLoadingHistory(false));
    }
  }, [id]);

  const localAnimal = livestockList.find(
    (item) =>
      String(item._recordId || item.id || '').toLowerCase() ===
      String(id || '').toLowerCase()
  );

  const animal = historyData?.animal || localAnimal;

  if (!animal && !loadingHistory) {
    return (
      <div
        className="farmer-dashboard-layout"
        style={{ background: '#F4F7F5', minHeight: '100vh' }}
      >
        <FarmerSidebar />
        <main className="farmer-main-content" style={{ padding: '24px' }}>
          <div
            style={{
              padding: '48px 24px',
              background: '#FFFFFF',
              border: '1px solid #DDE7E3',
              borderRadius: '20px',
              textAlign: 'center',
              maxWidth: '540px',
              margin: '40px auto',
            }}
          >
            <span style={{ fontSize: '3rem', display: 'block', marginBottom: '12px' }}>
              🔍
            </span>
            <h2 style={{ margin: '0 0 8px', color: '#0F172A', fontSize: '1.25rem', fontWeight: 800 }}>
              Animal Profile Not Found
            </h2>
            <p style={{ color: '#64748B', margin: '0 0 20px', fontSize: '0.88rem' }}>
              The requested record ID "{id}" could not be located in your registered livestock.
            </p>
            <button
              type="button"
              onClick={() => navigate('/farmer/livestock')}
              style={{
                background: '#059669',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '10px',
                padding: '10px 20px',
                fontWeight: 700,
                fontSize: '0.88rem',
                cursor: 'pointer',
              }}
            >
              ← Back to My Livestock
            </button>
          </div>
        </main>
      </div>
    );
  }

  if (loadingHistory && !animal) {
    return (
      <div className="farmer-dashboard-layout" style={{ background: '#F4F7F5', minHeight: '100vh' }}>
        <FarmerSidebar />
        <main className="farmer-main-content" style={{ padding: '40px', textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', marginBottom: '10px' }}>⏳</div>
          <p style={{ color: '#64748B', fontWeight: 600 }}>Loading live animal profile & complete history...</p>
        </main>
      </div>
    );
  }

  const isBatch =
    animal.registrationType === 'batch' || animal.species === 'Poultry' || animal.category === 'Poultry';

  const species = animal.species || animal.category || 'Cattle';
  const animalName = isBatch
    ? (animal.blockName ? `${animal.blockName} — ${animal.quantity || animal.count || animal.numberOfBirds || 0} birds` : animal.name || animal.batchName || 'Poultry Batch')
    : animal.name || `${species} • Billa ${animal.tagNumber || animal.billaNumber || animal.tagId || '—'}`;

  const animalId = animal.animalId || animal._recordId || animal.recordId || animal._id || animal.id || '—';
  const tagId = isBatch
    ? animal.blockName || animal.tagNumber || animal.billaNumber || '—'
    : animal.tagNumber || animal.billaNumber || animal.tagId || '—';
  const breed = animal.breed || 'Not specified';
  const gender = isBatch ? '—' : animal.gender || animal.sex || 'Not specified';

  const ageDisplay = isBatch
    ? `${animal.quantity || animal.count || animal.numberOfBirds || 0} birds`
    : animal.age !== undefined && animal.age !== null
    ? `${animal.age} yrs`
    : animal.dateOfBirth ? formatDate(animal.dateOfBirth) : 'Not specified';

  const locationDisplay =
    historyData?.farmer?.village || historyData?.farm?.village || animal.village || animal.location || animal.shed || 'Main Barn';

  const regDate = formatDate(animal.createdAt || animal.registrationDate || animal.registeredDate);
  const updatedDate = formatDate(animal.updatedAt || animal.lastUpdated || animal.createdAt);

  const cases = historyData?.cases || [];
  const treatments = historyData?.treatments || [];
  const prescriptions = historyData?.prescriptions || [];
  const vaccinations = historyData?.vaccinations || [];
  const samples = historyData?.samples || [];
  const labResults = historyData?.labResults || [];
  const assistanceRequests = historyData?.assistanceRequests || [];
  const amuMrlAssessments = historyData?.amuMrlAssessments || [];
  const symptomsSummary = historyData?.symptomsSummary || [];
  const timeline = historyData?.timeline || [];

  const handleUpdateRecord = (updatedRecord) => {
    const updatedList = livestockList.map((item) =>
      (item._recordId || item.id) === (updatedRecord._recordId || updatedRecord.id)
        ? updatedRecord
        : item
    );
    setLivestockList(updatedList);
    if (user?.id) {
      farmerDataService.saveLivestock(user.id, updatedList);
    }
  };

  return (
    <div
      className="farmer-dashboard-layout"
      style={{ background: '#F4F7F5', minHeight: '100vh' }}
    >
      <FarmerSidebar />

      <main className="farmer-main-content" style={{ padding: '24px' }}>
        {/* ========================================================
            1. BREADCRUMB
        ======================================================== */}
        <div style={{ marginBottom: '18px' }}>
          <button
            type="button"
            onClick={() => navigate('/farmer/livestock')}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#059669',
              fontSize: '0.92rem',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: 0,
            }}
          >
            ← Back to My Livestock
          </button>
        </div>

        {/* ========================================================
            2. PAGE HEADER CARD
        ======================================================== */}
        <AnimalProfileHeader
          item={animal}
          onOpenEdit={() => setIsEditOpen(true)}
          onOpenDeactivate={() => setIsDeactivateOpen(true)}
        />

        {/* ========================================================
            3. QUICK SUMMARY CARDS
        ======================================================== */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
            gap: '12px',
            marginBottom: '24px',
          }}
        >
          <div style={{ background: '#FFFFFF', border: '1px solid #DDE7E3', borderRadius: '14px', padding: '14px' }}>
            <span style={{ fontSize: '0.74rem', color: '#64748B', display: 'block', fontWeight: 600, marginBottom: '4px' }}>
              🩺 Health Status
            </span>
            <strong style={{ fontSize: '0.9rem', color: '#0F172A', display: 'block' }}>
              {animal.healthStatus || 'Healthy'}
            </strong>
          </div>

          <div style={{ background: '#FFFFFF', border: '1px solid #DDE7E3', borderRadius: '14px', padding: '14px' }}>
            <span style={{ fontSize: '0.74rem', color: '#64748B', display: 'block', fontWeight: 600, marginBottom: '4px' }}>
              ⏳ Age / Count
            </span>
            <strong style={{ fontSize: '0.9rem', color: '#0F172A', display: 'block' }}>
              {ageDisplay}
            </strong>
          </div>

          <div style={{ background: '#FFFFFF', border: '1px solid #DDE7E3', borderRadius: '14px', padding: '14px' }}>
            <span style={{ fontSize: '0.74rem', color: '#64748B', display: 'block', fontWeight: 600, marginBottom: '4px' }}>
              ♀️/♂️ Gender
            </span>
            <strong style={{ fontSize: '0.9rem', color: '#0F172A', display: 'block' }}>
              {gender}
            </strong>
          </div>

          <div style={{ background: '#FFFFFF', border: '1px solid #DDE7E3', borderRadius: '14px', padding: '14px' }}>
            <span style={{ fontSize: '0.74rem', color: '#64748B', display: 'block', fontWeight: 600, marginBottom: '4px' }}>
              🧬 Breed
            </span>
            <strong style={{ fontSize: '0.9rem', color: '#0F172A', display: 'block' }}>
              {breed}
            </strong>
          </div>

          <div style={{ background: '#FFFFFF', border: '1px solid #DDE7E3', borderRadius: '14px', padding: '14px' }}>
            <span style={{ fontSize: '0.74rem', color: '#64748B', display: 'block', fontWeight: 600, marginBottom: '4px' }}>
              📅 Registered
            </span>
            <strong style={{ fontSize: '0.86rem', color: '#0F172A', display: 'block' }}>
              {regDate}
            </strong>
          </div>

          <div style={{ background: '#FFFFFF', border: '1px solid #DDE7E3', borderRadius: '14px', padding: '14px' }}>
            <span style={{ fontSize: '0.74rem', color: '#64748B', display: 'block', fontWeight: 600, marginBottom: '4px' }}>
              🔄 Last Updated
            </span>
            <strong style={{ fontSize: '0.86rem', color: '#0F172A', display: 'block' }}>
              {updatedDate}
            </strong>
          </div>
        </div>

        {/* ========================================================
            4. SYMPTOMS & ANIMAL INFORMATION
        ======================================================== */}
        {symptomsSummary.length > 0 && (
          <div
            style={{
              background: '#FFFBEB',
              border: '1px solid #FDE68A',
              borderRadius: '16px',
              padding: '16px 20px',
              marginBottom: '24px',
            }}
          >
            <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#B45309', display: 'block', marginBottom: '8px' }}>
              ⚠️ Logged Symptoms Across Health Cases
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {symptomsSummary.map((sym, i) => (
                <span key={i} style={{ background: '#FEF3C7', color: '#92400E', border: '1px solid #FCD34D', padding: '4px 10px', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 700 }}>
                  • {sym}
                </span>
              ))}
            </div>
          </div>
        )}

        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid #DDE7E3',
            borderRadius: '18px',
            padding: '20px 24px',
            marginBottom: '24px',
            boxShadow: '0 2px 8px rgba(15,23,42,0.03)',
          }}
        >
          <h3
            style={{
              fontSize: '1.05rem',
              fontWeight: 800,
              color: '#0F172A',
              margin: '0 0 16px',
              paddingBottom: '10px',
              borderBottom: '1px solid #F1F7F4',
            }}
          >
            Animal & Owner Information
          </h3>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '16px 20px',
            }}
          >
            <div>
              <label style={{ fontSize: '0.74rem', color: '#64748B', display: 'block', fontWeight: 700, marginBottom: '3px' }}>
                Animal ID
              </label>
              <div style={{ fontSize: '0.86rem', color: '#0F172A', fontWeight: 700, fontFamily: 'monospace', overflowWrap: 'anywhere' }}>
                {animalId}
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.74rem', color: '#64748B', display: 'block', fontWeight: 700, marginBottom: '3px' }}>
                Tag Number
              </label>
              <div style={{ fontSize: '0.88rem', color: '#047857', fontWeight: 800 }}>
                {tagId}
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.74rem', color: '#64748B', display: 'block', fontWeight: 700, marginBottom: '3px' }}>
                Species & Breed
              </label>
              <div style={{ fontSize: '0.88rem', color: '#0F172A', fontWeight: 700 }}>
                {species} ({breed})
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.74rem', color: '#64748B', display: 'block', fontWeight: 700, marginBottom: '3px' }}>
                Weight / Purpose
              </label>
              <div style={{ fontSize: '0.88rem', color: '#0F172A', fontWeight: 700 }}>
                {animal.weight ? `${animal.weight} ${animal.weightUnit || 'kg'}` : 'Not recorded'} • {animal.purpose || 'Dairy/General'}
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.74rem', color: '#64748B', display: 'block', fontWeight: 700, marginBottom: '3px' }}>
                Village / Area
              </label>
              <div style={{ fontSize: '0.88rem', color: '#0F172A', fontWeight: 700 }}>
                📍 {locationDisplay}
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.74rem', color: '#64748B', display: 'block', fontWeight: 700, marginBottom: '3px' }}>
                Farmer / Owner
              </label>
              <div style={{ fontSize: '0.88rem', color: '#0F172A', fontWeight: 700 }}>
                {historyData?.farmer?.fullName || user?.fullName || 'Registered Farmer'}
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================
            5. HEALTH & CLINICAL SUMMARY TILES
        ======================================================== */}
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid #DDE7E3',
            borderRadius: '18px',
            padding: '20px 24px',
            marginBottom: '24px',
            boxShadow: '0 2px 8px rgba(15,23,42,0.03)',
          }}
        >
          <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F172A', margin: '0 0 16px', paddingBottom: '10px', borderBottom: '1px solid #F1F7F4' }}>
            Clinical Records Overview
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '12px' }}>
            <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '12px 14px' }}>
              <span style={{ fontSize: '0.74rem', color: '#64748B', display: 'block', fontWeight: 600 }}>Health Cases</span>
              <strong style={{ fontSize: '1.1rem', color: '#0F172A', display: 'block', marginTop: '2px' }}>{cases.length}</strong>
            </div>

            <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '12px 14px' }}>
              <span style={{ fontSize: '0.74rem', color: '#64748B', display: 'block', fontWeight: 600 }}>Treatments & Rx</span>
              <strong style={{ fontSize: '1.1rem', color: '#047857', display: 'block', marginTop: '2px' }}>{treatments.length || prescriptions.length}</strong>
            </div>

            <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '12px 14px' }}>
              <span style={{ fontSize: '0.74rem', color: '#64748B', display: 'block', fontWeight: 600 }}>Vaccinations</span>
              <strong style={{ fontSize: '1.1rem', color: '#0F172A', display: 'block', marginTop: '2px' }}>{vaccinations.length}</strong>
            </div>

            <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '12px 14px' }}>
              <span style={{ fontSize: '0.74rem', color: '#64748B', display: 'block', fontWeight: 600 }}>Lab Reports</span>
              <strong style={{ fontSize: '1.1rem', color: '#0F172A', display: 'block', marginTop: '2px' }}>{labResults.length || samples.length}</strong>
            </div>

            <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '12px 14px' }}>
              <span style={{ fontSize: '0.74rem', color: '#64748B', display: 'block', fontWeight: 600 }}>Vet Assistance</span>
              <strong style={{ fontSize: '1.1rem', color: '#0F172A', display: 'block', marginTop: '2px' }}>{assistanceRequests.length}</strong>
            </div>

            <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '12px 14px' }}>
              <span style={{ fontSize: '0.74rem', color: '#64748B', display: 'block', fontWeight: 600 }}>AMU/MRL Checks</span>
              <strong style={{ fontSize: '1.1rem', color: '#7C3AED', display: 'block', marginTop: '2px' }}>{amuMrlAssessments.length}</strong>
            </div>
          </div>
        </div>

        {/* ========================================================
            6. CONSOLIDATED CHRONOLOGICAL TIMELINE
        ======================================================== */}
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid #DDE7E3',
            borderRadius: '18px',
            padding: '20px 24px',
            marginBottom: '24px',
            boxShadow: '0 2px 8px rgba(15,23,42,0.03)',
          }}
        >
          <div style={{ marginBottom: '16px', paddingBottom: '10px', borderBottom: '1px solid #F1F7F4' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
              Complete Clinical & Health Timeline
            </h3>
            <p style={{ fontSize: '0.8rem', color: '#64748B', margin: '2px 0 0' }}>
              Unified chronological log of registrations, symptoms, visits, samples, lab results, and prescriptions
            </p>
          </div>

          {timeline.length === 0 ? (
            <div
              style={{
                background: '#F8FAFC',
                border: '1px dashed #CBD5E1',
                borderRadius: '14px',
                padding: '28px 20px',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: '1.6rem', color: '#059669', marginBottom: '6px' }}>✓</div>
              <strong style={{ fontSize: '0.95rem', color: '#0F172A', display: 'block', marginBottom: '4px' }}>
                No clinical events recorded yet
              </strong>
              <p style={{ fontSize: '0.82rem', color: '#64748B', margin: 0 }}>
                Health cases, sample collections, laboratory results, and treatments will automatically appear here.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {timeline.map((event, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '14px 18px',
                    background: '#F8FAFC',
                    border: '1px solid #E2E8F0',
                    borderRadius: '12px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0F172A' }}>
                        {event.title || event.stage}
                      </span>
                      {event.category && (
                        <span style={{ background: '#EEF2F6', color: '#475569', padding: '2px 8px', borderRadius: '6px', fontSize: '0.72rem', fontWeight: 700 }}>
                          {event.category}
                        </span>
                      )}
                    </div>
                    <span style={{ fontSize: '0.8rem', color: '#64748B', fontWeight: 600 }}>
                      📅 {formatDate(event.date)}
                    </span>
                  </div>
                  {event.details && (
                    <p style={{ margin: 0, color: '#475569', fontSize: '0.84rem', lineHeight: 1.4 }}>
                      {event.details}
                    </p>
                  )}
                  {event.actorRole && (
                    <span style={{ fontSize: '0.74rem', color: '#059669', fontWeight: 700 }}>
                      Logged by: {event.actorRole}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ========================================================
            7. DETAILED RECORDS SECTIONS (VACCINES & TREATMENTS)
        ======================================================== */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '16px',
            marginBottom: '24px',
          }}
        >
          {/* Vaccination History */}
          <div style={{ background: '#FFFFFF', border: '1px solid #DDE7E3', borderRadius: '16px', padding: '18px 20px' }}>
            <h4 style={{ fontSize: '0.94rem', fontWeight: 800, color: '#0F172A', margin: '0 0 12px' }}>
              💉 Vaccination History ({vaccinations.length})
            </h4>
            {vaccinations.length === 0 ? (
              <p style={{ fontSize: '0.82rem', color: '#64748B', margin: 0, background: '#F8FAFC', padding: '12px', borderRadius: '10px', border: '1px dashed #E2E8F0' }}>
                No vaccination records have been added for this animal yet.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {vaccinations.map((v, i) => (
                  <div key={i} style={{ fontSize: '0.84rem', background: '#F8FAFC', border: '1px solid #E2E8F0', padding: '10px 14px', borderRadius: '10px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ color: '#0F172A' }}>{v.vaccineName || 'Vaccination'}</strong>
                      <span style={{ fontSize: '0.78rem', color: '#64748B' }}>{formatDate(v.date)}</span>
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '3px' }}>
                      {v.dose ? `Dose: ${v.dose}` : ''} {v.nextDueDate ? `• Next due: ${formatDate(v.nextDueDate)}` : ''}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Treatment & AMU/MRL History */}
          <div style={{ background: '#FFFFFF', border: '1px solid #DDE7E3', borderRadius: '16px', padding: '18px 20px' }}>
            <h4 style={{ fontSize: '0.94rem', fontWeight: 800, color: '#0F172A', margin: '0 0 12px' }}>
              💊 Treatments & Prescriptions ({treatments.length || prescriptions.length})
            </h4>
            {treatments.length === 0 && prescriptions.length === 0 ? (
              <p style={{ fontSize: '0.82rem', color: '#64748B', margin: 0, background: '#F8FAFC', padding: '12px', borderRadius: '10px', border: '1px dashed #E2E8F0' }}>
                No active treatment records filed for this animal yet.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {(treatments.length ? treatments : prescriptions).map((t, i) => (
                  <div key={i} style={{ fontSize: '0.84rem', background: '#F8FAFC', border: '1px solid #E2E8F0', padding: '10px 14px', borderRadius: '10px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ color: '#0F172A' }}>{t.medication || t.treatmentName || 'Clinical Treatment'}</strong>
                      <span style={{ fontSize: '0.78rem', color: '#64748B' }}>{formatDate(t.startedAt || t.startDate || t.date)}</span>
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '3px' }}>
                      {t.dose || t.dosage ? `Dose: ${t.dose || t.dosage}` : ''} {t.route ? `• ${t.route}` : ''} {t.durationDays ? `• ${t.durationDays} days` : ''}
                      {t.antimicrobial ? ' • ⚠️ Antimicrobial' : ''}
                    </div>
                    {t.withdrawal?.withdrawalDays != null && (
                      <div style={{ fontSize: '0.74rem', color: '#B45309', fontWeight: 700, marginTop: '2px' }}>
                        ⏳ MRL Withdrawal: {t.withdrawal.withdrawalDays} days (Safe: {formatDate(t.withdrawal.safeDate)})
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ========================================================
            8. QUICK ACTIONS PANEL
        ======================================================== */}
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid #DDE7E3',
            borderRadius: '18px',
            padding: '20px 24px',
            boxShadow: '0 2px 8px rgba(15,23,42,0.03)',
          }}
        >
          <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F172A', margin: '0 0 14px' }}>
            Quick Actions
          </h3>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            <button
              type="button"
              onClick={() => navigate('/farmer/report-health-issue')}
              style={{
                background: '#059669',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '10px',
                padding: '10px 16px',
                fontSize: '0.84rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              📋 Report Health Issue
            </button>

            <button
              type="button"
              onClick={() => navigate('/farmer/vaccination')}
              style={{
                background: '#ECFDF5',
                color: '#047857',
                border: '1px solid #A7F3D0',
                borderRadius: '10px',
                padding: '10px 16px',
                fontSize: '0.84rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              💉 Record Vaccination
            </button>

            <button
              type="button"
              onClick={() => navigate('/farmer/veterinary-assistance')}
              style={{
                background: '#ECFDF5',
                color: '#047857',
                border: '1px solid #A7F3D0',
                borderRadius: '10px',
                padding: '10px 16px',
                fontSize: '0.84rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              🩺 Request Veterinary Assistance
            </button>

            <button
              type="button"
              onClick={() => setIsEditOpen(true)}
              style={{
                background: '#F1F5F9',
                color: '#334155',
                border: '1px solid #CBD5E1',
                borderRadius: '10px',
                padding: '10px 16px',
                fontSize: '0.84rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              ✏️ Edit Animal Info
            </button>
          </div>
        </div>
      </main>

      {/* Edit & Deactivate Modals */}
      <ManageLivestock
        item={animal}
        isEditOpen={isEditOpen}
        isDeactivateOpen={isDeactivateOpen}
        onCloseEdit={() => setIsEditOpen(false)}
        onCloseDeactivate={() => setIsDeactivateOpen(false)}
        onSaveEdit={handleUpdateRecord}
        onConfirmDeactivate={handleUpdateRecord}
      />
    </div>
  );
};

export default AnimalProfile;

