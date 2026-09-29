import React,{useEffect,useState} from 'react';
import { KeyRound, ShieldCheck } from 'lucide-react';
import SystemLayout from './SystemLayout';
import { PageCard, EmptyState } from './SystemUI';
import systemDataService from '../../services/systemDataService';
export default function RoleManagement(){const[roles,setRoles]=useState([]);useEffect(()=>{systemDataService.roles().then(x=>setRoles(x.items||[])).catch(()=>setRoles([]))},[]);return <SystemLayout title="Roles & Permissions" subtitle="Control role-based access without mixing operational permissions between user roles."><PageCard title="Role-based access control" description="Backend-defined role boundaries used by the authenticated API.">{roles.length?<div className="sys-role-grid">{roles.map(x=><div className="sys-role-card" key={x.role}><span className="sys-role-icon"><ShieldCheck size={19}/></span><div><strong>{x.role}</strong><small>{(x.permissions||[]).join(' • ')}</small></div><KeyRound size={16}/></div>)}</div>:<EmptyState icon={KeyRound} title="No permission definitions" description="The RBAC endpoint returned no roles." />}</PageCard></SystemLayout>}
