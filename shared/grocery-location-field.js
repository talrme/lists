import {defaultStore,suggestedLocation} from './grocery-catalog.js?v=2';
import {esc} from './task-fields.js?v=organizer1';

export function locationField(node,item,{stores,readOnly}){
 const host=node.querySelector('[data-item-location-field]'),available=stores(),drafts=new Map();
 const locationId='item-location-'+crypto.randomUUID();
 host.innerHTML=`<div class="field grocery-location-field"><div class="grocery-location-label"><label for="${locationId}">Store aisle</label><button type="button" class="text-button" data-change-store aria-label="Change store" title="Change store" aria-expanded="false"><span data-item-store-name></span><i data-lucide="pencil" aria-hidden="true"></i></button></div><label class="grocery-store-choice" hidden>Store<select data-item-store>${available.map(store=>`<option value="${esc(store.id)}">${esc(store.name)}</option>`).join('')}</select></label><select id="${locationId}" data-item-location></select></div>`;
 const storeInput=host.querySelector('[data-item-store]'),locationInput=host.querySelector('[data-item-location]');
 const changeStore=host.querySelector('[data-change-store]'),storeChoice=host.querySelector('.grocery-store-choice');
 changeStore.onclick=()=>{storeChoice.hidden=!storeChoice.hidden;changeStore.setAttribute('aria-expanded',String(!storeChoice.hidden));if(!storeChoice.hidden)storeInput.focus({preventScroll:true});};
 storeInput.value=available.some(store=>store.id===defaultStore)?defaultStore:available[0]?.id||'';
 let current=storeInput.value;
 function draw(){
  const store=available.find(store=>store.id===current),known=drafts.has(current)||Object.hasOwn(item.locations||{},current),value=drafts.has(current)?drafts.get(current):known?item.locations[current]:suggestedLocation(store,node.elements.category.value),locations=store?.locations||[];
  locationInput.innerHTML='<option value="">Unmapped</option>'+locations.map(location=>`<option value="${esc(location.id)}">${esc(location.name)}${!known&&location.id===value?' (suggested)':''}</option>`).join('')+(value&&!locations.some(location=>location.id===value)?`<option value="${esc(value)}">Previous location (unavailable)</option>`:'');
  locationInput.value=value;storeInput.disabled=readOnly()||!available.length;locationInput.disabled=readOnly()||!store;
  host.querySelector('[data-item-store-name]').textContent=store?.name||'No store';changeStore.disabled=readOnly()||available.length<2;
 }
 locationInput.onchange=()=>drafts.set(current,locationInput.value);
 storeInput.onchange=()=>{if(current)drafts.set(current,locationInput.value);current=storeInput.value;draw();storeChoice.hidden=true;changeStore.setAttribute('aria-expanded','false');locationInput.focus({preventScroll:true});};
 node.elements.category.addEventListener('change',draw);draw();
 return {read(){if(current)drafts.set(current,locationInput.value);return Object.fromEntries(drafts);}};
}
