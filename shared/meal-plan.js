import {dayKey,addDays,validDay} from './core.js?v=organizer1';
import {docId} from './grocery-core.js?v=4';
import {normalize} from './grocery-catalog.js?v=2';
import {esc} from './task-fields.js?v=organizer1';
import {mealRecipes,mealRecipeMatches,mealRecipeLine,recipeIngredientsCovered} from './meal-recipes.js?v=2';

export function mealDays(start=dayKey(),previous=0){
 if(!validDay(start)||!Number.isSafeInteger(previous)||previous<0)throw new Error('Choose a valid meal date and previous-day count.');
 return Array.from({length:10+previous},(_,index)=>addDays(start,index-previous));
}

export function mealCommand(day,text){
 if(!validDay(day)||typeof text!=='string'||text.length>1000)throw new Error('Use a valid date and up to 1,000 characters per day.');
 return {action:'write',rows:[{id:docId('meal',day),key:day,type:'meal',kind:'patch',value:{text:text.trim()}}]};
}

export function createMealPlan({host,send,readOnly,context,notify,onRecipe=()=>{}}){
 const entries=new Map(),pending=new Set();let generation=0,records=new Map(),previousDays=0,allRows=[];
 host.classList.add('meal-plan');host.setAttribute('aria-label','Meal plan');
 const history=document.createElement('div'),rowsHost=document.createElement('div');history.className='meal-plan-history';
 history.innerHTML='<button type="button" class="text-button" data-meal-previous><i data-lucide="chevron-up" aria-hidden="true"></i><span>Show previous days</span></button><button type="button" class="text-button" data-meal-today hidden>Back to today</button>';
 host.append(history,rowsHost);
 history.querySelector('[data-meal-previous]').onclick=()=>{previousDays+=7;render();};
 history.querySelector('[data-meal-today]').onclick=()=>{previousDays=0;render();entries.get(dayKey())?.row.scrollIntoView({block:'nearest'});};
 const busy=()=>host.toggleAttribute('data-saving',pending.size>0);
 function fit(input){if(!input.getClientRects().length)return;input.style.height='auto';input.style.height=Math.max(44,input.scrollHeight)+'px';}
 function recipeActions(entry){
  const matches=mealRecipeMatches(entry.input.value,allRows).filter(recipe=>!recipeIngredientsCovered(recipe,allRows));
  const markup=matches.map(recipe=>`<button type="button" class="text-button" data-meal-recipe="${esc(recipe.id)}" aria-label="Add ingredients for ${esc(recipe.value.name)}..." title="Choose ingredients before adding" ${readOnly()?'disabled':''}><i data-lucide="list-plus" aria-hidden="true"></i><span>${matches.length===1?'Add ingredients to list...':esc(recipe.value.name)+' ingredients...'}</span></button>`).join('');
  if(entry.actionsMarkup!==markup){entry.actionsMarkup=markup;entry.actions.innerHTML=markup;window.lucide?.createIcons({attrs:{'stroke-width':1.8}});}
 }
 function recipePicker(entry){
  const {input,list}=entry;let choiceLine=null;
  input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');input.setAttribute('aria-controls',list.id);
  function hide(){list.hidden=true;list.replaceChildren();input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');}
  function show(){
   hide();if(readOnly()||!input.isConnected||entries.get(entry.day)!==entry)return;
   const line=mealRecipeLine(input.value,input.selectionStart),key=normalize(line.query);choiceLine={...line,text:input.value};if(!key)return;
   const matches=mealRecipes(allRows).filter(recipe=>normalize(recipe.value.name).includes(key)).slice(0,8);
   list.innerHTML=matches.map((recipe,index)=>`<button type="button" role="option" tabindex="-1" aria-selected="false" id="${list.id}-${index}" data-recipe-choice="${esc(recipe.id)}">${esc(recipe.value.name)}</button>`).join('');list.hidden=!matches.length;input.setAttribute('aria-expanded',String(!!matches.length));
  }
  function choose(id){
   if(readOnly()||!input.isConnected||entries.get(entry.day)!==entry)return;
   const recipe=mealRecipes(allRows).find(recipe=>recipe.id===id),line=choiceLine;if(!recipe||!line||line.text!==input.value){hide();return;}
   const text=input.value.slice(0,line.start)+recipe.value.name+input.value.slice(line.end);
   if(text.length>1000){entry.error.textContent='Use up to 1,000 characters per day.';return;}
   input.value=text;input.setSelectionRange(line.start+recipe.value.name.length,line.start+recipe.value.name.length);input.dispatchEvent(new Event('input',{bubbles:true}));input.focus({preventScroll:true});hide();
  }
  list.onmousedown=event=>event.preventDefault();list.onclick=event=>{const button=event.target.closest('[data-recipe-choice]');if(button)choose(button.dataset.recipeChoice);};
  input.onfocus=show;input.onclick=show;
  entry.row.querySelector('.meal-plan-entry').onfocusout=event=>{if(!event.currentTarget.contains(event.relatedTarget))hide();};
  function keydown(event){
   if(event.isComposing||event.keyCode===229||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return false;
   if(event.key==='Escape'&&!list.hidden){event.preventDefault();event.stopPropagation();hide();return true;}
   if(event.key==='Tab'){hide();return false;}
   const options=[...list.querySelectorAll('[data-recipe-choice]')],selected=options.findIndex(option=>option.id===input.getAttribute('aria-activedescendant'));
   if(event.key==='Enter'&&selected>=0){event.preventDefault();choose(options[selected].dataset.recipeChoice);return true;}
   if(!['ArrowDown','ArrowUp'].includes(event.key)||!options.length)return false;
   event.preventDefault();const next=event.key==='ArrowDown'?Math.min(selected+1,options.length-1):selected<0?options.length-1:Math.max(selected-1,0);options.forEach((option,index)=>option.setAttribute('aria-selected',String(index===next)));input.setAttribute('aria-activedescendant',options[next].id);options[next].scrollIntoView({block:'nearest'});return true;
  }
  hide();return {show,hide,keydown};
 }
 function refresh(entry){
  entry.remote=records.get(entry.day)?.value?.text||'';
  if(!entry.dirty&&!entry.saving&&document.activeElement!==entry.input)entry.input.value=entry.remote;
  entry.input.disabled=readOnly();if(readOnly()||host.hidden)entry.picker.hide();recipeActions(entry);fit(entry.input);
 }
 async function save(entry){
  clearTimeout(entry.timer);if(!entry.dirty||entry.saving||readOnly())return;
  const text=entry.input.value.trim();if(text===entry.remote){entry.dirty=false;if(document.activeElement!==entry.input)entry.input.value=text;return;}
  const run=generation,epoch=context(),version=entry.version;entry.dirty=false;entry.saving=true;entry.error.textContent='';pending.add(entry);busy();let failed=false;
  try{
   await send(mealCommand(entry.day,text));if(run!==generation||epoch!==context())return;
   entry.remote=text;if(entry.version===version&&document.activeElement!==entry.input)entry.input.value=text;
  }catch(error){
   if(run!==generation||epoch!==context())return;failed=true;entry.dirty=true;entry.error.textContent=error.message||'Could not save this meal.';notify('Your meal could not be saved. Its text is still here.');
  }finally{
   if(run===generation&&epoch===context()){entry.saving=false;pending.delete(entry);busy();fit(entry.input);if(entry.dirty&&(!failed||entry.version!==version))void save(entry);}
  }
 }
 function render(){
  const today=dayKey(),days=mealDays(today,previousDays),wanted=new Set(days);
  history.querySelector('[data-meal-previous] span').textContent=previousDays?'Show 7 earlier days':'Show previous days';
  history.querySelector('[data-meal-today]').hidden=previousDays===0;
  for(const [day,entry] of entries)if(!wanted.has(day)){
   if(entry.dirty||entry.saving||document.activeElement===entry.input)days.unshift(day);
   else{clearTimeout(entry.timer);entry.row.remove();entries.delete(day);}
  }
  days.sort();days.forEach((day,index)=>{
   let entry=entries.get(day);
   if(!entry){
    const row=document.createElement('div');row.className='meal-plan-row';row.dataset.mealDay=day;
    row.innerHTML='<label class="meal-plan-date"><strong></strong><span></span></label><div class="meal-plan-entry"><textarea rows="1" maxlength="1000" placeholder="Add a meal..."></textarea><div class="meal-recipe-suggestions" role="listbox" aria-label="Recipe suggestions" hidden></div><div class="meal-recipe-actions"></div><small class="meal-plan-error" role="alert"></small></div>';
    const input=row.querySelector('textarea'),error=row.querySelector('small');input.id='meal-'+day;error.id='meal-error-'+day;input.setAttribute('aria-describedby',error.id);row.querySelector('label').htmlFor=input.id;
    const list=row.querySelector('.meal-recipe-suggestions'),actions=row.querySelector('.meal-recipe-actions');list.id='meal-recipes-'+day;
    entry={day,row,input,error,list,actions,remote:'',dirty:false,saving:false,version:0,timer:null};entries.set(day,entry);entry.picker=recipePicker(entry);
    input.oninput=()=>{entry.version++;entry.dirty=true;error.textContent='';fit(input);recipeActions(entry);entry.picker.show();clearTimeout(entry.timer);entry.timer=setTimeout(()=>void save(entry),500);};
    actions.onclick=event=>{const button=event.target.closest('[data-meal-recipe]');if(!button||readOnly()||entries.get(day)!==entry||!row.isConnected)return;const recipe=mealRecipeMatches(input.value,allRows).find(recipe=>recipe.id===button.dataset.mealRecipe);if(!recipe||recipeIngredientsCovered(recipe,allRows))return;entry.picker.hide();void save(entry);onRecipe(recipe);};
    input.onblur=()=>{if(entry.dirty)void save(entry);else refresh(entry);if(!mealDays(dayKey(),previousDays).includes(entry.day))render();};
    input.onkeydown=event=>{
     if(entry.picker.keydown(event))return;
     if(event.key!=='Enter'||event.shiftKey||event.ctrlKey||event.altKey||event.metaKey||event.isComposing||event.keyCode===229)return;
     event.preventDefault();if(readOnly())return;
     const fields=[...host.querySelectorAll('textarea')],next=fields[fields.indexOf(input)+1];
     void save(entry);if(next&&!next.disabled){next.focus();next.scrollIntoView({block:'nearest'});}
    };
   }
   const date=new Date(day+'T12:00:00Z'),label=entry.row.querySelector('label');
   label.querySelector('strong').textContent=day===today?'Today':day===addDays(today,1)?'Tomorrow':new Intl.DateTimeFormat('en-US',{weekday:'long',timeZone:'UTC'}).format(date);
   label.querySelector('span').textContent=new Intl.DateTimeFormat('en-US',{...(day===today||day===addDays(today,1)?{weekday:'long'}:{}),month:'short',day:'numeric',...(day.slice(0,4)!==today.slice(0,4)?{year:'numeric'}:{}),timeZone:'UTC'}).format(date);
   entry.input.setAttribute('aria-label','Meals for '+day);
   entry.input.enterKeyHint=index===days.length-1?'done':'next';
   if(rowsHost.children[index]!==entry.row)rowsHost.insertBefore(entry.row,rowsHost.children[index]||null);refresh(entry);
  });
 }
 return {
  render,receive(rows){allRows=rows;records=new Map(rows.filter(row=>row.type==='meal').map(row=>[row.key,row]));render();},
  flush:()=>Promise.all([...entries.values()].map(save)),
  hasDraft:()=>pending.size>0||[...entries.values()].some(entry=>entry.dirty),
  discard(){for(const entry of entries.values()){clearTimeout(entry.timer);entry.dirty=false;entry.input.value=entry.remote;entry.error.textContent='';entry.picker.hide();recipeActions(entry);fit(entry.input);}},
  reset(){generation++;for(const entry of entries.values()){clearTimeout(entry.timer);entry.dirty=false;entry.picker.hide();entry.input.onblur=null;entry.input.oninput=null;entry.input.onkeydown=null;entry.input.onfocus=null;entry.input.onclick=null;entry.actions.onclick=null;}entries.clear();pending.clear();records.clear();allRows=[];previousDays=0;rowsHost.replaceChildren();history.querySelector('[data-meal-today]').hidden=true;history.querySelector('[data-meal-previous] span').textContent='Show previous days';host.replaceChildren(history,rowsHost);busy();}
 };
}
