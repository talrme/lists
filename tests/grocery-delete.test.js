import test from 'node:test';
import assert from 'node:assert/strict';
import {visiblePurchases,hideShopCommand,reduceCommand,refsFor,groupedPurchases,frequentItems} from '../shared/grocery-core.js';
import {unitChoices} from '../shared/grocery-units.js';
const purchase=(id,day,at)=>({collection:'groceryPurchases',type:'purchase',id,key:id,rev:1,value:{day,at,undone:false,catalogId:'c-apples',unit:'box'}});
test('deleting a shop writes only one monotonic cutoff, never purchase/item/catalog data',()=>{
 const purchases=[purchase('a','2026-11-21',10),purchase('b','2026-11-21',20),purchase('c','2026-11-22',30)],command=hideShopCommand(purchases,'2026-11-21',21);assert.deepEqual(refsFor(command),[['groceries','shop--2026-11-21']]);const result=reduceCommand(purchases,command);assert.equal(result.length,1);assert.equal(result[0].value.deletedThrough,21);const rows=[...purchases,...result];assert.deepEqual(visiblePurchases(rows).map(row=>row.id),['c']);assert.equal(groupedPurchases(visiblePurchases(rows)).length,1);assert.deepEqual(reduceCommand(rows,command),[]);assert.deepEqual(reduceCommand(rows,{...command,through:15}),[]);assert.equal(reduceCommand(rows,{...command,through:25})[0].rev,2);assert.equal(purchases[0].rev,1);assert.equal(purchases[0].value.undone,false);
});
test('old paged/offline purchases stay removed, but a later purchase on the same date is visible',()=>{
 const first=purchase('a','2026-11-21',10),marker=reduceCommand([first],hideShopCommand([first],'2026-11-21',20));const rows=[...marker,first,purchase('paged','2026-11-21',5),purchase('later','2026-11-21',21)];assert.deepEqual(visiblePurchases(rows).map(row=>row.id),['later']);assert.equal(hideShopCommand([purchase('future-clock','2026-11-21',50)],'2026-11-21',20).through,50);assert.throws(()=>hideShopCommand(marker,'2026-11-21'),/no longer/);
});
test('deleted shops leave frequency and purchase-driven unit rankings; malformed commands fail',()=>{
 const purchases=[purchase('a','2026-11-21',10),purchase('b','2026-11-22',20),purchase('c','2026-11-23',30)];assert.equal(frequentItems(purchases).length,1);const rows=[...purchases,...reduceCommand(purchases,hideShopCommand(purchases,'2026-11-21',40))];assert.equal(frequentItems(visiblePurchases(rows)).length,0);const allDeleted=[...rows,...reduceCommand(rows,hideShopCommand(rows,'2026-11-22',40)),...reduceCommand(rows,hideShopCommand(rows,'2026-11-23',40))];assert.equal(unitChoices(allDeleted)[0],'each');for(const draft of [{day:'bad',through:1},{day:'2026-11-21',through:-1},{day:'2026-11-21',through:Infinity},{day:'2026-11-21',through:'123'}])assert.throws(()=>reduceCommand([],{action:'hide-shop',...draft}));
});
