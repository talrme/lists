import {catalogId,categories,initialStores,defaultStore,normalize,suggestions} from './grocery-catalog.js?v=2';
import {activeId,cleanItem,inputQuantity,docId,groupedPurchases,frequentItems,visiblePurchases,hideShopCommand} from './grocery-core.js?v=7';
import {locationField} from './grocery-location-field.js?v=3';
import {catalogEdit,catalogItems} from './grocery-catalog-edit.js?v=4';
import {catalogTable} from './grocery-catalog-table.js?v=7';
import {groceryPreferences} from './grocery-list-preferences.js?v=2';
import {savedListManager} from './grocery-saved-manager.js?v=3';
import {catalogSuggestions} from './grocery-catalog-suggestions.js?v=1';
import {staplesPicker} from './grocery-staples.js?v=1';
import {groceryShareDialog} from './grocery-share-dialog.js?v=1';
import {bindQuantityStepper,wholeQuantityStep} from './grocery-quantity.js?v=1';
import {unitChoices} from './grocery-units.js?v=2';
import {aisleImport} from './grocery-aisle-import.js?v=3';
import {recipeImport} from './grocery-recipe-import.js?v=3';
import {aisleDrag} from './grocery-aisle-drag.js?v=1';
import {categoryNames,categoryField} from './grocery-category-field.js?v=3';
import {cleanListEntry,listChoices} from './grocery-saved-list.js?v=1';
import {esc} from './task-fields.js?v=organizer1';
import {dayKey} from './core.js?v=organizer1';
import {activityControls,activityInPeriod,activityOrder,activityStamp} from './activity-history.js?v=1';
import {completionPress} from './completion-press.js?v=1';
import {createMealPlan} from './meal-plan.js?v=7';
const icon=name=>`<i data-lucide="${name}" aria-hidden="true"></i>`;
const icons=()=>window.lucide?.createIcons({attrs:{'stroke-width':1.8}});
const options=(values,current,label=value=>value)=>values.map(value=>`<option value="${esc(value)}" ${value===current?'selected':''}>${esc(label(value))}</option>`).join('');
const displayQty=item=>`${item.quantity}${item.unit==='each'?'':` ${item.unit}`}`;
export function createGroceries({host,getStore,open,close,confirmAction,notify,motion,readOnly,context,onViewChange=()=>{}}){
 let data={rows:[],hasOlder:false},pending=new Set(),deleting=new Set(),historyCount=3,selectedStore=defaultStore,sort='category',updatePassive=()=>{},table=null,importer=null,storeDrag=null,sharing=null;
 const quantities=new Map();
 let personal=groceryPreferences(),personalReady=false,personalSaving=false,listManager=null;
 async function savePersonal(patch){
  if(readOnly()||!personalReady||personalSaving)return;const epoch=context(),previous=personal;personalSaving=true;personal=groceryPreferences({...personal,...patch});
  try{await getStore().saveGroceryPreferences(patch);}catch(error){if(epoch===context()){personal=previous;receivePreferences(personal,true);failed(error);}}finally{if(epoch===context()){personalSaving=false;render();updatePassive();}}
 }
 function receivePreferences(value,ready=false){personal=groceryPreferences(value);personalReady=ready;selectedStore=personal.storeId;sort=personal.groupBy;render();updatePassive();}
 function forgetQuantity(id){const state=quantities.get(id);clearTimeout(state?.timer);state?.animation?.cancel();quantities.delete(id);}
 function quantityControls(row){
  let state=quantities.get(row.id);const {quantity,unit}=row.value,compact=quantity===1&&unit==='each';
  if(!state){state={quantity,unit};quantities.set(row.id,state);}
  if(state.quantity!==quantity||state.unit!==unit){
   const generation=state.generation=(state.generation||0)+1;
   clearTimeout(state.timer);state.animation?.cancel();state.linger=compact;
   if(state.linger)state.timer=setTimeout(()=>{
    const node=host.querySelector(`[data-grocery-id="${CSS.escape(row.id)}"] .grocery-quantity`);
    state.animation=node&&motion.animate('reorder',node,[{opacity:1},{opacity:0}],{duration:180});
    Promise.resolve(state.animation?.finished).catch(()=>{}).then(()=>{if(quantities.get(row.id)!==state||state.generation!==generation||state.quantity!==1||state.unit!=='each')return;state.linger=false;render();});
   },3000);
   state.quantity=quantity;state.unit=unit;
  }
  return !compact||state.linger;
 }
 const catalog=()=>catalogItems(data.rows),stores=()=>{const map=new Map(initialStores.map(store=>[store.id,store]));for(const row of data.rows.filter(row=>row.type==='store'))map.set(row.key,{id:row.key,...row.value});return [...map.values()].filter(store=>!store.archived);};
 const active=()=>data.rows.filter(row=>row.type==='item'&&row.value.active&&!pending.has(row.id)),purchases=()=>visiblePurchases(data.rows);
 const send=command=>getStore().groceryCommand(command.action==='purchase'||command.action==='write'&&command.rows.some(row=>row.id.startsWith('item--')&&row.value?.active!==false)?{...command,rememberDefaults:true}:command);
 const patch=(type,key,value,expectedRev)=>({action:'write',rows:[{id:docId(type,key),key,type,kind:'patch',value,...(expectedRev!=null?{expectedRev}:{})}]});
 const unitOptions=(current,countOnly=false)=>options(unitChoices(data.rows,current||'each'),current||'each',value=>countOnly&&value==='each'?'No unit':value);
 function failed(error){notify(error.message||'Could not save. Please try again.');}
 const showAisles=()=>personal.showAisles;
 function remember(){void savePersonal({storeId:selectedStore,groupBy:sort,showAisles:personal.showAisles});}
 host.innerHTML=`<form class="grocery-compose" id="grocery-add"><label class="sr-only" for="grocery-name">Add a grocery</label><input id="grocery-name" placeholder="Add a grocery…" maxlength="120" autocomplete="off"><button class="icon-button" aria-label="Add grocery">${icon('plus')}</button><div id="grocery-suggestions" class="grocery-suggestions" hidden></div></form><div class="grocery-quick-actions"><button class="text-button" data-grocery-action="view">${icon('sliders-horizontal')}View Options</button><button class="text-button" data-grocery-action="lists">${icon('list-plus')}Add from Saved Lists</button></div><p id="grocery-status" class="settings-note" role="status"></p><div id="grocery-items"></div><p class="empty-state" id="grocery-empty">Your shopping list is clear.</p>`;
 const shopping=document.createElement('section');shopping.id='grocery-shopping-panel';shopping.className='grocery-shopping-panel';shopping.setAttribute('role','tabpanel');shopping.setAttribute('aria-labelledby','grocery-shopping-tab');shopping.append(...host.childNodes);host.append(shopping);
 const tableShortcut=document.createElement('button');tableShortcut.type='button';tableShortcut.id='grocery-shopping-table';tableShortcut.className='text-button grocery-table-shortcut';tableShortcut.innerHTML=icon('table-2')+'Table view';tableShortcut.onclick=()=>catalogManager('shopping');shopping.append(tableShortcut);
 const mealHost=document.createElement('section');mealHost.id='grocery-meal-panel';mealHost.hidden=true;mealHost.setAttribute('role','tabpanel');mealHost.setAttribute('aria-labelledby','grocery-meal-tab');host.append(mealHost);
 const tabs=document.createElement('div');tabs.className='grocery-view-tabs';tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Grocery views');tabs.innerHTML='<button type="button" role="tab" id="grocery-shopping-tab" data-grocery-view="shopping" aria-controls="grocery-shopping-panel" aria-selected="true">Shopping list</button><button type="button" role="tab" id="grocery-meal-tab" data-grocery-view="meals" aria-controls="grocery-meal-panel" aria-selected="false" tabindex="-1">Meal plan</button>';host.prepend(tabs);
 tabs.after(shopping.querySelector('#grocery-status'));
 const menu=document.createElement('div');menu.className='drawer-group';menu.id='grocery-menu';menu.hidden=true;
 const $=selector=>host.querySelector(selector)||menu.querySelector(selector),press=completionPress($('#grocery-items'),{context,onIdle:render});
 const mealPlan=createMealPlan({host:mealHost,send,readOnly,context,notify,onRecipe:recipe=>chooseItems(recipe.value.name,recipe.value.entries,{recipe,skipRecent:true})});
 function selectView(view,remember=true){view=view==='meals'?'meals':'shopping';press.cancel();shopping.hidden=view!=='shopping';mealHost.hidden=view!=='meals';tabs.querySelectorAll('button').forEach(button=>{const selected=button.dataset.groceryView===view;button.setAttribute('aria-selected',String(selected));button.tabIndex=selected?0:-1;});if(view==='meals')mealPlan.receive(data.rows);else void mealPlan.flush();if(remember)onViewChange(view);}
 tabs.onclick=event=>{const button=event.target.closest('[data-grocery-view]');if(button)selectView(button.dataset.groceryView);};
 tabs.onkeydown=event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const buttons=[...tabs.querySelectorAll('button')],current=buttons.indexOf(document.activeElement),index=event.key==='Home'?0:event.key==='End'?1:(current+1)%2;selectView(buttons[index].dataset.groceryView);buttons[index].focus();};
 const viewMarkup=()=>'<div class="grocery-view-controls" data-grocery-view-controls><strong>View Options</strong><fieldset class="grocery-group-by"><legend>Group by</legend><div class="grocery-grouping" role="group" aria-label="Group groceries by"><button type="button" data-grocery-sort="category">Category</button><button type="button" data-grocery-sort="store">Store Aisles</button></div></fieldset><fieldset class="grocery-view-option" data-grocery-option="store"><label>Store<select data-grocery-store aria-label="Shopping store"></select></label></fieldset><fieldset class="grocery-view-option" data-grocery-option="category"><label class="toggle-row">Show store aisles when grouped by category<input type="checkbox" data-grocery-display="groceryShowAisles"></label></fieldset></div>';
 menu.innerHTML=viewMarkup()+[['share','share-2','Share groceries'],['meals','calendar-days','Meal plan'],['catalog','library','Item catalog'],['lists','notebook-tabs','Add from Saved Lists'],['stores','store','Stores & aisles'],['purchases','receipt-text','Recently purchased'],['history','history','Recent shops'],['import-recipes','file-input','Import recipes']].map(([id,glyph,name])=>`<button data-grocery-action="${id}">${icon(glyph)}${name}</button>`).join('');
 bindViewControls(menu.querySelector('[data-grocery-view-controls]'));
 function bindViewControls(root){
  if(root.dataset.bound)return;root.dataset.bound='true';
  root.addEventListener('click',event=>{const button=event.target.closest('[data-grocery-sort]');if(!button)return;event.stopPropagation();if(button.dataset.grocerySort==='store'&&!selectedStore){selectedStore=stores().some(store=>store.id===defaultStore)?defaultStore:stores()[0]?.id||'';}sort=selectedStore?button.dataset.grocerySort:'category';remember();render();});
  root.querySelector('[data-grocery-store]').onchange=event=>{selectedStore=event.target.value;if(!selectedStore)sort='category';remember();render();};
  root.querySelectorAll('[data-grocery-display]').forEach(input=>input.onchange=()=>{if(input.checked&&!selectedStore)selectedStore=stores().some(store=>store.id===defaultStore)?defaultStore:stores()[0]?.id||'';void savePersonal({storeId:selectedStore,groupBy:sort,showAisles:input.checked});render();});
 }
 function bindSettings(root){root.querySelectorAll('[data-grocery-view-controls]').forEach(bindViewControls);render();}
 function viewOptions(){const node=document.createElement('div');node.id='grocery-view-options';node.innerHTML=viewMarkup();node.querySelector('strong').remove();bindViewControls(node.querySelector('[data-grocery-view-controls]'));open('View Options',node);render();}
 function render(){
  if(press.isActive())return;
  const available=stores();if(selectedStore&&!available.some(store=>store.id===selectedStore))selectedStore='';if(!selectedStore)sort='category';
  for(const root of [menu.querySelector('[data-grocery-view-controls]'),...document.querySelectorAll('#dialog [data-grocery-view-controls]')].filter(Boolean)){
   const select=root.querySelector('[data-grocery-store]'),markup='<option value="">Any store</option>'+available.map(store=>`<option value="${esc(store.id)}">${esc(store.name)}</option>`).join('');if(select.innerHTML!==markup)select.innerHTML=markup;select.value=selectedStore;
   root.querySelectorAll('[data-grocery-sort]').forEach(button=>{button.setAttribute('aria-pressed',String(button.dataset.grocerySort===sort));button.disabled=readOnly()||!personalReady||personalSaving||button.dataset.grocerySort==='store'&&!available.length;});
   root.querySelector('[data-grocery-option=store]').disabled=readOnly()||!personalReady||personalSaving||!available.length||sort!=='store'&&!showAisles();
   root.querySelector('[data-grocery-option=category]').disabled=readOnly()||!personalReady||personalSaving||sort!=='category'||!available.length;

   root.querySelectorAll('[data-grocery-display]').forEach(input=>input.checked=showAisles());
  }
  $('#grocery-status').textContent=data.error||(data.loading?'Loading groceries…':'');
  const locationList=available.find(store=>store.id===selectedStore)?.locations||[],byLocation=sort==='store'&&!!selectedStore,groups=new Map(),base=catalog();
  for(const row of active()){
   const item=row.value,locationId=base.find(option=>option.id===item.catalogId)?.locations?.[selectedStore],location=locationList.find(location=>location.id===locationId);
   const group=byLocation?(location?.name||'Unmapped'):item.category;
   if(!groups.has(group))groups.set(group,{name:group,rank:byLocation?(location?locationList.indexOf(location):999):categories.indexOf(group)<0?999:categories.indexOf(group),rows:[]});groups.get(group).rows.push(row);
  }
  const list=$('#grocery-items'),before=new Map([...list.querySelectorAll('.grocery-row')].map(row=>[row.dataset.groceryId,row])),positions=new Map([...before.values()].map(row=>[row,row.getBoundingClientRect()]));
  for(const node of list.querySelectorAll('.grocery-category'))node.remove();
  for(const group of [...groups.values()].sort((a,b)=>a.rank-b.rank||a.name.localeCompare(b.name))){
   const heading=document.createElement('h2');heading.className='grocery-category';heading.textContent=group.name;list.append(heading);
   for(const row of group.rows.sort((a,b)=>a.value.name.localeCompare(b.value.name))){
    let node=before.get(row.id);if(node)before.delete(row.id);else{node=document.createElement('article');node.className='grocery-row';node.dataset.groceryId=row.id;}
    const item=row.value,controls=quantityControls(row),locationId=base.find(option=>option.id===item.catalogId)?.locations?.[selectedStore],location=locationList.find(location=>location.id===locationId),subtitle=!byLocation&&showAisles()?location?.name:'';
    const html=`<button class="grocery-item-name" data-grocery-edit="${esc(row.id)}"><span>${esc(item.name)}</span>${subtitle?`<small class="grocery-location-subtitle">${esc(subtitle)}</small>`:''}${item.notes?`<small>${esc(item.notes)}</small>`:''}</button>${controls?`<div class="grocery-quantity"><button type="button" data-grocery-delta="-1" data-id="${esc(row.id)}" aria-label="Decrease ${esc(item.name)} quantity" ${item.quantity<=1||readOnly()?'disabled':''}>${icon('minus')}</button><button type="button" data-grocery-quantity="${esc(row.id)}" aria-label="Quantity for ${esc(item.name)}: ${esc(displayQty(item))}">${esc(displayQty(item))}</button><button type="button" data-grocery-delta="1" data-id="${esc(row.id)}" aria-label="Increase ${esc(item.name)} quantity" ${readOnly()?'disabled':''}>${icon('plus')}</button></div>`:''}<button type="button" class="task-check grocery-check" data-complete="${esc(row.id)}" aria-label="Purchased ${esc(item.name)}" ${readOnly()?'disabled':''}>${icon('check')}<span class="complete-preview" aria-hidden="true">${icon('check')}</span></button>`;
    if(node.dataset.markup!==html){node.innerHTML=html;node.dataset.markup=html;}node.querySelectorAll('button').forEach(button=>button.title=button.getAttribute('aria-label')||'Edit '+item.name);list.append(node);
   }
  }
  for(const row of before.values()){forgetQuantity(row.dataset.groceryId);row.remove();}
  for(const [node,rect]of positions)if(node.isConnected){const delta=rect.top-node.getBoundingClientRect().top;if(Math.abs(delta)>1)motion.animate('reorder',node,[{transform:`translateY(${delta}px)`},{transform:'none'}],{duration:180});}
  $('#grocery-empty').hidden=active().length>0;
  $('#grocery-add').querySelectorAll('input,button').forEach(node=>node.disabled=readOnly());updateSuggestionCart();mealPlan.receive(data.rows);icons();
 }
 const groceryInput=$('#grocery-name'),suggestionList=$('#grocery-suggestions');
 groceryInput.setAttribute('role','combobox');groceryInput.setAttribute('aria-autocomplete','list');groceryInput.setAttribute('aria-controls',suggestionList.id);groceryInput.setAttribute('aria-expanded','false');
 suggestionList.setAttribute('role','listbox');suggestionList.setAttribute('aria-label','Grocery suggestions');
 function hideSuggestions(){suggestionList.hidden=true;groceryInput.setAttribute('aria-expanded','false');groceryInput.removeAttribute('aria-activedescendant');suggestionList.querySelectorAll('[aria-selected]').forEach(node=>node.setAttribute('aria-selected','false'));}
 function updateSuggestionCart(){
  const ids=new Set(active().map(row=>row.id));
  for(const button of host.querySelectorAll('[data-grocery-suggestion]')){
   const inCart=ids.has(activeId({catalogId:button.dataset.grocerySuggestion})),badge=button.querySelector('.grocery-in-cart');
   if(inCart&&!badge){const tag=document.createElement('strong');tag.className='grocery-in-cart';tag.textContent='In cart';button.append(tag);}
   else if(!inCart)badge?.remove();
  }
 }
 function showSuggestions(){const matches=suggestions(catalog(),groceryInput.value);hideSuggestions();suggestionList.innerHTML=matches.map((item,index)=>`<button type="button" role="option" aria-selected="false" tabindex="-1" id="grocery-suggestion-${index}" data-grocery-suggestion="${esc(item.id)}"><span>${esc(item.name)}</span></button>`).join('');updateSuggestionCart();suggestionList.hidden=!groceryInput.value.trim()||!matches.length;groceryInput.setAttribute('aria-expanded',String(!suggestionList.hidden));}
 groceryInput.addEventListener('keydown',event=>{
  if(event.isComposing||event.keyCode===229||event.altKey||event.ctrlKey||event.metaKey)return;
  if(event.key==='Escape'){if(!suggestionList.hidden){event.preventDefault();event.stopPropagation();hideSuggestions();}return;}
  if(event.key==='Tab'){hideSuggestions();return;}
  if(!['ArrowDown','ArrowUp'].includes(event.key))return;
  if(suggestionList.hidden)showSuggestions();
  const buttons=[...suggestionList.querySelectorAll('[data-grocery-suggestion]')];if(suggestionList.hidden||!buttons.length)return;
  event.preventDefault();const current=buttons.findIndex(button=>button.id===groceryInput.getAttribute('aria-activedescendant')),next=event.key==='ArrowDown'?Math.min(current+1,buttons.length-1):current<0?buttons.length-1:Math.max(current-1,0);
  buttons.forEach((button,index)=>button.setAttribute('aria-selected',String(index===next)));groceryInput.setAttribute('aria-activedescendant',buttons[next].id);buttons[next].scrollIntoView({block:'nearest'});
 });
 $('#grocery-add').addEventListener('focusout',event=>{if(!event.currentTarget.contains(event.relatedTarget))hideSuggestions();});
 const dismissOutside=event=>{if(!$('#grocery-add').contains(event.target))hideSuggestions();};
 document.addEventListener('pointerdown',dismissOutside,true);
 document.addEventListener('click',dismissOutside,true);
 async function addItem(source,{increase=false}={}){
  if(readOnly())return;const item=cleanItem({...source,catalogId:source.catalogId||source.id}),id=activeId(item),existing=active().find(row=>row.id===id);
  if(existing&&!increase){const row=host.querySelector(`[data-grocery-id="${CSS.escape(id)}"]`);row?.scrollIntoView({block:'nearest',behavior:'smooth'});if(!await confirmAction('Already on your list',item.name+' · '+displayQty(existing.value)+'. Increase by '+displayQty(item)+'?','Increase quantity'))return;increase=true;}
  const rows=[{id,key:item.catalogId,kind:'add',value:item,increase}];
  await send({action:'write',rows});
  $('#grocery-name').value='';hideSuggestions();notify('Added '+item.name);render();
 }
 $('#grocery-add').onsubmit=async event=>{event.preventDefault();const value=$('#grocery-name').value.trim();if(!value)return;const selected=!suggestionList.hidden?suggestionList.querySelector('[aria-selected="true"]')?.dataset.grocerySuggestion:null,item=catalog().find(item=>item.id===selected)||catalog().find(item=>normalize(item.name)===normalize(value)||item.aliases?.some(alias=>normalize(alias)===normalize(value)))||{id:catalogId(value),name:value,category:'Other',quantity:1,unit:'each'};try{await addItem(item);}catch(error){failed(error);}};
 $('#grocery-name').oninput=showSuggestions;
 $('#grocery-add').addEventListener('click',async event=>{const button=event.target.closest('[data-grocery-suggestion]');if(button){try{await addItem(catalog().find(item=>item.id===button.dataset.grocerySuggestion));}catch(error){failed(error);}}});
 host.addEventListener('click',async event=>{
  const button=event.target.closest('button');if(!button)return;
  if(button.dataset.groceryAction){action(button.dataset.groceryAction);return;}
  if(button.dataset.groceryEdit){editItem(data.rows.find(row=>row.id===button.dataset.groceryEdit));return;}
  if(button.dataset.groceryQuantity){editItem(data.rows.find(row=>row.id===button.dataset.groceryQuantity));return;}
  if(button.dataset.groceryDelta){if(readOnly())return;try{await send({action:'write',rows:[{id:button.dataset.id,kind:'delta',delta:Number(button.dataset.groceryDelta)}]});}catch(error){failed(error);}return;}
  if(button.dataset.complete){event.stopPropagation();const row=data.rows.find(row=>row.id===button.dataset.complete);if(!row?.value.active||pending.has(row.id)||readOnly())return;const epoch=context(),rect=button.getBoundingClientRect();pending.add(row.id);render();motion.burst(rect);
   const purchaseStore=selectedStore||defaultStore;
   try{const command=await send({action:'purchase',itemId:row.id,purchaseId:crypto.randomUUID(),storeId:selectedStore});if(epoch!==context())return;notify('Purchased '+row.value.name,{id:row.id,label:displayQty(row.value),run:()=>send({action:'undo',itemId:row.id,purchaseId:command.purchaseId}),action:{label:'Set aisle',run:()=>quickAisle(row.value.catalogId,purchaseStore)}});}
   catch(error){if(epoch===context())failed(error);}finally{pending.delete(row.id);if(epoch===context())render();}
  }
 });
 function form(title,html,save,{remove=null,itemEditor=false}={}){
  const node=document.createElement('form');node.className='grocery-form'+(itemEditor?' grocery-item-form':'');node.setAttribute('aria-label',title);node.innerHTML=`<div class="grocery-form-top"><button class="text-button" type="submit">${icon('check')}Save</button>${itemEditor?`<button class="text-button" type="button" data-close>${icon('x')}Close</button>`:''}</div>${html}<p class="inline-error" role="alert"></p><div class="modal-footer"><button class="primary" type="submit">${itemEditor?icon('check'):''}Save</button><button class="secondary" type="button" data-close>${itemEditor?icon('x')+'Close':'Cancel'}</button>${remove?`<button class="icon-button danger" type="button" data-grocery-remove aria-label="Remove">${icon('trash-2')}</button>`:''}</div>`;
  node.onsubmit=async event=>{event.preventDefault();if(node.dataset.saving||readOnly())return;node.dataset.saving='true';node.querySelectorAll('[type=submit]').forEach(button=>button.disabled=true);try{await save(node);close();}catch(error){node.querySelector('.inline-error').textContent=error.message;}finally{delete node.dataset.saving;node.querySelectorAll('[type=submit]').forEach(button=>button.disabled=false);}};
  node.querySelector('[data-grocery-remove]')?.addEventListener('click',async()=>{if(!await confirmAction('Remove this item?','This does not erase past purchases.','Remove'))return;try{await remove();close();}catch(error){node.querySelector('.inline-error').textContent=error.message;}});
  if(readOnly())node.querySelectorAll('input,textarea,select,button[type=submit],[data-grocery-remove]').forEach(control=>control.disabled=true);
  if(itemEditor){bindQuantityStepper(node,readOnly);node._readCategory=categoryField(node,{readOnly,context});}
  open(title,node,{focusTitle:false});icons();return node;
 }
 function itemFields(item){return `<label class="field">Item<input name="name" value="${esc(item.name||'')}" maxlength="120" required></label><div class="grocery-field-pair"><div class="field grocery-quantity-field"><label for="grocery-item-quantity">Quantity</label><div class="grocery-quantity-stepper" role="group" aria-label="Quantity"><button type="button" data-quantity-step="-1" aria-label="Decrease quantity" title="Decrease quantity">${icon('minus')}</button><input id="grocery-item-quantity" name="quantity" type="number" inputmode="decimal" min="0" max="9999" step="any" value="${item.quantity||1}"><button type="button" data-quantity-step="1" aria-label="Increase quantity" title="Increase quantity">${icon('plus')}</button></div></div><label class="field">Unit<select name="unit">${unitOptions(item.unit||'each')}</select></label></div><div data-item-location-field></div><div class="field"><label for="grocery-item-category">Category</label><select id="grocery-item-category" name="category">${options(categoryNames(data.rows,item.category||'Other'),item.category||'Other')}</select></div><label class="field">Notes<textarea name="notes" maxlength="2000" rows="2">${esc(item.notes||'')}</textarea></label>`;}
 function values(node,original={}){const fields=Object.fromEntries(new FormData(node));return cleanItem({...original,...fields,category:node._readCategory?.()??fields.category,quantity:inputQuantity(fields.quantity)});}
 function editItem(row){if(!row)return;let locations;const node=form('Grocery item',itemFields(row.value),async node=>{const item=values(node,row.value),command=patch('item',row.key,{...item,active:true},row.rev);command.rows[0].catalogLocations=locations.read();command.rows.push(...locations.storeChanges());await send(command);notify('Grocery updated');},{itemEditor:true,remove:()=>send(patch('item',row.key,{active:false},row.rev))});locations=locationField(node,catalog().find(item=>item.id===row.value.catalogId)||row.value,{stores,readOnly,getRows:()=>data.rows,context});icons();}
 function catalogEditor(item={id:crypto.randomUUID(),quantity:1,unit:'each',category:'Produce',locations:{}}){
  const override=data.rows.find(row=>row.id===docId('catalog',item.id));let locations;
  const node=form(item.name?'Edit catalog item':'Add catalog item',itemFields(item)+`<label class="field">Other names <small>Separate with commas</small><input name="aliases" maxlength="1000" value="${esc((item.aliases||[]).join(', '))}"></label><label class="toggle-row">Archived<input type="checkbox" name="archived" ${item.archived?'checked':''}></label>`,async node=>{
   const value=values(node,{...item,catalogId:item.id});delete value.catalogId;
   const command=patch('catalog',item.id,{...value,aliases:node.elements.aliases.value.split(',').map(s=>s.trim()).filter(Boolean).slice(0,30),locations:{...item.locations,...locations.read()},archived:node.elements.archived.checked,source:item.source||'Household'},override?.rev||0);command.rows.push(...locations.storeChanges());await send(command);notify('Catalog saved');
  },{itemEditor:true});locations=locationField(node,item,{stores,readOnly,getRows:()=>data.rows,context});icons();
 }
 function catalogManager(scope='all'){if(typeof scope!=='string')scope='all';table?.dispose();table=catalogTable({getRows:()=>data.rows,stores,send,readOnly,context,close,onList:catalogList,onEdit:item=>{if(!item)return;table?.dispose();table=null;updatePassive=()=>{};catalogEditor(item);},initialScope:scope,initialStore:selectedStore,confirmAction});open('Item catalog',table.node,{focusTitle:false});updatePassive=()=>table?.receive();icons();}
 function catalogList(){table?.dispose();table=null;updatePassive=()=>{};
  open('Item catalog',`<div class="grocery-manager-tools"><input id="catalog-search" type="search" placeholder="Find an item" aria-label="Find catalog item"><button type="button" class="icon-button" id="catalog-table-open" aria-label="Edit as table" title="Edit as table">${icon('table-2')}</button><button class="icon-button" id="catalog-new" aria-label="New catalog item">${icon('plus')}</button></div><label class="toggle-row">Include archived<input id="catalog-archived" type="checkbox"></label><div id="catalog-rows" class="grocery-manager-list"></div>`);
  document.querySelector('#catalog-table-open').onclick=catalogManager;
  const draw=()=>{const query=document.querySelector('#catalog-search').value;document.querySelector('#catalog-rows').innerHTML=catalog().filter(item=>(!item.archived||document.querySelector('#catalog-archived').checked)&&normalize(item.name).includes(normalize(query))).map(item=>`<button class="grocery-manager-row" data-catalog-edit="${esc(item.id)}"><span>${esc(item.name)}<small>${esc(item.category)} · ${esc(displayQty(item))}${item.archived?' · Archived':''}</small></span>${icon('pencil')}</button>`).join('');icons();};
  document.querySelector('#catalog-search').oninput=draw;document.querySelector('#catalog-archived').onchange=draw;document.querySelector('#catalog-new').onclick=()=>catalogEditor();document.querySelector('#catalog-rows').onclick=event=>{const button=event.target.closest('[data-catalog-edit]');if(button)catalogEditor(catalog().find(item=>item.id===button.dataset.catalogEdit));};draw();
 }
 function quickAisle(id,storeId){
  const item=catalog().find(item=>item.id===id),epoch=context();if(!item||readOnly())return;
  const available=stores();if(!available.some(store=>store.id===storeId))storeId=available.some(store=>store.id===defaultStore)?defaultStore:available[0]?.id||'';
  const node=form(item.name+' · Store aisle','<label class="field">Store<select name="store" data-quick-store>'+available.map(store=>`<option value="${esc(store.id)}">${esc(store.name)}</option>`).join('')+'</select></label><label class="field">Aisle<select name="location" data-quick-aisle></select></label>',async node=>{if(epoch!==context())throw Error('Household changed. Reopen this item.');await send(catalogEdit(data.rows,id,{locations:{[node.elements.store.value]:node.elements.location.value}}));notify('Aisle saved');});
  const select=node.elements.location;node.elements.store.value=storeId;
  const draw=()=>{const store=available.find(store=>store.id===node.elements.store.value),value=catalog().find(item=>item.id===id)?.locations?.[store?.id]||'';select.innerHTML='<option value="">Unmapped</option>'+(store?.locations||[]).map(location=>`<option value="${esc(location.id)}">${esc(location.name)}</option>`).join('')+(value&&!store?.locations.some(location=>location.id===value)?`<option value="${esc(value)}">Previous location (unavailable)</option>`:'');select.value=value;select.disabled=readOnly()||!store;};
  node.elements.store.onchange=draw;select.onchange=()=>node.requestSubmit();draw();
 }
 function listEditor(row,{staples=false}={}){
  let entries=structuredClone(row?.value.entries||[]),purchasePicker;const key=row?.key||crypto.randomUUID();
  const node=form(row?.key?'Edit saved list':staples?'Build staples list':'New saved list',`<label class="field">List name<input name="name" value="${esc(row?.value.name||(staples?'Weekly staples':''))}" required maxlength="100"></label><div class="grocery-manager-tools saved-add-tools"><input id="saved-add-name" autocomplete="off" placeholder="Find or add item" aria-label="Add item to saved list" maxlength="120"><button type="button" class="icon-button" id="saved-add" aria-label="Add saved-list item">${icon('plus')}</button><div id="saved-catalog-suggestions" class="grocery-suggestions saved-catalog-suggestions" hidden></div></div><div class="saved-edit-heading"><span>Item</span><span data-saved-quantity-heading>Quantity</span><span data-saved-unit-heading>Units</span><span class="saved-default-heading">Add by default</span><button type="button" class="icon-button" data-saved-default-info aria-label="About Add by default" title="About Add by default" aria-expanded="false" aria-controls="saved-default-help">${icon('info')}</button></div><p id="saved-default-help" class="settings-note" hidden>Checked ingredients start selected when you add this saved list to your shopping list.</p><div id="saved-entry-rows"></div>`,async node=>{
   read();if(!entries.length)throw new Error('Add at least one item.');if(entries.length>150)throw new Error('Use at most 150 items per saved list.');await send(patch('list',key,{name:node.elements.name.value.trim(),entries:entries.map(cleanListEntry),archived:false},row?.rev||0));notify('Saved list updated');
  },{remove:row?.key?()=>send(patch('list',key,{archived:true},row.rev)):null});
  node.classList.add('grocery-saved-form');
  if(row?.key){const button=document.createElement('button');button.type='button';button.className='text-button grocery-table-shortcut';button.dataset.savedTable='';button.innerHTML=icon('table-2')+'Table view';node.querySelector('.modal-footer').before(button);button.onclick=async()=>{if(node.dataset.saving)return;read();const changed=node.elements.name.value.trim()!==row.value.name||JSON.stringify(entries.map(cleanListEntry))!==JSON.stringify(row.value.entries.map(cleanListEntry));if(changed&&!await confirmAction('Open table view?','Discard unsaved changes to this saved list and open its saved version in table view?','Discard and open'))return;if(!node.isConnected)return;catalogManager(row.id);};}
  node.querySelector('[data-saved-default-info]').onclick=event=>{const button=event.currentTarget,help=node.querySelector('#saved-default-help');help.hidden=!help.hidden;button.setAttribute('aria-expanded',String(!help.hidden));};
  const read=()=>{node.querySelectorAll('[data-saved-index]').forEach(line=>{const index=Number(line.dataset.savedIndex);entries[index].quantity=inputQuantity(line.querySelector('input[type=number]').value);entries[index].unit=line.querySelector('select').value;entries[index].defaultToAdd=line.querySelector('[data-saved-default]').checked;});};
  const draw=()=>{node.querySelector('#saved-entry-rows').innerHTML=entries.map((item,index)=>`<div class="saved-edit-row" data-saved-index="${index}"><span class="saved-entry-name">${esc(item.name)}</span><div class="saved-quantity-stepper" role="group" aria-label="Quantity of ${esc(item.name)}"><button type="button" data-saved-step="-1" aria-label="Decrease ${esc(item.name)}" title="Decrease quantity">${icon('minus')}</button><input type="number" inputmode="decimal" min="0" max="9999" step="any" value="${item.quantity}" aria-label="Quantity of ${esc(item.name)}"><button type="button" data-saved-step="1" aria-label="Increase ${esc(item.name)}" title="Increase quantity">${icon('plus')}</button></div><label class="saved-unit-choice" title="${item.unit==='each'?'Add unit':'Change unit'}"><span data-saved-unit-label aria-hidden="true">${item.unit==='each'?icon('chevron-down'):esc(item.unit)}</span><select aria-label="Unit for ${esc(item.name)}">${unitOptions(item.unit,true)}</select></label><label class="saved-default-choice" title="Add by default: ${esc(item.name)}"><input type="checkbox" data-saved-default aria-label="Add by default: ${esc(item.name)}" aria-describedby="saved-default-help" ${item.defaultToAdd!==false?'checked':''}></label><button class="icon-button saved-entry-remove" type="button" data-saved-remove="${index}" aria-label="Remove ${esc(item.name)}" title="Remove item">${icon('trash-2')}</button></div>`).join('');if(readOnly())node.querySelectorAll('[data-saved-index] input,[data-saved-index] select,[data-saved-index] button').forEach(control=>control.disabled=true);icons();purchasePicker?.draw();};
  const input=node.querySelector('#saved-add-name'),epoch=context(),canAdd=()=>node.isConnected&&epoch===context()&&!readOnly()&&!node.dataset.saving;
  function addSavedItem(source){
   if(!canAdd())return false;const name=input.value.trim();if(!source&&!name)return false;
   try{read();const item=source||catalog().find(item=>!item.archived&&[item.name,...(item.aliases||[])].some(alias=>normalize(alias)===normalize(name)))||{id:catalogId(name),name,category:'Other',quantity:1,unit:'each'},existing=entries.find(entry=>entry.catalogId===item.id&&entry.unit===item.unit);
    if(existing)existing.quantity=inputQuantity(existing.quantity+item.quantity);else{if(entries.length>=150)throw Error('Use at most 150 items per saved list.');entries.push(cleanListEntry({...item,catalogId:item.id,defaultToAdd:true}));}input.value='';node.querySelector('.inline-error').textContent='';draw();return true;
   }catch(error){node.querySelector('.inline-error').textContent=error.message;return false;}
  }
  const picker=catalogSuggestions({root:node.querySelector('.saved-add-tools'),input,list:node.querySelector('#saved-catalog-suggestions'),getItems:catalog,canEdit:canAdd,onChoose:addSavedItem,onTyped:()=>addSavedItem()});
  node.querySelector('#saved-add').onclick=()=>{if(addSavedItem(picker.selected()))picker.hide();};
  node.querySelector('#saved-entry-rows').onchange=event=>{if(!event.target.matches('.saved-unit-choice select'))return;const field=event.target.closest('.saved-unit-choice'),unit=event.target.value;field.title=unit==='each'?'Add unit':'Change unit';field.querySelector('[data-saved-unit-label]').innerHTML=unit==='each'?icon('chevron-down'):esc(unit);icons();};
  node.querySelector('#saved-entry-rows').onclick=event=>{if(readOnly()||node.dataset.saving)return;const step=event.target.closest('[data-saved-step]');if(step){const input=step.closest('[data-saved-index]').querySelector('input[type=number]');try{if(input.validity.badInput)throw Error('Enter a valid quantity.');input.value=String(wholeQuantityStep(input.value,Number(step.dataset.savedStep)));input.dispatchEvent(new Event('input',{bubbles:true}));node.querySelector('.inline-error').textContent='';}catch(error){node.querySelector('.inline-error').textContent=error.message;}return;}const button=event.target.closest('[data-saved-remove]');if(button){read();entries.splice(Number(button.dataset.savedRemove),1);draw();}};draw();
  purchasePicker=staplesPicker({getRows:()=>data.rows,getCatalog:catalog,getEntries:()=>entries,canEdit:canAdd,expanded:staples,onChoose:item=>{
   if(!canAdd()||entries.some(entry=>entry.catalogId===item.catalogId))return false;
   try{read();if(entries.length>=150)throw Error('Use at most 150 items per saved list.');entries.push(cleanListEntry({...item,defaultToAdd:true}));node.querySelector('.inline-error').textContent='';draw();return true;}catch(error){node.querySelector('.inline-error').textContent=error.message;return false;}
  }});node.querySelector('.saved-edit-heading').before(purchasePicker.node);purchasePicker.draw();
  if(staples){const presets=document.createElement('div');presets.className='grocery-grouping staples-presets';presets.setAttribute('role','group');presets.setAttribute('aria-label','Staples list type');presets.innerHTML='<button type="button" data-staples-kind="Weekly staples" aria-pressed="true">Weekly staples</button><button type="button" data-staples-kind="Stock-up list" aria-pressed="false">Stock-up list</button>';let current='Weekly staples';presets.onclick=event=>{const button=event.target.closest('[data-staples-kind]');if(!button||!canAdd())return;if(node.elements.name.value===current)node.elements.name.value=button.dataset.staplesKind;current=button.dataset.staplesKind;presets.querySelectorAll('button').forEach(option=>option.setAttribute('aria-pressed',String(option===button)));purchasePicker.setSource(current==='Weekly staples'?'frequent':'recent');};node.prepend(presets);}
 }
 function chooseItems(title,entries,{recipe,skipRecent=false}={}){
  const items=listChoices(entries);
  open(title,`<form id="grocery-pick-form" class="grocery-form"><div class="grocery-selection-tools"><button type="button" data-select-items="all">Select all</button><button type="button" data-select-items="none">Deselect all</button></div><div class="grocery-pick-list">${items.map((item,index)=>{const exists=active().some(row=>row.id===activeId(item));return `<label data-pick-index="${index}"><input type="checkbox" name="item" value="${index}" ${item.defaultToAdd!==false?'checked':''}><span><span class="grocery-pick-title"><span>${esc(item.name)}</span><small class="grocery-pick-existing" data-pick-existing ${exists?'':'hidden'}>Already in shopping list</small></span><small>${esc(displayQty(item))}</small></span></label>`;}).join('')}</div><label class="toggle-row">Increase quantities already on list<input type="checkbox" name="increase"></label><p class="settings-note">Existing items are left unchanged unless you turn this on.</p><p class="inline-error" role="alert"></p><div class="modal-footer"><button type="submit" class="primary">Add selected</button><button type="button" class="secondary" data-close>Cancel</button></div></form>`);
  const node=document.querySelector('#grocery-pick-form');node.querySelectorAll('[data-select-items]').forEach(button=>button.onclick=()=>node.querySelectorAll('[name=item]').forEach(check=>check.checked=button.dataset.selectItems==='all'));
  const epoch=context();updatePassive=()=>{if(!node.isConnected||epoch!==context())return;const ids=new Set(active().map(row=>row.id));node.querySelectorAll('[data-pick-index]').forEach(label=>{label.querySelector('[data-pick-existing]').hidden=!ids.has(activeId(items[Number(label.dataset.pickIndex)]));});};
  if(readOnly())node.querySelector('[type=submit]').disabled=true;
  node.onsubmit=async event=>{event.preventDefault();if(node.dataset.saving||readOnly()||epoch!==context()||!node.isConnected)return;const selected=[...node.querySelectorAll('[name=item]:checked')].map(check=>items[Number(check.value)]),increase=node.elements.increase.checked,rows=selected.filter(item=>increase||!active().some(row=>row.id===activeId(item))).map(item=>({id:activeId(item),key:item.catalogId,kind:'add',value:cleanItem(item),increase}));if(!rows.length){node.querySelector('.inline-error').textContent='Select an item not already on your list, or allow quantity increases.';return;}node.dataset.saving='true';try{await send({action:'write',rows,...(recipe?{recipe:{id:recipe.id,rev:recipe.rev,skipRecent}}:{})});if(epoch!==context()||!node.isConnected)return;close();notify(recipe?'Recipe selection saved':rows.length+(rows.length===1?' grocery added':' groceries added'));}catch(error){if(epoch===context()&&node.isConnected)node.querySelector('.inline-error').textContent=error.message;}finally{delete node.dataset.saving;}};
 }
 async function removeEntry(key,{title,message,command,valid,redraw}){
  if(readOnly()||deleting.has(key))return;const epoch=context();deleting.add(key);redraw();
  try{if(!await confirmAction(title,message,'Delete'))return;if(epoch!==context()||readOnly()||!valid())return;await send(command);if(epoch===context()&&valid())notify('Deleted');}
  catch(error){if(epoch===context()&&valid())failed(error);}
  finally{if(epoch===context()){deleting.delete(key);if(valid())redraw();}}
 }
 function lists(){
  listManager?.dispose();
  open('Saved lists',`<div class="grocery-selection-tools"><button class="secondary" id="new-grocery-list">${icon('plus')}New list</button><button class="text-button" id="build-staples-list">${icon('list-checks')}Build staples</button><button class="text-button" id="save-shopping-list" ${active().length?'':'disabled'}>Save current list</button></div><div data-saved-manager></div>`);
  const leave=()=>{listManager?.dispose();listManager=null;updatePassive=()=>{};};
  document.querySelector('#build-staples-list').onclick=()=>{leave();listEditor(undefined,{staples:true});};
  document.querySelector('#new-grocery-list').onclick=()=>{leave();listEditor();};document.querySelector('#save-shopping-list').onclick=()=>{leave();listEditor({value:{name:'',entries:active().map(row=>row.value)}});};
  listManager=savedListManager({getRows:()=>data.rows,getSettings:()=>personal,saveSettings:savePersonal,readOnly,ready:()=>personalReady&&!personalSaving&&!deleting.size,context,motion,onUse:row=>{leave();chooseItems(row.value.name,row.value.entries,{recipe:row});},onEdit:row=>{leave();listEditor(row);},onDelete:row=>{void removeEntry(row.id,{title:'Delete "'+row.value.name+'"?',message:'Delete this saved list for the household? Your shopping items, catalog and purchase history will not change.',command:patch('list',row.key,{archived:true},row.rev),valid:()=>!!listManager?.node.isConnected,redraw:()=>listManager?.receive()});}});
  document.querySelector('[data-saved-manager]').append(listManager.node);updatePassive=()=>listManager?.receive();listManager.receive();icons();
  document.querySelector('#dialog-body').firstElementChild._beforeClose=()=>!listManager?.isBusy();
 }
 function storeEditor(store){
  storeDrag?.dispose();storeDrag=null;
  const old=data.rows.find(row=>row.id===docId('store',store.id)),epoch=context(),warned=new Map(),removed=new Map();let locations=structuredClone(store.locations||[]);
  const node=form('Store & aisle order',`<label class="field">Store name<input name="name" value="${esc(store.name)}" maxlength="100" required></label><p class="settings-note">Put locations in the order you walk the store. Item locations start blank.</p><div id="store-location-rows"></div><button type="button" class="text-button" id="store-location-add">${icon('plus')}Add location</button>`,async node=>{
   if(storeDrag?.isDragging())throw new Error('Finish moving the aisle before saving.');
   read();if(locations.some(location=>!location.name.trim()))throw new Error('Name each location, or remove it.');if(locations.length>60)throw new Error('Use at most 60 locations.');
   // A catalog assignment may arrive after the aisle was removed from this draft.
   for(const [index,original]of (store.locations||[]).entries()){const location=removed.get(original.id)||original;if(!locations.some(current=>current.id===location.id)&&!await confirmRemoval(location)){if(epoch===context()&&node.isConnected){locations.splice(Math.min(index,locations.length),0,structuredClone(location));draw();}throw new Error('Aisle kept. Review your changes before saving.');}}
   if(epoch!==context()||readOnly())throw new Error('Household changed. Reopen the store before saving.');
   await send(patch('store',store.id,{name:node.elements.name.value.trim(),locations,archived:false},old?.rev||0));notify('Store saved');
  });
  async function confirmRemoval(location){
   if(epoch!==context()||readOnly()||!node.isConnected)return false;
   const assigned=catalog().filter(item=>item.locations?.[store.id]===location.id),seen=warned.get(location.id);
   if(assigned.length&&assigned.some(item=>!seen?.has(item.id))){const names=assigned.map(item=>item.name+(item.archived?' (archived)':'')).join(', ');if(!await confirmAction('Remove "'+location.name+'"?',`These items use this aisle: ${names}. They will appear under Unmapped for ${store.name}; no grocery items will be deleted. The removal takes effect when you save the store.`,'Remove aisle'))return false;}
   if(epoch!==context()||readOnly()||!node.isConnected)return false;warned.set(location.id,new Set(assigned.map(item=>item.id)));return true;
  }
  const read=()=>node.querySelectorAll('[data-location-index]').forEach(input=>locations[Number(input.dataset.locationIndex)].name=input.value.trim().slice(0,80));
  const canMove=()=>epoch===context()&&node.isConnected&&!readOnly()&&!node.dataset.saving;
  const draw=()=>{node.querySelector('#store-location-rows').innerHTML=locations.map((location,index)=>`<div class="store-location" data-location-id="${esc(location.id)}"><button class="icon-button store-aisle-handle" type="button" data-location-drag aria-label="Drag ${esc(location.name||'new aisle')} to reorder" title="Drag to reorder">${icon('grip-vertical')}</button><input data-location-index="${index}" value="${esc(location.name)}" aria-label="Location ${index+1}" maxlength="80"><button class="icon-button" type="button" data-location-up="${index}" aria-label="Move location up" title="Move up" ${index?'':'disabled'}>${icon('arrow-up')}</button><button class="icon-button" type="button" data-location-down="${index}" aria-label="Move location down" title="Move down" ${index===locations.length-1?'disabled':''}>${icon('arrow-down')}</button><button class="icon-button" type="button" data-location-remove="${index}" aria-label="Remove location" title="Remove aisle">${icon('x')}</button></div>`).join('');if(readOnly())node.querySelectorAll('#store-location-rows input,#store-location-rows button').forEach(control=>control.disabled=true);icons();};
  node.querySelector('#store-location-add').onclick=()=>{if(!canMove()||storeDrag?.isDragging())return;read();locations.push({id:crypto.randomUUID(),name:''});draw();};
  node.querySelector('#store-location-rows').onclick=async event=>{const button=event.target.closest('button');if(!button||!canMove()||storeDrag?.isDragging())return;read();for(const [key,delta]of [['locationUp',-1],['locationDown',1],['locationRemove',0]])if(button.dataset[key]!=null){const index=Number(button.dataset[key]);if(!delta){const location=locations[index];if(!location||!await confirmRemoval(location))return;const current=locations.findIndex(value=>value.id===location.id);if(current<0)return;removed.set(location.id,structuredClone(location));locations.splice(current,1);}else [locations[index],locations[index+delta]]=[locations[index+delta],locations[index]];draw();}};draw();
  const drag=storeDrag=aisleDrag({node,canMove,read,motion,onOrder(ids){if(ids.length===locations.length&&new Set(ids).size===locations.length){const byId=new Map(locations.map(location=>[location.id,location]));if(ids.every(id=>byId.has(id)))locations=ids.map(id=>byId.get(id));}draw();}});
  node._beforeClose=()=>{drag.dispose();if(storeDrag===drag)storeDrag=null;return true;};
 }
 function storesManager(){
  open('Stores & aisles',`<p class="settings-note">Set up locations here, then use Item catalog to assign each item to an aisle at each store.</p><div class="grocery-manager-list">${stores().map(store=>`<button class="grocery-manager-row" data-edit-store="${esc(store.id)}"><span>${esc(store.name)}<small>${store.locations.length} locations</small></span>${icon('pencil')}</button>`).join('')}</div><div class="grocery-selection-tools"><button id="new-grocery-store" class="secondary">${icon('plus')}Add store</button><button id="import-aisle-plan" class="secondary">${icon('clipboard-paste')}Import aisle plan</button></div>`);
  document.querySelectorAll('[data-edit-store]').forEach(button=>button.onclick=()=>storeEditor(stores().find(store=>store.id===button.dataset.editStore)));document.querySelector('#new-grocery-store').onclick=()=>storeEditor({id:crypto.randomUUID(),name:'',locations:[]});document.querySelector('#import-aisle-plan').onclick=()=>{importer?.dispose();importer=aisleImport({getRows:()=>data.rows,stores,send,readOnly,context,close,confirmAction,ready:()=>!data.loading&&!data.error});open('Import aisle plan',importer.node);};icons();
 }
 function historyTabs(mode){return `<div class="purchase-history-tabs" role="group" aria-label="Purchase history view"><button type="button" data-history-view="items" aria-pressed="${mode==='items'}">Items</button><button type="button" data-history-view="shops" aria-pressed="${mode==='shops'}">Shops</button></div>`;}
 function bindHistoryTabs(node){node.querySelector('[data-history-view=items]').onclick=recentPurchases;node.querySelector('[data-history-view=shops]').onclick=history;}
 function recentPurchases(){
  const container=document.createElement('div'),epoch=context();let loading=false;
  container.innerHTML=historyTabs('items')+'<div data-purchase-results></div>';
  const controls=activityControls({prefix:'purchase-history',onChange:()=>draw()});container.querySelector('[data-purchase-results]').before(controls.node);
  open('Recently purchased',container);bindHistoryTabs(container);
  const results=container.querySelector('[data-purchase-results]');
  const draw=()=>{
   if(!container.isConnected||epoch!==context())return;
   const {period,sort}=controls.read(),rows=purchases().filter(row=>!row.value.undone&&activityInPeriod(row.value.at,period,dayKey())).sort((a,b)=>activityOrder({id:a.id,name:a.value.name,at:a.value.at},{id:b.id,name:b.value.name,at:b.value.at},sort)),available=stores();
   results.innerHTML=rows.map(row=>{const store=available.find(store=>store.id===row.value.storeId);return `<button type="button" class="grocery-manager-row purchase-history-row" data-purchase-again="${esc(row.id)}" title="Add ${esc(row.value.name)} again"><span><strong>${esc(row.value.name)}</strong><small>${esc(displayQty(row.value))} · ${esc(activityStamp(row.value.at))}${store?' · '+esc(store.name):''}</small></span>${icon('list-plus')}</button>`;}).join('')+(rows.length?'':'<p class="settings-note">No purchases in this date range.</p>')+(data.hasOlder?`<div class="grocery-selection-tools"><button type="button" class="secondary" data-older-purchases ${loading?'disabled':''}>${loading?'Loading…':'Load older purchases'}</button></div>`:'');
   results.querySelectorAll('[data-purchase-again]').forEach(button=>button.onclick=()=>{const row=rows.find(row=>row.id===button.dataset.purchaseAgain);if(row)chooseItems('Add again',[row.value]);});
   results.querySelector('[data-older-purchases]')?.addEventListener('click',async()=>{if(loading)return;loading=true;draw();try{await getStore().groceryOlder();}catch(error){if(epoch===context()&&container.isConnected)failed(error);}finally{loading=false;draw();}});icons();
  };updatePassive=draw;draw();
 }
 function history(){
  const container=document.createElement('div'),epoch=context();open('Recent shops',container);
  const draw=()=>{
   if(!container.isConnected||epoch!==context())return;const days=groupedPurchases(purchases());
   container.innerHTML=historyTabs('shops')+`<p class="settings-note">Purchases from the same Pacific calendar day form one shop, even across stores.</p>${days.slice(0,historyCount).map(([day,rows])=>`<div class="grocery-history-day"><div class="grocery-history-title"><button class="grocery-manager-row" data-shop-day="${day}"><span><strong>${new Intl.DateTimeFormat('en-US',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(day+'T12:00:00Z'))}</strong><small>${rows.length} purchases · ${new Set(rows.map(row=>row.value.catalogId)).size} items</small></span>${icon('list-plus')}</button><button class="icon-button danger" data-delete-shop="${day}" aria-label="Delete shop ${day}" title="Delete recent shop" ${readOnly()||deleting.has('shop--'+day)?'disabled':''}>${icon('trash-2')}</button></div><p>${esc(rows.map(row=>row.value.name).join(', '))}</p></div>`).join('')||'<p class="settings-note">No recent shops.</p>'}<div class="grocery-selection-tools">${days.length>historyCount||data.hasOlder?'<button class="secondary" id="older-grocery-shops">Older shops</button>':''}<button class="text-button" id="frequent-groceries">Frequently bought</button></div>`;
   bindHistoryTabs(container);
   container.querySelectorAll('[data-shop-day]').forEach(button=>button.onclick=()=>chooseItems('Shop · '+button.dataset.shopDay,days.find(([day])=>day===button.dataset.shopDay)[1].map(row=>row.value)));
   container.querySelectorAll('[data-delete-shop]').forEach(button=>button.onclick=()=>{const day=button.dataset.deleteShop;if(readOnly())return;let command;try{command=hideShopCommand(data.rows,day);}catch(error){failed(error);return;}void removeEntry('shop--'+day,{title:'Delete shop '+day+'?',message:'Remove this shop from Recent shops and recommendations for the household? This will not undo purchases or change your shopping list or catalog. New purchases made afterward can appear as a new shop on the same day.',command,valid:()=>container.isConnected,redraw:draw});});
   container.querySelector('#older-grocery-shops')?.addEventListener('click',async()=>{try{if(historyCount>=days.length&&data.hasOlder)await getStore().groceryOlder();if(epoch!==context()||!container.isConnected)return;historyCount+=3;draw();}catch(error){if(epoch===context())failed(error);}});
   container.querySelector('#frequent-groceries').onclick=()=>{const entries=frequentItems(purchases());if(entries.length)chooseItems('Bought on at least 3 of the last 10 shopping days',entries);else notify('No items bought on three shopping days yet.');};icons();
  };updatePassive=draw;draw();
 }
 function importRecipes(){updatePassive=()=>{};importer?.dispose();importer=recipeImport({getRows:()=>data.rows,send,readOnly,context,close,confirmAction,ready:()=>!data.loading&&!data.error,onImported:count=>notify(count+(count===1?' recipe imported.':' recipes imported.')+' Saved on this device.')});open('Import recipes',importer.node,{focusTitle:false});}
 function shareGroceries(){updatePassive=()=>{};sharing=groceryShareDialog({getStore,stores:stores(),selectedStore,readOnly,context,confirmAction,notify});open('Share groceries',sharing.node,{focusTitle:false});sharing.start();icons();}
 function action(name){sharing?.dispose();sharing=null;if(name==='meals'){close();selectView('meals');return;}({view:viewOptions,catalog:catalogManager,lists,stores:storesManager,history,purchases:recentPurchases,'import-recipes':importRecipes,share:shareGroceries})[name]?.();}
 return {menu,action,render,receivePreferences,currentView:()=>mealHost.hidden?'shopping':'meals',restoreView:view=>selectView(view,false),receive(value){data=value;render();updatePassive();},discardDraft(){sharing?.dispose();sharing=null;mealPlan.discard();importer?.dispose();importer=null;$('#grocery-name').value='';hideSuggestions();},show(value){host.hidden=!value;menu.hidden=!value;if(value){getStore()?.activateGroceries?.();render();}},reset(){sharing?.dispose();sharing=null;listManager?.dispose();listManager=null;personal=groceryPreferences();personalReady=false;personalSaving=false;selectedStore=personal.storeId;sort=personal.groupBy;storeDrag?.dispose();storeDrag=null;table?.dispose();table=null;importer?.dispose();importer=null;mealPlan.reset();selectView('shopping',false);press.cancel();data={rows:[],hasOlder:false};for(const id of quantities.keys())forgetQuantity(id);pending.clear();deleting.clear();updatePassive=()=>{};$('#grocery-name').value='';hideSuggestions();render();},hasDraft:()=>sharing?.isBusy()||personalSaving||listManager?.isBusy()||table?.isBusy()||importer?.isBusy()||mealPlan.hasDraft()||!!$('#grocery-name').value.trim()||press.isActive()||pending.size>0||deleting.size>0,bindSettings,settings:()=>`${viewMarkup()}<div class="grocery-setting-actions">${[['meals','Meal plan'],['catalog','Item catalog'],['lists','Saved lists'],['stores','Stores & aisles'],['purchases','Recently purchased'],['history','Recent shops']].map(([id,name])=>`<button class="secondary" data-grocery-action="${id}">${name}</button>`).join('')}</div><p class="settings-note">Groceries belong to the whole household. Checking an item purchases its full quantity. Saved lists keep their own quantities and notes.</p>`};
}
