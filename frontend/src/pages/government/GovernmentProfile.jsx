import React from 'react';
import GovernmentLayout from './components/GovernmentLayout';
import UnifiedProfileSettings from '../../components/common/UnifiedProfileSettings';

export default function GovernmentProfile(){
  return <GovernmentLayout title="Profile & Settings" subtitle="Manage your authenticated government account and workspace preferences."><UnifiedProfileSettings roleKey="government"/></GovernmentLayout>;
}
