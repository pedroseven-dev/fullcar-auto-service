import {enlargeMedia} from './experience.js?v=reveal1';
import {reveal} from './reveal.js?v=reveal1';

const opening={opening:true};
reveal('.hero-copy .eyebrow','fade',0,opening);
reveal('.hero h1','rise',1,opening);
reveal('.hero-lead,.hero-description','rise',2,opening);
reveal('.hero-stage','stage',0,opening);
reveal('.hero-copy .actions,.hero-foot','fade',3,opening);
reveal('.section .eyebrow','fade');
reveal('.section h2','rise',1);
reveal('.about-head > p,.section-head > p,.booking-intro > p:not(.eyebrow)','rise',2);
reveal('.booking-intro img,.service-item','image',2);
reveal('.inspect-copy h3,.inspect-copy > p:not(.eyebrow)','rise',1);
reveal('#quote,#avaliacoes .reputation-grid > div:first-child > .actions,#request','fade',3);
reveal('.footer-inner > *','fade',0,{stagger:true});

function revealLoadedContent(){
 reveal('.ledger > div','rise',0,{stagger:true});
 reveal('#service-list button','fade',0,{stagger:true});
 reveal('.reel','image',0,{stagger:true});
 reveal('#review-panel > :not(.actions)','rise',0,{stagger:true});
 reveal('#review-panel > .actions','fade',2);
 reveal('#business > p','rise',0,{stagger:true});
 reveal('#map','side',1);
 reveal('#contact-actions > a','fade',0,{stagger:true});
}
if(performance.getEntriesByType('navigation')[0]?.type==='reload'){
 const previous=history.scrollRestoration;
 history.scrollRestoration='manual';
 if(location.hash)history.replaceState(history.state,'',location.pathname+location.search);
 const returnToTop=()=>window.scrollTo({top:0,left:0,behavior:'instant'});
 returnToTop();
 window.addEventListener('pageshow',()=>{
  requestAnimationFrame(()=>{
   returnToTop();
   history.scrollRestoration=previous;
  });
 },{once:true});
}
const $=id=>document.getElementById(id);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const methods=['Motor','Rodas','Rodas','Freios','Suspensão','Motor','Pneus','Veículo completo'];
const create=(tag,value,cls)=>{
 const el=document.createElement(tag);
 if(value)el.textContent=value;
 if(cls)el.className=cls;
 return el;
};
function external(el,url){if(url){el.href=url;el.target='_blank';el.rel='noopener noreferrer';el.hidden=false;}}
function link(label,url,cls='button'){const el=create('a',label,cls);external(el,url);return el;}
async function api(path,options){
 const agenda=document.body.dataset.agendaGoogle;
 let url=path;
 if(agenda && path.startsWith('/api/slots?'))url=agenda+path.slice(path.indexOf('?'));
 if(agenda && path==='/api/requests'){
  url=agenda;
  options={...options,headers:{'Content-Type':'text/plain;charset=UTF-8'}};
 }
 const result=await fetch(url,options);
 const data=await result.json();
 if(!result.ok||data.error)throw Error(data.error||'Falha ao consultar a agenda.');
 return data;
}
const nav=$('nav'),menu=document.querySelector('.menu');
menu.onclick=()=>menu.setAttribute('aria-expanded',String(nav.classList.toggle('open')));
nav.addEventListener('click',()=>{nav.classList.remove('open');menu.setAttribute('aria-expanded','false');});
document.addEventListener('keydown',event=>{
 if(event.key==='Escape' && nav.classList.contains('open')){menu.click();menu.focus();}
});
document.addEventListener('pointerdown',event=>{
 if(nav.classList.contains('open')&&!event.target.closest('.top'))menu.click();
});
const navObserver=new IntersectionObserver(entries=>{
 for(const entry of entries)if(entry.isIntersecting){
  nav.querySelector('[aria-current]')?.removeAttribute('aria-current');
  nav.querySelector('a[href="#'+entry.target.id+'"]')?.setAttribute('aria-current','location');
 }
},{rootMargin:'-25% 0px -55% 0px'});
document.querySelectorAll('section[id]').forEach(el=>navObserver.observe(el));
const counter=new IntersectionObserver(([entry])=>{
 if(!entry.isIntersecting)return;
 counter.disconnect();
 if(reduced.matches)return;
 const start=performance.now();
 function advance(now){
  const progress=Math.min(1,(now-start)/950);
  $('count').textContent=Math.round(4300*(1-(1-progress)**3)).toLocaleString('pt-BR')+'+';
  if(progress<1)requestAnimationFrame(advance);
 }
 requestAnimationFrame(advance);
},{threshold:.3});
counter.observe($('count'));
const form=$('request');
const formVisibility=new IntersectionObserver(([entry])=>{
 document.body.classList.toggle('form-in-view',entry.isIntersecting);
});
formVisibility.observe(form);
const initialDate=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo'}).format(new Date());
form.elements.date.min=initialDate;

