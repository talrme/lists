import {catalogView} from './grocery-catalog.js?v=2';
import {cleanItem,docId} from './grocery-core.js?v=4';

export function catalogItems(rows){
 const items=new Map(catalogView(rows).map(item=>[item.id,item]));
 for(const row of rows)if(row.type==='item'&&!items.has(row.value.catalogId)){const item=cleanItem(row.value);items.set(item.catalogId,{...item,id:item.catalogId,aliases:[],source:'Household',archived:false});}
 for(const row of rows)if(row.type==='list')for(const value of row.value.entries||[])if(value?.catalogId&&!items.has(value.catalogId)){try{const item=cleanItem(value);items.set(item.catalogId,{...item,id:item.catalogId,aliases:[],source:'Household',archived:false});}catch{/* Malformed legacy snapshots never become catalog defaults. */}}
 return [...items.values()].sort((a,b)=>a.name.localeCompare(b.name));
}
export function catalogEdit(rows,id,{category,locations}={}){
 const item=catalogItems(rows).find(item=>item.id===id);if(!item)throw Error('This catalog item is no longer available.');
 const old=rows.find(row=>row.type==='catalog'&&row.key===id),changes={};
 if(category!==undefined){if(typeof category!=='string'||!category.trim()||category.length>60)throw Error('Choose a category.');changes.category=category;}
 if(locations!==undefined){if(!locations||typeof locations!=='object'||Array.isArray(locations)||Object.entries(locations).some(([key,value])=>!key||key.length>160||typeof value!=='string'||value.length>160))throw Error('Choose a store location.');changes.locations={...item.locations,...locations};if(Object.keys(changes.locations).length>40)throw Error('Use at most 40 stores per item.');}
 if(!Object.keys(changes).length)throw Error('Choose a change first.');
 const {catalogId:unused,...fields}=cleanItem({...item,catalogId:id});
 const value=old?changes:{...fields,aliases:item.aliases||[],archived:!!item.archived,source:item.source||'Household',...changes};
 return {action:'write',rows:[{id:docId('catalog',id),key:id,type:'catalog',kind:'patch',expectedRev:old?.rev||0,value}]};
}
export function catalogDelete(rows,id){
 const item=catalogItems(rows).find(item=>item.id===id&&!item.archived);if(!item)throw Error('This item is no longer in the catalog.');
 const command=catalogEdit(rows,id,{category:item.category});command.rows[0].value.archived=true;
 for(const row of rows){
  if(row.type==='item'&&row.value.catalogId===id)command.rows.push({id:row.id,key:row.key,type:'item',kind:'patch',expectedRev:row.rev,value:{active:false}});
  if(row.type==='list'&&row.value.entries.some(entry=>entry.catalogId===id))command.rows.push({id:row.id,key:row.key,type:'list',kind:'patch',expectedRev:row.rev,value:{entries:row.value.entries.filter(entry=>entry.catalogId!==id)}});
 }
 return command;
}
