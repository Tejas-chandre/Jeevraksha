import React, { useEffect, useState } from 'react';
import { intelligenceService } from '../../../services/intelligenceService';
import IoTDeviceConnector from '../iot/IoTDeviceConnector';

const num = (v) => Number.isFinite(Number(v)) ? Number(v) : null;

const IoTReportCaptureCard = ({ selectedAnimalIds = [], species, iotMonitoring, setIotMonitoring }) => {
  const [connectorOpen, setConnectorOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const animalId = selectedAnimalIds.length === 1 ? selectedAnimalIds[0] : '';
  const connected = iotMonitoring?.connected === true;
  const telemetry = iotMonitoring?.latestTelemetry || null;

  const refresh = async () => {
    if (!animalId || !connected) return;
    try {
      setLoading(true);
      const fingerprint = await intelligenceService.animalFingerprint(animalId);
      const session = await intelligenceService.activeTelemetrySession(animalId);
      const activeSession = session?.status === 'ACTIVE' ? session : null;
      const sessionStartedAt = activeSession?.startedAt ? new Date(activeSession.startedAt).getTime() : NaN;
      const candidate = fingerprint?.latestTelemetry || null;
      const candidateTime = candidate?.timestamp ? new Date(candidate.timestamp).getTime() : NaN;
      const latest = candidate && Number.isFinite(sessionStartedAt) && Number.isFinite(candidateTime) && candidateTime >= sessionStartedAt ? candidate : null;
      setIotMonitoring({
        connected: Boolean(activeSession),
        monitoringSessionId: activeSession?._id || '',
        deviceId: activeSession?.deviceId || latest?.deviceId || iotMonitoring?.deviceId || '',
        deviceName: activeSession?.deviceName || iotMonitoring?.deviceName || '',
        transport: activeSession?.transport || iotMonitoring?.transport || 'BLUETOOTH',
        source: activeSession?.source || iotMonitoring?.source || 'SIMULATOR',
        latestTelemetry: latest ? {
          temperature: num(latest.temperature),
          heartRate: num(latest.heartRate),
          movement: num(latest.movement),
          timestamp: latest.timestamp || '',
          deviceId: latest.deviceId || activeSession?.deviceId || '',
        } : null,
      });
    } catch (error) {
      setMessage(error?.message || 'Unable to fetch IoT telemetry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedAnimalIds.length !== 1) {
      if (connected) setIotMonitoring(null);
      return undefined;
    }

    if (!connected) {
      let cancelled = false;
      intelligenceService.activeTelemetrySession(animalId).then(async (session) => {
        if (cancelled || session?.status !== 'ACTIVE') return;
        setIotMonitoring({
          connected: true,
          monitoringSessionId: session._id || '',
          deviceId: session.deviceId || '',
          deviceName: session.deviceName || 'IoT sensor',
          transport: session.transport || 'BLUETOOTH',
          source: session.source || 'SIMULATOR',
          latestTelemetry: null,
        });
      }).catch(() => {});
      return () => { cancelled = true; };
    }

    refresh();
    const timer = window.setInterval(refresh, 5000);
    return () => window.clearInterval(timer);
  }, [animalId, selectedAnimalIds.length, connected]);

  const handleConnected = async (session) => {
    setConnectorOpen(false);
    setIotMonitoring({
      connected: true,
      monitoringSessionId: session?._id || '',
      deviceId: session?.deviceId || '',
      deviceName: session?.deviceName || 'JeevRaksha IoT Sensor Simulator',
      transport: session?.transport || 'BLUETOOTH',
      source: session?.source || 'SIMULATOR',
      latestTelemetry: null,
    });
    setMessage('Sensor connected. Waiting for telemetry…');
    try {
      const fingerprint = await intelligenceService.animalFingerprint(animalId);
      const startedAt = session?.startedAt ? new Date(session.startedAt).getTime() : NaN;
      const candidate = fingerprint?.latestTelemetry || null;
      const candidateTime = candidate?.timestamp ? new Date(candidate.timestamp).getTime() : NaN;
      const latest = candidate && Number.isFinite(startedAt) && Number.isFinite(candidateTime) && candidateTime >= startedAt ? candidate : null;
      setIotMonitoring((current) => ({
        ...current,
        latestTelemetry: latest ? {
          temperature: num(latest.temperature), heartRate: num(latest.heartRate), movement: num(latest.movement),
          timestamp: latest.timestamp || '', deviceId: latest.deviceId || current.deviceId,
        } : null,
      }));
    } catch (_) {
      // The active session is still valid; telemetry can arrive later.
    }
  };

  const disconnect = async () => {
    if (iotMonitoring?.monitoringSessionId) {
      try { await intelligenceService.stopTelemetrySession(iotMonitoring.monitoringSessionId); } catch (_) { /* keep UI usable */ }
    }
    setIotMonitoring(null);
    setMessage('IoT capture disabled for this report.');
  };

  return (
    <div className="report-step-card" style={{ marginTop: 16, border: '1px solid #DDE7E2', background: '#FCFFFD' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <div>
          <span className="farmer-eyebrow">OPTIONAL LIVE EVIDENCE</span>
          <h3 style={{ margin: '4px 0', color: '#0F172A', fontSize: '1rem' }}>📡 IoT Sensor Connected?</h3>
          <p style={{ margin: 0, color: '#64748B', fontSize: '0.8rem', lineHeight: 1.45 }}>
            If the selected animal is being monitored now, capture its latest sensor readings with this health report.
          </p>
        </div>
        <span style={{ borderRadius: 999, padding: '6px 10px', fontSize: 12, fontWeight: 800, background: connected ? '#ECFDF5' : '#F8FAFC', color: connected ? '#047857' : '#64748B', border: `1px solid ${connected ? '#A7F3D0' : '#CBD5E1'}` }}>
          {connected ? '🟢 Connected' : '⚪ Not connected'}
        </span>
      </div>

      {selectedAnimalIds.length !== 1 ? (
        <div style={{ marginTop: 12, padding: 12, borderRadius: 10, background: '#FFF7ED', border: '1px solid #FED7AA', color: '#9A3412', fontSize: 12, lineHeight: 1.45 }}>
          Select exactly one animal to capture animal-specific IoT readings. This prevents telemetry from one animal being attached to another animal's report.
        </div>
      ) : (
        <>
          <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {!connected ? (
              <button type="button" onClick={() => setConnectorOpen(true)} style={{ border: 0, borderRadius: 10, padding: '10px 14px', background: '#059669', color: '#fff', fontWeight: 900, cursor: 'pointer' }}>🔗 Connect IoT Sensor</button>
            ) : (
              <>
                <button type="button" onClick={refresh} style={{ border: '1px solid #A7F3D0', borderRadius: 10, padding: '9px 13px', background: '#ECFDF5', color: '#047857', fontWeight: 800, cursor: 'pointer' }}>{loading ? 'Refreshing…' : '↻ Refresh Reading'}</button>
                <button type="button" onClick={disconnect} style={{ border: '1px solid #CBD5E1', borderRadius: 10, padding: '9px 13px', background: '#fff', color: '#475569', fontWeight: 800, cursor: 'pointer' }}>Disconnect</button>
              </>
            )}
          </div>

          {connected && (
            <div style={{ marginTop: 12, padding: 12, borderRadius: 10, background: '#F8FAFC', fontSize: 12, color: '#475569' }}>
              <strong>Sensor:</strong> {iotMonitoring?.deviceName || iotMonitoring?.deviceId || 'IoT sensor'} &nbsp;•&nbsp;
              <strong>Transport:</strong> {iotMonitoring?.transport === 'WIFI' ? 'Wi-Fi' : 'Bluetooth'}
              <div style={{ marginTop: 8, display: 'grid', gridTemplateColumns: species === 'Poultry' ? '1fr' : 'repeat(3,minmax(0,1fr))', gap: 8 }}>
                <div><strong>🌡 {telemetry?.temperature ?? '—'} °C</strong></div>
                {species !== 'Poultry' && <div><strong>❤️ {telemetry?.heartRate ?? '—'} bpm</strong></div>}
                {species !== 'Poultry' && <div><strong>🐾 {telemetry?.movement ?? '—'}</strong></div>}
              </div>
              <div style={{ marginTop: 7, color: '#64748B' }}>{telemetry?.timestamp ? `Captured: ${new Date(telemetry.timestamp).toLocaleString('en-IN')}` : 'Waiting for the next simulator/physical-sensor reading…'}</div>
            </div>
          )}
        </>
      )}

      {message && <div style={{ marginTop: 9, color: '#64748B', fontSize: 11 }}>{message}</div>}

      <IoTDeviceConnector
        animalId={animalId}
        species={species}
        isOpen={connectorOpen}
        onClose={() => setConnectorOpen(false)}
        onConnected={handleConnected}
      />
    </div>
  );
};

export default IoTReportCaptureCard;
