import test from 'node:test';
import assert from 'node:assert/strict';
import {readRecipePlan,prepareRecipePlan} from '../shared/grocery-recipe-plan.js';
import {reduceCommand} from '../shared/grocery-core.js';
import {catalogItems} from '../shared/grocery-catalog-edit.js';

const recipe={name:'Synthetic pancakes',ingredients:[{name:'Butter',quantity:0.5,unit:'cup',notes:'Melted\nplus extra for pan',defaultToAdd:false},{name:'Quince syrup',quantity:2,unit:'tbsp',category:'Sauces & condiments'}]};
const source=recipes=>JSON.stringify({format:'lists-recipes',version:1,recipes});
test('recipe preparation preserves exact amounts/notes/defaults, reuses catalog and never writes shopping/catalog',()=>{
 const plan=prepareRecipePlan(source([recipe]),[]);assert.deepEqual(plan.errors,[]);assert.equal(plan.command.rows.length,1);const row=plan.command.rows[0];assert.equal(row.expectedRev,0);assert.equal(row.type,'list');assert.equal(row.value.entries[0].catalogId,'c-butter');assert.equal(row.value.entries[0].quantity,0.5);assert.equal(row.value.entries[0].unit,'cup');assert.equal(row.value.entries[0].notes,recipe.ingredients[0].notes);assert.equal(row.value.entries[0].defaultToAdd,false);assert.equal(row.value.entries[1].defaultToAdd,true);assert.equal(plan.recipes[0].details[0].matched,true);assert.equal(plan.recipes[0].details[1].matched,false);
 const before=[];const saved=reduceCommand(before,plan.command);assert.deepEqual(before,[]);assert(saved.every(row=>row.type==='list'));assert(catalogItems(saved).some(item=>item.name==='Quince syrup'),'New ingredients are available through the existing saved-list projection');assert.equal(prepareRecipePlan(source([recipe]),saved).command,null);
 assert.throws(()=>reduceCommand(saved,plan.command),/changed on another phone/,'An expected-revision guard prevents a second create from overwriting edits');
});
test('archived recipes restore under their original ID with pasted ingredients and guarded revision',()=>{
 const old={collection:'groceries',id:'list--custom',type:'list',key:'custom',rev:3,value:{name:'Synthetic pancakes',entries:[],archived:true}};
 const plan=prepareRecipePlan(source([recipe,{name:'Synthetic salad',ingredients:[{name:'cucumber',quantity:1,unit:'each'}]}]),[old]);assert.equal(plan.command.rows.length,2);assert.match(plan.recipes[0].status,/Restore deleted/);assert.equal(plan.command.rows[0].id,old.id);assert.equal(plan.command.rows[0].expectedRev,3);assert.equal(plan.command.rows[1].value.entries[0].catalogId,'c-cucumbers');const saved=reduceCommand([old],plan.command);assert.deepEqual(saved.map(row=>row.value.name),['Synthetic pancakes','Synthetic salad']);assert.equal(saved[0].value.archived,false);assert.equal(saved[0].value.entries[0].defaultToAdd,false);assert.equal(old.rev,3);assert.equal(old.value.archived,true);assert.equal(prepareRecipePlan(source([recipe]),saved).command,null);assert.throws(()=>reduceCommand(saved,plan.command),/changed on another phone/);
});
test('active matches always win over archived duplicates and reserved IDs, without overwriting edits',()=>{
 const row=(key,archived,name=recipe.name)=>({collection:'groceries',id:'list--'+key,key,type:'list',rev:2,value:{name,archived,entries:[]}}),archived=row('recipe-synthetic-pancakes',true),active=row('active',false);
 for(const rows of [[archived,active],[active,archived],[row('recipe-synthetic-pancakes',false,'Renamed recipe')]]){const plan=prepareRecipePlan(source([recipe]),rows);assert.equal(plan.command,null);assert.match(plan.recipes[0].status,/Already saved/);}
 const first=prepareRecipePlan(source([recipe]),[archived]),changed=structuredClone(archived);changed.rev++;assert.notEqual(first.fingerprint,prepareRecipePlan(source([recipe]),[changed]).fingerprint);assert.throws(()=>reduceCommand([changed],first.command),/changed on another phone/);
});
test('strict recipe parsing rejects unexpected fields, bad types, truncation, fractions and empty/oversize imports',()=>{
 for(const value of ['```json\n{}\n```','{}',source([]),source(Array(11).fill(recipe)),source([{...recipe,ingredients:[]}]),source([{...recipe,instructions:'Do not silently discard me'}]),source([{...recipe,name:'x'.repeat(121)}]),source([recipe,recipe])])assert.throws(()=>readRecipePlan(value));
 for(const item of [{quantity:0},{quantity:-1},{quantity:'1/2'},{quantity:10000},{unit:''},{unit:'x'.repeat(21)},{notes:'x'.repeat(2001)},{defaultToAdd:'false'},{locations:{}},{name:'x'.repeat(121)}])assert.throws(()=>readRecipePlan(source([{name:'Bad',ingredients:[{name:'Butter',quantity:1,unit:'each',...item}]}])));
 assert.throws(()=>readRecipePlan(' '.repeat(100001)));
});
test('ambiguous and mismatched catalog references block the entire import',()=>{
 const rows=[{collection:'groceries',id:'catalog--other',type:'catalog',key:'other',rev:1,value:{name:'Not butter',aliases:['Butter'],quantity:1,unit:'each',category:'Other',locations:{},notes:'',archived:false}}];
 let result=prepareRecipePlan(source([recipe]),rows);assert.equal(result.command,null);assert.match(result.errors[0],/more than one/);
 result=prepareRecipePlan(source([{name:'Exact',ingredients:[{name:'Butter',catalogId:'c-butter',quantity:2,unit:'oz'}]}]),rows);assert(result.command);
 for(const catalogId of ['missing','c-eggs']){result=prepareRecipePlan(source([{name:'Bad ID',ingredients:[{name:'Butter',catalogId,quantity:1,unit:'each'}]}]),[]);assert.equal(result.command,null);assert(result.errors.length);}
});
test('duplicate canonical ingredients never silently discard quantities or combine unlike units',()=>{
 const plan=prepareRecipePlan(source([{name:'Duplicate',ingredients:[{name:'Cucumbers',quantity:1,unit:'each'},{name:'cuke',quantity:2,unit:'lb'}]},recipe]),[]);assert.equal(plan.command,null);assert.match(plan.errors[0],/more than once/);
});
test('re-preview fingerprints detect catalog changes and preserve catalog locations without rewriting defaults',()=>{
 const input=source([recipe]),first=prepareRecipePlan(input,[]),rows=[{collection:'groceries',id:'catalog--c-butter',type:'catalog',key:'c-butter',rev:1,value:{name:'Butter',quantity:9,unit:'lb',notes:'Catalog defaults',category:'Dairy & eggs',locations:{store:'aisle'},aliases:[],archived:false}}],second=prepareRecipePlan(input,rows);
 assert.notEqual(first.fingerprint,second.fingerprint);assert.equal(second.command.rows[0].value.entries[0].quantity,0.5);assert.deepEqual(second.command.rows[0].value.entries[0].locations,{store:'aisle'});assert.equal(rows[0].value.notes,'Catalog defaults');
});
