// Uso: node reproduccion_defectos.js <carpeta_del_proyecto> <puerto>   (requiere: npm install playwright)
const {chromium}=require('playwright');const {spawn}=require('child_process');const fs=require('fs');
const dir=process.argv[2],port=+process.argv[3];const base=`http://127.0.0.1:${port}`;const db=`/tmp/repro-${port}.db`;
const net=require('net');const raw=(s)=>new Promise(r=>{const c=net.connect(port,'127.0.0.1',()=>c.write(s));let d='';c.on('data',x=>d+=x);c.on('close',()=>r(d));c.on('error',()=>r('ERR'));setTimeout(()=>{c.destroy();r(d)},800)});
const J=(m,u,b)=>fetch(base+u,{method:m,headers:{'Content-Type':'application/json'},body:b===undefined?undefined:JSON.stringify(b)}).then(async r=>({s:r.status,b:await r.json().catch(()=>null)}));
let srv,dead=false;const start=()=>new Promise(r=>{dead=false;srv=spawn('node',['server.js'],{cwd:dir,env:{...process.env,PORT:port,TURNOYA_DB_PATH:db}});srv.stdout.once('data',r);srv.on('exit',()=>dead=true)});
const w=ms=>new Promise(r=>setTimeout(r,ms));const out=(id,ok,t)=>console.log(`${ok?'OK   ':'FALLA'} ${id} ${t}`);
(async()=>{
 try{fs.unlinkSync(db)}catch{};await start();
 const b=await chromium.launch({executablePath:process.env.CH});const ctx=await b.newContext({locale:'es-PE'});
 const pg=await ctx.newPage();await pg.goto(base+'/#cliente');await pg.waitForSelector('.servicio');
 // D4 Pedro sin cola pero con cliente demorado
 await J('PATCH','/api/turnos/11/cancelar',{});await J('PATCH','/api/turnos/12/cancelar',{});await w(500);
 const t=await pg.locator('#lista-espera li',{hasText:'Pedro'}).innerText();out('D4',!/Libre ahora/.test(t),'barbero ocupado y demorado se muestra: '+t.replace(/\n/g,' '));
 await J('POST','/api/demo/reset');await w(400);
 // D5 select revertido
 await pg.locator('[data-servicio-id=corte]').click();await pg.selectOption('#f-servicio','barba');await J('PATCH','/api/barberos/luis',{activo:true});await w(500);
 const v=await pg.inputValue('#f-servicio');out('D5',v==='barba','servicio elegido "barba", tras una actualizacion queda "'+v+'"');
 // D8 sugerencia sobre barbero por defecto
 await J('PATCH','/api/turnos/9/avanzar');for(const c of ['911111111','911111112'])await J('POST','/api/turnos',{cliente:'Prueba',celular:c,servicio:'degradado',barbero:'juan',origen:'presencial'});await w(400);
 out('D8',await pg.locator('#sugerencia').isVisible(),'Juan (por defecto) supera 30 min: se muestra sugerencia');
 // D6 modal presencial
 await J('POST','/api/demo/reset');
 const p2=await ctx.newPage();await p2.goto(base+'/#barbero');await p2.click('[data-demo-pin=barbero]');await p2.click('#btn-abrir-presencial');await p2.selectOption('#p-servicio','nino');await p2.selectOption('#p-barbero','luis');
 await J('PATCH','/api/barberos/luis',{activo:true});await w(500);const a=[await p2.inputValue('#p-servicio'),await p2.inputValue('#p-barbero')].join('/');out('D6',a==='nino/luis','modal presencial con nino/luis queda '+a);
 // D7 tarifas
 const p3=await ctx.newPage();await p3.goto(base+'/#dueno');await p3.click('[data-demo-pin=dueno]');await p3.fill('[data-serv-precio=corte]','99');await J('PATCH','/api/barberos/luis',{activo:true});await w(500);
 const q=await p3.inputValue('[data-serv-precio=corte]');out('D7',q==='99','tarifa escrita 99 queda '+q);
 // D3 evento durante carga
 let first=true,held;await p3.route('**/api/estado',async r=>{if(first){first=false;const resp=await r.fetch();await w(700);await r.fulfill({response:resp})}else r.continue()});
 J('PATCH','/api/barberos/juan',{activo:true});await w(300);await J('POST','/api/turnos',{cliente:'Evento Perdido',celular:'911111119',servicio:'barba',barbero:'luis',origen:'presencial'});await w(1300);
 out('D3',(await p3.locator('#tbody-historial').innerText()).includes('Evento Perdido'),'turno creado mientras otra carga estaba en curso aparece en el panel');
 // R4
 const n={cliente:'Rosa',celular:'955555555',servicio:'corte',barbero:'luis',origen:'qr'};await J('POST','/api/turnos',n);const r4=await J('POST','/api/turnos',n);out('R4',r4.s===409,'segundo turno a distancia con el mismo celular -> '+r4.s);
 // D2
 const n2=await J('POST','/api/turnos',null);out('D2',n2.s===400,'cuerpo JSON null -> '+n2.s+' '+JSON.stringify(n2.b));
 await b.close();
 // D1
 await raw('GET // HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n');await w(500);out('D1',!dead,'peticion GET // -> servidor '+(dead?'CAIDO':'sigue activo'));
 if(!dead)srv.kill();
})().catch(e=>{console.error(e);srv&&srv.kill();process.exit(1)});
