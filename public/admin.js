const $=id=>document.getElementById(id);
const labels={pending:'Pendente',confirmed:'Confirmado',cancelled:'Cancelado',rescheduled:'Reagendado'};
const weekdays=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
const parts=['Motor','Rodas (alinhamento)','Rodas (balanceamento)','Freios','Suspensão','Injeção eletrônica','Pneus','Veículo'];
const businessFields={address:'Endereço',hours:'Horários divulgados',phone:'Telefone',whatsapp:'WhatsApp',instagram:'Perfil oficial no Instagram',google:'Perfil no Google',reviewUrl:'Link para avaliar no Google',placeId:'Google Place ID',rating:'Nota no Google',reviewCount:'Total de avaliações'};
const schemas={
 services:{id:'Identificador',name:'Nome',description:'Descrição',part:'Componente 3D'},
 media:{type:'Tipo',title:'Título',url:'URL da mídia autorizada'},
 reviews:{name:'Nome público',text:'Avaliação',stars:'Estrelas',date:'Data'}
};
const initial={services:{id:'',name:'',description:'',part:0},media:{type:'instagram',title:'',url:''},reviews:{name:'',text:'',stars:5,date:''}};
let offset=0,historyOffset=0,settings;
function el(tag,text,cls){
 const node=document.createElement(tag);
 if(text)node.textContent=text;
 if(cls)node.className=cls;
 return node;
}
function button(text,action){
 const node=el('button',text,'button');node.type='button';node.onclick=action;return node;
}
function field(label,value,type='text',options=[]){
 const wrapper=el('label',label);
 const input=el(options.length?'select':type==='textarea'?'textarea':'input');
 if(options.length)for(const [key,title] of options)input.add(new Option(title,key));
 else if(type!=='textarea')input.type=type;
 input.value=value??'';wrapper.append(input);return {wrapper,input};
}
function show(message){$('status').textContent=message;}
async function api(url,method='GET',data){
 const response=await fetch('/api/admin/'+url,{method,headers:method==='GET'?undefined:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});
 if(response.status===401&&url!=='login'){ $('dashboard').hidden=true;$('login').hidden=false;settings=undefined; }
 const result=await response.json();
 if(!response.ok)throw Error(result.error);
 return result;
}
function action(run){return async()=>{
 try{await run();}catch(error){show(error.message);}
};}
function setLabel(host,key,value){
 host.append(el('p',key+' · '+value));
}
function renderBookings(bookings,services,calendar){
 const target=$('bookings');target.replaceChildren();
 for(const item of bookings){
  const row=el('details',null,'admin-row');
  const service=item.service.split(',').map(id=>services.find(x=>x.id===id)?.name||id).join(', ');
  row.append(el('summary',item.date+' '+item.time+' · '+item.name+' · '+labels[item.status]));
  setLabel(row,'Veículo',item.make+' '+item.model+' '+item.year);
  setLabel(row,'Serviço',service);
  setLabel(row,'Contato','+'+item.phone);
  if(item.notes)setLabel(row,'Observações',item.notes);
  if(item.calendar_error)setLabel(row,'Google Agenda',item.calendar_error);
  else if(calendar&&item.calendar_dirty)setLabel(row,'Google Agenda','Sincronização pendente');
  if(item.status==='cancelled'){target.append(row);continue;}
  const actions=el('div',null,'actions');
  const date=field('Data',item.date,'date'),time=field('Horário',item.time,'time');
  const fields=el('div',null,'fields');fields.append(date.wrapper,time.wrapper);row.append(fields);
  const update=status=>action(async()=>{
   await api('booking/'+item.id,'PATCH',{status,date:date.input.value,time:time.input.value,version:item.version});
   await refresh();show('Atendimento atualizado.');
  });
  const confirmation={pending:'Confirmar',confirmed:'Reagendar'};
  actions.append(button(confirmation[item.status],update('confirmed')));
  actions.append(button('Cancelar',update('cancelled')));
  row.append(actions);target.append(row);
 }
 if(!bookings.length)target.append(el('p','Nenhum pedido nesta página.'));
}
function pages(host,index,count,move){
 host.replaceChildren();
 if(index>0)host.append(button('Página anterior',action(()=>move(-100))));
 if(count===100)host.append(button('Próxima página',action(()=>move(100))));
}
function renderSettings(config){
 settings=structuredClone(config);
 const root=$('editors');root.replaceChildren();
 const profile=el('details',null,'admin-row');profile.append(el('summary','Informações comerciais e avaliações'));
 const fields=el('div',null,'fields');
 for(const [key,label] of Object.entries(businessFields)){
  const numeric=['rating','reviewCount'].includes(key);
  const {wrapper,input}=field(label,settings.business[key],numeric?'number':'text');
  if(key==='rating'){input.step='.1';input.min='1';input.max='5';}else if(numeric)input.min='0';
  input.oninput=()=>{settings.business[key]=numeric?(input.value===''?null:Number(input.value)):input.value;};
  fields.append(wrapper);
 }
 profile.append(fields);root.append(profile);
 const hours=el('details',null,'admin-row');hours.append(el('summary','Disponibilidade semanal'),el('p','Separe os horários de início por vírgulas, por exemplo 08:00, 08:30. Cada horário aceita um pedido ativo.'));
 const days=el('div',null,'fields');
 weekdays.forEach((day,i)=>{
  const {wrapper,input}=field(day,(settings.hours[i]||[]).join(', '));
  input.oninput=()=>{settings.hours[i]=input.value.split(',').map(x=>x.trim()).filter(Boolean);};
  days.append(wrapper);
 });
 hours.append(days);root.append(hours);
 for(const [section,title] of [['services','Serviços'],['media','Fotos e vídeos'],['reviews','Avaliações verificadas']]){
  const group=el('details',null,'admin-row'),rows=el('div');group.append(el('summary',title),rows);
  if(section==='media')group.append(el('p','Use links HTTPS para fotos e arquivos de vídeo autorizados, ou links diretos de publicações do Instagram.'));
  function render(){
   rows.replaceChildren();
   settings[section].forEach((row,index)=>{
    const entry=el('fieldset',null,'fields');entry.append(el('legend',row.name||row.title||title));
    for(const [key,label] of Object.entries(schemas[section])){
     const options=key==='part'?parts.map((label,i)=>[i,label]):key==='type'?[['instagram','Instagram'],['image','Foto'],['video','Vídeo']]:[];
     const type=key==='date'?'date':key==='stars'?'number':['description','text'].includes(key)?'textarea':'text';
     const {wrapper,input}=field(label,row[key],type,options);
     if(key==='id'&&row.id&&config.services.some(service=>service.id===row.id))input.readOnly=true;
     if(key==='stars'){input.min='1';input.max='5';}
     input.oninput=()=>{row[key]=['part','stars'].includes(key)?Number(input.value):input.value;};
     entry.append(wrapper);
    }
    entry.append(button('Remover',()=>{settings[section].splice(index,1);render();}));
    rows.append(entry);
   });
  }
  group.append(button('Adicionar',()=>{settings[section].push({...initial[section]});render();}));
  render();root.append(group);
 }
}
async function refresh(reset=false){
 const sequence=++refreshSequence;
 const params=new URLSearchParams({offset,historyOffset});
 const period=$('agenda-period').value,reference=$('agenda-date').value||localDay();
 let range='Todos os pedidos';
 if(period!=='all'){
  const day=new Date(reference+'T12:00:00Z').getUTCDay();
  const start=period==='week'?shiftDay(reference,-((day+6)%7)):reference;
  const end=period==='week'?shiftDay(start,6):start;
  params.set('from',start);params.set('to',end);
  const format=date=>date.split('-').reverse().join('/');
  range=period==='week'?format(start)+' a '+format(end):format(start);
 }
 const data=await api('dashboard?'+params);
 if(sequence!==refreshSequence)return;
 $('agenda-range').textContent=range;
 $('login').hidden=true;$('dashboard').hidden=false;
 const counts=Object.fromEntries(data.totals.map(x=>[x.status,x.total]));
 $('totals').textContent=Object.keys(counts).length?['pending','confirmed','cancelled'].map(key=>labels[key]+': '+(counts[key]||0)).join(' · '):'Nenhuma solicitação recebida.';
 $('calendar').textContent=data.calendar?'Google Agenda conectado por configuração.':'Google Agenda aguardando configuração do servidor.';
 renderBookings(data.bookings,data.config.services,data.calendar);
 pages($('booking-pages'),offset,data.bookings.length,async delta=>{offset+=delta;await refresh();});
 pages($('history-pages'),historyOffset,data.history.length,async delta=>{historyOffset+=delta;await refresh();});
 const blocks=$('blocks');blocks.replaceChildren();
 for(const {date,time} of data.blocks){
  const row=el('li',date+' '+time+' ');
  row.append(button('Desbloquear',action(async()=>{await api('block','POST',{date,time,remove:true});await refresh();})));blocks.append(row);
 }
 $('history').replaceChildren(...data.history.map(item=>el('li',item.created+' UTC · '+item.booking.slice(0,8).toUpperCase()+' · '+labels[item.action]+' · '+item.date+' '+item.time)));
 if(!settings||reset)renderSettings(data.config);
}
let refreshSequence=0;
const localDay=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo'}).format(new Date());
function shiftDay(date,days){
 const value=new Date(date+'T12:00:00Z');value.setUTCDate(value.getUTCDate()+days);return value.toISOString().slice(0,10);
}
$('agenda-date').value=localDay();
const changePeriod=action(async()=>{
 const all=$('agenda-period').value==='all';
 for(const id of ['agenda-date','agenda-prev','agenda-next','agenda-today'])$(id).disabled=all;
 offset=0;await refresh();
});
$('agenda-period').onchange=changePeriod;$('agenda-date').onchange=changePeriod;
for(const [id,direction] of [['agenda-prev',-1],['agenda-next',1],['agenda-today',0]]){
 $(id).onclick=()=>{$('agenda-date').value=direction?shiftDay($('agenda-date').value||localDay(),direction*($('agenda-period').value==='week'?7:1)):localDay();return changePeriod();};
}
$('login').onsubmit=event=>{event.preventDefault();void action(async()=>{
 await api('login','POST',{password:$('login').elements.password.value});
 $('login').reset();await refresh();show('');
})();};
$('logout').onclick=action(async()=>{
 await api('logout','POST',{});refreshSequence++;settings=undefined;$('dashboard').hidden=true;$('login').hidden=false;
 $('bookings').replaceChildren();$('blocks').replaceChildren();$('history').replaceChildren();$('editors').replaceChildren();show('Sessão encerrada.');
});
$('refresh').onclick=action(async()=>{await refresh();show('Pedidos atualizados.');});
$('config').onsubmit=event=>{event.preventDefault();void action(async()=>{await api('config','PUT',settings);await refresh(true);show('Configurações salvas.');})();};
$('block').onsubmit=event=>{event.preventDefault();void action(async()=>{
 await api('block','POST',Object.fromEntries(new FormData(event.target)));event.target.reset();await refresh();show('Horário bloqueado.');
})();};
refresh().catch(error=>{if($('login').hidden)show(error.message);});
