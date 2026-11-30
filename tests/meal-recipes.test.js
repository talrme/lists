import test from 'node:test';
import assert from 'node:assert/strict';
import {mealRecipes,mealRecipeMatches,mealRecipeLine,recipeIngredientsCovered} from '../shared/meal-recipes.js';
import {reduceCommand,refsFor,projected,recipeRecentlyAdded} from '../shared/grocery-core.js';
const at=Date.parse('2026-11-29T20:00:00Z'),ingredient={catalogId:'c-test',name:'Test',category:'Other',quantity:2,unit:'each',notes:'',locations:{}},recipe={collection:'groceries',id:'list--curry',type:'list',key:'curry',rev:1,value:{name:'Chicken curry',entries:[ingredient,{...ingredient,catalogId:'c-salt',defaultToAdd:false}],archived:false,createdAt:1}},item={collection:'groceries',id:'item--c-test',type:'item',key:'c-test',rev:1,value:{...ingredient,active:true}};
const command=(extra={})=>({action:'write',at,rememberDefaults:true,recipe:{id:recipe.id,rev:1,skipRecent:true},rows:[{kind:'add',id:item.id,key:item.key,value:ingredient,increase:false}],...extra});
test('meal recipes match whole lines, deduplicate occurrences, and never guess ambiguous or archived recipes',()=>{
 assert.deepEqual(mealRecipeMatches(' chicken CURRY \nFree text\nChicken curry',[recipe]),[recipe]);assert.deepEqual(mealRecipeMatches('Chicken curry with rice',[recipe]),[]);
 assert.deepEqual(mealRecipes([recipe,{...recipe,id:'list--other'}]),[]);assert.deepEqual(mealRecipes([{...recipe,value:{...recipe.value,archived:true}}]),[]);
 assert.deepEqual(mealRecipeLine('Salad\nChicken\nDessert',10),{start:6,end:13,query:'Chicken'});assert.deepEqual(mealRecipeLine('\nSoup',0),{start:0,end:0,query:''});
});
test('coverage requires every default ingredient with sufficient matching-unit active quantity, never optional-only vacuous coverage',()=>{
 assert(recipeIngredientsCovered(recipe,[item],at));assert(!recipeIngredientsCovered(recipe,[{...item,value:{...item.value,quantity:1}}],at));assert(!recipeIngredientsCovered(recipe,[{...item,value:{...item.value,unit:'lb'}}],at));assert(!recipeIngredientsCovered(recipe,[{...item,value:{...item.value,active:false}}],at));assert(!recipeIngredientsCovered({...recipe,value:{...recipe.value,entries:[{...ingredient,defaultToAdd:false}]}},[item],at));
});
test('recipe memory spans six Pacific calendar dates and expires on day seven, even across DST',()=>{
 for(const date of ['2026-11-29T08:00:00Z','2026-11-27T08:00:00Z','2026-11-24T08:00:00Z'])assert(recipeRecentlyAdded({ingredientsAddedAt:Date.parse(date)},at));
 assert(!recipeRecentlyAdded({ingredientsAddedAt:Date.parse('2026-11-24T07:59:59Z')},at));assert(!recipeRecentlyAdded({ingredientsAddedAt:Date.parse('2026-11-30T08:00:00Z')},at));
 assert(recipeIngredientsCovered({...recipe,value:{...recipe.value,ingredientsAddedAt:at}},[],Date.parse('2026-12-04T20:00:00Z')));assert(!recipeIngredientsCovered({...recipe,value:{...recipe.value,ingredientsAddedAt:at}},[],Date.parse('2026-12-05T20:00:00Z')));
 assert(recipeRecentlyAdded({ingredientsAddedAt:Date.parse('2026-10-31T07:00:00Z')},Date.parse('2026-11-02T20:00:00Z')));
 assert(recipeRecentlyAdded({ingredientsAddedAt:Date.parse('2026-10-28T07:00:00Z')},Date.parse('2026-11-02T20:00:00Z')));assert(!recipeRecentlyAdded({ingredientsAddedAt:Date.parse('2026-10-28T06:59:59Z')},Date.parse('2026-11-02T20:00:00Z')));
});
test('recipe add remembers household source atomically with items/defaults, retaining creation and ingredient snapshots',()=>{
 const result=reduceCommand([recipe],command()),saved=result.find(row=>row.id===recipe.id);assert.equal(saved.value.ingredientsAddedAt,at);assert.equal(saved.value.createdAt,1);assert.deepEqual(saved.value.entries,recipe.value.entries);assert(result.some(row=>row.id===item.id));assert(result.some(row=>row.type==='catalog'));assert(refsFor(command()).some(([,id])=>id===recipe.id));assert.equal(projected([recipe],[{command:command()}]).find(row=>row.id===recipe.id).value.ingredientsAddedAt,at);
});
test('recent concurrent and delayed meal commands are no-ops, failed or stale recipe adds do not stamp or resurrect',()=>{
 const first=reduceCommand([recipe],command()),saved=first.find(row=>row.id===recipe.id);assert.deepEqual(reduceCommand(first,command({at:at+1000})),[]);assert.deepEqual(reduceCommand(first,command({at:at-864000000})),[]);
 assert.deepEqual(reduceCommand(first,command({at:Date.parse('2026-12-04T20:00:00Z')})),[],'The server reducer also suppresses duplicate adds through day six');
 assert.throws(()=>reduceCommand([{...recipe,rev:2}],command()));assert.throws(()=>reduceCommand([{...recipe,value:{...recipe.value,archived:true}}],command()));assert.throws(()=>reduceCommand([],command()));assert.equal(recipe.value.ingredientsAddedAt,undefined);
 const explicit=command({at:at+1000,recipe:{id:recipe.id,rev:saved.rev,skipRecent:false},rows:[{kind:'add',id:item.id,key:item.key,value:ingredient,increase:true}]});const repeated=reduceCommand(first,explicit);assert.equal(repeated.find(row=>row.id===item.id).value.quantity,4);
});
