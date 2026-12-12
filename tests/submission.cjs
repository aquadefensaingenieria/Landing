const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../cotizador.html'),'utf8');
const js=html.match(/<script>\s*([\s\S]*?)<\/script>\s*<\/body>/)[1];
const calls=[],events=[],elements=new Map(),storage=new Map();
function el(id){
 if(!elements.has(id)){const cls=new Set(),attrs={};
 elements.set(id,{id,value:'',textContent:'',innerHTML:'',style:{},dataset:{},children:[],options:[],open:false,handlers:{},
 classList:{add:x=>cls.add(x),remove:x=>cls.delete(x),contains:x=>cls.has(x),toggle:(x,b)=>b?(cls.add(x),true):(cls.delete(x),false)},
 addEventListener(n,f){this.handlers[n]=f},setAttribute(n,v){attrs[n]=v},getAttribute(n){return attrs[n]??null},removeAttribute(n){delete attrs[n]},
 scrollIntoView(){},replaceChildren(){this.children=[]},appendChild(c){this.children.push(c)}
 });}return elements.get(id);
}
let status=200, networkFail=false;const location={href:'https://aqd.test/cotizador',origin:'https://aqd.test',pathname:'/cotizador',search:'',hash:''};
const doc={getElementById:el,createElement:()=>el(Math.random().toString()),querySelectorAll:()=>[],head:el('head'),body:el('body'),cookie:'hubspotutk=old-cookie',title:'QA Cotizador'};
el('q-prefix').value='+56';const store={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
const date=class extends Date{static now(){return +new Date('2026-12-12T15:00:00Z')}};
function context(){return vm.createContext({document:doc,window:{location,aqdTrack:(e,x)=>events.push(e)},location,history:{replaceState(_a,_b,url){location.hash=url.includes('#')?'#'+url.split('#')[1]:''}},
 sessionStorage:store,crypto:require('node:crypto').webcrypto,Date:date,console:{error(){},log(){},warn(){}},AbortController,
 fetch:async(url,o)=>{calls.push({url,body:JSON.parse(o.body)});if(networkFail)throw new Error('mock network failure');return {ok:status===200,status,json:async()=>({errors:[]})}},
 setTimeout:(f,ms)=>{if(ms!==9000)f();return 1},clearTimeout(){},requestAnimationFrame:f=>f(),Math});}
let ctx=context();vm.runInContext(js,ctx);const run=s=>vm.runInContext(s,ctx);const click=id=>el(id).handlers.click();
async function flow(m,comuna,agua,email){
 el('q-m2').value=m;el('q-comuna').value=comuna;run('lead.agua='+JSON.stringify(agua));click('btnContinuar');
 el('q-nombre').value='QA local';el('q-tel').value='912345678';el('q-email').value=email;
 await click('btnVerEstimacion');return run('({lead:{...lead},est:EST,wa:mensajeWA(EST),crmSent})');
}
const field=(post,name)=>post.body.fields.find(f=>f.name===name)?.value;
(async()=>{
 let r=await flow('250','Concepción','piscina','qa@example.invalid');
 assert.equal(r.est.precio,1980000);assert.equal(r.crmSent,true);assert.equal(field(calls.at(-1),'aqd_estimacion_manual'),'1663866');
 assert.ok(!('hutk' in calls.at(-1).body.context));assert.equal(field(calls.at(-1),'email'),'qa@example.invalid');assert.equal(field(calls.at(-1),'aqd_piscina'),'Sí');assert.match(r.wa,/1\.980\.000/);
 assert.equal(el('frame3d').getAttribute('src'),null);el('det3d').open=true;el('det3d').handlers.toggle();assert.match(el('frame3d').getAttribute('src'),/fuente=piscina&plan=techo&aspersores=3/);el('det3d').open=false;
 r=await flow('250.5','Santa Juana','estanque','');assert.equal(r.est.aspersores,4);assert.equal(field(calls.at(-1),'aqd_estimacion_manual'),'2084034');assert.equal(field(calls.at(-1),'email'),undefined);
 assert.equal(field(calls.at(-1),'aqd_m2_construidos'),'250.5');
 status=400;r=await flow('401','Santiago','ninguna','');assert.equal(r.crmSent,false);assert.equal(r.est.aMedida,true);assert.match(r.wa,/desde/);assert.ok(!el('resultsBody').innerHTML.includes('id="crmNotice" role="status" hidden'));
 const ref=r.lead.codigoReferencia;status=200;await click('retryLead');assert.equal(run('crmSent'),true);assert.equal(field(calls.at(-1),'codigo_de_referencia'),ref);
 networkFail=true;r=await flow('','','nose','');assert.equal(r.crmSent,false);assert.equal(r.est.sinM2,true);assert.match(el('barTotal').innerHTML,/Desde/);assert.equal(field(calls.at(-1),'aqd_m2_construidos'),undefined);assert.match(calls.at(-1).body.context.pageName,/SUPERFICIE POR CONFIRMAR/);
 networkFail=false;await click('retryLead');assert.equal(run('crmSent'),true);
 r=await flow('150','Estoy fuera de Chile','nose','');assert.equal(r.est.extranjero,true);assert.match(r.wa,/asesoría de diseño/);
 const before=calls.length;el('q-m2').value='-250';el('q-email').value='';await click('btnVerEstimacion');assert.equal(calls.length,before);assert.equal(el('f-m2').classList.contains('bad'),true);
 el('q-m2').value='150';el('q-nombre').value='';el('q-email').value='incorrecto';el('q-tel').value='812345678';await click('btnVerEstimacion');assert.equal(calls.length,before);
 assert.equal(location.hash,'#mi-estimacion');ctx=context();vm.runInContext(js,ctx);assert.equal(calls.length,before);assert.equal(run('crmSent'),true);assert.equal(run('EST.extranjero'),true);
 assert.match(calls.at(-1).url,/51195038\/60aa1d36-6ccd-4722-a5c2-39f99c790aad$/);
 console.log('PASS: envío y campos CRM, error 400, timeout/red, reintento sin cambiar referencia, validación, restauración sin reenviar, modelo 3D bajo demanda.');
})().catch(err=>{console.error(err);process.exit(1)});
