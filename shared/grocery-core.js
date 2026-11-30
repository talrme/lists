import {dayKey,addDays} from './core.js?v=organizer1';
import {catalog} from './grocery-catalog.js?v=2';
export const groceryDay=at=>dayKey(at,'America/Los_Angeles');
export function recipeRecentlyAdded(value,at=Date.now()){
 const added=value?.ingredientsAddedAt;if(typeof added!=='number'||!Number.isFinite(added)||added<0)return false;
 const today=groceryDay(at),day=groceryDay(added);return day>=addDays(today,-5)&&day<=today;
}
export const docId=(type,key)=>type+'--'+key;
export function quantity(value){const n=Number(value);if(!Number.isFinite(n)||n<=0||n>9999)throw new Error('Choose a quantity above 0 and at most 9,999.');return Math.round(n*1000)/1000;}
export const inputQuantity=value=>quantity(value==null||String(value).trim()===''||Number(value)===0?1:value);
export function cleanItem(item){
 const name=String(item.name||'').trim().slice(0,120);if(!name)throw new Error('Add an item name.');
 return {name,category:String(item.category||'Other').slice(0,60),quantity:quantity(item.quantity??1),unit:String(item.unit||'each').slice(0,20),notes:String(item.notes||'').slice(0,2000),catalogId:item.catalogId||item.id,locations:item.locations||{}};
}
export function activeId(item){return docId('item',item.catalogId);}
export function refsFor(command){
 if(command.action==='hide-shop')return [['groceries',docId('shop',command.day)]];
 if(command.action==='purchase'||command.action==='undo')return [['groceries',command.itemId],['groceryPurchases',command.purchaseId],...(command.action==='purchase'&&command.rememberDefaults?[['groceries',docId('catalog',command.itemId.slice(6))]]:[])];
 const ids=command.rows.flatMap(row=>[row.id,...(command.rememberDefaults&&row.id.startsWith('item--')&&row.value?.active!==false?[docId('catalog',row.id.slice(6))]:[])]);if(command.recipe)ids.push(command.recipe.id);
 return [...new Set(ids)].map(id=>['groceries',id]);
}
// The same reducer powers durable offline previews and retry-safe server transactions.
export function reduceCommand(values,command,{reconcile=false}={}){
 const next=structuredClone(values),touched=new Set(),get=(collection,id)=>next.find(row=>row.collection===collection&&row.id===id),put=(collection,id,data)=>{touched.add(collection+'/'+id);const index=next.findIndex(row=>row.collection===collection&&row.id===id);const value={collection,id,...data};if(index<0)next.push(value);else next[index]=value;};
 const update=(collection,id,patch)=>{const old=get(collection,id);put(collection,id,{...old,...patch,rev:(old?.rev||0)+1});};
 let recipe;
 if(command.recipe){
  recipe=get('groceries',command.recipe.id);
  if(command.action!=='write'||!recipe||recipe.type!=='list'||recipe.value.archived||!command.rows.length||!Number.isFinite(command.at)||command.at<0||command.at>8640000000000000)throw Error('This recipe is no longer available. Reopen it before adding ingredients.');
  // Concurrent or delayed meal shortcuts must not add a second batch after a newer add.
  if(command.recipe.skipRecent&&(recipe.value.ingredientsAddedAt>=command.at||recipeRecentlyAdded(recipe.value,command.at)))return [];
  if(recipe.rev!==command.recipe.rev)throw Error('This recipe changed. Reopen it before adding ingredients.');
 }
 if(command.action==='purchase'){
  const item=get('groceries',command.itemId);if(!item?.value.active){if(reconcile)return [];throw new Error('This item was already purchased or removed.');}
  update('groceries',item.id,{type:'item',key:item.key,value:{...item.value,active:false}});
  update('groceryPurchases',command.purchaseId,{type:'purchase',key:command.purchaseId,value:{...item.value,at:command.at,day:groceryDay(command.at),storeId:command.storeId||'',undone:false,itemId:item.id,itemRev:item.rev+1}});
 }else if(command.action==='undo'){
  const item=get('groceries',command.itemId),purchase=get('groceryPurchases',command.purchaseId);
  if(!purchase)throw new Error('That purchase is not available to undo. It may have been checked off on another phone.');
  if(purchase.value.undone)throw new Error('This purchase has already been undone.');
  if(!item||item.value.active||item.rev!==purchase.value.itemRev)throw new Error('This item changed since purchase. Add it again from the catalog instead.');
  update('groceries',item.id,{value:{...item.value,active:true}});update('groceryPurchases',purchase.id,{value:{...purchase.value,undone:true}});
 }else if(command.action==='hide-shop'){
  if(typeof command.day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(command.day)||!Number.isFinite(command.through)||command.through<0||command.through>8640000000000000)throw Error('This shop could not be removed. Reopen Recent shops.');
  const id=docId('shop',command.day),old=get('groceries',id);
  if((old?.value.deletedThrough??-1)<command.through)update('groceries',id,{type:'shop',key:command.day,value:{deletedThrough:command.through}});
 }else for(const row of command.rows){
  const old=get('groceries',row.id),value=old?.value||{};
  if(row.kind==='add'){
   if(value.active&&!row.increase){if(reconcile)continue;throw new Error(row.value.name+' is already on the list. Use its quantity control to increase it.');}
   if(value.active&&value.unit!==row.value.unit)throw new Error('Units differ. Edit the item before adding more.');
   update('groceries',row.id,{type:'item',key:row.key,value:{...row.value,active:true,quantity:value.active?quantity(value.quantity+row.value.quantity):row.value.quantity}});
  }else if(row.kind==='delta'){
   if(!old?.value.active){if(reconcile)continue;throw new Error('This item is no longer on the list.');}
   update('groceries',row.id,{value:{...value,quantity:quantity(value.quantity+row.delta)}});
  }else if(row.kind==='patch'){
   if(row.expectedRev!=null&&(old?.rev||0)!==row.expectedRev)throw new Error('This changed on another phone. Reopen it before saving.');
   const patch={...row.value};if(row.type==='list'){if(old){delete patch.createdAt;}else if(Number.isFinite(command.at)&&command.at>=0&&command.at<=8640000000000000)patch.createdAt=command.at;else delete patch.createdAt;}
   update('groceries',row.id,{type:row.type,key:row.key,value:{...value,...patch}});
  }
 }
 if(recipe)update('groceries',recipe.id,{value:{...recipe.value,ingredientsAddedAt:Math.max(recipe.value.ingredientsAddedAt||0,command.at)}});
 if(command.rememberDefaults&&['write','purchase'].includes(command.action)){
  for(const path of [...touched]){
   const item=next.find(row=>row.collection+'/'+row.id===path);if(item?.type!=='item'||!item.value.active&&command.action!=='purchase')continue;
   const key=item.value.catalogId,id=docId('catalog',key),old=get('groceries',id),base=catalog.find(entry=>entry.id===key),{name,category,quantity,unit,notes}=item.value;
   // Remember the committed shopping values, retaining catalog-only metadata.
   const locationChanges=command.action==='write'?command.rows.find(row=>row.id===item.id)?.catalogLocations||{}:{};
   const value={aliases:[],archived:false,source:'Household',locations:{},...(base?{aliases:base.aliases,archived:base.archived,source:base.source,locations:base.locations}:{}),...old?.value,name,category,quantity,unit,notes:notes||'',locations:{...(old?.value.locations||base?.locations||{}),...locationChanges}};
   put('groceries',id,{type:'catalog',key,rev:touched.has('groceries/'+id)?old.rev:(old?.rev||0)+1,value});
  }
 }
 return refsFor(command).filter(([collection,id])=>touched.has(collection+'/'+id)).map(([collection,id])=>get(collection,id)).filter(Boolean);
}
export function projected(rows,operations=[]){let values=rows;for(const operation of operations){try{const changes=reduceCommand(values,operation.command),map=new Map(values.map(row=>[row.collection+'/'+row.id,row]));for(const row of changes)map.set(row.collection+'/'+row.id,row);values=[...map.values()];}catch{/* A stale operation remains reviewable, never resurrecting a remote purchase. */}}return values;}
export function groupedPurchases(purchases){const days=new Map();for(const row of purchases.filter(row=>!row.value.undone)){const day=row.value.day;if(!days.has(day))days.set(day,[]);days.get(day).push(row);}return [...days].sort(([a],[b])=>b.localeCompare(a));}
export function visiblePurchases(rows){const cutoffs=new Map(rows.filter(row=>row.type==='shop').map(row=>[row.key,row.value.deletedThrough]));return rows.filter(row=>(row.collection==='groceryPurchases'||row.type==='purchase')&&(!cutoffs.has(row.value.day)||row.value.at>cutoffs.get(row.value.day)));}
export function hideShopCommand(rows,day,at=Date.now()){
 const purchases=visiblePurchases(rows).filter(row=>row.value.day===day&&!row.value.undone);if(!purchases.length)throw Error('This shop is no longer in Recent shops.');
 return {action:'hide-shop',day,through:purchases.reduce((through,row)=>Math.max(through,row.value.at),at)};
}
export function frequentItems(purchases){const runs=groupedPurchases(purchases).slice(0,10),counts=new Map(),items=new Map();for(const [,rows]of runs)for(const id of new Set(rows.map(row=>row.value.catalogId))){counts.set(id,(counts.get(id)||0)+1);items.set(id,rows.find(row=>row.value.catalogId===id).value);}return [...counts].filter(([,n])=>n>=3).map(([id])=>items.get(id));}
