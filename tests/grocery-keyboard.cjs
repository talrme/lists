const {chromium}=require('playwright'),assert=require('node:assert/strict'),ui=require('./ui.cjs');
const BASE=process.env.LISTS_TEST_URL||'http://127.0.0.1:5195/lists/';
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'}),errors=[];
 try{
  for(const width of [1366,390]){
   const context=await browser.newContext({viewport:{width,height:900},hasTouch:width<768,serviceWorkers:'block',reducedMotion:'reduce'}),page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));await ui.mockBackend(page,BASE);await page.goto(BASE);await page.locator('#workspace').waitFor();await page.locator('[data-category=grocery]').click();
   const input=page.locator('#grocery-name'),list=page.locator('#grocery-suggestions'),selected=list.locator('[aria-selected=true]');
   await input.fill('milk');assert.equal(await input.getAttribute('aria-expanded'),'true');assert(await list.getByRole('option').count()>1);assert.equal(await selected.count(),0);
   await input.press('ArrowDown');const first=await selected.getAttribute('id');assert.equal(await input.getAttribute('aria-activedescendant'),first);assert(await input.evaluate(node=>node===document.activeElement));
   await input.press('ArrowDown');const second=await selected.getAttribute('id');assert.notEqual(first,second);await input.press('ArrowUp');assert.equal(await selected.getAttribute('id'),first);await input.press('ArrowUp');assert.equal(await selected.getAttribute('id'),first);
   await input.press('ArrowDown');const chosen=await selected.locator('span').textContent();await input.press('Enter');await page.locator('.grocery-item-name>span').getByText(chosen,{exact:true}).waitFor();assert.equal(await page.locator('.grocery-row').count(),1);assert.equal(await input.inputValue(),'');assert.equal(await input.getAttribute('aria-expanded'),'false');assert.equal(await input.getAttribute('aria-activedescendant'),null);
   await input.fill('milk');await input.press('ArrowUp');assert.equal(await selected.getAttribute('id'),await list.getByRole('option').last().getAttribute('id'));await input.press('ArrowDown');assert.equal(await selected.getAttribute('id'),await list.getByRole('option').last().getAttribute('id'));
   const before=await input.getAttribute('aria-activedescendant');await input.dispatchEvent('keydown',{key:'ArrowUp',isComposing:true});assert.equal(await input.getAttribute('aria-activedescendant'),before);
   await input.fill('cuke');assert.equal(await selected.count(),0);assert.equal(await input.getAttribute('aria-activedescendant'),null);await input.press('Escape');assert(await list.isHidden());assert.equal(await input.inputValue(),'cuke');
   await input.press('ArrowDown');assert.equal(await selected.locator('span').textContent(),'Cucumbers');await input.press('Enter');await page.locator('.grocery-item-name>span').getByText('Cucumbers',{exact:true}).waitFor();
   await input.fill('milk');await input.press('ArrowDown');await input.press('Tab');assert(await list.isHidden());assert.equal(await input.getAttribute('aria-activedescendant'),null);
   await input.fill('zzzz synthetic new grocery');assert(await list.isHidden());await input.press('ArrowDown');assert.equal(await input.getAttribute('aria-activedescendant'),null);await input.press('Enter');await page.locator('.grocery-item-name>span').getByText('zzzz synthetic new grocery',{exact:true}).waitFor();
   await input.fill('milk');await input.press('ArrowDown');await page.locator('#grocery-meal-tab').focus();assert(await list.isHidden());assert.equal(await input.getAttribute('aria-expanded'),'false');
   await page.evaluate(()=>{const outside=document.createElement('div');outside.id='outside-suggestions-test';Object.assign(outside.style,{position:'fixed',left:'0',top:'0',width:'20px',height:'20px',zIndex:99999});outside.addEventListener('pointerdown',event=>event.preventDefault());outside.addEventListener('click',event=>event.stopPropagation());document.body.append(outside);});
   const savedBefore=await page.evaluate(()=>localStorage.getItem('lists-test-groceries'));
   await input.fill('milk');await input.press('ArrowDown');await page.locator('#outside-suggestions-test').click();assert(await list.isHidden());assert.equal(await input.inputValue(),'milk');assert.equal(await input.getAttribute('aria-expanded'),'false');assert.equal(await input.getAttribute('aria-activedescendant'),null);assert(await input.evaluate(node=>node===document.activeElement),'Outside click need not move focus to dismiss');
   await input.press('ArrowDown');assert(await list.isVisible());await page.locator('#outside-suggestions-test').dispatchEvent('click');assert(await list.isHidden(),'Click-only activation dismisses even when outside propagation is stopped');
   if(width<768){await input.press('ArrowDown');await page.locator('#outside-suggestions-test').tap();assert(await list.isHidden());assert.equal(await input.inputValue(),'milk');}
   assert.equal(await page.evaluate(()=>localStorage.getItem('lists-test-groceries')),savedBefore,'Dismissal does not write shopping data');await page.locator('#outside-suggestions-test').evaluate(node=>node.remove());
   await input.fill('milk');await input.press('ArrowDown');await page.screenshot({path:'/private/tmp/lists-grocery-keyboard-'+width+'.png'});await input.fill('');
   await context.close();
  }
  assert.deepEqual(errors,[]);console.log('PASS grocery keyboard: desktop/phone arrows, boundaries, Enter selection, aliases, focus/ARIA, query reset, Escape/Tab/blur, no matches and IME. Synthetic data only.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
