import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { intelligenceService } from '../../../services/intelligenceService';
import IoTDeviceConnector from './IoTDeviceConnector';

const isNumber = (value) => Number.isFinite(Number(value));
const numberOrNull = (value) => (isNumber(value) ? Number(value) : null);

const normalizeSpecies = (value = '') => {
  const species = String(value).trim().toLowerCase();
  if (species.includes('buffalo')) return 'Buffalo';
  if (species.includes('goat')) return 'Goat';
  if (species.includes('sheep')) return 'Sheep';
  if (species.includes('poultry') || species.includes('chicken') || species.includes('hen') || species.includes('bird')) return 'Poultry';
  return 'Cattle';
};

const formatTime = (value) => {
  if (!value) return 'Not available';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not available';
  return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
};

const formatNumber = (value, decimals = 1) => {
  const n = numberOrNull(value);
  return n == null ? '—' : n.toFixed(decimals);
};

const formatDeviation = (value, decimals = 1) => {
  const n = numberOrNull(value);
  if (n == null) return 'Not enough data';
  return `${n > 0 ? '+' : ''}${n.toFixed(decimals)}`;
};

const signalValues = (rows, signal) =>
  rows
    .map((row) => numberOrNull(row?.[signal]))
    .filter((value) => value != null)
    .slice()
    .reverse();