const steps = Array.from(form.querySelectorAll('fieldset'));
const indicators = Array.from(form.querySelectorAll('.step-track li'));
const nextStep = $('step-next'), previousStep = $('step-back');
const finish = form.querySelector('.form-finish');
const submitRequest = form.querySelector('button[type=submit]');
const reviewRequest = $('request-review');
let stepIndex = 0;
let reviewing = false;
let returnToReview = false;
let submitting = false;
form.noValidate = true;
function showStep(index, focus = true, review = false) {
 stepIndex = index;
 form.dataset.step=String(index+1);
 reviewing = review;
 for (const [number, step] of steps.entries()) {
  step.hidden = review || number !== index;
  indicators[number].toggleAttribute('aria-current', number === index);
  if (number === index) indicators[number].setAttribute('aria-current', 'step');
  indicators[number].classList.toggle('done', number < index);
 }
 $('step-current').textContent=(index+1)+' de '+steps.length+' · '+indicators[index].textContent;
 previousStep.hidden = index === 0 || returnToReview;
 nextStep.hidden = review;
 nextStep.textContent = index===steps.length-1 || returnToReview ? 'Revisar solicitação' : 'Continuar';
 submitRequest.hidden = finish.hidden = reviewRequest.hidden = !review;
 if (focus) {
  const heading = review ? $('review-request-title') : steps[index].querySelector('legend');
  heading.tabIndex = -1;
  heading.focus();
  if(!reduced.matches)(review ? reviewRequest : steps[index]).animate?.([{opacity:.45},{opacity:1}],{duration:260});
 }
}
function validateStep(index) {
 const fields = steps[index].querySelectorAll('input:not([hidden]),select:not([hidden]),textarea');
 for (const input of fields) {
  input.setCustomValidity('');
  let message = '';
  if (input.validity.valueMissing || (input.required && !input.value.trim())) message = 'Preencha o campo '+input.labels[0].textContent.trim().toLowerCase()+'.';
  else if (!input.validity.valid) message = input.name === 'year' ? 'Informe um ano válido.' : 'Confira o valor informado.';
  if (!message && input.name === 'phone' && !/^(?:55)?\d{10,11}$/.test(input.value.replace(/\D/g,''))) message='Informe o telefone com DDD.';
  if (!message && input.name === 'name' && input.value.trim().length < 3) message='Informe seu nome completo.';
  if (message) {
   showStep(index, false);
   input.setCustomValidity(message);
   $('request-status').textContent = message;
   input.reportValidity();
   return false;
  }
 }
 if(index===steps.length-1){
  const missing=[servicePicker,datePicker].find(picker=>!picker.field.value);
  if(missing){
   showStep(index,false);
   $('request-status').textContent=missing===servicePicker?'Selecione pelo menos um serviço.':'Selecione uma data de preferência.';
   missing.trigger.focus();
   return false;
  }
  if(form.elements.time && !form.elements.time.value){
   showStep(index,false);
   $('request-status').textContent='Escolha um horário disponível para continuar.';
   ($('slot-options').firstElementChild||datePicker.trigger).focus();
   return false;
  }
 }
 return true;
}
function showReview(){
 for(let index=0;index<steps.length;index++)if(!validateStep(index))return;
 const data=new FormData(form);
 const groups=[
  ['Seus dados',[['Nome',data.get('name')],['Telefone',data.get('phone')]]],
  ['Veículo',[['Marca',data.get('make')],['Modelo',data.get('model')],['Ano',data.get('year')]]],
  ['Atendimento',[['Serviços',selectedServiceNames()],['Data',formatDate(data.get('date'))],['Horário',data.get('time')],['Observações',data.get('notes')?.trim()]]]
 ];
 $('request-summary').replaceChildren(...groups.map(([title,values],index)=>{
  const group=create('div',null,'summary-group'),heading=create('h4',title),details=create('dl');
  const edit=create('button','Editar','button quiet');
  edit.type='button';
  edit.setAttribute('aria-label','Editar '+title.toLowerCase());
  edit.onclick=()=>{if(!submitting){returnToReview=true;showStep(index);}};
  for(const [label,value] of values)if(value)details.append(create('dt',label),create('dd',value));
  group.append(heading,edit,details);
  return group;
 }));
 returnToReview=false;
 $('request-status').textContent='';
 showStep(steps.length-1,true,true);
}
nextStep.onclick = () => {
 if (validateStep(stepIndex)) {
  $('request-status').textContent = '';
  if(stepIndex===steps.length-1 || returnToReview)showReview();
  else showStep(stepIndex + 1);
 }
};
previousStep.onclick = () => {
 $('request-status').textContent = '';
 showStep(reviewing ? stepIndex : Math.max(0,stepIndex-1));
};
form.addEventListener('input', event => {
 event.target.setCustomValidity?.('');
 $('request-status').textContent = '';
});
form.addEventListener('submit', event => {
 if (!reviewing || submitting) {
  event.preventDefault();
  event.stopImmediatePropagation();
  if(!submitting)nextStep.click();
  return;
 }
 for (let index = 0; index < steps.length; index++) {
  if (!validateStep(index)) {
   event.preventDefault();
   event.stopImmediatePropagation();
   return;
  }
 }
}, true);
form.addEventListener('reset', () => queueMicrotask(() => {returnToReview=false;showStep(0,false);}));
showStep(0,false);

