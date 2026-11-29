import {defaultStore,suggestedLocation,normalize} from './grocery-catalog.js?v=2';
import {newChoice,newChoiceValue} from './grocery-new-choice.js?v=1';
import {esc} from './task-fields.js?v=organizer1';

export function locationField(node,item,{stores,readOnly,getRows=()=>[],context=()=>null}){
 const host=node.querySelector('[data-item-location-field]'),available=structuredClone(stores()),drafts=new Map(),changed=new Set(),scope=context(),revisions=new Map(getRows().filter(row=>row.type==='store').map(row=>[row.key,row.rev]));
 const locationId='item-location-'+crypto.randomUUID();
 host.innerHTML=`<div class="field grocery-location-field"><div class="grocery-location-label"><label for="${locationId}">Store aisle</label><button type="button" class="text-button" data-change-store aria-label="Change store" title="Change store" aria-expanded="false"><span data-item-store-name></span><i data-lucide="pencil" aria-hidden="true"></i></button></div><label class="grocery-store-choice" hidden>Store<select data-item-store>${available.map(store=>`<option value="${esc(store.id)}">${esc(store.name)}</option>`).join('')}</select></label><select id="${locationId}" data-item-location></select></div>`;
 const storeInput=host.querySelector('[data-item-store]'),locationInput=host.querySelector('[data-item-location]');
 const changeStore=host.querySelector('[data-change-store]'),storeChoice=host.querySelector('.grocery-store-choice');
 changeStore.onclick=()=>{storeChoice.hidden=!storeChoice.hidden;changeStore.setAttribute('aria-expanded',String(!storeChoice.hidden));if(!storeChoice.hidden)storeInput.focus({preventScroll:true});};
 storeInput.value=available.some(store=>store.id===defaultStore)?defaultStore:available[0]?.id||'';
 let current=storeInput.value;
 const choice=newChoice(locationInput,{label:'New aisle name',maxLength:80,readOnly:()=>readOnly()||scope!==context(),onCreate(name){
  const store=available.find(store=>store.id===current);if(!store)throw Error('Select a store.');
  let aisle=store.locations.find(aisle=>normalize(aisle.name)===normalize(name));
  if(!aisle){if(store.locations.length>=60)throw Error('Use at most 60 aisles per store.');aisle={id:crypto.randomUUID(),name};store.locations.push(aisle);changed.add(store.id);}
  return {value:aisle.id,label:aisle.name};
 }});
 function draw(){
  const store=available.find(store=>store.id===current),known=drafts.has(current)||Object.hasOwn(item.locations||{},current),value=drafts.has(current)?drafts.get(current):known?item.locations[current]:suggestedLocation(store,node.elements.category.value),locations=store?.locations||[];
  locationInput.innerHTML='<option value="">Unmapped</option>'+locations.map(location=>`<option value="${esc(location.id)}">${esc(location.name)}${!known&&location.id===value?' (suggested)':''}</option>`).join('')+(value&&!locations.some(location=>location.id===value)?`<option value="${esc(value)}">Previous location (unavailable)</option>`:'')+`<option value="${newChoiceValue}">Add new…</option>`;
  locationInput.value=value;choice.sync();storeInput.disabled=readOnly()||!available.length;locationInput.disabled=readOnly()||!store;
  host.querySelector('[data-item-store-name]').textContent=store?.name||'No store';changeStore.disabled=readOnly()||available.length<2;
 }
 locationInput.onchange=()=>drafts.set(current,locationInput.value);
 storeInput.onchange=()=>{choice.cancel();if(current)drafts.set(current,locationInput.value);current=storeInput.value;draw();storeChoice.hidden=true;changeStore.setAttribute('aria-expanded','false');locationInput.focus({preventScroll:true});};
 node.elements.category.addEventListener('change',draw);draw();
 return {read(){if(scope!==context()||readOnly())throw Error('Household changed. Reopen the item.');choice.finish();if(current)drafts.set(current,locationInput.value);return Object.fromEntries(drafts);},storeChanges(){return [...changed].map(id=>{const store=available.find(store=>store.id===id);return {id:'store--'+id,key:id,type:'store',kind:'patch',expectedRev:revisions.get(id)||0,value:{name:store.name,locations:store.locations,archived:false}};});}};
}
