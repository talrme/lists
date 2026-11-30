import {esc} from './task-fields.js?v=organizer1';
import {orderedSavedLists,movedSavedList} from './grocery-list-preferences.js?v=2';

const icon=name=>`<i data-lucide="${name}" aria-hidden="true"></i>`;
export function savedListManager({getRows,getSettings,saveSettings,readOnly,ready,context,motion,onUse,onEdit,onDelete}){
 const node=document.createElement('div');node.className='grocery-saved-manager';node.innerHTML='<label class="saved-list-sort">Order<select aria-label="Saved-list order"><option value="starred">Starred first</option><option value="name">A to Z</option><option value="recent">Recently added</option><option value="custom">Custom order</option></select></label><div class="grocery-manager-list" id="grocery-saved-list-rows" role="list"></div><p class="sr-only" role="status" aria-live="polite"></p>';
 const container=node.querySelector('#grocery-saved-list-rows'),select=node.querySelector('select'),epoch=context();let disposed=false,dragging=false,chosen=false,chosenTouch=false,saving=false,redrawPending=false,suppressUntil=0,sortable;
 const valid=()=>!disposed&&epoch===context()&&node.isConnected,blocked=()=>readOnly()||!ready()||saving,canMove=()=>valid()&&!blocked()&&getSettings().listSort==='custom';
 async function save(patch,focus){
  if(!valid()||blocked())return;saving=true;select.disabled=true;container.querySelectorAll('button').forEach(button=>button.disabled=true);
  try{await saveSettings(patch);}finally{if(valid()){saving=false;draw();if(focus){const id=CSS.escape(focus.id),selector=focus.star?`[data-star-list="${id}"]`:`[data-use-list="${id}"]`;node.querySelector(selector)?.focus({preventScroll:true});}}}
 }
 function draw(){
  if(disposed||epoch!==context())return;if(dragging||chosen){redrawPending=true;return;}redrawPending=false;
  const settings=getSettings(),rows=orderedSavedLists(getRows(),settings),stars=new Set(settings.starred),custom=settings.listSort==='custom',disabled=blocked(),active=document.activeElement,focus=container.contains(active)?active?.dataset:null;
  select.value=settings.listSort;select.disabled=disabled;container.dataset.customOrder=String(custom);
  container.innerHTML=rows.map(row=>`<div class="grocery-saved-list" role="listitem" data-saved-list-id="${esc(row.id)}"><button type="button" class="icon-button saved-list-star" data-star-list="${esc(row.id)}" aria-label="${stars.has(row.id)?'Unstar':'Star'} ${esc(row.value.name)}" aria-pressed="${stars.has(row.id)}" title="${stars.has(row.id)?'Unstar':'Star'} saved list" ${disabled?'disabled':''}>${icon('star')}</button><button type="button" data-use-list="${esc(row.id)}" ${custom?'aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"':''}><strong>${esc(row.value.name)}</strong><small>${row.value.entries.length} items</small></button><button type="button" class="icon-button" data-edit-list="${esc(row.id)}" aria-label="Edit ${esc(row.value.name)}" title="Edit saved list">${icon('pencil')}</button><button type="button" class="icon-button danger" data-delete-list="${esc(row.id)}" aria-label="Delete ${esc(row.value.name)}" title="Delete saved list" ${disabled?'disabled':''}>${icon('trash-2')}</button></div>`).join('')||'<p class="settings-note">No saved lists yet.</p>';
  window.lucide?.createIcons({attrs:{'stroke-width':1.8}});
  if(focus){const key=['starList','useList','editList','deleteList'].find(key=>focus[key]);if(key){const attribute=key.replace(/[A-Z]/g,char=>'-'+char.toLowerCase()),target=container.querySelector(`[data-${attribute}="${CSS.escape(focus[key])}"]:not(:disabled)`)||container.querySelector(`[data-use-list="${CSS.escape(focus[key])}"]`);target?.focus({preventScroll:true});}}
 }
 select.onchange=()=>void save({listSort:select.value});
 container.addEventListener('click',event=>{if(performance.now()<suppressUntil){event.preventDefault();event.stopImmediatePropagation();}},true);
 container.onclick=event=>{
  const button=event.target.closest('button'),id=button?.dataset.useList||button?.dataset.editList||button?.dataset.deleteList||button?.dataset.starList,row=getRows().find(row=>row.id===id&&!row.value.archived);if(!row||!valid())return;
  if(button.dataset.useList)onUse(row);else if(button.dataset.editList)onEdit(row);else if(button.dataset.deleteList){if(!blocked())onDelete(row);}
  else if(button.dataset.starList){const stars=new Set(getSettings().starred);if(stars.has(id))stars.delete(id);else if(stars.size<1000)stars.add(id);void save({starred:[...stars]},{id,star:true});}
 };
 container.addEventListener('keydown',event=>{
  if(!canMove()||!event.altKey||event.ctrlKey||event.metaKey||!['ArrowUp','ArrowDown'].includes(event.key))return;const button=event.target.closest('[data-use-list]');if(!button)return;event.preventDefault();event.stopPropagation();
  const id=button.dataset.useList,delta=event.key==='ArrowUp'?-1:1;void save({order:movedSavedList(getRows(),getSettings(),id,delta)},{id});node.querySelector('[role=status]').textContent=button.querySelector('strong').textContent+' moved '+(delta===-1?'up':'down');
 });
 container.addEventListener('contextmenu',event=>{if(canMove()&&event.target.closest('[data-use-list]'))event.preventDefault();});
 sortable=new window.Sortable(container,{
  draggable:'.grocery-saved-list',filter:event=>!canMove()||!!event.target.closest('button:not([data-use-list]),input,textarea,select,a'),preventOnFilter:false,
  forceFallback:true,fallbackOnBody:false,fallbackTolerance:4,delay:150,delayOnTouchOnly:true,touchStartThreshold:6,animation:motion.enabled('reorder')?180:0,scrollSensitivity:70,scrollSpeed:12,
  ghostClass:'store-aisle-placeholder',chosenClass:'store-aisle-chosen',fallbackClass:'saved-list-float',
  onChoose(event){chosen=true;chosenTouch=!!event.originalEvent?.touches||event.originalEvent?.pointerType==='touch';sortable.option('animation',motion.enabled('reorder')?180:0);},
  onUnchoose(){if(!chosen)return;chosen=false;if(dragging||chosenTouch)suppressUntil=performance.now()+350;if(!dragging&&redrawPending)setTimeout(()=>{if(valid())draw();},0);},
  onMove:()=>canMove(),
  onStart(){dragging=true;select.disabled=true;},
  onEnd(event){dragging=false;chosen=false;suppressUntil=performance.now()+350;if(!valid())return;if(canMove()&&event.oldDraggableIndex!==event.newDraggableIndex){const order=[...container.querySelectorAll('.grocery-saved-list:not(.saved-list-float)')].map(row=>row.dataset.savedListId);void save({order});}else draw();}
 });
 draw();return {node,receive:draw,isBusy:()=>valid()&&(saving||dragging||chosen),dispose(){if(disposed)return;disposed=true;dragging=false;chosen=false;sortable.destroy();}};
}
