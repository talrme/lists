import {catalogId,normalize} from './grocery-catalog.js?v=2';
import {catalogItems,catalogEdit} from './grocery-catalog-edit.js?v=3';
import {cleanItem,inputQuantity,docId} from './grocery-core.js?v=4';
import {cleanListEntry} from './grocery-saved-list.js?v=1';
const compare=new Intl.Collator('en',{numeric:true,sensitivity:'base'}).compare;
export function tableScopes(rows){return [{id:'all',name:'All items'},{id:'shopping',name:'Shopping list'},...rows.filter(row=>row.type==='list'&&!row.value.archived).map(row=>({id:row.id,name:row.value.name}))];}
function savedList(rows,id){const row=rows.find(row=>row.type==='list'&&row.id===id&&!row.value.archived);if(!row)throw Error('This saved list was deleted. Choose another list.');return row;}
export function tableItems(rows,scope){
 const catalog=catalogItems(rows),byId=new Map(catalog.map(item=>[item.id,item]));
 if(scope==='all')return catalog.filter(item=>!item.archived).map(item=>({...item,catalogId:item.id,key:item.id,scope}));
 if(scope==='shopping')return rows.filter(row=>row.type==='item'&&row.value.active).map(row=>({...row.value,category:byId.get(row.value.catalogId)?.category||row.value.category,archived:!!byId.get(row.value.catalogId)?.archived,key:row.value.catalogId,scope,record:row}));
 const list=savedList(rows,scope);return list.value.entries.map((item,index)=>({...item,category:byId.get(item.catalogId)?.category||item.category,archived:!!byId.get(item.catalogId)?.archived,key:scope+':'+index+':'+item.catalogId,scope,index,record:list}));
}
export function sortedTableItems(items,{column='name',direction=1,locations=[],catalog=[],storeId}={}){
 const byId=new Map(catalog.map(item=>[item.id,item])),names=new Map(locations.map(aisle=>[aisle.id,aisle.name]));
 const value=item=>column==='aisle'?(names.get(byId.get(item.catalogId)?.locations?.[storeId])||''):column==='quantity'?Number(item.quantity):column==='defaultToAdd'?(item.defaultToAdd===false?0:1):item[column]||'';
 return [...items].sort((a,b)=>{const left=value(a),right=value(b);if(column==='aisle'&&(!left||!right)){if(!left&&right)return 1;if(left&&!right)return -1;}return direction*(column==='quantity'?left-right:compare(String(left),String(right)))||compare(a.name,b.name)||a.key.localeCompare(b.key);});
}
export function tableEdit(rows,item,changes){
 if(Object.hasOwn(changes,'category')||Object.hasOwn(changes,'locations'))return catalogEdit(rows,item.catalogId,changes);
 const patch={};if(Object.hasOwn(changes,'quantity'))patch.quantity=inputQuantity(changes.quantity);if(Object.hasOwn(changes,'unit')){if(typeof changes.unit!=='string'||!changes.unit.trim()||changes.unit.length>20)throw Error('Choose a unit.');patch.unit=changes.unit;}
 if(Object.hasOwn(changes,'defaultToAdd')){if(['all','shopping'].includes(item.scope)||typeof changes.defaultToAdd!=='boolean')throw Error('Default to add is a saved-list setting.');patch.defaultToAdd=changes.defaultToAdd;}
 if(!Object.keys(patch).length&&!changes.remove)throw Error('Choose a change.');
 if(item.scope==='shopping')return {action:'write',rows:[{id:item.record.id,key:item.record.key,type:'item',kind:'patch',expectedRev:item.record.rev,value:changes.remove?{active:false}:patch}]};
 if(item.scope==='all')throw Error('Use item details to change catalog defaults.');
 const list=savedList(rows,item.scope);if(list.rev!==item.record.rev)throw Error('This list changed. Retry to review the latest version.');
 const entries=structuredClone(list.value.entries);if(entries[item.index]?.catalogId!==item.catalogId)throw Error('This item moved. Reopen the list.');
 if(changes.remove)entries.splice(item.index,1);else entries[item.index]=cleanListEntry({...entries[item.index],...patch});
 return {action:'write',rows:[{id:list.id,key:list.key,type:'list',kind:'patch',expectedRev:list.rev,value:{entries}}]};
}
export function tableAdd(rows,scope,name){
 name=String(name||'').trim();if(!name||name.length>120)throw Error('Enter an item name (up to 120 characters).');
 const candidates=catalogItems(rows),matches=candidates.filter(item=>[item.name,...(item.aliases||[])].some(value=>normalize(value)===normalize(name)));
 if(matches.length>1)throw Error('More than one catalog item matches. Use its exact unique name.');
 const existing=matches[0],id=existing?.id||catalogId(name);if(!/^[a-zA-Z0-9-]{1,160}$/.test(id)||id==='c-')throw Error('Use an item name containing letters or numbers.');
 const item=cleanItem({...existing,name:existing?.name||name,catalogId:id,category:existing?.category||'Other',quantity:existing?.quantity||1,unit:existing?.unit||'each'}),newCatalog={id:docId('catalog',id),key:id,type:'catalog',kind:'patch',expectedRev:0,value:{...item,aliases:[],source:'Household',archived:false}};delete newCatalog.value.catalogId;
 if(scope==='all'){const override=rows.find(row=>row.type==='catalog'&&row.key===id);return {id,command:existing?(existing.archived?{action:'write',rows:[{id:docId('catalog',id),key:id,type:'catalog',kind:'patch',expectedRev:override?.rev||0,value:{archived:false}}]}:null):{action:'write',rows:[newCatalog]}};}
 if(scope==='shopping'){if(rows.some(row=>row.type==='item'&&row.value.active&&row.value.catalogId===id))return {id,command:null};return {id,command:{action:'write',rows:[{id:docId('item',id),key:id,kind:'add',increase:false,value:item}]}};}
 const list=savedList(rows,scope);if(list.value.entries.some(entry=>entry.catalogId===id))return {id,command:null};if(list.value.entries.length>=150)throw Error('Use at most 150 items per saved list.');
 return {id,command:{action:'write',rows:[{id:list.id,key:list.key,type:'list',kind:'patch',expectedRev:list.rev,value:{entries:[...list.value.entries,cleanListEntry({...item,defaultToAdd:true})]}},...(!existing?[newCatalog]:[])]}};
}
