import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {randomBytes,scryptSync} from 'node:crypto';
import {once} from 'node:events';
import {defaults} from '../content.mjs';

test('pedidos, bloqueios, acesso administrativo e histórico',async t=>{
 const port=42000+Math.floor(Math.random()*10000);
 const origin='http://127.0.0.1:'+port;
 const salt=randomBytes(16),password=randomBytes(24).toString('hex');
 const child=spawn(process.execPath,['server.mjs'],{env:{...process.env,NODE_ENV:'test',HOST:'127.0.0.1',PORT:String(port),PUBLIC_ORIGIN:origin,DB_PATH:':memory:',ADMIN_PASSWORD_HASH:salt.toString('hex')+':'+scryptSync(password,salt,64).toString('hex')},stdio:['ignore','pipe','pipe']});
 t.after(()=>child.kill());
 await Promise.race([once(child.stdout,'data'),once(child,'exit').then(([code])=>assert.fail('Servidor saiu '+code))]);
 let cookie='';
 async function api(path,method='GET',data,auth=false){
  const response=await fetch(origin+path,{method,headers:{Origin:origin,'Content-Type':'application/json',...(auth&&{Cookie:cookie})},body:data&&JSON.stringify(data)});
  return {status:response.status,data:await response.json(),cookie:response.headers.get('set-cookie')};
 }
 assert.equal((await fetch(origin)).status,200);
 assert.equal((await fetch(origin+'/fullcar.jpg')).status,200);
 assert.equal((await api('/api/admin/dashboard')).status,401);
 assert.equal((await api('/api/admin/login','POST',{password:'incorrect'})).status,401);
 const login=await api('/api/admin/login','POST',{password});
 assert.equal(login.status,200);
 assert.match(login.cookie,/HttpOnly; SameSite=Strict/);
 cookie=login.cookie.split(';')[0];
 const date=new Date(Date.now()+7*86400000).toISOString().slice(0,10);
 const day=new Date(date+'T00:00:00Z').getUTCDay();
 const config=structuredClone(defaults);config.hours[day]=['08:00','08:30','09:00'];
 assert.equal((await api('/api/admin/config','PUT',config,true)).status,200);
 assert.equal((await api('/api/admin/block','POST',{date,time:'09:00'},true)).status,200);
 assert.deepEqual((await api('/api/slots?date='+date)).data,['08:00','08:30']);
 const request={name:'Cliente de teste',phone:'(11) 99999-9999',make:'Teste',model:'Automóvel',year:'2022',service:'mecanica',date,time:'08:00'};
 const attempts=await Promise.all([api('/api/requests','POST',request),api('/api/requests','POST',{...request,phone:'11999999998'})]);
 assert.deepEqual(attempts.map(x=>x.status).sort(),[201,409]);
 const id=attempts.find(x=>x.status===201).data.id;
 const route='/api/admin/booking/'+id;
 assert.equal((await api(route,'PATCH',{status:'confirmed',date,time:'08:00',version:0},true)).status,200);
 assert.equal((await api(route,'PATCH',{status:'confirmed',date,time:'08:30',version:0},true)).status,409);
 assert.equal((await api(route,'PATCH',{status:'confirmed',date,time:'08:30',version:1},true)).status,200);
 assert.equal((await api(route,'PATCH',{status:'cancelled',version:2},true)).status,200);
 assert.deepEqual((await api('/api/slots?date='+date)).data,['08:00','08:30']);
 assert.deepEqual((await api('/api/admin/dashboard','GET',undefined,true)).data.history.map(x=>x.action),['cancelled','rescheduled','confirmed','pending']);
 assert.equal((await api('/api/admin/logout','POST',{},true)).status,200);
 assert.equal((await api('/api/admin/dashboard','GET',undefined,true)).status,401);
});
