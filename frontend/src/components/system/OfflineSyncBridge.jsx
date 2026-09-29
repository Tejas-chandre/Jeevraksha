import { useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { drainOfflineQueue } from '../../services/offlineQueueService';
import { farmerDataService } from '../../services/farmerDataService';

const OfflineSyncBridge = () => {
  const { user } = useAuth();

  useEffect(() => {
    if (!user?.id) return undefined;
    let disposed = false;
    const sync = async () => {
      if (disposed || !navigator.onLine) return;
      try {
        await drainOfflineQueue({
          userId: user.id,
          processors: {
            HEALTH_REPORT: (item) => farmerDataService.submitHealthReport(user.id, item.payload, { fromOfflineQueue: true, clientSubmissionId: item.clientSubmissionId }),
            MORTALITY_REPORT: (item) => farmerDataService.submitMortalityReport(user.id, item.payload, { fromOfflineQueue: true, clientSubmissionId: item.clientSubmissionId }),
          },
        });
      } catch (error) {
        console.warn('[JeevRaksha] Offline queue sync deferred:', error?.message || error);
      }
    };
    const timer = window.setInterval(sync, 30000);
    window.addEventListener('online', sync);
    sync();
    return () => {
      disposed = true;
      window.clearInterval(timer);
      window.removeEventListener('online', sync);
    };
  }, [user?.id]);

  return null;
};

export default OfflineSyncBridge;
