import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,readFileSync} from 'node:fs';
import {dirname} from 'node:path';
import {createHash,randomBytes,scryptSync,timingSafeEqual} from 'node:crypto';
import {defaults} from './content.mjs';
import {calendarSync,calendarEnabled} from './calendar.mjs';

const origin = new URL(process.env.PUBLIC_ORIGIN || 'http://localhost:3000').origin;
const secure = origin.startsWith('https:');
if (process.env.NODE_ENV === 'production' && !secure) throw Error('Configure PUBLIC_ORIGIN com HTTPS.');
const dbPath = process.env.DB_PATH || 'data/fullcar.sqlite';
if (dbPath !== ':memory:') mkdirSync(dirname(dbPath),{recursive:true});
const db = new DatabaseSync(dbPath);
db.exec(`
 PRAGMA journal_mode=WAL;
 PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS config (id INTEGER PRIMARY KEY CHECK(id=1), value TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS bookings (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL, make TEXT NOT NULL, model TEXT NOT NULL,
 year INTEGER NOT NULL, service TEXT NOT NULL, date TEXT NOT NULL, time TEXT NOT NULL, notes TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','confirmed','cancelled')),
 created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, calendar_dirty INTEGER NOT NULL DEFAULT 0,
 version INTEGER NOT NULL DEFAULT 0, calendar_error TEXT
 );
 CREATE UNIQUE INDEX IF NOT EXISTS one_slot ON bookings(date,time) WHERE time<>'' AND status IN ('pending','confirmed');
 CREATE UNIQUE INDEX IF NOT EXISTS one_request ON bookings(phone,date,service) WHERE status IN ('pending','confirmed');
 CREATE TABLE IF NOT EXISTS blocks (date TEXT NOT NULL, time TEXT NOT NULL, PRIMARY KEY(date,time));
 CREATE TABLE IF NOT EXISTS history (id INTEGER PRIMARY KEY, booking TEXT NOT NULL, action TEXT NOT NULL, date TEXT NOT NULL, time TEXT NOT NULL, created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
 CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, expires INTEGER NOT NULL);
`);
db.prepare('INSERT OR IGNORE INTO config VALUES (1,?)').run(JSON.stringify(defaults));
db.prepare("UPDATE config SET value=json_set(value,'$.business.instagram',?) WHERE json_extract(value,'$.business.instagram')=?").run(defaults.business.instagram,'https://www.instagram.com/fullcar_auto_service/');
const config = () => JSON.parse(db.prepare('SELECT value FROM config WHERE id=1').get().value);
const fail = (message,status=400) => {throw Object.assign(new Error(message),{status});};
function transaction(run) {
 db.exec('BEGIN IMMEDIATE');
 try { const result=run(); db.exec('COMMIT'); return result; }
 catch(error){ db.exec('ROLLBACK'); throw error; }
}
function field(value,max,min=0){
 if(typeof value!=='string' || value.trim().length<min || value.trim().length>max) fail('Confira os campos informados.');
 return value.trim();
}
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo'}).format(new Date());
function dateValue(value, future=true) {
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)) fail('Data inválida.');
 const instant=new Date(value+'T00:00:00Z');
 if(!Number.isFinite(+instant)||instant.toISOString().slice(0,10)!==value||(future && value<today())) fail('Escolha uma data válida.');
 return value;
}
const isTime = value => typeof value==='string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
function phone(value){
 const raw=field(value,25).replace(/\D/g,'');
 const normalized=raw.length===10||raw.length===11?'55'+raw:raw;
 if(!/^55\d{10,11}$/.test(normalized)) fail('Informe um telefone brasileiro com DDD.');
 return normalized;
}
function configured(date){
 return config().hours[new Date(date+'T00:00:00Z').getUTCDay()] || [];
}
function openSlots(date,exclude='') {
 const booked=db.prepare("SELECT time FROM bookings WHERE date=? AND id<>? AND status IN ('pending','confirmed') UNION SELECT time FROM blocks WHERE date=?").all(date,exclude,date);
 const unavailable=new Set(booked.map(row=>row.time));
 const now=new Intl.DateTimeFormat('en-GB',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date());
 return configured(date).filter(time=>!unavailable.has(time)&&(date!==today()||time>now));
}
function url(value,hosts){
 const str=field(value || '',1500);
 if(!str)return '';
 let parsed;
 try{parsed=new URL(str);}catch{fail('URL inválida.');}
 if(parsed.protocol!=='https:'||parsed.username||parsed.password||(hosts&&!hosts.includes(parsed.hostname)))fail('URL não permitida.');
 return parsed.href;
}
function validateConfig(input){
 if(!input || !Array.isArray(input.services)||!input.services.length||input.services.length>40||
 !Array.isArray(input.media)||input.media.length>24||!Array.isArray(input.reviews)||input.reviews.length>30||
 !input.business||!input.hours||typeof input.hours!=='object') fail('Estrutura de configuração inválida.');
 const services=input.services.map(({id,name,description,part})=>{
  if(!/^[a-z0-9-]{1,64}$/.test(id||'')||!Number.isInteger(part)||part<0||part>7) fail('Identificador ou componente inválido.');
  return {id,name:field(name,90,1),description:field(description,500,1),part};
 });
 if(new Set(services.map(x=>x.id)).size!==services.length)fail('Os identificadores dos serviços devem ser únicos.');
 const media=input.media.map(({type,title,url:link})=>{
  if(!['instagram','image','video'].includes(type)) fail('Tipo de mídia inválido.');
  const address=url(link,type==='instagram'?['www.instagram.com','instagram.com']:undefined);
  if(!address||(type==='instagram'&&!/^\/(reel|p)\/[\w-]+\/?$/.test(new URL(address).pathname))) fail('URL de mídia inválida.');
  return {type,title:field(title,100,1),url:address};
 });
 const b=input.business;
 const reviewHosts=['search.google.com','www.google.com','maps.google.com','maps.app.goo.gl','share.google','g.page'];
 const business={address:field(b.address||'',250),hours:field(b.hours||'',300),phone:b.phone?phone(b.phone):'',whatsapp:b.whatsapp?phone(b.whatsapp):'',
 instagram:url(b.instagram,['www.instagram.com','instagram.com']),google:url(b.google,reviewHosts),reviewUrl:url(b.reviewUrl,reviewHosts),
 placeId:field(b.placeId||'',220),rating:b.rating===undefined||b.rating===null?null:Number(b.rating),
 reviewCount:b.reviewCount===undefined||b.reviewCount===null?null:Number(b.reviewCount)};
 if(business.rating!==null&&!(business.rating>=1&&business.rating<=5))fail('Nota do Google inválida.');
 if(business.reviewCount!==null&&(!Number.isInteger(business.reviewCount)||business.reviewCount<0))fail('Total de avaliações inválido.');
 const reviews=input.reviews.map(({name,text,stars,date})=>{
  if(!Number.isInteger(stars)||stars<1||stars>5)fail('Quantidade de estrelas inválida.');
  return {name:field(name,100,1),text:field(text,1500,1),stars,date:date?dateValue(date,false):''};
 });
 const hours={};
 for(const [day,times] of Object.entries(input.hours)){
  if(!/^[0-6]$/.test(day)||!Array.isArray(times)||times.length>48||!times.every(isTime))fail('Horários inválidos.');
  hours[day]=[...new Set(times)].sort();
 }
 return {services,media,business,reviews,hours};
}

