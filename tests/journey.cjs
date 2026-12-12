const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
 for(const width of [320,390,1280]){
  const p=await browser.newPage({viewport:{width,height:900}});
  const posts=[], errors=[];let status=200;
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.hostname==='aqd.test'){
    let f=path.join(root,decodeURIComponent(u.pathname));
    if(!path.extname(f))f+='.html';
    if(!fs.existsSync(f))return route.fulfill({status:404,body:'not found'});
    const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.jpg':'image/jpeg'};
    return route.fulfill({path:f,contentType:types[path.extname(f)]||'application/octet-stream'});
   }
   if(u.hostname==='api.hsforms.com'){posts.push(route.request().postDataJSON());return route.fulfill({status,contentType:'application/json',body:'{}'});}
   return route.abort();
  });
  await p.addInitScript(()=>{Date.now=()=>new Date('2026-12-12T12:00:00-03:00').getTime();});
  await p.goto('https://aqd.test/cotizador');
  await p.locator('#q-m2').fill('-250');await p.locator('#btnContinuar').click();assert.ok(await p.locator('#f-m2.bad').isVisible());
  await p.locator('#q-m2').fill('250.5');await p.locator('#q-comuna').fill('Concepción');await p.locator('[data-value=piscina]').click();await p.locator('#btnContinuar').click();
  await p.locator('#formStep2.on').waitFor();await p.locator('#q-nombre').fill('QA local');await p.locator('#q-tel').fill('912345678');await p.locator('#btnVerEstimacion').click();
  await p.locator('#totalCard').waitFor();assert.equal(posts.length,1);
  assert.equal(posts[0].fields.find(f=>f.name==='aqd_m2_construidos').value,'250.5');
  assert.equal(posts[0].fields.find(f=>f.name==='aqd_estimacion_manual').value,String(Math.round(2480000/1.19)));
  assert.ok(!posts[0].fields.some(f=>f.name==='email'));
  assert.match(await p.locator('#tNeto').innerText(),/2\.480\.000/);
  assert.ok(await p.locator('#crmNotice').isHidden());
  assert.equal(await p.locator('#frame3d').getAttribute('src'),null);
  await p.locator('#det3d summary').click();assert.match(await p.locator('#frame3d').getAttribute('src'),/aspersores=4/);
  await p.reload();await p.locator('#totalCard').waitFor();assert.equal(posts.length,1);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.locator('#btnEdit2').click();await p.locator('#q-m2').fill('');await p.locator('#btnContinuar').click();
  status=400;await p.locator('#btnVerEstimacion').click();await p.locator('#crmNotice').waitFor();assert.match(await p.locator('.aq-tt').innerText(),/desde/i);
  status=200;await p.locator('#retryLead').click();await p.locator('#crmNotice').waitFor({state:'hidden'});
  assert.equal(posts.length,3);assert.deepEqual(errors,[]);
  console.log('PASS journey',width);
  await p.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
