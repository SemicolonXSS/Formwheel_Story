const assert=require('node:assert/strict'),fs=require('node:fs'),{resolve}=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const html=fs.readFileSync(resolve(__dirname,'../index.html'),'utf8'),key='formwheel_story_season1_v1';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const width of [390,1280]){
   const ctx=await browser.newContext({viewport:{width,height:900}});
   await ctx.route('**/*',route=>route.request().url().startsWith('http://story.test/')?route.fulfill({body:html,contentType:'text/html'}):route.abort());
   const page=await ctx.newPage();await page.goto('http://story.test/');
   await page.evaluate(k=>localStorage.setItem(k,'broken'),key);await page.reload();
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),'broken');
   await page.getByRole('button',{name:/ECHO —/}).click();assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),'broken');
   page.on('dialog',d=>d.accept());await page.locator('#reset').click();
   assert.equal(JSON.parse(await page.evaluate(k=>localStorage.getItem(k),key)).identity,'');
   await page.getByRole('button',{name:/ECHO —/}).click();
   const second=await ctx.newPage();await second.goto('http://story.test/');
   await page.getByRole('button',{name:'기록 탐색 시작 →'}).click();
   await second.getByRole('button',{name:'기록 탐색 시작 →'}).click();
   await page.getByRole('button',{name:'스토리 회전 실행 →'}).click();
   await second.getByRole('button',{name:'스토리 회전 실행 →'}).click();
   await page.getByRole('textbox',{name:'챕터 암호'}).fill('ECHO');await page.getByRole('button',{name:'암호 검증'}).click();
   await page.getByRole('button',{name:'기록 수령 · 챕터 완료'}).click();
   const newer=await page.evaluate(k=>localStorage.getItem(k),key);
   await second.getByRole('button',{name:"힌트 (0/3)",exact:true}).click();
   assert.equal(await second.evaluate(k=>localStorage.getItem(k),key),newer);
   assert.match(await second.locator('#save').textContent(),/다른 탭/);
   console.log('PASS '+width+'px: malformed storage untouched, explicit reset recovery, multi-tab overwrite blocked');
   await ctx.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
