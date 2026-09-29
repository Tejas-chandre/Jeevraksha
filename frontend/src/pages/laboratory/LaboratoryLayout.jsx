import React from 'react';
import LaboratorySidebar from './LaboratorySidebar';
import LaboratoryHeader from './LaboratoryHeader';
import './Laboratory.css';

const LaboratoryLayout = ({ children, activePath, title, subtitle, icon, dashboard = false, action }) => <div className="jr-laboratory-shell"><LaboratorySidebar activePath={activePath}/><main className="jr-laboratory-main"><LaboratoryHeader title={title} subtitle={subtitle} icon={icon} dashboard={dashboard} action={action}/><div className="jr-lab-page">{children}</div></main></div>;
export default LaboratoryLayout;
