import React, { useEffect, useState } from 'react';
import intelligenceService from '../../services/intelligenceService';
import AnimalFingerprintPanel from './AnimalFingerprintPanel';
import RiskExplanationCard from './RiskExplanationCard';

export default function CaseIntelligencePanel({ caseId, animalId = '' }) {
  const [fingerprint, setFingerprint] = useState(null);
  const [risks, setRisks] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!caseId) return;
    let active = true;
    setLoading(true); setError('');
    Promise.all([intelligenceService.caseFingerprint(caseId, animalId), intelligenceService.caseRisk(caseId)])
      .then(([fp, rs]) => { if (active) { setFingerprint(fp); setRisks(Array.isArray(rs) ? rs : []); } })
      .catch((e) => { if (active) setError(e?.message || 'Connected intelligence is unavailable for this case.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [caseId, animalId]);
  return <div style={{ display: 'grid', gap: 14 }}><RiskExplanationCard risk={risks[0]} /><AnimalFingerprintPanel fingerprint={fingerprint} loading={loading} error={error} /></div>;
}
