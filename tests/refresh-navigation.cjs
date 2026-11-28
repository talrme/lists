const {chromium}=require('playwright'),assert=require('node:assert/strict'),ui=require('./ui.cjs');
const BASE=process.env.LISTS_TEST_URL||'http://127.0.0.1:5195/lists/';
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'}),errors=[];
 try{
  for(const width of [390,1280]){
   const context=await browser.newContext({viewport:{width,height:844},serviceWorkers:'block',reducedMotion:'reduce'}),page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));await ui.mockBackend(page,BASE);await page.goto(BASE);await page.locator('#workspace').waitFor();
   const selected=category=>page.locator(`.bottom-nav [data-category=${category}]`).evaluate(node=>node.hasAttribute('aria-current'));
   const reload=async()=>{await page.reload();await page.locator('#workspace').waitFor();};
   assert(await selected('todo'));
   for(const category of ['grocery','movies','other','todo']){await page.locator(`[data-category=${category}]`).click();await reload();assert(await selected(category),'Restore '+category+' at '+width);}
   await ui.scheduleView(page,'later');await reload();assert(await page.locator('#composer [data-view=later]').evaluate(node=>node.hasAttribute('aria-current')));
   await ui.scheduleView(page,'waiting');await reload();await page.locator('#open-menu').click();assert.equal(await page.locator('[data-menu-view=waiting]').getAttribute('aria-current'),'true');await page.keyboard.press('Escape');
   await page.locator('[data-category=grocery]').click();await page.locator('#grocery-meal-tab').click();await reload();assert(await selected('grocery'));assert(await page.locator('#grocery-meal-panel').isVisible());assert.equal(await page.locator('#grocery-meal-panel textarea:focus').count(),0);
   await page.evaluate(()=>window.__testReady());assert(await page.locator('#grocery-meal-panel').isVisible(),'Repeated ready does not reset the current screen');
   await page.locator('[data-category=todo]').click();await reload();assert(await selected('todo'));await page.locator('[data-category=grocery]').click();assert(await page.locator('#grocery-meal-panel').isVisible());
   await page.evaluate(()=>window.__testSelectUser('sophie'));await page.locator('#composer').waitFor();assert(await selected('todo'),'New account does not inherit Tal navigation');await page.locator('[data-category=movies]').click();await page.evaluate(()=>window.__testSelectUser('tal'));await page.locator('#grocery-meal-panel').waitFor();assert(await selected('grocery'));assert(await page.locator('#grocery-meal-panel').isVisible());
   await page.evaluate(()=>{sessionStorage.setItem(JSON.stringify(['lists-navigation-v1','tal','home','staging']),'{invalid json');});await reload();assert(await selected('todo'),'Malformed navigation falls back safely');
   await page.evaluate(()=>{sessionStorage.removeItem(JSON.stringify(['lists-navigation-v1','tal','home','staging']));for(const [space,environment]of [['other-household','staging'],['home','other-environment']])sessionStorage.setItem(JSON.stringify(['lists-navigation-v1','tal',space,environment]),JSON.stringify({category:'grocery',groceryView:'meals'}));});await reload();assert(await selected('todo'),'Other household/environment navigation is ignored');
   await context.close();
  }
  assert.deepEqual(errors,[]);console.log(JSON.stringify({result:'PASS',coverage:'Phone/desktop refresh restores each category, To-do subview and meal-plan tab; no auto keyboard; tab switching; account isolation; malformed session fallback',productionWrites:0}));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
