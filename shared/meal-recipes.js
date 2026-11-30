import {normalize} from './grocery-catalog.js?v=2';
import {recipeRecentlyAdded} from './grocery-core.js?v=6';
import {listChoices} from './grocery-saved-list.js?v=1';

export function mealRecipes(rows){
 const active=rows.filter(row=>row.type==='list'&&!row.value.archived&&row.value.entries.length),counts=new Map();
 for(const row of active){const name=normalize(row.value.name);counts.set(name,(counts.get(name)||0)+1);}
 return active.filter(row=>counts.get(normalize(row.value.name))===1).sort((a,b)=>a.value.name.localeCompare(b.value.name,undefined,{numeric:true,sensitivity:'base'}));
}
export function mealRecipeMatches(text,rows){
 const names=new Set(text.split('\n').map(normalize));return mealRecipes(rows).filter(row=>names.has(normalize(row.value.name)));
}
export function mealRecipeLine(text,caret){
 const start=text.slice(0,caret).lastIndexOf('\n')+1,end=text.indexOf('\n',caret);return {start,end:end<0?text.length:end,query:text.slice(start,end<0?text.length:end).trim()};
}
export function recipeIngredientsCovered(recipe,rows,at=Date.now()){
 if(recipeRecentlyAdded(recipe.value,at))return true;
 const defaults=listChoices(recipe.value.entries).filter(item=>item.defaultToAdd!==false);
 return defaults.length>0&&defaults.every(item=>rows.some(row=>row.type==='item'&&row.value.active&&row.value.catalogId===item.catalogId&&row.value.unit===item.unit&&row.value.quantity>=item.quantity));
}
