import {dayKey,addDays} from './core.js?v=organizer1';

const validTime=at=>Number.isFinite(at)&&at>=0&&at<8640000000000000;
export function activityInPeriod(at,period,day,timeZone='America/Los_Angeles'){
 if(!['today','7','30'].includes(period))return true;
 if(!validTime(at))return false;
 const date=dayKey(at,timeZone),start=period==='today'?day:addDays(day,1-Number(period));
 return date>=start&&date<=day;
}
export function activityOrder(a,b,order='newest'){
 const name=()=>String(a.name||'').localeCompare(String(b.name||''),undefined,{numeric:true,sensitivity:'base'})||String(a.id||'').localeCompare(String(b.id||''));
 if(order==='name')return name();
 const av=validTime(a.at),bv=validTime(b.at);
 return Number(bv)-Number(av)||(av&&bv?(order==='oldest'?a.at-b.at:b.at-a.at):0)||name();
}
export function activityStamp(at,timeZone='America/Los_Angeles'){
 return validTime(at)?new Intl.DateTimeFormat('en-US',{dateStyle:'medium',timeStyle:'short',timeZone}).format(new Date(at)): 'Date unavailable';
}
export function activityControls({prefix,onChange}){
 const node=document.createElement('div');node.className='activity-toolbar';
 node.innerHTML=`<label>When<select id="${prefix}-period" aria-label="History date range"><option value="all">All dates</option><option value="today">Today</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option></select></label><label>Sort by<select id="${prefix}-sort" aria-label="History sort order"><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="name">Name A-Z</option></select></label>`;
 const period=node.querySelector('select'),sort=node.querySelectorAll('select')[1];
 node.onchange=()=>onChange();
 return {node,read:()=>({period:period.value,sort:sort.value}),reset(){period.value='all';sort.value='newest';}};
}