function installPicker(field,id,placeholder,kind){
 const group=field.parentElement;
 const label=group.querySelector('label');
 const trigger=create('button',null,'picker-trigger');
 trigger.id=id+'-trigger';
 trigger.type='button';
 trigger.setAttribute('aria-expanded','false');
 trigger.setAttribute('aria-controls',id);
 label.htmlFor=trigger.id;
 const value=create('span',placeholder);
 trigger.append(value,create('span',null,'picker-icon '+kind));
 trigger.lastElementChild.setAttribute('aria-hidden','true');
 const panel=create('div',null,'picker-panel');
 panel.id=id;
 panel.hidden=true;
 field.required=false;
 field.hidden=true;
 group.append(trigger,panel);
 function close(focus=false){
  panel.hidden=true;
  trigger.setAttribute('aria-expanded','false');
  if(focus)trigger.focus();
 }
 function open(){
  for(const other of form.querySelectorAll('.picker-trigger[aria-expanded="true"]')){
   if(other!==trigger)other.click();
  }
  panel.hidden=false;
  trigger.setAttribute('aria-expanded','true');
  panel.querySelector('button:not(:disabled)')?.focus();
 }
 trigger.onclick=()=>panel.hidden?open():close();
 group.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!panel.hidden){event.preventDefault();close(true);}
 });
 group.addEventListener('focusout',event=>{
  if(event.relatedTarget&&!group.contains(event.relatedTarget))close();
 });
 document.addEventListener('pointerdown',event=>{if(!group.contains(event.target))close();});
 return {field,trigger,panel,close,display(text){value.textContent=text||placeholder;trigger.classList.toggle('has-value',Boolean(text));}};
}
const servicePicker=installPicker(form.elements.service,'service-options','Selecione um ou mais serviços','chevron');
const datePicker=installPicker(form.elements.date,'date-calendar','Selecione uma data','calendar');
const dateLocale=new Intl.DateTimeFormat('pt-BR',{dateStyle:'long',timeZone:'UTC'});
const monthLocale=new Intl.DateTimeFormat('pt-BR',{month:'long',year:'numeric',timeZone:'UTC'});
const parseDay=value=>new Date(value+'T00:00:00Z');
const dayValue=date=>date.toISOString().slice(0,10);
const formatDate=value=>value.split('-').reverse().join('/');
const selectedServiceNames=()=>Array.from(form.elements.service.selectedOptions,o=>o.textContent).join(', ');
const monthStart=date=>new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth(),1));
let calendarMonth=monthStart(parseDay(initialDate));
function selectService(value,toggle=false){
 const field=servicePicker.field;
 for(const option of field.options){
  if(!value)option.selected=false;
  else if(option.value===value)option.selected=toggle?!option.selected:true;
 }
 const selected=Array.from(field.selectedOptions);
 servicePicker.display(selectedServiceNames());
 for(const option of servicePicker.panel.querySelectorAll('button[value]')){
  const active=selected.some(o=>o.value===option.value);
  option.setAttribute('aria-pressed',String(active));
  if(option.value==='veiculos')option.hidden=!active;
 }
}
function renderCalendar(){
 const calendar=datePicker.panel;
 const month=calendarMonth.getUTCMonth(), year=calendarMonth.getUTCFullYear();
 const changeMonth=delta=>{
  calendarMonth=new Date(Date.UTC(year,month+delta,1));
  renderCalendar();
  calendar.querySelector(delta>0?'.calendar-next':'.calendar-prev:not(:disabled)')?.focus();
 };
 const header=create('div',null,'calendar-heading');
 const prev=create('button','‹','button calendar-prev'),next=create('button','›','button calendar-next');
 [prev,next].forEach(button=>{button.type='button';});
 prev.setAttribute('aria-label','Mês anterior');next.setAttribute('aria-label','Próximo mês');
 prev.disabled=calendarMonth<=monthStart(parseDay(initialDate));
 prev.onclick=()=>changeMonth(-1);next.onclick=()=>changeMonth(1);
 const title=create('strong',monthLocale.format(calendarMonth));
 title.setAttribute('aria-live','polite');
 header.append(prev,title,next);
 const days=create('div',null,'calendar-days');
 for(const day of ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'])days.append(create('span',day));
 for(let i=0;i<calendarMonth.getUTCDay();i++)days.append(create('span'));
 const last=new Date(Date.UTC(year,month+1,0)).getUTCDate();
 for(let day=1;day<=last;day++){
  const date=new Date(Date.UTC(year,month,day));
  const value=dayValue(date);
  const button=create('button',String(day),'button calendar-day');
  button.type='button';
  button.disabled=value<initialDate;
  button.setAttribute('aria-label',dateLocale.format(date));
  button.setAttribute('aria-pressed',String(value===datePicker.field.value));
  if(value===initialDate)button.setAttribute('aria-current','date');
  button.onclick=()=>{
   datePicker.field.value=value;
   datePicker.display(dateLocale.format(date));
   datePicker.field.dispatchEvent(new Event('change',{bubbles:true}));
   datePicker.close(true);renderCalendar();
  };
  days.append(button);
 }
 calendar.replaceChildren(header,days);
}
renderCalendar();
form.addEventListener('reset',()=>queueMicrotask(()=>{
 selectService('');
 datePicker.display('');
 calendarMonth=monthStart(parseDay(initialDate));
 renderCalendar();
}));

let loadingSlots=0;
const availableSlots=date=>api('/api/slots?date='+encodeURIComponent(date),{cache:'no-store'});
async function slots(){
 const call=++loadingSlots,time=form.elements.time,date=form.elements.date.value;
 const options=$('slot-options'),status=$('slot-status');
 options.replaceChildren();
 time.replaceChildren(new Option('Selecione um horário',''));
 status.textContent=date?'Consultando a agenda…':'Escolha uma data para consultar a agenda.';
 if(!date)return;
 try{
  const list=await availableSlots(date);
  if(call!==loadingSlots)return;
  for(const hour of list){
   time.add(new Option(hour,hour));
   const slot=create('button',hour,'button');slot.type='button';slot.setAttribute('aria-pressed','false');
   slot.onclick=()=>{
    time.value=hour;time.setCustomValidity('');
    for(const other of options.children)other.setAttribute('aria-pressed',String(other===slot));
    status.textContent='Horário escolhido: '+hour;
   };
   options.append(slot);
  }
  status.textContent=list.length?'Selecione o horário do atendimento.':'Sem horários disponíveis. Escolha outra data.';
 }catch{if(call===loadingSlots)status.textContent='Não foi possível consultar a agenda. Selecione a data novamente.';}
}
if(form.elements.time){
 form.elements.time.hidden=true;
 form.elements.date.addEventListener('change',()=>{ $('request-status').textContent='';void slots(); });
}
function forwardToWhatsApp(event){
 event.preventDefault();
 const request=Object.fromEntries(new FormData(form));
 const service=selectedServiceNames();
 const message=[
  'Olá, FullCar! Gostaria de solicitar atendimento.',
  'Nome: '+request.name,
  'Telefone: '+request.phone,
  'Veículo: '+request.make+' '+request.model+' ('+request.year+')',
  'Serviços: '+service,
  'Data de preferência: '+formatDate(request.date),
  request.notes.trim()?'Observações: '+request.notes.trim():''
 ].filter(Boolean).join('\n');
 $('request-status').textContent='Revise e envie sua solicitação no WhatsApp. A oficina confirmará o horário.';
 window.location.assign('https://wa.me/5562984391697?text='+encodeURIComponent(message));
}
async function recordRequest(event){
 event.preventDefault();
 submitting=true;
 submitRequest.disabled=previousStep.disabled=true;
 const status=$('request-status');
 status.textContent='Verificando o horário…';
 const formData=new FormData(form);
 const request={...Object.fromEntries(formData),service:formData.getAll('service')};
 try{
  if(form.elements.time && !(await availableSlots(request.date)).includes(request.time)){
   await replaceUnavailableSlot();
   return;
  }
  status.textContent='Enviando solicitação…';
  const data=await api('/api/requests',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(request)});
  form.reset();void slots();
  status.textContent='Pedido recebido. A oficina entrará em contato para confirmar. Protocolo '+data.id.slice(0,8).toUpperCase()+'.';
 }catch(error){
  if(form.elements.time && /indisponível|não está mais disponível/.test(error.message))await replaceUnavailableSlot();
  else status.textContent=error instanceof TypeError?'Não foi possível acessar a agenda. Confira sua conexão e tente novamente.':error.message;
 }finally{
  submitting=false;
  submitRequest.disabled=previousStep.disabled=false;
 }
};
async function replaceUnavailableSlot(){
 showStep(steps.length-1);
 $('request-status').textContent='Esse horário acabou de ficar indisponível. Escolha outro para continuar.';
 await slots();
}