const MiniTrend = ({ rows, signal, label, unit = '', digits = 1 }) => {
  const values = signalValues(rows, signal);
  if (values.length < 2) {
    return (
      <div style={{ color: '#94A3B8', fontSize: '0.76rem', padding: '16px 0' }}>
        Waiting for more telemetry points…
      </div>
    );
  }

  const width = 320;
  const height = 92;
  const padding = 8;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const points = values.map((value, index) => {
    const x = padding + (index / Math.max(values.length - 1, 1)) * (width - padding * 2);
    const y = height - padding - ((value - min) / span) * (height - padding * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');

  const latest = values[0];

  return (
    <div style={{ border: '1px solid #E2E8F0', borderRadius: '12px', padding: '12px', background: '#FFFFFF' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', marginBottom: '8px' }}>
        <strong style={{ color: '#0F172A', fontSize: '0.84rem' }}>{label}</strong>
        <span style={{ color: '#047857', fontWeight: 800, fontSize: '0.78rem' }}>
          {formatNumber(latest, digits)}{unit}
        </span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="92" role="img" aria-label={`${label} telemetry trend`}>
        <line x1="8" y1="84" x2="312" y2="84" stroke="#E2E8F0" strokeWidth="1" />
        <polyline points={points} fill="none" stroke="#059669" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
};

const MetricCard = ({ icon, label, value, unit, deviation, reference }) => (
  <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '14px' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: '7px', color: '#64748B', fontSize: '0.76rem', fontWeight: 800 }}>
      <span style={{ fontSize: '1.05rem' }}>{icon}</span>
      {label}
    </div>
    <div style={{ marginTop: '7px', color: '#0F172A', fontSize: '1.25rem', fontWeight: 900 }}>
      {value == null ? '—' : value} <span style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700 }}>{unit}</span>
    </div>
    <div style={{ marginTop: '5px', fontSize: '0.72rem', color: deviation != null ? '#047857' : '#64748B', fontWeight: 700 }}>
      {deviation != null ? `Baseline Δ ${formatDeviation(deviation, label === 'Temperature' ? 2 : 1)} ${unit}` : reference != null ? `Reference ${formatNumber(reference, label === 'Temperature' ? 1 : 1)} ${unit}` : 'Baseline: collecting data'}
    </div>
  </div>
);

const IoTMonitoringCard = ({ animalId, species: speciesProp }) => {
  const species = normalizeSpecies(speciesProp);
  const poultry = species === 'Poultry';
  const [fingerprint, setFingerprint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [session, setSession] = useState(null);
  const [connectorOpen, setConnectorOpen] = useState(false);
  const [clearing, setClearing] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (!animalId) {
      setFingerprint(null);
      setLoading(false);
      return;
    }
    try {
      if (silent) setRefreshing(true); else setLoading(true);
      setError('');
      const result = await intelligenceService.animalFingerprint(animalId);
      setFingerprint(result || null);
    } catch (err) {
      console.error('[IoTMonitoringCard] Failed to load animal telemetry:', err);
      setError(err?.message || 'Unable to load IoT monitoring data.');
      if (!silent) setFingerprint(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [animalId]);

  useEffect(() => {
    load(false);
    intelligenceService.activeTelemetrySession(animalId).then((value) => setSession(value?.status === 'ACTIVE' ? value : null)).catch(() => setSession(null));
    if (!animalId) return undefined;
    const timer = window.setInterval(() => load(true), 5000);
    return () => window.clearInterval(timer);
  }, [animalId, load]);

  const historyRows = useMemo(() => (Array.isArray(fingerprint?.recentSignals) ? fingerprint.recentSignals : []).slice(0, 30), [fingerprint]);
  const telemetryRows = useMemo(() => {
    if (!session?.startedAt) return [];
    const startedAt = new Date(session.startedAt).getTime();
    if (!Number.isFinite(startedAt)) return [];
    return historyRows.filter((row) => {
      const timestamp = new Date(row?.timestamp || '').getTime();
      return Number.isFinite(timestamp) && timestamp >= startedAt;
    });
  }, [historyRows, session?.startedAt]);

  const latest = session ? (telemetryRows[0] || null) : null;
  const hasTelemetry = Boolean(latest || telemetryRows.length);
  const hasSavedTelemetry = historyRows.length > 0;
  const risk = fingerprint?.riskHistory?.[0] || null;
  const baselines = fingerprint?.baselines || {};

  const temperature = numberOrNull(latest?.temperature);
  const heartRate = numberOrNull(latest?.heartRate);
  const movement = numberOrNull(latest?.movement);

  const temperatureDeviation = numberOrNull(baselines.temperature?.deviation?.deviation);
  const heartRateDeviation = numberOrNull(baselines.heartRate?.deviation?.deviation);
  const movementDeviation = numberOrNull(baselines.movement?.deviation?.deviation);

  const tempReference = numberOrNull(baselines.temperature?.reference?.value);
  const heartReference = numberOrNull(baselines.heartRate?.reference?.value);
  const movementReference = numberOrNull(baselines.movement?.reference?.value);

  const stopMonitoring = async () => {
    if (!session?._id) return;
    try {
      await intelligenceService.stopTelemetrySession(session._id);
      setSession(null);
      await load(false);
    } catch (err) {
      setError(err?.message || 'Unable to stop monitoring.');
    }
  };

  const clearSensorData = async () => {
    if (!animalId || clearing) return;
    const confirmed = window.confirm('Clear all saved IoT sensor readings for this animal? Submitted health-report evidence will not be changed.');
    if (!confirmed) return;
    try {
      setClearing(true);
      await intelligenceService.clearTelemetryData(animalId);
      setFingerprint(null);
      setSession(null);
      setError('');
      await load(false);
    } catch (err) {
      setError(err?.message || 'Unable to clear IoT sensor data.');
    } finally {
      setClearing(false);
    }
  };

  const handleConnected = (nextSession) => {
    setSession(nextSession);
    setConnectorOpen(false);
    load(false);
  };

  return (
    <section style={{ background: '#FFFFFF', border: '1px solid #DDE7E2', borderRadius: '14px', padding: '18px 20px', boxShadow: '0 3px 12px rgba(15, 23, 42, 0.03)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap', marginBottom: '14px' }}>
        <div>
          <h4 style={{ margin: 0, color: '#0F172A', fontSize: '1rem', fontWeight: 800 }}>📡 IoT Monitoring</h4>
          <p style={{ margin: '4px 0 0', color: '#64748B', fontSize: '0.78rem' }}>
            Live monitoring for this animal through a temporary reusable-sensor session.
          </p>
        </div>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: hasTelemetry ? '#ECFDF5' : '#F8FAFC', color: hasTelemetry ? '#047857' : '#64748B', border: `1px solid ${hasTelemetry ? '#A7F3D0' : '#CBD5E1'}`, borderRadius: '999px', padding: '6px 10px', fontSize: '0.74rem', fontWeight: 800 }}>
          <span>{hasTelemetry ? '🟢' : '⚪'}</span>
          {hasTelemetry ? 'Telemetry available' : 'No telemetry yet'}
        </span>
      </div>

      {loading ? (
        <div style={{ background: '#F8FAFC', borderRadius: '10px', padding: '16px', color: '#64748B', fontSize: '0.82rem' }}>Loading IoT monitoring data…</div>
      ) : error && !hasTelemetry ? (
        <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '10px', padding: '12px 14px', color: '#991B1B', fontSize: '0.82rem' }}>
          {error}
        </div>
      ) : !hasTelemetry ? (
        <div>
          <div style={{ background: session ? '#ECFDF5' : '#F8FAFC', border: `1px ${session ? 'solid' : 'dashed'} ${session ? '#A7F3D0' : '#CBD5E1'}`, borderRadius: '12px', padding: '16px', color: '#475569', fontSize: '0.82rem', lineHeight: 1.5 }}>
            {session ? (
              <><strong style={{ color: '#047857' }}>🟢 Monitoring session active.</strong> Waiting for the simulator/physical sensor to send the first reading.</>
            ) : (
              <>No active monitoring session. Start monitoring, choose Bluetooth/Wi-Fi, then select the available sensor.</>
            )}
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
            <button type="button" onClick={() => setConnectorOpen(true)} style={{ border: 0, borderRadius: 10, padding: '10px 14px', background: '#059669', color: '#fff', fontWeight: 900, cursor: 'pointer' }}>{session ? 'Change / Reconnect Sensor' : '▶ Start Monitoring'}</button>
            {session && <button type="button" onClick={stopMonitoring} style={{ border: '1px solid #CBD5E1', borderRadius: 10, padding: '10px 14px', background: '#fff', color: '#475569', fontWeight: 800, cursor: 'pointer' }}>Stop Monitoring</button>}
            {hasSavedTelemetry && <button type="button" onClick={clearSensorData} disabled={clearing} style={{ border: '1px solid #FECACA', borderRadius: 10, padding: '10px 14px', background: '#FEF2F2', color: '#B91C1C', fontWeight: 800, cursor: clearing ? 'wait' : 'pointer' }}>{clearing ? 'Clearing…' : '🗑️ Clear Sensor Data'}</button>}
          </div>
        </div>
      ) : (
        <>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
            {hasSavedTelemetry && <button type="button" onClick={clearSensorData} disabled={clearing} style={{ border: '1px solid #FECACA', borderRadius: 9, padding: '7px 10px', background: '#FEF2F2', color: '#B91C1C', fontWeight: 800, cursor: clearing ? 'wait' : 'pointer' }}>{clearing ? 'Clearing…' : '🗑️ Clear Sensor Data'}</button>}
            <button type="button" onClick={() => setConnectorOpen(true)} style={{ border: '1px solid #A7F3D0', borderRadius: 9, padding: '7px 10px', background: '#ECFDF5', color: '#047857', fontWeight: 800, cursor: 'pointer' }}>🔗 Sensor Connection</button>
            {session && <button type="button" onClick={stopMonitoring} style={{ border: '1px solid #CBD5E1', borderRadius: 9, padding: '7px 10px', background: '#fff', color: '#475569', fontWeight: 800, cursor: 'pointer' }}>Stop</button>}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', marginBottom: '12px', padding: '10px 12px', background: '#F8FAFC', borderRadius: '10px' }}>
            <span style={{ color: '#475569', fontSize: '0.78rem' }}><strong>Sensor:</strong> {latest?.deviceId || 'Unknown device'}</span>
            <span style={{ color: '#475569', fontSize: '0.78rem' }}><strong>Last update:</strong> {formatTime(latest?.timestamp)}</span>
            <span style={{ color: '#475569', fontSize: '0.78rem' }}><strong>Source:</strong> {latest?.source === 'IOT' ? 'IoT' : latest?.source || 'Telemetry'}</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: poultry ? '1fr' : 'repeat(3, minmax(0, 1fr))', gap: '10px' }}>
            <MetricCard icon="🌡️" label="Temperature" value={formatNumber(temperature, 2)} unit="°C" deviation={temperatureDeviation} reference={tempReference} />
            {!poultry && <MetricCard icon="❤️" label="Heart Rate" value={formatNumber(heartRate, 1)} unit="bpm" deviation={heartRateDeviation} reference={heartReference} />}
            {!poultry && <MetricCard icon="🐾" label="Movement" value={formatNumber(movement, 1)} unit="index" deviation={movementDeviation} reference={movementReference} />}
          </div>

          <div style={{ marginTop: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', marginBottom: '9px' }}>
              <strong style={{ color: '#0F172A', fontSize: '0.88rem' }}>Telemetry Trends</strong>
              <span style={{ color: '#94A3B8', fontSize: '0.7rem' }}>{refreshing ? 'Updating…' : 'Auto-refresh: 5s'}</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: poultry ? '1fr' : 'repeat(3, minmax(0, 1fr))', gap: '10px' }}>
              <MiniTrend rows={telemetryRows} signal="temperature" label="Temperature" unit=" °C" digits={2} />
              {!poultry && <MiniTrend rows={telemetryRows} signal="heartRate" label="Heart Rate" unit=" bpm" digits={1} />}
              {!poultry && <MiniTrend rows={telemetryRows} signal="movement" label="Movement" unit="" digits={1} />}
            </div>
          </div>

          {risk && (
            <div style={{ marginTop: '14px', background: '#FFF7ED', border: '1px solid #FED7AA', borderRadius: '12px', padding: '13px 14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
                <strong style={{ color: '#9A3412', fontSize: '0.86rem' }}>🧠 Latest Disease-Risk Result</strong>
                <span style={{ color: '#9A3412', fontSize: '0.76rem', fontWeight: 800 }}>{risk.priority || risk.risk || 'Risk result available'}</span>
              </div>
              <div style={{ marginTop: '5px', color: '#7C2D12', fontSize: '0.77rem', lineHeight: 1.45 }}>
                {risk.predictedDisease ? `Prediction: ${risk.predictedDisease}. ` : ''}
                IoT telemetry is available to the risk pipeline for this animal. The result is decision support and does not replace veterinary diagnosis.
              </div>
            </div>
          )}

          <div style={{ marginTop: '14px', borderTop: '1px solid #E2E8F0', paddingTop: '12px' }}>
            <strong style={{ color: '#0F172A', fontSize: '0.84rem' }}>Recent readings</strong>
            <div style={{ overflowX: 'auto', marginTop: '8px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.74rem' }}>
                <thead>
                  <tr style={{ background: '#F8FAFC', color: '#64748B' }}>
                    <th style={{ textAlign: 'left', padding: '8px' }}>Time</th>
                    <th style={{ textAlign: 'right', padding: '8px' }}>Temp</th>
                    {!poultry && <th style={{ textAlign: 'right', padding: '8px' }}>HR</th>}
                    {!poultry && <th style={{ textAlign: 'right', padding: '8px' }}>Movement</th>}
                  </tr>
                </thead>
                <tbody>
                  {telemetryRows.slice(0, 8).map((row) => (
                    <tr key={`${row._id || row.clientSubmissionId || row.timestamp}-${row.deviceId}`} style={{ borderTop: '1px solid #EEF2F7' }}>
                      <td style={{ padding: '8px', color: '#475569' }}>{formatTime(row.timestamp)}</td>
                      <td style={{ padding: '8px', textAlign: 'right', fontWeight: 700, color: '#0F172A' }}>{formatNumber(row.temperature, 2)} °C</td>
                      {!poultry && <td style={{ padding: '8px', textAlign: 'right', color: '#0F172A' }}>{formatNumber(row.heartRate, 1)}</td>}
                      {!poultry && <td style={{ padding: '8px', textAlign: 'right', color: '#0F172A' }}>{formatNumber(row.movement, 1)}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
      <IoTDeviceConnector
        animalId={animalId}
        species={species}
        isOpen={connectorOpen}
        onClose={() => setConnectorOpen(false)}
        onConnected={handleConnected}
      />
    </section>
  );
};

export default IoTMonitoringCard;
