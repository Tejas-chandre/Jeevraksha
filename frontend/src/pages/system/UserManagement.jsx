import React,{useEffect,useMemo,useState} from 'react';
import { Search, UsersRound } from 'lucide-react';
import SystemLayout from './SystemLayout';
import { PageCard, EmptyState } from './SystemUI';
import systemDataService from '../../services/systemDataService';

export default function UserManagement(){
 const[items,setItems]=useState([]);const[q,setQ]=useState('');const[role,setRole]=useState('');const[busy,setBusy]=useState('');
 const load=()=>systemDataService.users().then(x=>setItems(x.items||[])).catch(()=>setItems([]));useEffect(()=>{load()},[]);
 const filtered=useMemo(()=>items.filter(x=>(!role||x.role===role)&&(!q||[x.fullName,x.email,x.mobile,x.location].some(v=>String(v||'').toLowerCase().includes(q.toLowerCase())))),[items,q,role]);
 const toggle=async(item)=>{const next=item.status==='active'?'suspended':'active';setBusy(item.id);try{await systemDataService.updateUserStatus(item.id,next);await load()}finally{setBusy('')}};
 const roles=[...new Set(items.map(x=>x.role).filter(Boolean))];
 return <SystemLayout title="User Management" subtitle="View, verify and administer authenticated JeevRaksha users across every role."><PageCard title="Registered users" description="Live users from the central authentication database."><div className="sys-toolbar"><div className="sys-search"><Search size={17}/><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search by name, email or phone" /></div><select className="sys-select" value={role} onChange={e=>setRole(e.target.value)}><option value="">All roles</option>{roles.map(r=><option key={r}>{r}</option>)}</select></div><div className="sys-table-wrap"><table className="sys-table"><thead><tr><th>User</th><th>Role</th><th>Contact</th><th>Location</th><th>Status</th><th>Actions</th></tr></thead><tbody>{filtered.length?filtered.map(x=><tr key={x.id}><td><strong>{x.fullName}</strong><br/><small>{x.email||''}</small></td><td>{x.role}</td><td>{x.mobile||'—'}</td><td>{x.location||'—'}</td><td>{x.status}</td><td><button className="sys-outline-btn" disabled={busy===x.id} onClick={()=>toggle(x)} type="button">{busy===x.id?'Saving…':x.status==='active'?'Suspend':'Activate'}</button></td></tr>):<tr><td colSpan="6"><EmptyState icon={UsersRound} title="No user records" description="No accounts match the current search and filters." /></td></tr>}</tbody></table></div></PageCard></SystemLayout>
}
