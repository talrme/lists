import {cleanItem,visiblePurchases,groupedPurchases} from './grocery-core.js?v=6';
import {normalize} from './grocery-catalog.js?v=2';
import {esc} from './task-fields.js?v=organizer1';

export function stapleCandidates(rows,catalog,{source='frequent',query=''}={}){
 const byId=new Map(catalog.map(item=>[item.id,item])),shops=groupedPurchases(visiblePurchases(rows)),days=new Set(shops.slice(0,10).map(([day])=>day)),items=new Map();
 if(source==='catalog'){
  for(const item of catalog)if(!item.archived){try{items.set(item.id,{item:cleanItem({...item,catalogId:item.id}),count:0,at:0});}catch{/* Ignore malformed legacy catalog snapshots. */}}
 }else{
  const purchases=shops.flatMap(([,rows])=>rows).filter(row=>source.startsWith('day:')?row.value.day===source.slice(4):days.has(row.value.day)).sort((a,b)=>b.value.at-a.value.at);
  for(const row of purchases){const value=row.value,id=value.catalogId;if(!id||byId.get(id)?.archived)continue;let candidate=items.get(id);if(!candidate){try{candidate={item:cleanItem(value),count:0,at:value.at,days:new Set()};items.set(id,candidate);}catch{continue;}}candidate.days.add(value.day);candidate.count=candidate.days.size;}
 }
 const words=normalize(query).split(' ').filter(Boolean);
 return [...items.values()].filter(candidate=>(source!=='frequent'||candidate.count>=3)&&words.every(word=>normalize([candidate.item.name,byId.get(candidate.item.catalogId)?.name||'',...(byId.get(candidate.item.catalogId)?.aliases||[])].join(' ')).includes(word))).sort((a,b)=>(source==='frequent'?b.count-a.count:0)||(source==='catalog'?0:b.at-a.at)||a.item.name.localeCompare(b.item.name,undefined,{numeric:true,sensitivity:'base'}));
}

export function staplesPicker({getRows,getCatalog,getEntries,canEdit,onChoose,expanded=false}){
 const node=document.createElement('details');node.className='saved-purchase-picker';node.open=expanded;
 node.innerHTML='<summary>Add from purchases</summary><div class="saved-purchase-filters"><label>Source<select aria-label="Staples source"><option value="frequent">Frequently bought</option><option value="recent">Recent shops</option><option value="catalog">Item catalog</option></select></label><label>Find item<input type="search" aria-label="Find staples" autocomplete="off"></label></div><p class="settings-note" data-staples-status role="status"></p><div class="saved-purchase-results"></div><button type="button" class="text-button" data-staples-more hidden>Show more</button>';
 const select=node.querySelector('select'),input=node.querySelector('input'),results=node.querySelector('.saved-purchase-results'),status=node.querySelector('[data-staples-status]'),more=node.querySelector('[data-staples-more]');let limit=30;
 results.setAttribute('role','list');
 const date=day=>new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(day+'T12:00:00Z'));
 function draw(){
  if(!node.isConnected)return;
  const rows=getRows(),shops=groupedPurchases(visiblePurchases(rows)).slice(0,10),previous=select.value,existing=new Set(getEntries().map(item=>item.catalogId));
  const options=shops.map(([day])=>`<option value="day:${day}">${esc(date(day))}</option>`).join('');let group=select.querySelector('optgroup');if(!group){group=document.createElement('optgroup');group.label='Individual shops';select.append(group);}if(group.innerHTML!==options)group.innerHTML=options;select.value=[...select.options].some(option=>option.value===previous)?previous:'recent';
  const source=select.value,candidates=stapleCandidates(rows,getCatalog(),{source,query:input.value});
  status.textContent=candidates.length?(source==='catalog'?candidates.length+' items':source.startsWith('day:')?date(source.slice(4)):shops.length+' loaded shopping days'):(input.value?'No matching items.':source==='frequent'?'No items bought on three shopping days yet.':source==='catalog'?'No catalog items available.':'No purchases available.');
  results.innerHTML=candidates.slice(0,limit).map(({item,count})=>{const added=existing.has(item.catalogId);return `<div class="saved-purchase-row" role="listitem" tabindex="-1"><span><strong>${esc(item.name)}</strong><small>${esc(String(item.quantity)+(item.unit==='each'?'':' '+item.unit))}${count?' · '+count+' '+(count===1?'shop':'shops'):''}</small></span><button type="button" class="icon-button" data-staples-item="${esc(item.catalogId)}" aria-label="${added?'Already in list: ':'Add to saved list: '}${esc(item.name)}" title="${added?'Already in this list':'Add to saved list'}" ${added||!canEdit()?'disabled':''}><i data-lucide="${added?'check':'plus'}" aria-hidden="true"></i></button></div>`;}).join('');
  more.hidden=candidates.length<=limit;window.lucide?.createIcons({attrs:{'stroke-width':1.8}});
 }
 select.onchange=input.oninput=()=>{limit=30;draw();};input.onkeydown=event=>{if(event.key==='Enter')event.preventDefault();};more.onclick=()=>{limit+=30;draw();};node.ontoggle=()=>{if(node.open)draw();};
 results.onclick=event=>{const button=event.target.closest('[data-staples-item]');if(!node.isConnected||!button||!canEdit()||getEntries().some(item=>item.catalogId===button.dataset.staplesItem))return;const candidate=stapleCandidates(getRows(),getCatalog(),{source:select.value,query:input.value}).find(row=>row.item.catalogId===button.dataset.staplesItem);if(candidate&&onChoose(candidate.item)!==false){draw();results.querySelector(`[data-staples-item="${CSS.escape(candidate.item.catalogId)}"]`)?.closest('.saved-purchase-row').focus({preventScroll:true});status.textContent='Added '+candidate.item.name+' to this draft';}};
 return {node,draw,setSource(source){select.value=source;limit=30;draw();}};
}
