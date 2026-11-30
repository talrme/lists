import {defaultStore,normalize} from './grocery-catalog.js?v=2';
import {catalogItems,catalogDelete} from './grocery-catalog-edit.js?v=4';
import {esc} from './task-fields.js?v=organizer1';
import {categoryNames} from './grocery-category-field.js?v=3';
import {unitChoices} from './grocery-units.js?v=2';
import {tableScopes,tableItems,sortedTableItems,tableEdit,tableAdd} from './grocery-table-core.js?v=2';

export function catalogTable({getRows,stores,send,readOnly,context,close,onList,onEdit,initialScope='all',initialStore,confirmAction=async()=>false}){
 const node=document.createElement('form');node.id='grocery-catalog-table';node.className='grocery-catalog-table';node.setAttribute('aria-label','Grocery item table');
 const headings=[['name','Item'],['aisle','Store aisle'],['category','Grocery category'],['quantity','Quantity'],['unit','Unit'],['defaultToAdd','Default to add']];
 node.innerHTML=`<div class="catalog-table-toolbar"><label>View<select data-table-scope aria-label="Items to view"></select></label><label class="catalog-table-search">Find item<input type="search" data-table-search autocomplete="off" maxlength="120"></label><label>Store<select data-table-store></select></label><button type="button" class="icon-button" data-table-list aria-label="Catalog list view" title="Catalog list view"><i data-lucide="list" aria-hidden="true"></i></button></div><div class="catalog-table-add"><label class="sr-only" for="catalog-table-add-name">Add item</label><input id="catalog-table-add-name" data-table-add-name placeholder="Add a catalog item" list="catalog-table-suggestions" autocomplete="off" maxlength="120"><datalist id="catalog-table-suggestions"></datalist><button type="button" class="icon-button" data-table-add aria-label="Add catalog item" title="Add catalog item"><i data-lucide="plus" aria-hidden="true"></i></button></div><p class="catalog-table-status settings-note" role="status"></p><div class="catalog-table-scroll" tabindex="0" aria-label="Catalog table"><table><thead><tr>${headings.map(([key,label])=>`<th scope="col" data-table-column="${key}" ${key==='aisle'?'data-aisle-heading':''}><button type="button" data-table-sort="${key}" title="Sort by ${label.toLowerCase()}">${label}<i data-lucide="arrow-up-down" aria-hidden="true"></i></button></th>`).join('')}</tr></thead><tbody></tbody></table></div><div class="catalog-table-footer"><span data-table-count></span><button type="button" class="text-button" data-table-discard hidden>Discard unsaved changes</button></div>`;
 const body=node.querySelector('tbody'),storeInput=node.querySelector('[data-table-store]'),scopeInput=node.querySelector('[data-table-scope]'),search=node.querySelector('[data-table-search]'),addInput=node.querySelector('[data-table-add-name]'),addButton=node.querySelector('[data-table-add]'),status=node.querySelector('[role=status]'),entries=new Map(),epoch=context();
 let filter=initialScope,storeId=initialStore||defaultStore,column=initialScope==='shopping'?'category':'name',direction=1,pending=0,disposed=false,closeRequested=false;
 const valid=()=>!disposed&&epoch===context();
 const typed=entry=>document.activeElement===entry.quantity&&entry.quantity.value!==String(entry.draft?.quantity??entry.source.quantity);
 const dirty=()=>!!addInput.value.trim()||[...entries.values()].some(entry=>entry.draft||typed(entry));
 const icons=()=>window.lucide?.createIcons({attrs:{'stroke-width':1.8}});
 const busy=()=>{node.toggleAttribute('data-saving',pending>0);node.querySelector('[data-table-discard]').hidden=!dirty()||pending>0;};
 function options(values,value){return '<option value="">Unmapped</option>'+values.map(option=>`<option value="${esc(option.id)}">${esc(option.name)}</option>`).join('')+(value&&!values.some(option=>option.id===value)?`<option value="${esc(value)}">Previous location (unavailable)</option>`:'');}
 async function save(entry){
  if(!valid()||entry.pending||!entry.draft||readOnly())return;
  const draft=structuredClone(entry.draft);entry.pending=true;pending++;entry.error.textContent='';status.textContent='Saving on this device…';render();
  try{await send(draft.deleteCatalog?catalogDelete(getRows(),entry.source.catalogId):tableEdit(getRows(),entry.base||entry.source,draft));if(!valid())return;entry.draft=null;entry.base=null;status.textContent='Saved on this device';}
  catch(error){if(!valid())return;entry.error.textContent=error.message||'Could not save. Try again.';status.textContent='A change could not be saved.';closeRequested=false;}
  finally{if(valid()){entry.pending=false;pending--;render();if(closeRequested&&!pending&&!dirty())close();}}
 }
 function change(entry,patch){if(!valid()||readOnly()||entry.pending||entry.draft)return;entry.base||=structuredClone(entry.source);entry.draft=patch;void save(entry);}
 async function add(){
  if(!valid()||readOnly()||pending)return;let started=false,reveal=null;
  try{const result=tableAdd(getRows(),filter,addInput.value);if(!result.command){status.textContent='That item is already in this view.';addInput.value='';reveal=result.id;render();return;}
   pending++;started=true;status.textContent='Adding on this device…';render();await send(result.command);if(!valid())return;addInput.value='';search.value='';reveal=result.id;status.textContent='Item added on this device';
  }catch(error){if(valid()){status.textContent=error.message||'Could not add item.';closeRequested=false;}}
  finally{if(valid()){if(started)pending--;render();if(reveal)[...body.children].find(row=>row.dataset.catalogRow===reveal)?.scrollIntoView({block:'nearest',inline:'nearest'});if(closeRequested&&!pending&&!dirty())close();}}
 }
 function render(){
  if(!valid())return;const rows=getRows(),available=stores(),scopes=tableScopes(rows),base=catalogItems(rows),knownCategories=categoryNames(rows);
  const scopeMarkup=scopes.map(scope=>`<option value="${esc(scope.id)}">${esc(scope.name)}</option>`).join('');if(scopeInput.innerHTML!==scopeMarkup)scopeInput.innerHTML=scopeMarkup;
  let scopeExists=scopes.some(scope=>scope.id===filter);if(!scopeExists&&!dirty()&&!pending){filter='all';scopeExists=true;status.textContent='That saved list was deleted. Showing all items.';}
  if(['all','shopping'].includes(filter)&&column==='defaultToAdd')column='name';
  scopeInput.value=filter;scopeInput.disabled=pending>0||dirty();
  if(!available.some(store=>store.id===storeId))storeId=available[0]?.id||'';
  const storeMarkup=available.map(store=>`<option value="${esc(store.id)}">${esc(store.name)}</option>`).join('');if(storeInput.innerHTML!==storeMarkup)storeInput.innerHTML=storeMarkup;storeInput.value=storeId;storeInput.disabled=!available.length||pending>0||dirty();
  const locations=available.find(store=>store.id===storeId)?.locations||[];node.querySelector('[data-aisle-heading]').title=available.find(store=>store.id===storeId)?.name||'Store aisle';
  let items=[];try{items=tableItems(rows,filter).filter(item=>normalize(item.name).includes(normalize(search.value)));}catch{/* Keep a deleted-list draft reviewable until it is discarded. */}
  items=sortedTableItems(items,{column,direction,locations,catalog:base,storeId});
  // Keep a live editor in place during snapshots; explicit header clicks still sort immediately.
  if(body.contains(document.activeElement)||pending){const positions=new Map([...body.children].map((row,index)=>[row.dataset.tableKey,index]));items.sort((a,b)=>(positions.get(a.key)??Infinity)-(positions.get(b.key)??Infinity));}
  const wanted=new Set(items.map(item=>item.key));for(const [key,entry]of entries)if(!wanted.has(key)&&!entry.draft&&!entry.pending)entry.row.remove();
  let cursor=body.firstElementChild;
  for(const item of items){
   let entry=entries.get(item.key);
   if(!entry){
    const row=document.createElement('tr');row.dataset.catalogRow=item.catalogId;row.dataset.tableKey=item.key;row.innerHTML='<th scope="row"><div class="catalog-table-item"><span></span><button type="button" class="icon-button" data-cell-remove title="Remove from this list"><i data-lucide="trash-2" aria-hidden="true"></i></button></div><small class="catalog-cell-error" role="alert"></small><button type="button" class="text-button" data-cell-retry hidden>Retry</button></th><td><select data-cell-aisle></select></td><td><select data-cell-category></select></td><td data-table-column="quantity"><input type="number" data-cell-quantity min="0" max="9999" step="any" inputmode="decimal"></td><td data-table-column="unit"><select data-cell-unit></select></td><td data-table-column="defaultToAdd"><label class="table-default-control"><input type="checkbox" data-cell-default></label></td>';
    entry={row,aisle:row.querySelector('[data-cell-aisle]'),category:row.querySelector('[data-cell-category]'),quantity:row.querySelector('[data-cell-quantity]'),unit:row.querySelector('[data-cell-unit]'),defaultInput:row.querySelector('[data-cell-default]'),remove:row.querySelector('[data-cell-remove]'),error:row.querySelector('[role=alert]'),pending:false,draft:null,base:null,source:item};entries.set(item.key,entry);
    entry.aisle.onchange=()=>change(entry,{locations:{...entry.draft?.locations,[storeId]:entry.aisle.value}});entry.category.onchange=()=>change(entry,{category:entry.category.value});
    entry.quantity.onfocus=entry.unit.onfocus=entry.defaultInput.onfocus=()=>{if(!entry.draft)entry.base=structuredClone(entry.source);};
    entry.quantity.onchange=()=>change(entry,{quantity:entry.quantity.value});entry.unit.onchange=()=>change(entry,{unit:entry.unit.value});entry.defaultInput.onchange=()=>change(entry,{defaultToAdd:entry.defaultInput.checked});
    entry.quantity.oninput=busy;entry.quantity.onkeydown=event=>{if(event.key==='Enter'&&!event.isComposing){event.preventDefault();entry.quantity.blur();}};
    entry.edit=document.createElement('button');entry.edit.type='button';entry.edit.className='icon-button';entry.edit.dataset.cellEdit='';entry.edit.innerHTML='<i data-lucide="pencil" aria-hidden="true"></i>';entry.remove.before(entry.edit);
    entry.edit.onclick=()=>{if(!valid()||readOnly()||pending||dirty())return;onEdit?.(catalogItems(getRows()).find(item=>item.id===entry.source.catalogId));};
    entry.remove.onclick=async()=>{if(!valid()||readOnly()||pending||dirty()||entry.confirming)return;entry.confirming=true;const source=structuredClone(entry.source),all=source.scope==='all';try{if(await confirmAction((all?'Delete ':'Remove ')+source.name+'?',all?'Delete this item from the catalog, shopping list and every saved list for the household? Past purchases will stay in history.':'Remove this item from the selected list only? The catalog and purchase history will not change.',all?'Delete item':'Remove')){if(!valid()||readOnly()||filter!==source.scope)return;entry.base=source;entry.draft=all?{deleteCatalog:true}:{remove:true};await save(entry);}}finally{entry.confirming=false;}};
    row.querySelector('[data-cell-retry]').onclick=()=>{try{const current=tableItems(getRows(),entry.source.scope).find(item=>item.key===entry.source.key);if(!current)throw Error('This item is no longer in the list. Discard this change.');entry.base=structuredClone(current);void save(entry);}catch(error){entry.error.textContent=error.message;}};
   }
   entry.source=item;entry.row.querySelector('.catalog-table-item>span').textContent=item.name+(item.archived?' (archived)':'');
   const category=entry.draft?.category??item.category,categoryMarkup=[...new Set([...knownCategories,category])].map(value=>`<option value="${esc(value)}">${esc(value)}</option>`).join('');if(entry.category.innerHTML!==categoryMarkup)entry.category.innerHTML=categoryMarkup;entry.category.value=category;
   const aisle=entry.draft?.locations?.[storeId]??base.find(option=>option.id===item.catalogId)?.locations?.[storeId]??'',aisleMarkup=options(locations,aisle);if(entry.aisle.innerHTML!==aisleMarkup)entry.aisle.innerHTML=aisleMarkup;entry.aisle.value=aisle;
   if(document.activeElement!==entry.quantity)entry.quantity.value=entry.draft?.quantity??item.quantity;
   const unit=entry.draft?.unit??item.unit,unitMarkup=unitChoices(rows,unit).map(value=>`<option value="${esc(value)}">${esc(value)}</option>`).join('');if(document.activeElement!==entry.unit&&entry.unit.innerHTML!==unitMarkup)entry.unit.innerHTML=unitMarkup;entry.unit.value=unit;
   entry.defaultInput.checked=entry.draft?.defaultToAdd??item.defaultToAdd??true;
   const blocked=readOnly()||entry.pending||!!entry.draft,scopedBlocked=blocked||(filter!=='all'&&filter!=='shopping'&&pending>0);
   for(const [control,label]of [[entry.aisle,'Aisle'],[entry.category,'Grocery category'],[entry.quantity,'Quantity'],[entry.unit,'Unit'],[entry.defaultInput,'Default to add']])control.setAttribute('aria-label',label+' for '+item.name);
   entry.aisle.disabled=blocked||!storeId;entry.category.disabled=blocked;entry.quantity.disabled=scopedBlocked;entry.unit.disabled=scopedBlocked;entry.defaultInput.disabled=scopedBlocked;entry.remove.disabled=scopedBlocked||pending>0;entry.remove.hidden=false;entry.remove.setAttribute('aria-label',filter==='all'?'Delete '+item.name+' everywhere':'Remove '+item.name+' from list');entry.remove.title=filter==='all'?'Delete item everywhere':'Remove from this list';entry.edit.hidden=filter!=='all';entry.edit.disabled=blocked||pending>0;entry.edit.title='Edit '+item.name;entry.edit.setAttribute('aria-label','Edit '+item.name);entry.row.querySelector('[data-cell-retry]').hidden=!entry.error.textContent;
   if(entry.row!==cursor)body.insertBefore(entry.row,cursor);cursor=entry.row.nextElementSibling;
  }
  node.querySelector('table').classList.toggle('catalog-table-scoped',filter!=='all');node.querySelector('table').classList.toggle('catalog-table-template',!['all','shopping'].includes(filter));node.querySelectorAll('[data-table-column="defaultToAdd"]').forEach(cell=>cell.hidden=['all','shopping'].includes(filter));node.querySelectorAll('[data-table-column="quantity"],[data-table-column="unit"]').forEach(cell=>cell.hidden=filter==='all');
  node.querySelectorAll('[data-table-sort]').forEach(button=>{const active=button.dataset.tableSort===column;button.parentElement.setAttribute('aria-sort',active?(direction===1?'ascending':'descending'):'none');button.querySelector('svg,i')?.setAttribute('data-lucide',active?(direction===1?'arrow-up':'arrow-down'):'arrow-up-down');});
  const destination=scopes.find(scope=>scope.id===filter)?.name||'list',addLabel=filter==='all'?'Add catalog item':'Add item to '+destination;addInput.placeholder=addLabel;addInput.disabled=readOnly()||pending>0||!scopeExists;addButton.disabled=addInput.disabled;addButton.setAttribute('aria-label',addLabel);addButton.title=addLabel;
  const suggestions=base.filter(item=>!item.archived).map(item=>`<option value="${esc(item.name)}"></option>`).join('');if(node.querySelector('datalist').innerHTML!==suggestions)node.querySelector('datalist').innerHTML=suggestions;
  search.disabled=[...entries.values()].some(entry=>entry.draft)||pending>0;node.querySelector('[data-table-count]').textContent=items.length+(items.length===1?' item':' items');busy();icons();
 }
 function switchView(){if(pending||dirty()){status.textContent='Finish or discard the current change first.';render();return;}filter=scopeInput.value;if(filter==='all'&&['quantity','unit'].includes(column)||['all','shopping'].includes(filter)&&column==='defaultToAdd')column='name';render();}
 node.onsubmit=event=>event.preventDefault();search.oninput=render;scopeInput.onchange=switchView;storeInput.onchange=()=>{if(pending||dirty()){render();return;}storeId=storeInput.value;render();};
 addInput.oninput=busy;addInput.onkeydown=event=>{if(event.key==='Enter'&&!event.isComposing){event.preventDefault();void add();}};addButton.onclick=()=>void add();
 node.querySelectorAll('[data-table-sort]').forEach(button=>button.onclick=()=>{const next=button.dataset.tableSort;direction=column===next?-direction:1;column=next;render();});
 node.addEventListener('focusout',()=>setTimeout(()=>{if(valid())render();},0));
 node._beforeClose=()=>{if(!valid())return true;for(const entry of entries.values())if(typed(entry)&&!entry.pending&&!entry.draft)change(entry,{quantity:entry.quantity.value});if(pending){closeRequested=true;return false;}if(dirty()){status.textContent='Add, retry or discard the unsaved changes before closing.';return false;}return true;};
 node.querySelector('[data-table-list]').onclick=()=>{if(node._beforeClose()){disposed=true;onList();}};
 node.querySelector('[data-table-discard]').onclick=()=>{for(const entry of entries.values())entry.draft=null;addInput.value='';close();};
 render();return {node,receive:()=>{if(node.isConnected)render();},dispose(){disposed=true;node._beforeClose=null;node.replaceChildren();},isBusy:()=>valid()&&node.isConnected&&(pending>0||dirty())};
}
