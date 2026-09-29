import React from 'react';
import SystemLayout from './SystemLayout';
import UnifiedProfileSettings from '../../components/common/UnifiedProfileSettings';

export default function SystemProfile(){
  return <SystemLayout title="Profile & Settings" subtitle="Manage your administrator account and workspace preferences."><UnifiedProfileSettings roleKey="system"/></SystemLayout>;
}
