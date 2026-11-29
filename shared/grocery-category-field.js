import {categories,normalize} from './grocery-catalog.js?v=2';
import {catalogItems} from './grocery-catalog-edit.js?v=3';
import {newChoice,newChoiceValue} from './grocery-new-choice.js?v=1';

export function categoryNames(rows,current){
 const names=new Map();for(const value of [...categories,'Other',...catalogItems(rows).map(item=>item.category),...rows.filter(row=>row.type==='item').map(row=>row.value.category),current])if(typeof value==='string'&&value.trim()&&!names.has(normalize(value)))names.set(normalize(value),value);
 // Keep the exact saved value selectable, even if a differently cased equivalent exists.
 return [...new Set([...names.values(),...(current?[current]:[])])];
}
export function categoryField(node,{readOnly,context}){
 const select=node.elements.category,scope=context();select.add(new Option('Add new…',newChoiceValue));
 const choice=newChoice(select,{label:'New category name',maxLength:60,readOnly:()=>readOnly()||scope!==context(),onCreate(name){const existing=[...select.options].find(option=>option.value!==newChoiceValue&&normalize(option.value)===normalize(name));return {value:existing?.value||name,label:existing?.textContent||name};}});
 return ()=>{choice.finish();return select.value;};
}