form.onsubmit=document.body.dataset.delivery==='whatsapp'?forwardToWhatsApp:recordRequest;
const itemFiles=['mecanica','alinhamento','balanceamento','freio','suspensao','injecao','pneus','carros'];
const itemsObserver=new IntersectionObserver(entries=>{
 for(const entry of entries){
  entry.target.classList.toggle('item3d-visible',entry.isIntersecting);
 }
},{threshold:.15});
for(const item of document.querySelectorAll('.item3d')){
 const inner=item.querySelector('.item3d-in');
 itemsObserver.observe(item);
 item.addEventListener('pointermove',event=>{
  if(event.pointerType!=='mouse'||reduced.matches)return;
  const box=item.getBoundingClientRect();
  const x=(event.clientX-box.left)/box.width-.5;
  const y=(event.clientY-box.top)/box.height-.5;
  inner.style.setProperty('--item-tilt-x',-y*18+'deg');
  inner.style.setProperty('--item-tilt-y',x*22+'deg');
 });
 item.addEventListener('pointerleave',()=>{
  inner.style.removeProperty('--item-tilt-x');
  inner.style.removeProperty('--item-tilt-y');
 });
}


function setupServices(services){
 const list=$('service-list');
 for(const service of services){
  const button=create('button',service.name);
  button.type='button';button.setAttribute('aria-pressed','false');
  button.onclick=()=>{
   list.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false');
   button.setAttribute('aria-pressed','true');
   $('service-name').textContent=service.name;$('service-description').textContent=service.description;
   $('part-label').textContent=methods[service.part];
   const selectedPart=service.part;
   $('service-item').closest('article').classList.toggle('reverse',selectedPart%2===1);
   const photo=$('part-photo');
   const source='./itens/'+itemFiles[selectedPart]+'.jpg';
   if(photo.getAttribute('src')!==source)photo.src=source;
   photo.alt='Ilustração de '+service.name.toLowerCase();
   if(!reduced.matches)photo.animate([{opacity:.5,transform:'scale(.975)'},{opacity:1,transform:'none'}],{duration:350});
   $('quote').onclick=()=>{
    if(submitting)return;
    if(service.id==='veiculos' && !Array.from(form.elements.service.options).some(option=>option.value===service.id)){
     const supplied=new Option(service.name,service.id);supplied.hidden=true;form.elements.service.add(supplied);
    }
    selectService(service.id);
    if(reviewing)showStep(steps.length-1);
   };
  };
  list.append(button);
  {
   form.elements.service.add(new Option(service.name,service.id));
   const option=create('button',service.name,'button');
   option.type='button';
   option.value=service.id;
   option.hidden=service.id==='veiculos';
   option.setAttribute('aria-pressed','false');
   option.onclick=()=>selectService(service.id,true);
   servicePicker.panel.append(option);
  }
 }
 const done=create('button','Concluir seleção','button primary');
 done.type='button';done.onclick=()=>servicePicker.close(true);servicePicker.panel.append(done);
 list.firstElementChild?.click();
}
function setupMedia(entries){
 for(const item of entries){
  const card=create('article',null,'reel');
  const title=create('strong',item.title);
  card.append(title);
  if(item.type==='instagram'){
   const frame=create('iframe');
   const base=new URL(item.url);
   frame.title=item.title;
   frame.src='https://www.instagram.com'+base.pathname.replace(/\/$/,'')+'/embed/';
   frame.loading='lazy';
   frame.allow='autoplay; encrypted-media; picture-in-picture';
   frame.allowFullscreen=true;
   card.append(frame,link('Abrir no Instagram',item.url));
  }else if(item.type==='image'){
   const image=create('img');image.alt=item.title;image.src=item.url;image.loading='lazy';card.append(image);
  }else{
   const video=create('video');video.controls=true;video.preload='none';video.src=item.url;card.append(video);
  }
  const media=card.querySelector('iframe,video,img');
  if(media && typeof $('media-dialog').showModal==='function'){
   const expand=create('button','Ampliar','button quiet');expand.type='button';
   expand.setAttribute('aria-label','Ampliar '+item.title.toLowerCase());
   expand.onclick=()=>enlargeMedia(media,item.title,expand);
   card.append(expand);
  }
  $('reels').append(card);
 }
}
function setupReviews(business,reviews){
 external($('google-reviews'),business.google);
 external($('review-link'),business.reviewUrl);
 for(const [id,value,label] of [['metric-rating',business.rating,'nota no Google'],['metric-reviews',business.reviewCount,'avaliações no Google']]){
  if(value!=null){const metric=$(id);metric.replaceChildren(create('strong',value.toLocaleString('pt-BR')),create('span',label));metric.hidden=false;}
 }
 const panel=$('review-panel');
 if(!reviews.length&&business.rating==null&&business.reviewCount==null)return;
 panel.replaceChildren();
 const score=create('div',null,'review-score');
 if(business.rating!=null)score.append(create('strong',business.rating.toLocaleString('pt-BR')),create('span','de 5','score-scale'));
 if(business.reviewCount!=null)score.append(create('p',business.reviewCount.toLocaleString('pt-BR')+' avaliações no Google','review-count'));
 if(score.childElementCount)panel.append(score);
 if(!reviews.length)return;
 const body=create('div');body.setAttribute('aria-live','polite');
 panel.append(body);
 let index=0;
 function render(){
  const {stars,text,name,date}=reviews[index];
  const rating=create('p','★'.repeat(stars)+'☆'.repeat(5-stars),'stars');
  rating.setAttribute('aria-label',stars+' de 5 estrelas');
  const dateLabel=date?' · '+date.split('-').reverse().join('/'):'';
  body.replaceChildren(rating,create('blockquote',text),create('small',name+dateLabel));
  if(!reduced.matches)body.animate([{opacity:.15,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],{duration:275});
 }
 if(reviews.length>1){
  const actions=create('div',null,'actions');
  for(const [label,delta] of [['Anterior',-1],['Próxima',1]]){
   const button=create('button',label,'button');button.onclick=()=>{index=(index+delta+reviews.length)%reviews.length;render();};actions.append(button);
  }
  panel.append(actions);
 }
 render();
}
function setupBusiness(b){
 const target=$('business');
 const actions=$('contact-actions');
 const directions=$('directions');
 if(b.google && b.rating!=null && b.reviewCount!=null){
  const rating=$('hero-rating'),stars=create('span','★★★★★','trust-stars');
  stars.setAttribute('aria-hidden','true');
  stars.style.setProperty('--rating-fill',Math.max(0,Math.min(100,b.rating*20))+'%');
  rating.append(stars,create('span',b.rating.toLocaleString('pt-BR')+' · '+b.reviewCount.toLocaleString('pt-BR')+' avaliações no Google'));
  external(rating,b.google);
 }
 if(b.address)target.append(create('p',b.address));
 if(b.hours)target.append(create('p',b.hours,'business-hours'));
 if(b.phone)actions.insertBefore(link('Ligar para a oficina','tel:+'+b.phone),directions);
 if(b.whatsapp){
  external($('whatsapp'),'https://wa.me/'+b.whatsapp);
  actions.insertBefore(link('Entrar em contato','https://wa.me/'+b.whatsapp),directions);
 }
 external($('footer-instagram'),b.instagram);
 if(b.address||b.placeId){
  const query=encodeURIComponent((b.address?'FullCar Auto Service, '+b.address:'FullCar Auto Service'));
  const id=b.placeId?'&destination_place_id='+encodeURIComponent(b.placeId):'';
  if(/Setor Negrão de Lima.*Goiânia/i.test(b.address||'')){
   const place=b.placeId?'&query_place_id='+encodeURIComponent(b.placeId):'';
   external($('hero-location'),'https://www.google.com/maps/search/?api=1&query='+query+place);
  }
  const button=$('directions');
  button.textContent='Abrir no Google Maps';
  external(button,'https://www.google.com/maps/dir/?api=1&destination='+query+id);
  const frame=create('iframe');
  frame.title='Localização da FullCar';
  frame.loading='lazy';
  frame.src='https://maps.google.com/maps?q='+(b.placeId?'place_id:'+encodeURIComponent(b.placeId):query)+'&output=embed';
  $('map').replaceChildren(frame);
 }else external($('directions'),b.google);
 if(b.address){
  const waze=new URL('https://www.waze.com/ul');
  waze.searchParams.set('q',b.address);
  waze.searchParams.set('navigate','yes');
  waze.searchParams.set('utm_source','fullcar-auto-service');
  actions.append(link('Abrir no Waze',waze.href));
 }
 if(b.instagram)actions.append(link('Instagram',b.instagram));
}
api(document.body.dataset.delivery==='whatsapp'||document.body.dataset.agendaGoogle?'./content.json':'/api/content').then(({services,media,business,reviews})=>{
 setupServices(services);setupMedia(media);setupReviews(business,reviews);setupBusiness(business);
 revealLoadedContent();
}).catch(()=>{$('request-status').textContent='Não foi possível carregar os serviços. Atualize a página para tentar novamente.';});
