import {esc} from './task-fields.js?v=organizer1';
import {orderedSavedLists,movedSavedList} from './grocery-list-preferences.js?v=1';

const icon=name=>`<i data-lucide="${name}" aria-hidden="true"></i>`;
export function savedListManager({getRows,getSettings,saveSettings,readOnly,ready,context,motion,onUse,onEdit,onDelete}){
 const node=document.createElement('div');node.className='grocery-saved-manager';node.innerHTML='<label class="saved-list-sort">Order<select aria-label="Saved-list order"><option value="starred">Starred first</option><option value="name">A to Z</option><option value="custom">Custom order</option></select></label><div class="grocery-manager-list" id="grocery-saved-list-rows"></div><p class="sr-only" role="status" aria-live="polite"></p>';
 const container=node.querySelector('#grocery-saved-list-rows'),select=node.querySelector('select'),epoch=context();let disposed=false,dragging=false,saving=false,sortable;
 const valid=()=>!disposed&&epoch===context()&&node.isConnected,blocked=()=>readOnly()||!ready()||saving;
 async function save(patch,focus){
  if(!valid()||blocked())return;saving=true;select.disabled=true;container.querySelectorAll('button').forEach(button=>button.disabled=true);
  try{await saveSettings(patch);}finally{if(valid()){saving=false;draw();if(focus){const id=CSS.escape(focus.id),selector=focus.star?`[data-star-list="${id}"]`:`[data-move-list="${id}"][data-step="${focus.step}"]:not(:disabled)`;(node.querySelector(selector)||node.querySelector(`[data-use-list="${id}"]`))?.focus({preventScroll:true});}}}
 }
 function draw(){
  if(disposed||epoch!==context()||dragging)return;
  const settings=getSettings(),rows=orderedSavedLists(getRows(),settings),stars=new Set(settings.starred),custom=settings.listSort==='custom',disabled=blocked(),active=document.activeElement,focus=container.contains(active)?active?.dataset:null;
  select.value=settings.listSort;select.disabled=disabled;
  container.innerHTML=rows.map((row,index)=>`<div class="grocery-saved-list" data-saved-list-id="${esc(row.id)}"><button type="button" class="icon-button saved-list-star" data-star-list="${esc(row.id)}" aria-label="${stars.has(row.id)?'Unstar':'Star'} ${esc(row.value.name)}" aria-pressed="${stars.has(row.id)}" title="${stars.has(row.id)?'Unstar':'Star'} saved list" ${disabled?'disabled':''}>${icon('star')}</button><button type="button" data-use-list="${esc(row.id)}"><strong>${esc(row.value.name)}</strong><small>${row.value.entries.length} items</small></button>${custom?`<button type="button" class="icon-button saved-list-grip" data-saved-list-drag aria-label="Drag ${esc(row.value.name)}" title="Drag to reorder" ${disabled?'disabled':''}>${icon('grip-vertical')}</button><div class="saved-list-move"><button type="button" data-move-list="${esc(row.id)}" data-step="-1" aria-label="Move ${esc(row.value.name)} up" title="Move up" ${disabled||index===0?'disabled':''}>${icon('arrow-up')}</button><button type="button" data-move-list="${esc(row.id)}" data-step="1" aria-label="Move ${esc(row.value.name)} down" title="Move down" ${disabled||index===rows.length-1?'disabled':''}>${icon('arrow-down')}</button></div>`:''}<button type="button" class="icon-button" data-edit-list="${esc(row.id)}" aria-label="Edit ${esc(row.value.name)}" title="Edit saved list">${icon('pencil')}</button><button type="button" class="icon-button danger" data-delete-list="${esc(row.id)}" aria-label="Delete ${esc(row.value.name)}" title="Delete saved list" ${disabled?'disabled':''}>${icon('trash-2')}</button></div>`).join('')||'<p class="settings-note">No saved lists yet.</p>';
  window.lucide?.createIcons({attrs:{'stroke-width':1.8}});
  if(focus){const key=['starList','moveList','useList','editList','deleteList'].find(key=>focus[key]);if(key){const attribute=key.replace(/[A-Z]/g,char=>'-'+char.toLowerCase()),selector=`[data-${attribute}="${CSS.escape(focus[key])}"]`+(focus.step?`[data-step="${focus.step}"]`:''),target=container.querySelector(selector+':not(:disabled)')||container.querySelector(`[data-use-list="${CSS.escape(focus[key])}"]`);target?.focus({preventScroll:true});}}
 }
 select.onchange=()=>void save({listSort:select.value});
 container.onclick=event=>{
  const button=event.target.closest('button'),id=button?.dataset.useList||button?.dataset.editList||button?.dataset.deleteList||button?.dataset.starList||button?.dataset.moveList,row=getRows().find(row=>row.id===id&&!row.value.archived);if(!row||!valid())return;
  if(button.dataset.useList)onUse(row);else if(button.dataset.editList)onEdit(row);else if(button.dataset.deleteList){if(!blocked())onDelete(row);}
  else if(button.dataset.starList){const stars=new Set(getSettings().starred);if(stars.has(id))stars.delete(id);else if(stars.size<1000)stars.add(id);void save({starred:[...stars]},{id,star:true});}
  else if(button.dataset.moveList){void save({order:movedSavedList(getRows(),getSettings(),id,Number(button.dataset.step))},{id,step:button.dataset.step});node.querySelector('[role=status]').textContent=row.value.name+' moved '+(button.dataset.step==='-1'?'up':'down');}
 };
 sortable=new window.Sortable(container,{draggable:'.grocery-saved-list',handle:'[data-saved-list-drag]',filter:()=>blocked()||getSettings().listSort!=='custom',preventOnFilter:false,forceFallback:true,fallbackOnBody:false,fallbackTolerance:4,delay:150,delayOnTouchOnly:true,touchStartThreshold:6,animation:motion.enabled('reorder')?180:0,ghostClass:'store-aisle-placeholder',chosenClass:'store-aisle-chosen',fallbackClass:'saved-list-float',onMove:()=>valid()&&!blocked()&&getSettings().listSort==='custom',onStart(){dragging=true;},onEnd(){dragging=false;if(!valid())return;const order=[...container.querySelectorAll('.grocery-saved-list:not(.saved-list-float)')].map(row=>row.dataset.savedListId);void save({order});}});
 draw();return {node,receive:draw,isBusy:()=>valid()&&(saving||dragging),dispose(){disposed=true;dragging=false;sortable.destroy();}};
}
