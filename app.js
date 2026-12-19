'use strict';
const $=id=>document.getElementById(id);
const colors={Completed:'#208c82',Complete:'#208c82',Scheduled:'#648ca9',Blocked:'#dba15b','In progress':'#648ca9','Not started':'#c6d6d9',High:'#b86053',Medium:'#dba15b',Low:'#81a9ba',Overdue:'#b86053','Not overdue':'#208c82'};
const config={
 reviews:{key:'Workstream',second:'Team',filter1:'Workstream',filter2:'Team',all1:'All workstreams',all2:'All teams',statuses:['Completed','Scheduled','Blocked']},
 projects:{key:'Initiative',second:'Owner',filter1:'Initiative',filter2:'Owner',all1:'All initiatives',all2:'All owners',statuses:['Complete','In progress','Blocked','Not started']}
};
let data=null,mode='reviews',page=0;const limit=8;
const uniq=rows=>[...new Set(rows)].sort();
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pct=(a,b)=>b?Math.round(a/b*100)+'%':'n/a';
const count=(rows,p)=>rows.filter(p).length;
function options(el,values,all){el.innerHTML='<option value="">'+esc(all)+'</option>'+values.map(v=>'<option>'+esc(v)+'</option>').join('');}
function setMode(m,scroll=false){
 mode=m;page=0;
 document.querySelectorAll('[data-mode]').forEach(b=>{const sel=b.dataset.mode===m;b.classList.toggle('selected',sel);b.setAttribute('aria-pressed',String(sel))});
 if(!data)return;
 const c=config[mode],rows=data[mode];
 $('filterOneLabel').firstChild.nodeValue=c.filter1;
 $('filterTwoLabel').firstChild.nodeValue=c.filter2;
 options($('filterOne'),uniq(rows.map(r=>r[c.key])),c.all1);
 options($('filterTwo'),uniq(rows.map(r=>r[c.second])),c.all2);
 $('viewMode').innerHTML=mode==='reviews'?'<option value="reviews">Reviews</option><option value="issues">Issues</option>':'<option value="projects">Tasks</option>';
 $('search').value=''; render();
 if(scroll)document.getElementById('dashboard').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
}
function currentRows(){
 const c=config[mode],a=$('filterOne').value,b=$('filterTwo').value;
 return data[mode].filter(r=>(!a||r[c.key]===a)&&(!b||r[c.second]===b));
}
function currentIssues(rows){
 const ids=new Set(rows.map(r=>r['Review ID']));
 return data.issues.filter(r=>ids.has(r['Review ID']));
}
function kpi(label,value,detail,warning=false){
 return '<div class="kpi"><span>'+esc(label)+'</span><strong'+(warning?' class="warn"':'')+'>'+esc(value)+'</strong><small>'+esc(detail)+'</small></div>';
}
function plot(el,groups,categories,counts){
 let max=Math.max(1,...groups.map(g=>categories.reduce((s,c)=>s+counts(g,c),0)));
 el.innerHTML=groups.map(g=>{
  const parts=categories.map(c=>[c,counts(g,c)]),total=parts.reduce((s,[,n])=>s+n,0);
  const description=g+': '+parts.map(([c,n])=>c+' '+n).join(', ');
  return '<div class="bar-row"><span class="bar-label" title="'+esc(g)+'">'+esc(g)+'</span><div class="bar-rail" role="img" aria-label="'+esc(description)+'">'+parts.map(([c,n])=>'<span style="width:'+(n/max*100)+'%;background:'+colors[c]+'"></span>').join('')+'</div><span class="bar-value">'+total+'</span></div>';
 }).join('')||'<p class="empty">No records match.</p>';
}
function statusClass(v){if(['Completed','Complete','Closed','Ready','Sent','On time','No'].includes(v))return 'good';if(['Blocked','Hold','High','Yes','Open','Late'].includes(v))return 'bad';if(['Pending','Ready for retest','Medium','In progress'].includes(v))return 'hold';return ''}
const statusFields=new Set(['Status','Ready','Severity','Priority','Report','Overdue','On time']);
function render(){
 const rows=currentRows(),c=config[mode],groups=uniq(rows.map(r=>r[c.key]));
 const iss=mode==='reviews'?currentIssues(rows):[];
 if(mode==='reviews'){
  const done=count(rows,r=>r.Status==='Completed'),ready=count(rows,r=>r.Ready==='Hold'),open=iss.filter(r=>r.Status!=='Closed'),onTime=count(rows,r=>r['On time']==='On time'),hi=count(open,r=>r.Severity==='High');
  $('kpis').innerHTML=kpi('Total reviews',rows.length,'All filtered review records')+kpi('Completed',done,pct(done,rows.length)+' completion')+kpi('Readiness holds',ready,'Missing prerequisite',ready>0)+kpi('Open issues',open.length,hi+' high severity',hi>0);
  $('chart1Title').textContent='Reviews by Workstream';$('chart1Unit').textContent='Count of reviews';
  plot($('workChart'),groups,c.statuses,(g,s)=>count(rows,r=>r.Workstream===g&&r.Status===s));
  $('chart2Title').textContent='Open Issues by Severity';$('chart2Unit').textContent='Count of issues';
  plot($('issueChart'),['High','Medium','Low'],['High','Medium','Low'],(g,s)=>g===s?count(open,r=>r.Severity===g):0);
  const retests=count(open,r=>r.Status==='Ready for retest');
  $('insight').textContent=rows.length?('On-time completion: '+pct(onTime,done)+'. '+hi+' high-severity open issues and '+retests+' issues ready for retest.'):'No matching reviews.';
 }else{
  const done=count(rows,r=>r.Status==='Complete'),over=count(rows,r=>r.Overdue==='Yes'),block=count(rows,r=>r.Status==='Blocked');
  $('kpis').innerHTML=kpi('Total tasks',rows.length,'All filtered tasks')+kpi('Completed',done,pct(done,rows.length)+' completion')+kpi('Overdue',over,'Open past due date',over>0)+kpi('Blocked',block,'Requires follow-up',block>0);
  $('chart1Title').textContent='Task Status by Initiative';$('chart1Unit').textContent='Count of tasks';
  plot($('workChart'),groups,c.statuses,(g,s)=>count(rows,r=>r.Initiative===g&&r.Status===s));
  $('chart2Title').textContent='Overdue Tasks by Priority';$('chart2Unit').textContent='Count of overdue tasks';
  plot($('issueChart'),['High','Medium','Low'],['High','Medium','Low'],(g,s)=>g===s?count(rows,r=>r.Priority===g&&r.Overdue==='Yes'):0);
  const high=count(rows,r=>r.Overdue==='Yes'&&r.Priority==='High');
  $('insight').textContent=rows.length?(high+' high-priority overdue tasks. Review blockers and confirm action owners for the next handover.'):'No matching tasks.';
 }
 $('workLegend').innerHTML=c.statuses.map(s=>'<span><i style="background:'+colors[s]+'"></i>'+esc(s)+'</span>').join('');
 renderTable(rows,iss);
}
function formatDate(v){if(!v)return '—';const a=v.split('-');return a.length===3?a[2]+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][Number(a[1])-1]+' '+a[0]:v}
function cell(k,v){
 if(statusFields.has(k)&&v)return '<span class="status '+statusClass(v)+'">'+esc(v)+'</span>';
 if(/date|target|completion|due|start/i.test(k)&&typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v))return esc(formatDate(v));
 if(k==='Progress %')return esc(v)+'%';return esc(v===''?'—':v??'—');
}
function renderTable(rows=currentRows(),iss=mode==='reviews'?currentIssues(rows):[]){
 let type=$('viewMode').value,records,cols,title;
 if(type==='issues'){records=iss;cols=['Issue ID','Workstream','Issue category','Severity','Retest target','Status','Next action'];title='Issue and Retest Register'}
 else if(mode==='projects'){records=rows;cols=['Task ID','Initiative','Task','Owner','Planned due','Status','Progress %','Overdue'];title='Project Task Register'}
 else{records=rows;cols=['Review ID','Workstream','Task','Scheduled date','Team','Ready','Status','Report'];title='Review Register'}
 const q=$('search').value.trim().toLowerCase();
 records=records.filter(r=>!q||Object.values(r).some(v=>String(v).toLowerCase().includes(q)));
 const pages=Math.max(1,Math.ceil(records.length/limit));page=Math.min(page,pages-1);
 const first=page*limit,subset=records.slice(first,first+limit);
 $('tableTitle').textContent=title;
 $('records').querySelector('thead').innerHTML='<tr>'+cols.map(c=>'<th scope="col">'+esc(c)+'</th>').join('')+'</tr>';
 $('records').querySelector('tbody').innerHTML=subset.length?subset.map(r=>'<tr>'+cols.map(c=>'<td>'+cell(c,r[c])+'</td>').join('')+'</tr>').join(''):'<tr><td class="empty" colspan="'+cols.length+'">No records match your filters.</td></tr>';
 $('tableCount').textContent=records.length?(first+1)+'–'+(first+subset.length)+' of '+records.length+' records':'0 records';
 $('prev').disabled=page===0;$('next').disabled=page>=pages-1;
}
document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.mode)));
document.querySelectorAll('[data-dashboard]').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.dashboard,true)));
['filterOne','filterTwo'].forEach(id=>$(id).addEventListener('change',()=>{page=0;render()}));
$('resetFilters').addEventListener('click',()=>{$('filterOne').value='';$('filterTwo').value='';$('search').value='';page=0;render()});
$('search').addEventListener('input',()=>{page=0;renderTable()});$('viewMode').addEventListener('change',()=>{page=0;$('search').value='';renderTable()});
$('prev').addEventListener('click',()=>{if(page>0){page--;renderTable()}});$('next').addEventListener('click',()=>{page++;renderTable()});
fetch('data.json').then(r=>{if(!r.ok)throw Error('Data unavailable');return r.json()}).then(d=>{data=d;setMode('reviews')}).catch(()=>{$('tableCount').textContent='Dashboard data could not be loaded. Download the workbook to inspect the records.'});
