import {defaultStore} from './grocery-catalog.js?v=2';

export const groceryPreferenceId=(space,environment)=>'grocery-'+space.length+'-'+space+'-'+environment;
export const groceryPreferenceDefaults=()=>({starred:[],order:[],listSort:'starred',storeId:defaultStore,groupBy:'category',showAisles:true});
const ids=value=>[...new Set((Array.isArray(value)?value:[]).filter(id=>typeof id==='string'&&/^list--[a-zA-Z0-9-]{1,160}$/.test(id)))];
export function groceryPreferences(value={}){
 const defaults=groceryPreferenceDefaults();return {...defaults,starred:ids(value?.starred).slice(0,1000),order:ids(value?.order).slice(0,2000),listSort:['starred','name','custom','recent'].includes(value?.listSort)?value.listSort:defaults.listSort,storeId:typeof value?.storeId==='string'?value.storeId:defaults.storeId,groupBy:value?.groupBy==='store'?'store':'category',showAisles:value?.showAisles!==false};
}
export function orderedSavedLists(rows,settings){
 const {starred,order,listSort}=groceryPreferences(settings),stars=new Set(starred),positions=new Map(order.map((id,index)=>[id,index]));
 const compare=new Intl.Collator('en',{numeric:true,sensitivity:'base'}).compare;
 const created=row=>typeof row.value.createdAt==='number'&&Number.isFinite(row.value.createdAt)&&row.value.createdAt>=0?row.value.createdAt:-1;
 return rows.filter(row=>row.type==='list'&&!row.value.archived).sort((a,b)=>(listSort==='starred'?(Number(stars.has(b.id))-Number(stars.has(a.id))):listSort==='custom'?((positions.get(a.id)??Infinity)-(positions.get(b.id)??Infinity)):listSort==='recent'?created(b)-created(a):0)||compare(a.value.name,b.value.name)||a.id.localeCompare(b.id));
}
export function movedSavedList(rows,settings,id,delta){
 const order=orderedSavedLists(rows,{...settings,listSort:'custom'}).map(row=>row.id),from=order.indexOf(id),to=from+delta;
 if(from<0||to<0||to>=order.length)return order;[order[from],order[to]]=[order[to],order[from]];return order;
}
