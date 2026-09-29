import React,{useEffect,useState} from 'react';
import { Activity, Database, LockKeyhole, ServerCog } from 'lucide-react';
import SystemLayout from './SystemLayout';
import { PageCard, StatusRow } from './SystemUI';
import systemDataService from '../../services/systemDataService';
const icons={auth:LockKeyhole,database:Database,api:ServerCog,ml:Activity};
export default function SystemMonitoring(){const[items,setItems]=useState([]);useEffect(()=>{systemDataService.monitoring().then(x=>setItems(x.items||[])).catch(()=>setItems([]))},[]);return <SystemLayout title="System Monitoring" subtitle="Monitor the health of authentication, database and platform services from one place."><PageCard title="Service health" description="Live status from the JeevRaksha backend."><div className="sys-status-list">{items.map(x=><StatusRow key={x.key} icon={icons[x.key]||Activity} name={x.name} description={x.description} detail={x.detail} status={x.status}/>)}</div></PageCard></SystemLayout>}
