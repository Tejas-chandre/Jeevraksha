import React from 'react';
import LaboratoryLayout from './LaboratoryLayout';
import UnifiedProfileSettings from '../../components/common/UnifiedProfileSettings';

export default function LabProfileSettings(){
  return <LaboratoryLayout activePath="/laboratory/profile-settings" title="Profile & Settings" subtitle="Manage your JeevRaksha account and laboratory workspace preferences." icon="👤"><UnifiedProfileSettings roleKey="laboratory"/></LaboratoryLayout>;
}
