import {cleanItem,activeId} from './grocery-core.js?v=4';

export function cleanListEntry(item){
 const value=cleanItem(item);
 if(item.defaultToAdd!==undefined){if(typeof item.defaultToAdd!=='boolean')throw Error('Default to add must be checked or unchecked.');value.defaultToAdd=item.defaultToAdd;}
 return value;
}
export function listChoices(entries){
 const choices=new Map();
 for(const entry of entries){const item=cleanItem({...entry,catalogId:entry.catalogId||entry.id}),id=activeId(item),previous=choices.get(id);choices.set(id,{...item,defaultToAdd:entry.defaultToAdd!==false||previous?.defaultToAdd===true});}
 return [...choices.values()];
}
