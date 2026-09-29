import React,{useEffect,useState} from 'react';
import { Activity, ClipboardList, Database, KeyRound, UsersRound, ShieldCheck } from 'lucide-react';
import SystemLayout from './SystemLayout';
import { MetricCard, PageCard, EmptyState, StatusRow } from './SystemUI';
import systemDataService from '../../services/systemDataService';

export default function SystemAuthorityDashboard() {
  const [data,setData]=useState({metrics:{},services:[],roleCounts:[]}); const [error,setError]=useState('');
  useEffect(()=>{systemDataService.overview().then(setData).catch(e=>setError(e.message))},[]);
  return <SystemLayout title="System Administration Dashboard" subtitle="Platform-wide access control, security, service health and administrative oversight.">
    {error&&<div className="sys-error">{error}</div>}
    <div className="sys-metrics-grid">
      <MetricCard icon={UsersRound} value={data.metrics?.users} label="System users" description="Live registered accounts" />
      <MetricCard icon={KeyRound} value={data.metrics?.roles} label="Roles & permissions" description="Current access configuration" />
      <MetricCard icon={Database} value={data.metrics?.records} label="Operational records" description="MongoDB workflow records" />
      <MetricCard icon={ClipboardList} value={data.metrics?.auditEvents} label="Audit activity" description="Recorded administrative events" />
    </div>
    <div className="sys-two-col">
      <PageCard title="Users by role" description="Current account distribution across JeevRaksha.">
        {data.roleCounts?.length?<div className="sys-status-list">{data.roleCounts.map(x=><div className="sys-status-row" key={x.role}><span className="sys-status-icon"><UsersRound size={18}/></span><div><strong>{x.role}</strong><small>Registered accounts</small></div><span className="sys-status-pending ok">{x.count}</span></div>)}</div>:<EmptyState icon={Database} title="No platform data" description="Role distribution will appear when accounts exist." />}
      </PageCard>
      <PageCard title="Security & service health" description="Live backend status for core platform services.">
        <div className="sys-status-list">{(data.services||[]).map(s=><StatusRow key={s.key} icon={s.key==='auth'?ShieldCheck:s.key==='database'?Database:s.key==='ml'?Activity:KeyRound} name={s.name} description={s.detail||''} status={s.status}/>)}</div>
      </PageCard>
    </div>
  </SystemLayout>;
}
