import React,{useEffect,useMemo,useState} from 'react';
import GovernmentLayout from './components/GovernmentLayout';
import {Panel,Filters,DataTable} from './components/GovernmentPrimitives';
import governmentData from './services/governmentDataService';

export default function DistrictOverview(){
  const[data,setData]=useState([]);const[filters,setFilters]=useState({district:'',block:'',village:''});const[options,setOptions]=useState({district:[],block:[],village:[]});const[error,setError]=useState('');
  useEffect(()=>{let live=true;setError('');governmentData.districts(filters).then(x=>{if(!live)return;setData(x.items||[]);setOptions(x.filters||{district:[],block:[],village:[]})}).catch(e=>{if(live){setData([]);setError(e?.message||'Unable to load district intelligence.')}});return()=>{live=false}},[filters.district,filters.block,filters.village]);
  const filterConfig=useMemo(()=>['district','block','village'].map(key=>({key,label:key[0].toUpperCase()+key.slice(1),value:filters[key],options:options[key]||[]})),[filters,options]);
  const change=(key,value)=>setFilters(prev=>{const next={...prev,[key]:value};if(key==='district'){next.block='';next.village=''}if(key==='block')next.village='';return next});
  return <GovernmentLayout title="District Intelligence" subtitle="Compare livestock-health signals across the administrative hierarchy."><Panel title="District / Block / Village overview" subtitle="Filters are populated from the live locations available in the surveillance database."><Filters filters={filterConfig} onChange={change}/>{error&&<div className="gov-profile-message error">{error}</div>}<DataTable columns={[{key:'district',label:'District'},{key:'block',label:'Block'},{key:'village',label:'Village'},{key:'cases',label:'Health cases'},{key:'mortality',label:'Mortality'},{key:'risk',label:'Risk'}]} rows={data}/></Panel></GovernmentLayout>
}
