const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../cotizador.html'),'utf8');
const s=html.match(/<script>\s*([\s\S]*?)<\/script>\s*<\/body>/)[1];
const ctx=vm.createContext({inComuna:{value:''},lead:{},good(){}});
vm.runInContext(s.slice(s.indexOf('const REGIONES'),s.indexOf('const AGUA_TXT')),ctx);
vm.runInContext(s.slice(s.indexOf('const COMUNAS ='),s.indexOf('const bad =')),ctx);
vm.runInContext(s.slice(s.indexOf('function syncComuna()'),s.indexOf('function pickComuna')),ctx);
vm.runInContext(s.match(/function esc\(v\)\{[^\n]+\}/)[0],ctx);
assert.equal(vm.runInContext('Object.keys(COMUNA_REGION).length',ctx),346);
for(const [input,c,r] of [['Concepcion','Concepción','Biobío'],['concon','Concón','Valparaíso'],['Santiago','Santiago','Metropolitana'],['Estoy fuera de Chile','Fuera de Chile','Extranjero'],['Sector rural nuevo','Sector rural nuevo',''],['','', '']]){
 ctx.inComuna.value=input;vm.runInContext('syncComuna()',ctx);assert.equal(ctx.lead.comuna,c);assert.equal(ctx.lead.region,r);
}
assert.equal(vm.runInContext("esc('<img src=x>')",ctx),'&lt;img src=x&gt;');
console.log('PASS: 346 comunas, tildes, zona y texto seguro.');
