import test from 'node:test';
import assert from 'node:assert/strict';
import {newShareToken,validShareToken,groceryShareUrl,grocerySharing} from '../shared/grocery-sharing.js';
test('guest links use unique 256-bit capabilities in a fragment, without copying owner URL parameters',()=>{
 const a=newShareToken(),b=newShareToken();assert.equal(a.length,64);assert(validShareToken(a));assert.notEqual(a,b);const url=new URL(groceryShareUrl('https://example.com/lists/?household=private&mode=live',a));assert.equal(url.pathname,'/lists/guest.html');assert.equal(url.search,'');assert.equal(url.hash,'#'+a);for(const token of ['',null,'A'.repeat(64),'../home','a'.repeat(63)]){assert(!validShareToken(token));assert.throws(()=>groceryShareUrl('https://example.com/',token));}
});
test('preview and disconnected scopes cannot create, watch or revoke capabilities',async()=>{
 for(const patch of [{preview:true},{ready:false},{uid:null}]){const sharing=grocerySharing({sdk:{},db:{},getScope:()=>({uid:'owner',space:'home',environment:'staging',preview:false,ready:true,...patch})});assert.throws(()=>sharing.watch(()=>{},()=>{}),/connected household/);await assert.rejects(sharing.create({}),/connected household/);await assert.rejects(sharing.revoke('a'.repeat(64)),/connected household/);}
});
