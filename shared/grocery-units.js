import {units} from './grocery-catalog.js?v=2';
import {visiblePurchases} from './grocery-core.js?v=4';
const common=['each','lb','bag','pack','oz','bunch','box','dozen','bottle','can','jar','carton','tub','kg','g','L','mL'];
export function unitChoices(rows=[],current='each'){
 const purchases=visiblePurchases(rows).filter(row=>!row.value.undone),active=rows.filter(row=>row.type==='item'&&row.value.active),source=purchases.length?purchases:active.length?active:rows.filter(row=>row.type==='catalog'),counts=new Map();
 for(const row of source){const unit=row.value.unit;if(typeof unit==='string'&&unit.trim()&&unit.length<=20)counts.set(unit,(counts.get(unit)||0)+1);}
 const values=[...new Set([...common,...units,...counts.keys(),...(current?[current]:[])])];
 return values.sort((a,b)=>(counts.get(b)||0)-(counts.get(a)||0)||(common.includes(a)?common.indexOf(a):common.length)-(common.includes(b)?common.indexOf(b):common.length)||a.localeCompare(b));
}
