import {defaultStore,suggestedLocation} from './grocery-catalog.js?v=2';
import {esc} from './task-fields.js?v=organizer1';

export function locationField(node,item,{stores,readOnly}){
 const host=node.querySelector('[data-item-location-field]'),available=stores(),drafts=new Map();
 host.innerHTML=`<label class="field">Store<select data-item-store>${available.map(store=>`<option value="${esc(store.id)}">${esc(store.name)}</option>`).join('')}</select></label><label class="field">Location<select data-item-location></select></label>`;
 const storeInput=host.querySelector('[data-item-store]'),locationInput=host.querySelector('[data-item-location]');
 storeInput.value=available.some(store=>store.id===defaultStore)?defaultStore:available[0]?.id||'';
 let current=storeInput.value;
 function draw(){
  const store=available.find(store=>store.id===current),known=drafts.has(current)||Object.hasOwn(item.locations||{},current),value=drafts.has(current)?drafts.get(current):known?item.locations[current]:suggestedLocation(store,node.elements.category.value),locations=store?.locations||[];
  locationInput.innerHTML='<option value="">Unmapped</option>'+locations.map(location=>`<option value="${esc(location.id)}">${esc(location.name)}${!known&&location.id===value?' (suggested)':''}</option>`).join('')+(value&&!locations.some(location=>location.id===value)?`<option value="${esc(value)}">Previous location (unavailable)</option>`:'');
  locationInput.value=value;storeInput.disabled=readOnly()||!available.length;locationInput.disabled=readOnly()||!store;
 }
 locationInput.onchange=()=>drafts.set(current,locationInput.value);
 storeInput.onchange=()=>{if(current)drafts.set(current,locationInput.value);current=storeInput.value;draw();};
 node.elements.category.addEventListener('change',draw);draw();
 return {read(){if(current)drafts.set(current,locationInput.value);return Object.fromEntries(drafts);}};
}
