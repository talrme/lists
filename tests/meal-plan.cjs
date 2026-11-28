const {chromium}=require('playwright'),assert=require('node:assert/strict'),ui=require('./ui.cjs');
const BASE=process.env.LISTS_TEST_URL||'http://127.0.0.1:5195/lists/';
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'}),errors=[];
 try{
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'}),page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));
  await page.clock.install({time:new Date('2026-11-28T20:00:00Z')});await ui.mockBackend(page,BASE);await page.goto(BASE);await page.locator('#workspace').waitFor();await page.locator('[data-category=grocery]').click();
  assert(await page.locator('#grocery-shopping-panel').isVisible());await page.locator('#grocery-meal-tab').click();assert.equal(await page.locator('.meal-plan-row').count(),10);assert.equal(await page.locator('.meal-plan-row').first().getAttribute('data-meal-day'),'2026-11-28');assert.equal(await page.locator('.meal-plan-row').last().getAttribute('data-meal-day'),'2026-12-07');
  assert.equal(await page.locator('textarea:focus').count(),0);assert.equal(await page.evaluate(()=>localStorage.getItem('lists-test-groceries')),null);
  const today=page.locator('#meal-2026-11-28'),tomorrow=page.locator('#meal-2026-11-29');await today.fill('Pasta');await today.press('Shift+Enter');await today.pressSequentially('Salad');await today.press('Enter');assert(await tomorrow.evaluate(node=>document.activeElement===node));await tomorrow.press('Enter');assert(await page.locator('#meal-2026-11-30').evaluate(node=>document.activeElement===node));await page.locator('#meal-2026-11-30').press('Enter');assert(await page.locator('#meal-2026-12-01').evaluate(node=>document.activeElement===node));await page.locator('#meal-2026-12-07').focus();await page.keyboard.press('Enter');assert(await page.locator('#meal-2026-12-07').evaluate(node=>document.activeElement===node));assert.equal(await page.locator('.meal-plan-row').count(),10);await page.clock.runFor(600);
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('lists-test-groceries')||'[]').some(row=>row.value.text==='Pasta\nSalad'));
  assert(await page.locator('#meal-2026-12-07').evaluate(node=>{const event=new KeyboardEvent('keydown',{key:'Enter',isComposing:true,bubbles:true,cancelable:true});node.dispatchEvent(event);return !event.defaultPrevented&&document.activeElement===node;}),'Composition Enter remains native');
  await today.fill('Pizza');await today.evaluate(node=>{window.__mealNode=node;node.setSelectionRange(2,2);});
  await page.evaluate(()=>{const rows=JSON.parse(localStorage.getItem('lists-test-groceries'));rows.push({id:'meal--2026-11-29',key:'2026-11-29',type:'meal',collection:'groceries',rev:1,value:{text:'Soup'}});localStorage.setItem('lists-test-groceries',JSON.stringify(rows));dispatchEvent(new StorageEvent('storage',{key:'lists-test-groceries'}));});
  assert.equal(await today.inputValue(),'Pizza');assert(await today.evaluate(node=>node===window.__mealNode&&document.activeElement===node&&node.selectionStart===2));assert.equal(await tomorrow.inputValue(),'Soup');
  await page.locator('#grocery-shopping-tab').click();await page.locator('#grocery-name').fill('Shopping draft');await page.locator('#grocery-meal-tab').click();await tomorrow.fill('');await tomorrow.blur();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('lists-test-groceries')).find(row=>row.key==='2026-11-29').value.text==='');
  await page.locator('#grocery-shopping-tab').click();assert.equal(await page.locator('#grocery-name').inputValue(),'Shopping draft');await page.locator('#grocery-name').fill('');await page.reload();await page.locator('#workspace').waitFor();await page.locator('[data-category=grocery]').click();await page.locator('#grocery-shopping-tab').focus();await page.keyboard.press('ArrowRight');assert(await page.locator('#grocery-meal-panel').isVisible());assert.equal(await today.inputValue(),'Pizza');assert.equal(await tomorrow.inputValue(),'');
  let layouts=0;for(const width of [320,390,1280])for(const design of [1,7,4,8,9])for(const palette of ['original','garden','cherry','night']){
   await page.setViewportSize({width,height:844});await page.evaluate(({design,palette})=>{document.body.dataset.design=String(design);document.documentElement.dataset.palette=palette;},{design,palette});
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert(await page.locator('#grocery-meal-panel').evaluate(node=>node.scrollWidth<=node.clientWidth+1));
   const menu=await page.locator('#open-menu').boundingBox(),tab=await page.locator('#grocery-shopping-tab').boundingBox();assert(menu.x+menu.width<=tab.x+1);layouts++;
  }
  await page.setViewportSize({width:390,height:844});await page.evaluate(()=>{document.body.dataset.design='1';document.documentElement.dataset.palette='garden';});await page.screenshot({path:'/private/tmp/lists-meal-phone.png',fullPage:true});await page.setViewportSize({width:1280,height:900});await page.screenshot({path:'/private/tmp/lists-meal-desktop.png',fullPage:true});
  await page.locator('#grocery-shopping-tab').click();await page.locator('#open-menu').click();await page.locator('#grocery-menu [data-grocery-action=meals]').click();assert(await page.locator('#grocery-meal-panel').isVisible());
  await page.clock.setSystemTime(new Date('2026-11-29T20:00:00Z'));await page.locator('#grocery-shopping-tab').click();await page.locator('#grocery-meal-tab').click();assert.equal(await page.locator('.meal-plan-row').first().getAttribute('data-meal-day'),'2026-11-29');assert.equal(await page.locator('.meal-plan-row').last().getAttribute('data-meal-day'),'2026-12-08');assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('lists-test-groceries')).find(row=>row.key==='2026-11-28').value.text),'Pizza');
  await ui.menuAction(page,'settings');await page.locator('#dialog [data-grocery-action=meals]').click();assert(await page.locator('#dialog').isHidden());assert(await page.locator('#grocery-meal-panel').isVisible());
  const lifecycle=await page.evaluate(async()=>{
   const {createMealPlan,mealDays}=await import('./shared/meal-plan.js?v=2'),host=document.createElement('section');document.body.append(host);
   let epoch=0,locked=false,fail=true,release=null,defer=false;const writes=[],notices=[];
   const plan=createMealPlan({host,context:()=>epoch,readOnly:()=>locked,notify:text=>notices.push(text),send:async command=>{writes.push(command);if(fail)throw Error('Synthetic storage failure');if(defer){defer=false;await new Promise(resolve=>release=resolve);}}});
   plan.receive([]);const input=()=>host.querySelector('textarea'),type=text=>{input().value=text;input().dispatchEvent(new Event('input'));};
   type('Keep this draft');await plan.flush();const retained=plan.hasDraft()&&input().value==='Keep this draft'&&!!host.querySelector('.meal-plan-error').textContent;
   fail=false;await plan.flush();const recovered=!plan.hasDraft()&&!host.hasAttribute('data-saving');
   input().focus();type('Chicken ');await plan.flush();const typingSpace=input().value==='Chicken ';input().blur();
   defer=true;type('First edit');const first=plan.flush();type('Newest edit');release();await first;await Promise.resolve();await Promise.resolve();const latest=writes.at(-1).rows[0].value.text==='Newest edit';
   defer=true;type('Old household');const old=plan.flush();epoch++;plan.reset();plan.receive([]);release();await old;const reset=input().value===''&&!host.hasAttribute('data-saving')&&!plan.hasDraft();
   locked=true;plan.receive([]);const before=writes.length;type('Read only');await plan.flush();const readOnly=input().disabled&&writes.length===before;plan.reset();host.remove();
   return {retained,recovered,typingSpace,latest,reset,readOnly,notices:notices.length,days:mealDays().length};
  });
  assert.deepEqual(lifecycle,{retained:true,recovered:true,typingSpace:true,latest:true,reset:true,readOnly:true,notices:1,days:10});
  assert.deepEqual(errors,[]);console.log(JSON.stringify({result:'PASS',layouts,coverage:'Ten calendar dates, empty-write avoidance, multiline autosave/clear/reload, remote changes without cursor/draft loss, shopping draft preservation, tabs/keyboard/drawer, midnight rolling dates, failed-save recovery, rapid edits, scope reset, read-only guards, layouts',productionWrites:0}));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