const hash=token=>createHash('sha256').update(token).digest('hex');
function authenticated(req){
 const token=(req.headers.cookie||'').match(/(?:^|; )fullcar_session=([a-f0-9]{64})(?:;|$)/)?.[1];
 return token && db.prepare('SELECT token FROM sessions WHERE token=? AND expires>?').get(hash(token),Date.now());
}
const limits=new Map();
function limit(req,key,max){
 const now=Date.now();
 for(const [id,data] of limits) if(data.until<=now) limits.delete(id);
 const ip=req.socket.remoteAddress;
 const id=key+ip;
 const record=limits.get(id)||{count:0,until:now+15*60*1000};
 if(++record.count>max)fail('Muitas tentativas. Aguarde alguns minutos.',429);
 limits.set(id,record);
}
const cookie=(value,age)=>'fullcar_session='+value+'; HttpOnly; SameSite=Strict; Path=/; Max-Age='+age+(secure?'; Secure':'');
function login(req,res,input){
 limit(req,'login',8);
 const stored=/^([a-f0-9]{32}):([a-f0-9]{128})$/.exec(process.env.ADMIN_PASSWORD_HASH||'');
 if(!stored)fail('O acesso administrativo precisa ser configurado.',503);
 const pass=field(input.password,256,1);
 const derived=scryptSync(pass,Buffer.from(stored[1],'hex'),64);
 if(!timingSafeEqual(derived,Buffer.from(stored[2],'hex')))fail('Credencial inválida.',401);
 const token=randomBytes(32).toString('hex');
 db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now());
 db.prepare('INSERT INTO sessions VALUES (?,?)').run(hash(token),Date.now()+8*3600000);
 res.setHeader('Set-Cookie',cookie(token,28800));
 return {ok:true};
}
async function body(req){
 if(!req.headers['content-type']?.startsWith('application/json'))fail('Formato incompatível.',415);
 let size=0;
 const chunks=[];
 for await(const chunk of req){
  size+=chunk.length;
  if(size>128000) fail('Conteúdo excede o limite.',413);
  chunks.push(chunk);
 }
 let data;
 try{data=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{fail('JSON inválido.');}
 if(!data||typeof data!=='object'||Array.isArray(data))fail('Dados inválidos.');
 return data;
}
function overlaps(phone,date,selection,except=''){
 const rows=db.prepare("SELECT service FROM bookings WHERE phone=? AND date=? AND id<>? AND status IN ('pending','confirmed')").all(phone,date,except);
 return rows.some(row=>row.service.split(',').some(id=>selection.includes(id)));
}
function booking(input){
 const name=field(input.name,100,3), number=phone(input.phone), make=field(input.make,60,1),model=field(input.model,60,1);
 const year=Number(input.year),date=dateValue(input.date),time=input.time||'',notes=field(input.notes||'',1000);
 const selection=[...new Set(Array.isArray(input.service)?input.service:[input.service])].sort();
 const catalog=config().services;
 const valid=selection.length && selection.every(id=>catalog.some(item=>item.id===id));
 if(!valid||!Number.isInteger(year)||year<1900||year>2100)fail('Confira o ano e o serviço.');
 const id=randomBytes(16).toString('hex');
 transaction(()=>{
  if(time&&!openSlots(date).includes(time))fail('Esse horário não está mais disponível.',409);
  if(overlaps(number,date,selection))fail('Já existe uma solicitação para esse serviço e data.',409);
  db.prepare('INSERT INTO bookings(id,name,phone,make,model,year,service,date,time,notes) VALUES (?,?,?,?,?,?,?,?,?,?)').run(id,name,number,make,model,year,selection.join(','),date,time,notes);
  db.prepare('INSERT INTO history(booking,action,date,time) VALUES (?,?,?,?)').run(id,'pending',date,time);
 });
 return {id};
}
function change(id,input){
 return transaction(()=>{
  const current=db.prepare('SELECT * FROM bookings WHERE id=?').get(id);
  if(!current)fail('Solicitação não encontrada.',404);
  if(current.version!==input.version)fail('Atualize o painel antes de editar este pedido.',409);
  const status=input.status;
  if(!['confirmed','cancelled'].includes(status))fail('Escolha uma ação.');
  if(current.status==='cancelled')fail('Este atendimento já foi cancelado.',409);
  const date=status==='confirmed'?dateValue(input.date):current.date;
  const time=status==='confirmed'?input.time:current.time;
  const same=current.status==='confirmed'&&date===current.date&&time===current.time;
  if(status==='confirmed' && (!isTime(time)||(!same&&!openSlots(date,id).includes(time))))fail('Escolha um horário disponível.',409);
  if(status==='confirmed'&&overlaps(current.phone,date,current.service.split(','),id))fail('Esse cliente já tem um pedido para o mesmo serviço nessa data.',409);
  db.prepare('UPDATE bookings SET status=?,date=?,time=?,version=version+1,calendar_dirty=1,calendar_error=NULL WHERE id=?').run(status,date,time,id);
  db.prepare('INSERT INTO history(booking,action,date,time) VALUES (?,?,?,?)').run(id,current.status==='confirmed'&&status==='confirmed'&&!same?'rescheduled':status,date,time);
  return {ok:true};
 });
}
function block(input){
 const date=dateValue(input.date), time=input.time;
 if(!isTime(time))fail('Horário inválido.');
 return transaction(()=>{
  if(input.remove===true) db.prepare('DELETE FROM blocks WHERE date=? AND time=?').run(date,time);
  else {
   if(db.prepare("SELECT id FROM bookings WHERE date=? AND time=? AND status IN ('pending','confirmed')").get(date,time))fail('Esse horário já possui uma solicitação ativa.',409);
   db.prepare('INSERT OR IGNORE INTO blocks VALUES (?,?)').run(date,time);
  }
  return {ok:true};
 });
}
const files={'/':['public/index.html','text/html'],'/painel':['public/admin.html','text/html'],'/privacidade':['public/privacy.html','text/html'],'/style.css':['public/style.css','text/css'],'/site.js':['public/site.js','text/javascript'],'/experience.js':['public/experience.js','text/javascript'],'/reveal.js':['public/reveal.js','text/javascript'],'/creditos.html':['public/creditos.html','text/html'],'/admin.js':['public/admin.js','text/javascript'],'/fullcar.jpg':['public/fullcar.jpg','image/jpeg'],'/icon.svg':['public/icon.svg','image/svg+xml']};
for(const item of ['hero','mecanica','alinhamento','balanceamento','freio','suspensao','injecao','pneus','carros']){
 const path='/itens/'+item+'.jpg';
 files[path]=['public'+path,'image/jpeg'];
}
for(const [name,type] of Object.entries({
 'conceito.glb':'model/gltf-binary','viewer.min.js':'text/javascript','estudio.hdr':'application/octet-stream',
 'carro.webp':'image/webp','marca.webp':'image/webp','compartilhar.jpg':'image/jpeg',
 'display.woff2':'font/woff2','texto.woff2':'font/woff2','LICENCAS.txt':'text/plain'
})){
 const path='/studio/'+name;
 files[path]=['public'+path,type];
}
const mime=value=>value.startsWith('text/')?value+'; charset=utf-8':value;
const json=(res,value,status=200)=>{res.writeHead(status,{'Content-Type':mime('application/json')+'; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(value));};
function serve(req,res,path){
 const [file,type]=files[path];
 let payload=readFileSync(new URL(file,import.meta.url));
 if(path==='/'){
  const {business}=config();
  const ld={ '@context':'https://schema.org','@type':'AutoRepair',name:'FullCar Auto Service',url:origin,image:origin+'/fullcar.jpg',...(business.address&&{address:business.address}),...(business.phone&&{telephone:'+'+business.phone}),...(business.google&&{hasMap:business.google})};
  payload=payload.toString().replace('content="/studio/compartilhar.jpg"','content="'+origin+'/studio/compartilhar.jpg"').replace('</head>','<script type="application/ld+json">'+JSON.stringify(ld).replace(/</g,'\\u003c')+'</script></head>');
 }
 res.writeHead(200,{'Content-Type':mime(type),'Cache-Control':path==='/painel'?'no-store':type==='text/html'?'no-cache':'public, max-age=3600',...(path==='/painel'&&{'X-Robots-Tag':'noindex, nofollow'})});
 res.end(req.method==='HEAD'?undefined:payload);
}
createServer(async (req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
 res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');
 const viewerPolicy=req.url.split('?')[0]==='/' ? "; script-src 'self' 'wasm-unsafe-eval'; style-src-elem 'self' 'sha256-yhlpZVZMy2vXExwTGihUWVSrOxyhMuvj+Ygg7pyBWek='" : '';
 res.setHeader('Content-Security-Policy',"default-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; frame-src https://www.instagram.com https://maps.google.com https://www.google.com; connect-src 'self' blob:; img-src 'self' https: blob: data:; media-src 'self' https:"+viewerPolicy);
 if(secure)res.setHeader('Strict-Transport-Security','max-age=31536000');
 try{
  const parsed=new URL(req.url,origin),path=parsed.pathname,method=req.method;
  if(['GET','HEAD'].includes(method)&&Object.hasOwn(files,path))return serve(req,res,path);
  if(!['GET','HEAD'].includes(method)&&req.headers.origin!==origin)fail('Origem da solicitação inválida.',403);
  if(method==='GET'&&path==='/api/content'){
   const {hours,...content}=config();return json(res,content);
  }
  if(method==='GET'&&path==='/api/slots')return json(res,openSlots(dateValue(parsed.searchParams.get('date'))));
  if(method==='POST'&&path==='/api/requests'){
   limit(req,'booking',12);return json(res,booking(await body(req)),201);
  }
  if(method==='POST'&&path==='/api/admin/login')return json(res,login(req,res,await body(req)));
  if(path.startsWith('/api/admin/')){
   const session=authenticated(req);
   if(!session)fail('Entre no painel para continuar.',401);
   if(method==='POST'&&path==='/api/admin/logout'){
    db.prepare('DELETE FROM sessions WHERE token=?').run(session.token);res.setHeader('Set-Cookie',cookie('',0));return json(res,{ok:true});
   }
   if(method==='GET'&&path==='/api/admin/dashboard'){
    const start=parsed.searchParams.get('from'),end=parsed.searchParams.get('to');
    const offset=Math.max(0,Math.min(100000,Number.parseInt(parsed.searchParams.get('offset'),10)||0));
    const bookings=start||end ? db.prepare('SELECT * FROM bookings WHERE date BETWEEN ? AND ? ORDER BY date,time,id LIMIT 100 OFFSET ?').all(dateValue(start,false),dateValue(end,false),offset)
     : db.prepare('SELECT * FROM bookings ORDER BY created DESC,id LIMIT 100 OFFSET ?').all(offset);
    return json(res,{
    config:config(), bookings,
    history:db.prepare('SELECT * FROM history ORDER BY id DESC LIMIT 100 OFFSET ?').all(Math.max(0,Math.min(100000,Number.parseInt(parsed.searchParams.get('historyOffset'),10)||0))),
    totals:db.prepare('SELECT status,count(*) AS total FROM bookings GROUP BY status').all(),blocks:db.prepare('SELECT * FROM blocks WHERE date>=? ORDER BY date,time').all(today()),calendar:calendarEnabled
   });}
   if(method==='PUT'&&path==='/api/admin/config'){
    const value=validateConfig(await body(req));
    db.prepare('UPDATE config SET value=? WHERE id=1').run(JSON.stringify(value));return json(res,{ok:true});
   }
   if(method==='POST'&&path==='/api/admin/block')return json(res,block(await body(req)));
   const match=/^\/api\/admin\/booking\/([a-f0-9]{32})$/.exec(path);
   if(method==='PATCH'&&match)return json(res,change(match[1],await body(req)));
  }
  fail('Página não encontrada.',404);
 }catch(error){
  if(!error.status)console.error(error.code||error.name);
  json(res,{error:error.status?error.message:'Falha ao processar a solicitação.'},error.status||500);
 }
}).listen(Number(process.env.PORT||3000), process.env.HOST||'127.0.0.1',()=>console.log('FullCar em '+origin));

let syncing=false;
async function flushCalendar(){
 if(!calendarEnabled||syncing)return;
 syncing=true;
 try{
  const pending=db.prepare('SELECT * FROM bookings WHERE calendar_dirty=1 ORDER BY id').all();
  for(const row of pending){
   try{
    await calendarSync(row);
    db.prepare('UPDATE bookings SET calendar_dirty=0,calendar_error=NULL WHERE id=? AND version=?').run(row.id,row.version);
   }catch(error){
    db.prepare('UPDATE bookings SET calendar_error=? WHERE id=? AND version=?').run(error.message,row.id,row.version);
   }
  }
 }finally{syncing=false;}
}
setInterval(()=>void flushCalendar(),20000).unref();
