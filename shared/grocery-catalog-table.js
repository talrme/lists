import {defaultStore,normalize} from './grocery-catalog.js?v=2';
import {catalogEdit,catalogItems} from './grocery-catalog-edit.js?v=2';
import {esc} from './task-fields.js?v=organizer1';
import {categoryNames} from './grocery-category-field.js?v=2';

export function catalogTable({getRows,stores,send,readOnly,context,close,onList,initialStore}){
 const node=document.createElement('form');node.id='grocery-catalog-table';node.className='grocery-catalog-table';node.setAttribute('aria-label','Edit catalog categories and aisles');
 node.innerHTML='<div class="catalog-table-toolbar"><div class="grocery-grouping" role="group" aria-label="Catalog items"><button type="button" data-catalog-scope="all" aria-pressed="true">All items</button><button type="button" data-catalog-scope="shopping" aria-pressed="false">On shopping list</button></div><label class="catalog-table-search">Find item<input type="search" data-table-search autocomplete="off" maxlength="120"></label><label>Store<select data-table-store></select></label><button type="button" class="icon-button" data-table-list aria-label="List view" title="List view"><i data-lucide="list" aria-hidden="true"></i></button></div><p class="catalog-table-status settings-note" role="status"></p><div class="catalog-table-scroll" tabindex="0" aria-label="Catalog table"><table><thead><tr><th scope="col">Item</th><th scope="col" data-aisle-heading>Store aisle</th><th scope="col">Catalog category</th></tr></thead><tbody></tbody></table></div><div class="catalog-table-footer"><span data-table-count></span><button type="button" class="text-button" data-table-discard hidden>Discard unsaved changes</button></div>';
 const body=node.querySelector('tbody'),storeInput=node.querySelector('[data-table-store]'),status=node.querySelector('[role=status]'),entries=new Map(),scope=context();
 let filter='all',storeId=initialStore||defaultStore,pending=0,disposed=false,closeRequested=false;
 const valid=()=>!disposed&&scope===context();
 const dirty=()=>[...entries.values()].some(entry=>entry.draft);
 const busy=()=>{node.toggleAttribute('data-saving',pending>0);node.querySelector('[data-table-discard]').hidden=!dirty()||pending>0;};
 function options(values,value){return '<option value="">Unmapped</option>'+values.map(option=>`<option value="${esc(option.id)}">${esc(option.name)}</option>`).join('')+(value&&!values.some(option=>option.id===value)?`<option value="${esc(value)}">Previous location (unavailable)</option>`:'');}
 async function save(entry){
  if(!valid()||entry.pending||!entry.draft||readOnly())return;
  const draft=structuredClone(entry.draft);entry.pending=true;pending++;entry.error.textContent='';status.textContent='Saving on this device…';busy();render();
  try{await send(catalogEdit(getRows(),entry.id,draft));if(!valid())return;entry.draft=null;status.textContent='Saved on this device';}
  catch(error){if(!valid())return;entry.error.textContent=error.message||'Could not save. Try again.';status.textContent='A change could not be saved.';closeRequested=false;}
  finally{if(valid()){entry.pending=false;pending--;busy();render();if(closeRequested&&!pending&&!dirty())close();}}
 }
 function render(){
  if(!valid())return;
  const available=stores();if(!available.some(store=>store.id===storeId))storeId=available[0]?.id||'';
  const storeMarkup=available.map(store=>`<option value="${esc(store.id)}">${esc(store.name)}</option>`).join('');if(storeInput.innerHTML!==storeMarkup)storeInput.innerHTML=storeMarkup;storeInput.value=storeId;storeInput.disabled=!available.length;
  const locations=available.find(store=>store.id===storeId)?.locations||[];node.querySelector('[data-aisle-heading]').title=available.find(store=>store.id===storeId)?.name||'Store aisle';
  const active=new Set(getRows().filter(row=>row.type==='item'&&row.value.active).map(row=>row.value.catalogId)),query=normalize(node.querySelector('[data-table-search]').value),items=catalogItems(getRows()).filter(item=>(filter==='shopping'?active.has(item.id):!item.archived)&&normalize(item.name).includes(query)),wanted=new Set(items.map(item=>item.id));
  for(const [id,entry]of entries)if(!wanted.has(id)&&!entry.draft&&!entry.pending)entry.row.remove();
  let cursor=body.firstElementChild;
  const knownCategories=categoryNames(getRows());
  for(const item of items){
   let entry=entries.get(item.id);
   if(!entry){
    const row=document.createElement('tr');row.dataset.catalogRow=item.id;row.innerHTML='<th scope="row"><span></span><small class="catalog-cell-error" role="alert"></small><button type="button" class="text-button" data-cell-retry hidden>Retry</button></th><td><select data-cell-aisle></select></td><td><select data-cell-category></select></td>';
    entry={id:item.id,row,aisle:row.querySelector('[data-cell-aisle]'),category:row.querySelector('[data-cell-category]'),error:row.querySelector('[role=alert]'),pending:false,draft:null};entries.set(item.id,entry);
    entry.aisle.onchange=()=>{entry.draft={...entry.draft,locations:{...entry.draft?.locations,[storeId]:entry.aisle.value}};void save(entry);};
    entry.category.onchange=()=>{entry.draft={...entry.draft,category:entry.category.value};void save(entry);};
    row.querySelector('[data-cell-retry]').onclick=()=>void save(entry);
   }
   entry.row.querySelector('th>span').textContent=item.name+(item.archived?' (archived)':'');
   const category=entry.draft?.category??item.category,categoryMarkup=[...new Set([...knownCategories,category])].map(value=>`<option value="${esc(value)}">${esc(value)}</option>`).join('');
   if(entry.category.innerHTML!==categoryMarkup)entry.category.innerHTML=categoryMarkup;entry.category.value=category;
   const aisle=entry.draft?.locations?.[storeId]??item.locations?.[storeId]??'',aisleMarkup=options(locations,aisle);if(entry.aisle.innerHTML!==aisleMarkup)entry.aisle.innerHTML=aisleMarkup;entry.aisle.value=aisle;
   entry.aisle.setAttribute('aria-label','Aisle for '+item.name);entry.category.setAttribute('aria-label','Category for '+item.name);entry.aisle.disabled=readOnly()||entry.pending||!storeId;entry.category.disabled=readOnly()||entry.pending;entry.row.querySelector('[data-cell-retry]').hidden=!entry.error.textContent;
   if(entry.row!==cursor)body.insertBefore(entry.row,cursor);cursor=entry.row.nextElementSibling;
  }
  node.querySelector('[data-table-count]').textContent=items.length+(items.length===1?' item':' items');node.querySelectorAll('[data-catalog-scope]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.catalogScope===filter)));busy();
 }
 node.onsubmit=event=>event.preventDefault();node.querySelector('[data-table-search]').oninput=render;storeInput.onchange=()=>{storeId=storeInput.value;render();};
 node.querySelectorAll('[data-catalog-scope]').forEach(button=>button.onclick=()=>{filter=button.dataset.catalogScope;render();});
 node._beforeClose=()=>{if(!valid())return true;if(pending){closeRequested=true;return false;}if(dirty()){status.textContent='Retry or discard the unsaved changes before closing.';return false;}return true;};
 node.querySelector('[data-table-list]').onclick=()=>{if(pending){status.textContent='Finishing your changes…';return;}if(node._beforeClose()){disposed=true;onList();}};
 node.querySelector('[data-table-discard]').onclick=()=>{for(const entry of entries.values())entry.draft=null;close();};
 render();return {node,receive:()=>{if(node.isConnected)render();},dispose(){disposed=true;node._beforeClose=null;node.replaceChildren();},isBusy:()=>valid()&&pending>0};
}
