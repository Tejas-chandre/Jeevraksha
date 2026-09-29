import React,{useEffect,useState} from 'react';
import GovernmentLayout from './components/GovernmentLayout';
import {Panel,Filters,DataTable,ChartPlaceholder} from './components/GovernmentPrimitives';
import governmentData from './services/governmentDataService';
export default function DiseaseSurveillance(){
 const[data,setData]=useState({items:[],charts:{}});const[filters,setFilters]=useState({});
 useEffect(()=>{governmentData.surveillance(filters).then(x=>setData(x||{items:[],charts:{}})).catch(()=>setData({items:[],charts:{}}))},[JSON.stringify(filters)]);
 return <GovernmentLayout title="Disease Surveillance" subtitle="Monitor suspected and confirmed disease activity and emerging clusters.">
  <div className="gov-grid-2"><Panel title="Disease trend"><ChartPlaceholder title="Live disease trend" data={data.charts?.trend||[]}/></Panel><Panel title="Case distribution"><ChartPlaceholder title="Live disease distribution" kind="bar" data={data.charts?.distribution||[]}/></Panel></div>
  <Panel title="Surveillance records"><Filters filters={[]} onChange={(k,v)=>setFilters({...filters,[k]:v})}/><DataTable columns={[{key:'disease',label:'Disease / signal'},{key:'location',label:'Location'},{key:'species',label:'Species'},{key:'suspected',label:'Suspected'},{key:'confirmed',label:'Confirmed'},{key:'severity',label:'Severity'}]} rows={data.items||[]}/></Panel>
 </GovernmentLayout>
}
