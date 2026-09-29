import React, { useEffect, useState } from 'react';
import { intelligenceService } from '../../../services/intelligenceService';

const DEVICE = {
  id: 'JR-SENSOR-001',
  name: 'JeevRaksha IoT Sensor Simulator',
  subtitle: 'Virtual BLE neckband for prototype demonstration',
};

const IoTDeviceConnector = ({ animalId, species, isOpen, onClose, onConnected }) => {
  const [transport, setTransport] = useState('BLUETOOTH');
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState('');
  const [active, setActive] = useState(null);

  useEffect(() => {
    if (!isOpen || !animalId) return;
    let cancelled = false;
    intelligenceService.activeTelemetrySession(animalId)
      .then((session) => { if (!cancelled) setActive(session || null); })
      .catch(() => { if (!cancelled) setActive(null); });
    return () => { cancelled = true; };
  }, [animalId, isOpen]);

  if (!isOpen) return null;

  const connect = async () => {
    try {
      setConnecting(true);
      setError('');
      const session = await intelligenceService.startTelemetrySession({
        animalId,
        deviceId: DEVICE.id,
        deviceName: DEVICE.name,
        transport,
        source: 'SIMULATOR',
      });
      setActive(session);
      onConnected?.(session);
    } catch (err) {
      setError(err?.message || 'Unable to start monitoring.');
    } finally {
      setConnecting(false);
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 12000, background: 'rgba(15,23,42,0.58)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div style={{ width: '100%', maxWidth: 520, background: '#fff', borderRadius: 18, boxShadow: '0 24px 60px rgba(15,23,42,.25)', overflow: 'hidden' }}>
        <div style={{ padding: '18px 20px', background: 'linear-gradient(135deg,#059669,#047857)', color: '#fff' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <div style={{ fontSize: 16, fontWeight: 900 }}>Connect IoT Sensor</div>
              <div style={{ marginTop: 4, fontSize: 12, opacity: .9 }}>Start a temporary monitoring session for this animal.</div>
            </div>
            <button type="button" onClick={onClose} style={{ border: 0, background: 'rgba(255,255,255,.18)', color: '#fff', borderRadius: 999, width: 32, height: 32, cursor: 'pointer' }}>✕</button>
          </div>
        </div>

        <div style={{ padding: 20 }}>
          <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            {['BLUETOOTH', 'WIFI'].map((value) => (
              <button key={value} type="button" onClick={() => setTransport(value)} style={{ flex: 1, padding: '10px 12px', borderRadius: 10, border: `1px solid ${transport === value ? '#059669' : '#CBD5E1'}`, background: transport === value ? '#ECFDF5' : '#fff', color: transport === value ? '#047857' : '#475569', fontWeight: 800, cursor: 'pointer' }}>
                {value === 'BLUETOOTH' ? '🔵 Bluetooth' : '📶 Wi-Fi'}
              </button>
            ))}
          </div>

          <div style={{ fontSize: 12, color: '#64748B', marginBottom: 8, fontWeight: 800 }}>AVAILABLE DEVICES</div>
          <button type="button" onClick={connect} disabled={connecting} style={{ width: '100%', textAlign: 'left', border: '1px solid #A7F3D0', background: '#F0FDF4', borderRadius: 13, padding: 14, cursor: connecting ? 'wait' : 'pointer' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <div>
                <div style={{ fontWeight: 900, color: '#0F172A' }}>📡 {DEVICE.name}</div>
                <div style={{ marginTop: 4, fontSize: 12, color: '#64748B' }}>{DEVICE.subtitle}</div>
                <div style={{ marginTop: 6, fontSize: 11, color: '#047857', fontWeight: 800 }}>Device ID: {DEVICE.id}</div>
              </div>
              <span style={{ color: '#047857', fontWeight: 900 }}>{connecting ? 'Connecting…' : active ? 'Connected' : 'Connect →'}</span>
            </div>
          </button>

          <div style={{ marginTop: 14, padding: 12, borderRadius: 10, background: '#F8FAFC', color: '#64748B', fontSize: 12, lineHeight: 1.5 }}>
            <strong style={{ color: '#334155' }}>{transport === 'BLUETOOTH' ? 'Bluetooth' : 'Wi-Fi'} mode:</strong> the current prototype lists the virtual JeevRaksha simulator here. A physical sensor can later appear in this same selection flow without changing the monitoring/report pipeline.
          </div>

          {error && <div style={{ marginTop: 12, padding: 10, borderRadius: 9, background: '#FEF2F2', color: '#991B1B', fontSize: 12 }}>{error}</div>}
        </div>
      </div>
    </div>
  );
};

export default IoTDeviceConnector;
