import {normalize} from './grocery-catalog.js?v=2';
import {catalogItems,catalogEdit} from './grocery-catalog-edit.js?v=1';
import {docId} from './grocery-core.js?v=3';

const format='lists-store-layout';
const object=value=>value&&typeof value==='object'&&!Array.isArray(value);
function fields(value,allowed,label){if(!object(value)||Object.keys(value).some(key=>!allowed.includes(key)))throw Error('Unexpected fields in '+label+'.');}
function text(value,max,label){if(typeof value!=='string'||!value.trim()||value.length>max)throw Error('Invalid '+label+'.');return value.trim();}
export function readAislePlan(source){
 if(typeof source!=='string'||source.length>100000)throw Error('Use a plan under 100,000 characters.');
 let plan;try{plan=JSON.parse(source);}catch{throw Error('Paste the complete JSON plan, without the surrounding code-block markers.');}
 fields(plan,['format','version','storeId','aisleMode','aisles','items'],'plan');
 if(plan.format!==format||plan.version!==1)throw Error('Use a Lists store-layout plan, version 1.');
 text(plan.storeId,160,'store ID');
 if(plan.aisleMode!==undefined&&!['merge','replace'].includes(plan.aisleMode))throw Error('Aisle mode must be merge or replace.');
 if(plan.aisles!==undefined&&(!Array.isArray(plan.aisles)||plan.aisles.length>60))throw Error('Use at most 60 aisles.');
 if(plan.items!==undefined&&(!Array.isArray(plan.items)||plan.items.length>150))throw Error('Use at most 150 item assignments per plan.');
 if(plan.aisleMode==='replace'&&!plan.aisles?.length)throw Error('A replacement plan needs at least one aisle.');
 for(const aisle of plan.aisles||[]){if(typeof aisle==='string')text(aisle,80,'aisle name');else{fields(aisle,['id','name'],'aisle');text(aisle.name,80,'aisle name');if(aisle.id!==undefined)text(aisle.id,160,'aisle ID');}}
 for(const item of plan.items||[]){fields(item,['catalogId','item','aisle'],'item assignment');if(item.catalogId!==undefined)text(item.catalogId,160,'catalog item ID');if(item.item!==undefined)text(item.item,120,'item name');if(!item.catalogId&&!item.item)throw Error('Each assignment needs an item name or catalogId.');if(item.aisle!==null)text(item.aisle,80,'item aisle');}
 return plan;
}
export function prepareAislePlan(source,rows,stores){
 const plan=readAislePlan(source),store=stores.find(store=>store.id===plan.storeId);
 if(!store)throw Error('This store is unavailable. Copy a current setup from the store you want to edit.');
 const errors=[],oldLocations=store.locations||[],locations=[],used=new Set(),names=new Set();
 for(const entry of plan.aisles||[]){
  const name=(typeof entry==='string'?entry:entry.name).trim(),matches=oldLocations.filter(aisle=>normalize(aisle.name)===normalize(name));
  const existing=entry.id?oldLocations.find(aisle=>aisle.id===entry.id):matches.length===1?matches[0]:null;
  if(entry.id&&!existing){errors.push('Unknown aisle ID: '+entry.id);continue;}
  if(!entry.id&&matches.length>1){errors.push('Ambiguous aisle name: '+name+'. Use its ID from the current setup.');continue;}
  const id=existing?.id||'aisle-'+normalize(name).replace(/ /g,'-');
  if(!normalize(name)||used.has(id)||names.has(normalize(name))||!existing&&oldLocations.some(aisle=>aisle.id===id)){errors.push('Duplicate or invalid aisle: '+name);continue;}
  used.add(id);names.add(normalize(name));locations.push({id,name});
 }
 // Merge keeps unmentioned aisles and their assignments; replacement is explicit.
 if(plan.aisleMode!=='replace')for(const aisle of oldLocations)if(!used.has(aisle.id))locations.push({...aisle});
 if(locations.length>60)errors.push('The resulting store has more than 60 aisles.');
 if(new Set(locations.map(aisle=>normalize(aisle.name))).size!==locations.length)errors.push('Resulting aisle names must be unique.');
 const items=catalogItems(rows),seen=new Set(),assignments=[],changes=[];
 for(const [index,entry]of (plan.items||[]).entries()){
  const matches=entry.catalogId?items.filter(item=>item.id===entry.catalogId):items.filter(item=>[item.name,...(item.aliases||[])].some(name=>normalize(name)===normalize(entry.item)));
  const item=matches.length===1?matches[0]:null;
  if(!item){errors.push('Item '+(index+1)+': '+(entry.item||entry.catalogId)+(matches.length?' matches more than one item. Use catalogId.':' was not found.'));continue;}
  if(entry.catalogId&&entry.item&&![item.name,...(item.aliases||[])].some(name=>normalize(name)===normalize(entry.item))){errors.push('Item '+(index+1)+': name does not match catalogId. Copy a current setup.');continue;}
  if(seen.has(item.id)){errors.push('Item '+(index+1)+': '+item.name+' is assigned twice.');continue;}seen.add(item.id);
  const aisles=entry.aisle===null?[]:locations.filter(aisle=>normalize(aisle.name)===normalize(entry.aisle));
  if(entry.aisle!==null&&aisles.length!==1){errors.push('Item '+(index+1)+': choose one known aisle for '+item.name+' ('+entry.aisle+').');continue;}
  const next=aisles[0]?.id||'',previous=item.locations?.[store.id]||'',changed=next!==previous;
  assignments.push({id:item.id,name:item.name,previous:oldLocations.find(aisle=>aisle.id===previous)?.name||(previous?'Unavailable aisle':'Unmapped'),next:aisles[0]?.name||'Unmapped',changed});
  if(changed)try{changes.push(...catalogEdit(rows,item.id,{locations:{[store.id]:next}}).rows);}catch(error){errors.push(item.name+': '+error.message);}
 }
 const removed=oldLocations.filter(aisle=>!locations.some(next=>next.id===aisle.id));
 const affected=items.filter(item=>removed.some(aisle=>aisle.id===item.locations?.[store.id])&&!assignments.some(change=>change.id===item.id&&change.changed));
 const layoutChanged=JSON.stringify(oldLocations)!==JSON.stringify(locations),old=rows.find(row=>row.type==='store'&&row.key===store.id);
 const storeChange={id:docId('store',store.id),key:store.id,type:'store',kind:'patch',expectedRev:old?.rev||0,value:{name:store.name,locations,archived:false}};
 // Include the store revision with assignments so a concurrent aisle edit aborts the whole plan.
 const command=layoutChanged||changes.length?{action:'write',rows:[storeChange,...changes]}:null;
 const result={storeId:store.id,storeName:store.name,locations,removed,affected:affected.map(item=>({id:item.id,name:item.name})),assignments,errors,layoutChanged,command};
 return {...result,fingerprint:JSON.stringify(result)};
}
export function exportAisleSetup(rows,store){
 const ids=new Set(rows.filter(row=>row.type==='item'&&row.value.active).map(row=>row.value.catalogId));
 return JSON.stringify({format,version:1,storeId:store.id,aisleMode:'merge',aisles:store.locations.map(aisle=>({...aisle})),items:catalogItems(rows).filter(item=>ids.has(item.id)).map(item=>({catalogId:item.id,item:item.name,aisle:store.locations.find(aisle=>aisle.id===item.locations?.[store.id])?.name||item.locations?.[store.id]||null}))},null,2);
}
