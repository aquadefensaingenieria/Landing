const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'cotizador.html'),'utf8');
const source=html.match(/<script>\s*([\s\S]*?)<\/script>\s*<\/body>/)[1];
new vm.Script(source);
const ctx=vm.createContext({lead:{m2:null,agua:'piscina',region:'Biobío'},Date,Math});
vm.runInContext(source.slice(source.indexOf('const CONFIG ='),source.indexOf('/* Campos que hoy existen')),ctx);
vm.runInContext(source.slice(source.indexOf('function promoVigente'),source.indexOf('/* ---------- HubSpot')),ctx);
vm.runInContext(source.slice(source.indexOf('function parseM2'),source.indexOf("inM2.addEventListener('input'")),ctx);
for(const [date,promo] of [['2026-12-12T12:00:00-03:00',true],['2026-12-31T23:59:59.999-03:00',true],['2027-01-01T00:00:00-03:00',false]]){
 ctx.now=+new Date(date);
 vm.runInContext('Date.now=()=>now',ctx);
 for(const m2 of [null,1,59,60,150,249,250,250.5,251,399,400,400.5,401,1200]){
  ctx.lead.m2=m2;const est=vm.runInContext('calcEstimate()',ctx),large=m2>250;
  assert.equal(est.precio,large?(promo?2480000:3000000):(promo?1980000:2500000));
  assert.equal(est.aspersores,large?4:3);
  assert.equal(est.aMedida,m2>400);
  assert.equal(est.desde,m2===null||m2>400);
  assert.equal(est.sinM2,m2===null);
  assert.equal(est.promo,promo);
 }
}
for(const [input,expected] of [['',null],['-250',null],['250.5',250.5],['250,5',250.5],['1.000',1000],['1.000,5',1000.5],['0',null],['abc 250',null],['1e3',null],[' 150 ',150]]){
 ctx.input=input;assert.equal(vm.runInContext('parseM2(input)',ctx),expected,input);
}
assert.ok(html.includes('lead.estTecho=Math.round(est.precio/IVA)'));
assert.ok(html.includes('IVA e instalación incluidos'));
assert.ok(html.includes('Sobre ${CONFIG.COTIZAR_A_MEDIDA_SOBRE_M2} m²'));
console.log('PASS: 42 escenarios de precios, 10 formatos de superficie y configuración IVA/CRM.');
