const {chromium}=require('playwright'),assert=require('node:assert/strict'),ui=require('./ui.cjs');
const BASE=process.env.LISTS_TEST_URL||'http://127.0.0.1:5195/lists/';
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'}),errors=[];
 try{
  for(const width of [1366,390,320]){
   const context=await browser.newContext({viewport:{width,height:900},hasTouch:width<768,serviceWorkers:'block',reducedMotion:'reduce'}),page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));await ui.mockBackend(page,BASE);await page.goto(BASE);await page.locator('#workspace').waitFor();await page.locator('[data-category=grocery]').click();
   const input=page.locator('#grocery-name'),list=page.locator('#grocery-suggestions');
   await input.fill('cuke');const option=list.getByRole('option').filter({hasText:'Cucumbers'});await option.waitFor();assert.equal(await option.innerText(),'Cucumbers','Suggestions omit category labels');assert.equal(await option.locator('.grocery-in-cart').count(),0);
   await option.click();await page.locator('.grocery-row').waitFor();await input.fill('cuke');await option.locator('.grocery-in-cart').waitFor();assert.equal(await option.locator('.grocery-in-cart').textContent(),'In cart');
   const before=await page.evaluate(()=>localStorage.getItem('lists-test-groceries'));await option.click();await page.getByRole('button',{name:'Increase quantity',exact:true}).waitFor();await page.getByRole('button',{name:'Cancel',exact:true}).click();assert.equal(await page.evaluate(()=>localStorage.getItem('lists-test-groceries')),before,'Cancel keeps the existing quantity');
   await input.fill('');await input.fill('cuke');await option.click();await page.getByRole('button',{name:'Increase quantity',exact:true}).click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('lists-test-groceries')).some(row=>row.type==='item'&&row.value.name==='Cucumbers'&&row.value.quantity===2));
   await input.fill('cuke');await input.press('ArrowDown');const highlighted=await input.getAttribute('aria-activedescendant');
   const publish=active=>page.evaluate(active=>{const key='lists-test-groceries',rows=JSON.parse(localStorage.getItem(key));for(const row of rows)if(row.type==='item')row.value.active=active;localStorage.setItem(key,JSON.stringify(rows));window.dispatchEvent(new StorageEvent('storage',{key}));},active);
   await publish(false);await option.locator('.grocery-in-cart').waitFor({state:'detached'});assert.equal(await input.inputValue(),'cuke');assert.equal(await input.getAttribute('aria-activedescendant'),highlighted,'Sync preserves keyboard selection');assert(await input.evaluate(node=>node===document.activeElement));
   await publish(true);await option.locator('.grocery-in-cart').waitFor();assert.equal(await input.getAttribute('aria-activedescendant'),highlighted);
   for(const palette of ['original','garden','cherry','night']){
    await page.evaluate(palette=>document.documentElement.dataset.palette=palette,palette);
    const fit=await option.evaluate(node=>{const badge=node.querySelector('.grocery-in-cart'),a=node.getBoundingClientRect(),b=badge.getBoundingClientRect(),name=node.querySelector('span').getBoundingClientRect();return {fits:b.right<=a.right&&b.left>=name.right&&b.bottom<=a.bottom,overflow:document.documentElement.scrollWidth>innerWidth};});assert(fit.fits,JSON.stringify({width,palette,fit}));assert(!fit.overflow);
   }
   await page.evaluate(()=>document.documentElement.dataset.palette='original');await page.screenshot({path:'/private/tmp/lists-grocery-in-cart-'+width+'.png'});
   await input.fill('milk');assert.equal(await list.locator('.grocery-in-cart').count(),0,'Unlisted items are not marked');await context.close();
  }
  assert.deepEqual(errors,[]);console.log('PASS In cart suggestions: aliases, desktop/phone fit, duplicate Cancel/increase, inactive/reactivated household snapshots, focus/selection preservation. Synthetic fixtures only.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
