import {defaultStore} from './grocery-catalog.js?v=2';
import {prepareAislePlan,exportAisleSetup} from './grocery-aisle-plan.js?v=2';
import {esc} from './task-fields.js?v=organizer1';

export function aisleImport({getRows,stores,send,readOnly,context,close,confirmAction,ready}){
 const node=document.createElement('form');node.id='grocery-aisle-import';node.className='grocery-form';
 node.innerHTML='<label class="field">Store<select data-plan-store aria-label="Plan store"></select></label><details class="aisle-plan-export"><summary>Share current aisles & shopping items</summary><button type="button" class="secondary" data-plan-copy>Copy current setup</button><label class="field">Current setup<textarea data-plan-export readonly rows="5" aria-label="Current store setup"></textarea></label></details><label class="field">Aisle plan<textarea data-plan-input rows="8" spellcheck="false" autocomplete="off" maxlength="100000" placeholder="Paste your prepared plan" aria-label="Aisle plan"></textarea></label><button type="button" class="secondary" data-plan-preview>Preview changes</button><p class="settings-note" data-plan-status role="status"></p><div data-plan-results></div><div class="modal-footer"><button type="submit" class="primary" data-plan-apply disabled>Apply changes</button><button type="button" class="secondary" data-plan-close>Close</button></div>';
 const input=node.querySelector('[data-plan-input]'),select=node.querySelector('[data-plan-store]'),results=node.querySelector('[data-plan-results]'),status=node.querySelector('[data-plan-status]'),apply=node.querySelector('[data-plan-apply]'),scope=context();
 let preview=null,saving=false,disposed=false,applied=false,allowClose=false,confirming=false;
 const valid=()=>!disposed&&scope===context()&&node.isConnected,dirty=()=>!!input.value.trim()&&!applied&&(!preview||!!preview.command||preview.errors.length>0);
 select.innerHTML=stores().map(store=>`<option value="${esc(store.id)}">${esc(store.name)}</option>`).join('');select.value=stores().some(store=>store.id===defaultStore)?defaultStore:stores()[0]?.id||'';
 function invalidate(){preview=null;applied=false;apply.disabled=true;results.replaceChildren();status.textContent='';}
 function prepare(){if(!ready())throw Error('Wait for groceries to finish loading before previewing.');if(readOnly())throw Error('Return to your own household to apply a plan.');const result=prepareAislePlan(input.value,getRows(),stores());if(result.storeId!==select.value)throw Error('The plan is for a different store. Select its store above before previewing.');return result;}
 function show(result){
  preview=result;apply.disabled=!!result.errors.length||!result.command||readOnly();
  results.innerHTML=`<h3>${esc(result.storeName)}</h3>${result.errors.length?`<ul class="inline-error" role="alert">${result.errors.map(error=>`<li>${esc(error)}</li>`).join('')}</ul>`:''}<p class="settings-note">${result.layoutChanged?'Aisle order will be updated.':'Aisle order unchanged.'} ${result.assignments.filter(item=>item.changed).length} item locations will change.</p><ol class="aisle-plan-locations">${result.locations.map(aisle=>`<li>${esc(aisle.name)}</li>`).join('')}</ol>${result.removed.length?`<p class="aisle-plan-warning">Remove aisles: ${esc(result.removed.map(aisle=>aisle.name).join(', '))}.${result.affected.length?' These items will be Unmapped: '+esc(result.affected.map(item=>item.name).join(', '))+'.':''} No grocery items are deleted.</p>`:''}${result.assignments.length?`<div class="aisle-plan-table" tabindex="0" aria-label="Item location changes"><table><thead><tr><th>Item</th><th>Current</th><th>Planned</th></tr></thead><tbody>${result.assignments.map(item=>`<tr><th scope="row">${esc(item.name)}</th><td>${esc(item.previous)}</td><td>${esc(item.next)}${item.changed?'':' (unchanged)'}</td></tr>`).join('')}</tbody></table></div>`:''}`;
  status.textContent=result.errors.length?'Fix the listed issues in the plan, then preview again.':result.command?'Review the changes, then apply.':'Everything in this plan is already in place.';
 }
 input.oninput=invalidate;select.onchange=()=>{invalidate();node.querySelector('[data-plan-export]').value='';};
 node.querySelector('[data-plan-preview]').onclick=()=>{invalidate();try{show(prepare());}catch(error){status.textContent=error.message;}};
 node.querySelector('[data-plan-copy]').onclick=async()=>{try{if(!ready())throw Error('Wait for groceries to finish loading.');const store=stores().find(store=>store.id===select.value);if(!store)throw Error('Select an available store.');const output=node.querySelector('[data-plan-export]');output.value=exportAisleSetup(getRows(),store);try{await navigator.clipboard.writeText(output.value);if(valid())status.textContent='Current setup copied. Share it in the chat.';}catch{if(valid()){output.focus();output.select();status.textContent='Select and copy the current setup above.';}}}catch(error){status.textContent=error.message;}};
 node.onsubmit=async event=>{
  event.preventDefault();if(!valid()||saving||!preview||applied||readOnly())return;
  try{const current=prepare();if(current.fingerprint!==preview.fingerprint){show(current);status.textContent='Groceries changed since your preview. Review the updated changes and apply again.';return;}if(current.errors.length||!current.command)return;
   saving=true;node.dataset.saving='true';node.querySelectorAll('button,input,textarea,select').forEach(control=>control.disabled=true);status.textContent='Saving on this device…';
   await send(current.command);if(!valid())return;applied=true;preview=null;status.textContent='Saved on this device. Changes sync through the normal grocery queue; check Pending changes if syncing needs attention.';
  }catch(error){if(valid())status.textContent=error.message||'Could not save. Preview and try again.';}
  finally{if(valid()){saving=false;delete node.dataset.saving;node.querySelectorAll('button,input,textarea,select').forEach(control=>control.disabled=false);apply.disabled=applied||!preview||!!preview.errors.length||!preview.command||readOnly();}}
 };
 node._beforeClose=()=>{if(!valid()||allowClose)return true;if(saving)return false;if(!dirty())return true;if(!confirming){confirming=true;void confirmAction('Discard this aisle plan?','The pasted plan has not been applied.','Discard').then(ok=>{confirming=false;if(valid()&&ok){allowClose=true;close();}});}return false;};
 node.querySelector('[data-plan-close]').onclick=close;
 if(readOnly())node.querySelector('[data-plan-preview]').disabled=true;
 return {node,isBusy:()=>valid()&&node.isConnected&&(saving||dirty()),dispose(){disposed=true;node._beforeClose=null;}};
}
