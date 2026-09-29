import React, { useMemo } from 'react';

export function EmptyState({ title='No live data available', text='This view will populate automatically when the connected operational records are available.' }) {
  return <div className="gov-empty"><div className="gov-empty-icon">⌁</div><h3>{title}</h3><p>{text}</p></div>;
}

export function PageIntro({children}) { return <div className="gov-page-intro">{children}</div>; }

export function KpiGrid({items}) {
  return <div className="gov-kpis">{items.map((x,i)=><button key={x.key || i} className="gov-kpi" onClick={x.onClick} type="button"><span className="gov-kpi-icon">{x.icon}</span><div className="gov-kpi-body"><strong>{x.value ?? '—'}</strong><span className="gov-kpi-label">{x.label}</span><small>{x.note || 'Live database value'}</small></div></button>)}</div>;
}

export function Panel({title,subtitle,action,children,className=''}) {
  return <section className={`gov-panel ${className}`}><div className="gov-panel-head"><div><h2>{title}</h2>{subtitle&&<p>{subtitle}</p>}</div>{action}</div>{children}</section>;
}

export function DataTable({columns,rows=[]}) {
  if(!rows.length) return <EmptyState title="No records available" text="No live records match the current view."/>;
  return <div className="gov-table-wrap"><table className="gov-table"><thead><tr>{columns.map(c=><th key={c.key}>{c.label}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={r.id||i}>{columns.map(c=><td key={c.key}>{c.render ? c.render(r[c.key],r) : (r[c.key] ?? '—')}</td>)}</tr>)}</tbody></table></div>;
}

export function Filters({filters=[],onChange}) {
  return <div className="gov-filters">{filters.map(f=><label key={f.key}>{f.label}<select value={f.value || ''} onChange={e=>onChange?.(f.key,e.target.value)}><option value="">All</option>{(f.options||[]).map(o=><option value={o.value ?? o} key={o.value ?? o}>{o.label ?? o}</option>)}</select></label>)}</div>;
}

const palette = ['#00A651','#F59E0B','#2563EB','#DC2626','#7C3AED','#0891B2','#65A30D','#DB2777'];

const normalize = (data=[]) => data.filter(Boolean).map((item, index) => ({
  label: item.label ?? item.name ?? `Item ${index + 1}`,
  value: Number(item.value ?? item.cases ?? item.count ?? 0) || 0,
}));

function BarChart({data}) {
  const items = normalize(data);
  const max = Math.max(...items.map(x=>x.value),1);
  return <div className="gov-bar-chart">{items.map((x,i)=><div className="gov-bar-item" key={`${x.label}-${i}`} title={`${x.label}: ${x.value}`}><div className="gov-bar-track"><span style={{height:`${Math.max(6,(x.value/max)*100)}%`,background:palette[i%palette.length]}} /></div><strong>{x.value}</strong><small>{x.label}</small></div>)}</div>;
}

function DonutChart({data}) {
  const items=normalize(data); const total=items.reduce((s,x)=>s+x.value,0);
  let acc=0;
  const stops=items.map((x,i)=>{const start=total?acc/total*360:0;acc+=x.value;const end=total?acc/total*360:0;return `${palette[i%palette.length]} ${start}deg ${end}deg`;});
  const style={background:total?`conic-gradient(${stops.join(',')})`:'#E2E8F0'};
  return <div className="gov-donut-wrap"><div className="gov-donut" style={style}><div><strong>{total}</strong><small>Total</small></div></div><div className="gov-chart-legend">{items.map((x,i)=><div key={`${x.label}-${i}`}><span style={{background:palette[i%palette.length]}}/><small>{x.label}</small><strong>{x.value}</strong></div>)}</div></div>;
}

function LineChart({data}) {
  const raw=(data||[]).filter(Boolean);
  const keys=useMemo(()=>{
    const sample=raw[0]||{};
    const preferred=['value','cases','mortality'].filter(k=>sample[k]!==undefined);
    return preferred.length?preferred:['value'];
  },[raw]);
  if(!raw.length) return null;
  const width=620,height=220,pad=28;
  const values=raw.flatMap(x=>keys.map(k=>Number(x[k])||0)); const max=Math.max(...values,1);
  const pointsFor=(key)=>raw.map((x,i)=>{const px=pad+(raw.length===1?0:(i/(raw.length-1))*(width-pad*2));const py=height-pad-((Number(x[key])||0)/max)*(height-pad*2);return `${px},${py}`;}).join(' ');
  return <div className="gov-line-chart"><svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Live analytics trend"><line x1={pad} y1={height-pad} x2={width-pad} y2={height-pad} className="gov-axis"/><line x1={pad} y1={pad} x2={pad} y2={height-pad} className="gov-axis"/>{keys.map((key,i)=><polyline key={key} points={pointsFor(key)} fill="none" stroke={palette[i]} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>)}{raw.map((x,i)=>{const px=pad+(raw.length===1?0:(i/(raw.length-1))*(width-pad*2));return <text key={i} x={px} y={height-5} textAnchor="middle" className="gov-svg-label">{String(x.label||'').slice(0,8)}</text>})}</svg><div className="gov-line-legend">{keys.map((key,i)=><span key={key}><i style={{background:palette[i]}}/>{key==='value'?'Value':key[0].toUpperCase()+key.slice(1)}</span>)}</div></div>;
}

export function ChartPlaceholder({title,kind='line',data=[]}) {
  const hasData = Array.isArray(data) && data.some((x)=>Number(x?.value ?? x?.cases ?? x?.mortality ?? 0) !== 0);
  return <div className="gov-chart-live">{hasData ? (kind==='pie'?<DonutChart data={data}/>:kind==='bar'?<BarChart data={data}/>:<LineChart data={data}/>) : <div className="gov-chart-empty-state"><span>◌</span><strong>{title}</strong><small>Live analytics will appear when operational records are available.</small></div>}</div>;
}
