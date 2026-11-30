async function section(page,id){if(!await page.locator('#'+id).evaluate(n=>n.open))await page.locator('#'+id+'>summary').click();}
async function options(page){const button=page.locator('#composer .options-toggle');if(await button.getAttribute('aria-expanded')==='false')await button.click();}
async function assign(page,person){
  await options(page);
  if(person==='private')await page.locator('#composer [data-sharing=private]').click();
  else{await page.locator('#composer [data-sharing=shared]').click();await page.locator(`#composer [data-assignee="${person}"]`).click();}
}
async function add(page,title,{when='asap',person='private',description}={}){
  const timing=page.locator(`#composer [data-timing=${when}]`);if(await timing.isVisible())await timing.click();await page.locator('#new-title').fill(title);
  if(person!=='private')await assign(page,person);
  if(description!==undefined){await options(page);await page.locator('#new-description').fill(description);}
  if(await page.locator('#composer.modal-composer').count())await page.locator('#composer .modal-footer.composer-actions [type=submit]').click();else await page.locator('#new-title').press('Enter');await page.waitForFunction(()=>!document.querySelector('#composer [type=submit]').disabled);
  const error=await page.locator('#compose-error').textContent();if(error)throw Error(error);
}
async function scope(page,value,person='all'){
  if(await page.locator('#edit-form').count())await page.locator('#edit-form').waitFor({state:'detached'});
  await menuAction(page,'settings');await page.locator('#task-visibility>summary').click();
  const inputs=page.locator('[data-audience]'),self=await inputs.nth(1).getAttribute('data-audience');
  for(const input of await inputs.all()){
   const key=await input.getAttribute('data-audience');const checked=value==='all'||value==='mine'&&['private',self,'unassigned'].includes(key)||value==='shared'&&key!=='private'&&(person==='all'||person===key);
   await input.setChecked(checked);
  }
  await page.getByRole('button',{name:'Done',exact:true}).click();
}
async function scheduleView(page,view){
  if(['waiting','done'].includes(view)){await page.locator('#open-menu').click();await page.locator(`[data-menu-view=${view}]`).click();await page.locator('#navigation-drawer').waitFor({state:'hidden'});}
  else await page.locator(`#composer [data-view=${view}]`).click();
}
async function menuAction(page,action){
 await page.locator('#open-menu').click();await page.locator(`#navigation-drawer [data-menu-action=${action}]`).click();await page.locator('#navigation-drawer').waitFor({state:'hidden'});
}
async function recipeImport(page){await groceryAction(page,'import-recipes');await page.locator('#grocery-recipe-import').waitFor();}
async function groceryAction(page,action,view){await page.locator('#open-menu').click();await page.locator(`#grocery-menu [data-grocery-action=${action}]`).click();await page.locator('#navigation-drawer').waitFor({state:'hidden'});if(action==='catalog'&&view==='list')await page.locator('[data-table-list]').click();}
async function editorMode(page,mode){
  await menuAction(page,'settings');await section(page,'list-settings');await page.locator(`[data-editor-mode=${mode}]`).click();await page.getByRole('button',{name:'Done',exact:true}).click();
}
async function days(page,count){await page.locator('#days-shown').evaluate((node,count)=>{node.scrollTop=(count-1)*36;node.dispatchEvent(new Event('scroll'));},count);await page.waitForFunction(count=>document.querySelector('#days-shown').getAttribute('aria-activedescendant')==='days-option-'+count,count);}
async function quickActions(page,on=true){await menuAction(page,'settings');await section(page,'list-settings');await page.locator('[data-preference=quickWeek]').setChecked(on);await page.getByRole('button',{name:'Done',exact:true}).click();}
async function extended(page,count){
 await menuAction(page,'settings');await section(page,'list-settings');await days(page,count);await page.getByRole('button',{name:'Done',exact:true}).click();await page.locator('#open-menu').click();await page.locator('[data-menu-days=extended]').click();await page.locator('#navigation-drawer').waitFor({state:'hidden'});
}
async function dismissNotice(page,notice){const box=await notice.boundingBox(),cdp=await page.context().newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+20,y:box.y+box.height/2}]});for(let dx=20;dx<=160;dx+=20)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:box.x+20+dx,y:box.y+box.height/2}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();await notice.waitFor({state:'detached'});}
async function move(page,row){await row.locator('[data-edit]').press('Alt+m');}
async function mockBackend(page,base){
  await page.addInitScript(()=>{if('serviceWorker' in navigator)navigator.serviceWorker.register=async()=>null;});
  const fixture=new URL('tests/fixtures/store.js',base).href;
  await page.route('https://firestore.googleapis.com/**',route=>route.abort());
  await page.route('**/shared/firebase.js*',route=>route.fulfill({contentType:'text/javascript',body:`
    import {sandboxStore} from ${JSON.stringify(fixture)};
    import {reduceCommand} from ${JSON.stringify(new URL('shared/grocery-core.js',base).href)};
    export async function connectFirebase(config,events){
      const store=sandboxStore(events.tasks,events.status);
      let activeUid='tal';const metadataKey=()=> 'lists-test-metadata-'+activeUid;const metadata=()=>JSON.parse(localStorage.getItem(metadataKey())||'{"settings":{},"tags":[]}');const publish=()=>events.organizer?.({...metadata(),groceryPreferencesReady:true});
      const select=async uid=>{activeUid=uid;events.account({uid,email:uid+'@test.invalid',emailVerified:false,displayName:uid==='tal'?'Tal':'Sophie',providerData:[]});events.preview?.(null);events.households([{id:'home',title:'Test household'}]);events.space({id:'home',title:'Test household'});events.members({tal:'Tal',sophie:'Sophie'});publish();await store.ready();events.ready();};
      window.__testSync=events.sync;window.__testReady=events.ready;window.__testSelectUser=select;setTimeout(()=>void select('tal'),0);
      const groceryKey='lists-test-groceries';const groceryRows=()=>JSON.parse(localStorage.getItem(groceryKey)||'[]');const groceryPublish=()=>events.groceries?.({rows:groceryRows(),hasOlder:false});window.addEventListener('storage',event=>{if(event.key===groceryKey)groceryPublish();});
      return {...store,activateGroceries:groceryPublish,async groceryCommand(draft){const command={...draft,id:crypto.randomUUID(),at:Date.now()},old=groceryRows(),results=reduceCommand(old,command),map=new Map(old.map(row=>[row.collection+'/'+row.id,row]));for(const row of results)map.set(row.collection+'/'+row.id,row);localStorage.setItem(groceryKey,JSON.stringify([...map.values()]));groceryPublish();return command;},async groceryOlder(){},async saveGroceryPreferences(patch){if(window.__testPreferenceFailure)throw Error('Synthetic preference save failed');const value=metadata();value.grocerySettings={...value.grocerySettings,...patch};localStorage.setItem(metadataKey(),JSON.stringify(value));publish();},async savePreferences(patch){const value=metadata();value.settings={...value.settings,...patch};localStorage.setItem(metadataKey(),JSON.stringify(value));publish();},async saveTag(id,patch){const value=metadata(),old=value.tags.find(tag=>tag.id===id);value.tags=old?value.tags.map(tag=>tag.id===id?{...tag,...patch}:tag):[...value.tags,{id,...patch}];localStorage.setItem(metadataKey(),JSON.stringify(value));publish();},logout:async()=>events.account(null)};
    }
  `}));
}
module.exports={dismissNotice,days,quickActions,section,options,assign,add,scope,scheduleView,editorMode,extended,menuAction,groceryAction,recipeImport,move,mockBackend};
