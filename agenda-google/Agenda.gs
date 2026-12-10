const ZONE = 'America/Sao_Paulo';
const SERVICES = ['mecanica','alinhamento','balanceamento','freios','suspensao','injecao','pneus','veiculos'];
const LABELS = ['Mecânica em geral','Alinhamento','Balanceamento','Freios','Suspensão','Injeção eletrônica','Pneus','Veículos nacionais e importados'];
const PREFIX = 'FullCar · ';

function authorize_() {
  const active = Session.getActiveUser().getEmail().toLowerCase();
  const owner = Session.getEffectiveUser().getEmail().toLowerCase();
  if (!active || active !== owner) throw Error('Entre com a conta autorizada da oficina.');
}
function locked_(run) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try { return run(); } finally { lock.releaseLock(); }
}
function configurarAgenda() {
  authorize_();
  return locked_(() => {
    const properties = PropertiesService.getScriptProperties();
    if (!properties.getProperty('FULLCAR_CALENDAR')) {
      const calendar = CalendarApp.createCalendar('FullCar Auto Service — Atendimentos',{timeZone:ZONE});
      properties.setProperty('FULLCAR_CALENDAR',calendar.getId());
    }
    return 'Agenda configurada.';
  });
}
function calendar_() {
  const id = PropertiesService.getScriptProperties().getProperty('FULLCAR_CALENDAR');
  if (!id) throw Error('A oficina ainda está configurando a agenda.');
  const cal = CalendarApp.getCalendarById(id);
  if (!cal) throw Error('Agenda indisponível.');
  return cal;
}
function day_(day) {
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) throw Error('Data inválida.');
  const start = new Date(day+'T00:00:00-03:00');
  if (isNaN(start) || Utilities.formatDate(start,ZONE,'yyyy-MM-dd')!==day) throw Error('Data inválida.');
  return start;
}
function record_(event) {
  if (!event.getTitle().startsWith(PREFIX)) return null;
  try { return JSON.parse(event.getDescription()); } catch { return null; }
}
function slots_(day,exclude) {
  const start=day_(day), weekday=start.getUTCDay();
  if (!weekday || weekday===6) return [];
  const end=new Date(+start+86400000);
  const busy=calendar_().getEvents(start,end).filter(e=>e.getId()!==exclude && record_(e)?.status!=='Cancelado');
  const times=[];
  for(let h=8;h<18;h++){
    const time=String(h).padStart(2,'0')+':00', at=new Date(day+'T'+time+':00-03:00');
    if(+at>Date.now() && !busy.some(e=>+e.getStartTime()<+at+3600000 && +e.getEndTime()>+at)) times.push(time);
  }
  return times;
}
function text_(value,min,max) {
  if(typeof value!=='string'||value.trim().length<min||value.length>max)throw Error('Confira os dados informados.');
  return value.trim();
}
function reservar_(input) {
  const services=Array.isArray(input.service)?[...new Set(input.service)]:[];
  if(!services.length||!services.every(id=>SERVICES.includes(id)))throw Error('Selecione os serviços.');
  const name=text_(input.name,3,100),phone=text_(input.phone,10,25).replace(/\D/g,'');
  if(!/^(55)?\d{10,11}$/.test(phone)||!/^\d{4}$/.test(input.year)||+input.year<1900||+input.year>2100)throw Error('Confira o telefone e o ano do veículo.');
  const data={name,phone,make:text_(input.make,1,60),model:text_(input.model,1,60),year:input.year,notes:text_(input.notes||'',0,1000),services:services.map(id=>LABELS[SERVICES.indexOf(id)]),status:'Pendente'};
  return locked_(()=>{
    if(!slots_(input.date).includes(input.time))throw Error('O horário está indisponível. Escolha outro.');
    const start=new Date(input.date+'T'+input.time+':00-03:00'),id=Utilities.getUuid();
    calendar_().createEvent(PREFIX+id.slice(0,8),start,new Date(+start+3600000),{description:JSON.stringify(data)});
    return {id};
  });
}
function authorizePanel_(token){
  if(typeof token==='string' && /^[a-f0-9]{64}$/.test(token) && CacheService.getScriptCache().get('team-session:'+digest_(token)))return;
  authorize_();
}
function digest_(value){
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,value)).replace(/=+$/,'');
}
function randomKey_(){
  return (Utilities.getUuid()+Utilities.getUuid()).replace(/-/g,'');
}
function redeemTeamLogin(code,verifier){
  if(typeof code!=='string'||typeof verifier!=='string'||!(/^[a-f0-9]{64}$/).test(code)||!(/^[a-f0-9]{64}$/).test(verifier))throw Error('Acesso inválido. Entre pelo Google novamente.');
  return locked_(()=>{
    const cache=CacheService.getScriptCache(),key='team-code:'+digest_(code);
    if(cache.get(key)!==digest_(verifier))throw Error('Seu acesso expirou. Entre pelo Google novamente.');
    cache.remove(key);
    const token=randomKey_();
    cache.put('team-session:'+digest_(token),'1',1800);
    return token;
  });
}
function teamLogin_(challenge){
  if(typeof challenge!=='string'||!(/^[A-Za-z0-9_-]{43}$/).test(challenge))throw Error('Volte ao site da FullCar e tente novamente.');
  try{authorize_();}catch{
    const retry=ScriptApp.getService().getUrl()+'?acesso=1&desafio='+challenge;
    const chooser='https://accounts.google.com/AccountChooser?continue='+encodeURIComponent(retry);
    return HtmlService.createHtmlOutput('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><body style="background:#18181b;color:#fff;font:16px system-ui;padding:24px"><h1>Acesso à equipe FullCar</h1><p><a style="color:#ffc1c5" target="_top" href="'+chooser+'">Escolher a conta Google autorizada</a></p></body></html>').setTitle('Acesso à equipe FullCar');
  }
  const code=randomKey_();
  CacheService.getScriptCache().put('team-code:'+digest_(code),challenge,180);
  const url='https://pedroseven-dev.github.io/fullcar-auto-service/equipe.html#codigo='+code;
  return HtmlService.createHtmlOutput('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="referrer" content="no-referrer"><body style="background:#18181b;color:#fff;font:16px system-ui;padding:24px"><h1>Conta verificada</h1><p><a style="color:#ffc1c5" target="_top" rel="noreferrer" href="'+url+'">Voltar ao painel da FullCar</a></p></body></html>').setTitle('Acesso à equipe FullCar').addMetaTag('viewport','width=device-width, initial-scale=1');
}
function agendaEquipe(day,period,token) {
  authorizePanel_(token);
  const start=day_(day),days=period==='week'?7:1;
  return calendar_().getEvents(start,new Date(+start+days*86400000)).flatMap(e=>{
    const data=record_(e);
    return data?[{...data,id:e.getId(),stamp:+e.getLastUpdated(),day:Utilities.formatDate(e.getStartTime(),ZONE,'yyyy-MM-dd'),time:Utilities.formatDate(e.getStartTime(),ZONE,'HH:mm')}]:[];
  }).sort((a,b)=>(a.day+a.time).localeCompare(b.day+b.time));
}
function atualizar(id,stamp,action,day,time,token){
  authorizePanel_(token);
  return locked_(()=>{
    const event=calendar_().getEventById(id), data=event&&record_(event);
    if(!data||+event.getLastUpdated()!==stamp||['Cancelado','Concluído'].includes(data.status))throw Error('Atualize a agenda antes de editar.');
    if(action==='cancel')data.status='Cancelado';
    else if(action==='confirm')data.status='Confirmado';
    else if(action==='complete'){
      if(data.status!=='Confirmado'||+event.getStartTime()>Date.now())throw Error('Conclua somente um atendimento confirmado cujo horário já começou.');
      data.status='Concluído';
    }
    else if(action==='move'){
      if(!slots_(day,id).includes(time))throw Error('Horário indisponível.');
      const start=new Date(day+'T'+time+':00-03:00');
      event.setTime(start,new Date(+start+3600000));data.status='Confirmado';
    }else throw Error('Ação inválida.');
    event.setDescription(JSON.stringify(data));
  });
}
function json_(fn){
  let value;try{value=fn();}catch(e){value={error:e.message};}
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}
function doGet(e){
  if(e.parameter.acesso==='1')return teamLogin_(e.parameter.desafio);
  if(e.parameter.painel==='1' && e.parameter.incorporado==='1'){
    const html=HtmlService.createHtmlOutputFromFile('Painel').getContent()
      .replace('data-embedded="false"','data-embedded="true"');
    return HtmlService.createHtmlOutput(html).setTitle('Agenda FullCar').addMetaTag('viewport','width=device-width, initial-scale=1').setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }
  if(e.parameter.painel==='1'){authorize_();return HtmlService.createHtmlOutputFromFile('Painel').setTitle('Agenda FullCar').addMetaTag('viewport','width=device-width, initial-scale=1');}
  return json_(()=>slots_(e.parameter.date));
}
function doPost(e){return json_(()=>reservar_(JSON.parse(e.postData.contents)));}
