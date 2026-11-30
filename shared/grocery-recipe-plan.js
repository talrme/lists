import {normalize,catalogId} from './grocery-catalog.js?v=2';
import {catalogItems} from './grocery-catalog-edit.js?v=3';
import {cleanListEntry} from './grocery-saved-list.js?v=1';
import {docId} from './grocery-core.js?v=4';

function fields(value,allowed,label){if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(key=>!allowed.includes(key)))throw Error('Unexpected fields in '+label+'.');}
function text(value,max,label){if(typeof value!=='string'||!value.trim()||value.length>max)throw Error('Use a '+label+' of 1-'+max+' characters.');return value.trim();}
export function readRecipePlan(source){
 if(typeof source!=='string'||source.length>100000)throw Error('Use recipe data under 100,000 characters.');
 let plan;try{plan=JSON.parse(source);}catch{throw Error('Paste the complete recipe JSON without code-block markers.');}
 fields(plan,['format','version','recipes'],'recipe import');
 if(plan.format!=='lists-recipes'||plan.version!==1)throw Error('Use a Lists recipes import, version 1.');
 if(!Array.isArray(plan.recipes)||!plan.recipes.length||plan.recipes.length>10)throw Error('Import 1-10 recipes at a time.');
 const names=new Set();
 for(const [index,recipe]of plan.recipes.entries()){
  const label='recipe '+(index+1);fields(recipe,['name','ingredients'],label);const name=text(recipe.name,120,'recipe name'),key=normalize(name);
  if(!key)throw Error('Recipe names need at least one English letter or number.');
  if(names.has(key))throw Error('Recipe name appears twice: '+name+'.');names.add(key);
  if(!Array.isArray(recipe.ingredients)||!recipe.ingredients.length||recipe.ingredients.length>150)throw Error(name+': include 1-150 ingredients.');
  for(const [position,item]of recipe.ingredients.entries()){
   const where=name+', ingredient '+(position+1);fields(item,['name','quantity','unit','category','notes','defaultToAdd','catalogId'],where);
   text(item.name,120,'ingredient name');if(!normalize(item.name))throw Error(where+': use a name containing English letters or numbers.');
   if(typeof item.quantity!=='number'||!Number.isFinite(item.quantity)||item.quantity<=0||item.quantity>9999)throw Error(where+': quantity must be a number above 0 and at most 9,999. Convert fractions to decimals.');
   text(item.unit,20,'unit');
   if(item.category!==undefined)text(item.category,60,'category');
   if(item.notes!==undefined&&(typeof item.notes!=='string'||item.notes.length>2000))throw Error(where+': notes must be at most 2,000 characters.');
   if(item.defaultToAdd!==undefined&&typeof item.defaultToAdd!=='boolean')throw Error(where+': defaultToAdd must be true or false.');
   if(item.catalogId!==undefined)text(item.catalogId,160,'catalog ID');
  }
 }
 return plan;
}
export function prepareRecipePlan(source,rows){
 const plan=readRecipePlan(source),items=catalogItems(rows),errors=[],recipes=[],changes=[];
 for(const recipe of plan.recipes){
  const name=recipe.name.trim(),normalized=normalize(name),key='recipe-'+catalogId(name).slice(2),id=docId('list',key),matches=rows.filter(row=>row.type==='list'&&(normalize(row.value.name)===normalized||row.id===id)),existing=matches.find(row=>!row.value.archived)||matches.find(row=>row.id===id)||matches[0],restore=!!existing?.value.archived,entries=[],seen=new Set(),details=[];
  for(const [index,item]of recipe.ingredients.entries()){
   const matches=items.filter(known=>item.catalogId?known.id===item.catalogId:[known.name,...(known.aliases||[])].some(alias=>normalize(alias)===normalize(item.name)));
   const known=matches.length===1?matches[0]:null;
   if(matches.length>1||item.catalogId&&!known){errors.push(name+', ingredient '+(index+1)+': '+item.name+(matches.length?' matches more than one catalog item. Include catalogId to choose one.':' has an unknown catalogId.'));continue;}
   if(known&&item.catalogId&&![known.name,...(known.aliases||[])].some(alias=>normalize(alias)===normalize(item.name))){errors.push(name+': '+item.name+' does not match catalogId.');continue;}
   const itemId=known?.id||catalogId(item.name);
   if(seen.has(itemId)){errors.push(name+': '+item.name+' appears more than once. Combine it into one ingredient, keeping preparation details in notes.');continue;}seen.add(itemId);
   try{const entry=cleanListEntry({name:known?.name||item.name.trim(),catalogId:itemId,category:item.category?.trim()||known?.category||'Other',quantity:item.quantity??1,unit:item.unit?.trim()||'each',notes:item.notes||'',locations:known?.locations||{},defaultToAdd:item.defaultToAdd!==false});entries.push(entry);details.push({entry,matched:!!known,archived:!!known?.archived});}catch(error){errors.push(name+', ingredient '+(index+1)+': '+error.message);}
  }
  const status=restore?'Restore deleted saved list':existing?'Already saved - skipped':'New saved list';
  recipes.push({name,status,existing:!!existing,restore,details});
  if(!existing||restore)changes.push({id:existing?.id||id,key:existing?.key||key,type:'list',kind:'patch',expectedRev:existing?.rev||0,value:{name,entries,archived:false}});
 }
 const result={recipes,errors,command:errors.length||!changes.length?null:{action:'write',rows:changes}};
 return {...result,fingerprint:JSON.stringify(result)};
}
