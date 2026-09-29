import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { farmerDataService } from '../../../services/farmerDataService';

const EmergencyAssistanceCard = ({ onToastNotice }) => {
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [emergencySubmitted, setEmergencySubmitted] = useState(false);

  const handleTriggerEmergency = async () => {
    if (!user?.id || isSubmitting) return;
    setIsSubmitting(true);
    setErrorMessage('');
    try {
      const saved = await farmerDataService.triggerEmergencyAssistance(user.id, {
        description: 'Emergency veterinary assistance requested from the farmer dashboard.',
        healthIssue: 'Emergency livestock case',
      });
      setEmergencySubmitted(saved || true);
      if (onToastNotice) onToastNotice('🚨 Emergency request dispatched successfully.');
    } catch (error) {
      setErrorMessage(error?.message || 'Unable to dispatch emergency assistance.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="health-card-container emergency-banner-container" style={{ marginBottom: '24px', background: '#fef2f2', border: '1.5px solid #fecaca' }}>
      <div className="flex-between" style={{ marginBottom: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div className="flex-align" style={{ gap: '0.85rem' }}>
          <span style={{ fontSize: '2rem' }}>🚨</span>
          <div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#991b1b' }}>
              Emergency Veterinary Assistance
            </h3>
            <p style={{ fontSize: '0.88rem', color: '#b91c1c' }}>
              For serious or urgent livestock situations, request immediate professional help.
            </p>
          </div>
        </div>

        <button
          type="button"
          className="btn-emergency-action"
          style={{ height: '46px', padding: '0 1.5rem', fontSize: '0.92rem', borderRadius: '12px' }}
          onClick={handleTriggerEmergency}
        >
          {isSubmitting ? '⏳ Dispatching Emergency...' : '🚨 Request Emergency Assistance'}
        </button>
      </div>

      {emergencySubmitted && (
        <div style={{ background: '#ffffff', border: '1px solid #fca5a5', padding: '1rem', borderRadius: '12px', marginBottom: '1rem', color: '#991b1b', fontWeight: 700 }}>
          ⚡ Emergency request has been recorded. Ref: <strong>{emergencySubmitted?.id || 'Generated'}</strong>. {emergencySubmitted?.assignedProfessionalName ? `Assigned to ${emergencySubmitted.assignedProfessionalName}.` : 'The request is queued for veterinary support.'}
        </div>
      )}

      {errorMessage && (
        <div style={{ background: '#ffffff', border: '1px solid #fca5a5', padding: '0.8rem 1rem', borderRadius: '12px', marginBottom: '1rem', color: '#991b1b', fontWeight: 700 }}>
          ⚠️ {errorMessage}
        </div>
      )}

      <div style={{ background: '#ffffff', padding: '1rem 1.25rem', borderRadius: '12px', border: '1px solid #fee2e2' }}>
        <h5 style={{ fontSize: '0.85rem', fontWeight: 800, color: '#991b1b', textTransform: 'uppercase', marginBottom: '0.5rem' }}>
          Emergency Cases Include:
        </h5>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem', fontSize: '0.82rem', color: '#7f1d1d' }}>
          <span>• Severe injury or hemorrhage</span>
          <span>• Sudden multiple animal deaths</span>
          <span>• Severe difficulty breathing</span>
          <span>• Suspected acute poisoning</span>
          <span>• Severe bloat or choking</span>
          <span>• Animal unable to stand / collapsed</span>
        </div>
      </div>

      <p style={{ fontSize: '0.78rem', color: '#991b1b', marginTop: '0.85rem', fontStyle: 'italic' }}>
        "This service helps connect you with veterinary professionals. It does not replace emergency medical judgement."
      </p>
    </div>
  );
};

export default EmergencyAssistanceCard;
