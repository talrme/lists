import {prepareRecipePlan} from './grocery-recipe-plan.js?v=2';
import {esc} from './task-fields.js?v=organizer1';

export function recipeImport({getRows,send,readOnly,context,close,confirmAction,ready,onLists}){
 const node=document.createElement('form');node.id='grocery-recipe-import';node.className='grocery-form';
 node.innerHTML='<label class="field">Recipe data<textarea data-recipe-input rows="8" maxlength="100000" spellcheck="false" autocomplete="off" placeholder="Paste the recipe JSON prepared in chat"></textarea></label><button type="button" class="secondary" data-recipe-preview>Preview recipes</button><p class="settings-note" data-recipe-status role="status"></p><div data-recipe-results></div><div class="modal-footer"><button type="submit" class="primary" data-recipe-save disabled>Import saved lists</button><button type="button" class="secondary" data-recipe-close>Close</button></div><button type="button" class="text-button" data-recipe-lists hidden>View saved lists</button>';
 const input=node.querySelector('textarea'),status=node.querySelector('[data-recipe-status]'),results=node.querySelector('[data-recipe-results]'),save=node.querySelector('[data-recipe-save]'),scope=context();
 let preview=null,saving=false,applied=false,disposed=false,allowClose=false,confirming=false;
 const valid=()=>!disposed&&scope===context()&&node.isConnected,dirty=()=>!!input.value.trim()&&!applied;
 function invalidate(){preview=null;applied=false;save.disabled=true;results.replaceChildren();status.textContent='';node.querySelector('[data-recipe-lists]').hidden=true;}
 function prepare(){if(!ready())throw Error('Wait for groceries to finish loading.');if(readOnly())throw Error('Return to your own household before importing.');return prepareRecipePlan(input.value,getRows());}
 function show(result){
  preview=result;save.disabled=readOnly()||!result.command;save.textContent=result.command?'Import '+result.command.rows.length+' saved '+(result.command.rows.length===1?'list':'lists'):'Import saved lists';
  results.innerHTML=(result.errors.length?'<ul class="inline-error" role="alert">'+result.errors.map(error=>'<li>'+esc(error)+'</li>').join('')+'</ul>':'')+result.recipes.map(recipe=>`<section class="recipe-import-preview"><h3>${esc(recipe.name)}</h3><p class="settings-note">${esc(recipe.status)} · ${recipe.details.length} ingredients</p><ul>${recipe.details.map(({entry,matched,archived})=>`<li><div><strong>${esc(entry.name)}</strong><small>${esc(entry.category)}${!matched?' · New ingredient':archived?' · Archived catalog item':''}${entry.defaultToAdd?'':' · Optional by default'}</small>${entry.notes?`<p>${esc(entry.notes)}</p>`:''}</div><span>${entry.quantity} ${esc(entry.unit)}</span></li>`).join('')}</ul></section>`).join('');
  status.textContent=result.errors.length?'Fix the listed issues in the pasted data, then preview again.':result.command?'Review before importing. Deleted recipes marked for restoration will use the pasted ingredients. Your shopping list and active saved lists will not change.':'These list names already exist. Nothing will be imported.';
 }
 input.oninput=invalidate;
 node.querySelector('[data-recipe-preview]').onclick=()=>{if(!valid()||saving)return;invalidate();try{show(prepare());}catch(error){status.textContent=error.message;}};
 node.onsubmit=async event=>{
  event.preventDefault();if(!valid()||saving||!preview||applied||readOnly())return;
  try{const current=prepare();if(current.fingerprint!==preview.fingerprint){show(current);status.textContent='Groceries changed. Review this refreshed preview before importing.';return;}if(!current.command)return;
   saving=true;node.dataset.saving='true';node.querySelectorAll('button,input,textarea').forEach(control=>control.disabled=true);status.textContent='Saving on this device...';
   await send(current.command);if(!valid())return;applied=true;preview=null;status.textContent='Saved on this device. Recipes sync with your household through the normal grocery queue.';node.querySelector('[data-recipe-lists]').hidden=false;
  }catch(error){if(valid())status.textContent=error.message||'Could not import. Preview and try again.';}
  finally{if(valid()){saving=false;delete node.dataset.saving;node.querySelectorAll('button,input,textarea').forEach(control=>control.disabled=false);save.disabled=applied||!preview?.command||readOnly();}}
 };
 node._beforeClose=()=>{if(!valid()||allowClose)return true;if(saving)return false;if(!dirty())return true;if(!confirming){confirming=true;void confirmAction('Discard pasted recipes?','The recipe data has not been imported.','Discard').then(ok=>{confirming=false;if(valid()&&ok){allowClose=true;close();}});}return false;};
 node.querySelector('[data-recipe-close]').onclick=close;node.querySelector('[data-recipe-lists]').onclick=()=>{if(applied&&!saving&&valid())onLists();};
 if(readOnly())node.querySelector('[data-recipe-preview]').disabled=true;
 return {node,isBusy:()=>valid()&&(saving||dirty()),dispose(){disposed=true;node._beforeClose=null;}};
}
