import {cp, mkdir, readFile, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {defaults} from '../content.mjs';

const root=fileURLToPath(new URL('..',import.meta.url));
const target=path.join(root,'dist','fullcar-auto-service');
const base='https://pedroseven-dev.github.io/fullcar-auto-service/';
await mkdir(target,{recursive:true});
const publicFiles=['style.css','site.js','experience.js','fullcar.jpg','icon.svg','itens','studio','creditos.html'];
for(const file of publicFiles)await cp(path.join(root,'public',file),path.join(target,file),{recursive:true});
const read=name=>readFile(path.join(root,'public',name),'utf8');
let html=await read('index.html');
const business=defaults.business;
const structuredData={'@context':'https://schema.org','@type':'AutoRepair',name:'FullCar Auto Service',url:base,image:base+'fullcar.jpg',address:business.address,telephone:'+'+business.phone,hasMap:business.google};
html=html.replace('<body>','<body data-delivery="whatsapp">')
 .replace('href="/icon.svg"','href="./icon.svg"')
 .replace('content="/studio/compartilhar.jpg"','content="'+base+'studio/compartilhar.jpg"')
 .replaceAll('href="/privacidade"','href="./privacidade.html"')
 .replace(/<label class="full">Horário disponível<select name="time">.*?<\/select><\/label>/,'')
 .replace('Enviar solicitação','Continuar no WhatsApp')
 .replace('Seus dados serão usados para responder e organizar o atendimento.','Revise e envie os dados no WhatsApp oficial da oficina.')
 .replace('</head>','<link rel="canonical" href="'+base+'"><script type="application/ld+json">'+JSON.stringify(structuredData).replace(/</g,'\\u003c')+'</script></head>');
const privacy=(await read('privacy.html')).replace('href="/style.css"','href="./style.css?v=studio2"').replace('href="/"','href="./"').replace('href="/#localizacao"','href="./#localizacao"').replace('O formulário registra','O formulário prepara uma mensagem com');
const {hours,...content}=defaults;
await Promise.all([
 writeFile(path.join(target,'index.html'),html),
 writeFile(path.join(target,'privacidade.html'),privacy),
 writeFile(path.join(target,'content.json'),JSON.stringify(content,null,2)+'\n'),
 writeFile(path.join(target,'.nojekyll'),'')
]);
console.log('Site público gerado em '+target);
