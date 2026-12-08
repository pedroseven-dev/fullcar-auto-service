const {GOOGLE_CALENDAR_ID,GOOGLE_CLIENT_ID,GOOGLE_CLIENT_SECRET,GOOGLE_REFRESH_TOKEN}=process.env;
export const calendarEnabled=Boolean(GOOGLE_CALENDAR_ID&&GOOGLE_CLIENT_ID&&GOOGLE_CLIENT_SECRET&&GOOGLE_REFRESH_TOKEN);
let credentials;
async function token(){
 if(credentials?.expires>Date.now())return credentials.token;
 const response=await fetch('https://oauth2.googleapis.com/token',{
  method:'POST',body:new URLSearchParams({client_id:GOOGLE_CLIENT_ID,client_secret:GOOGLE_CLIENT_SECRET,refresh_token:GOOGLE_REFRESH_TOKEN,grant_type:'refresh_token'}),signal:AbortSignal.timeout(10000)
 });
 if(!response.ok)throw Error('Google Agenda recusou a autenticação.');
 const data=await response.json();
 credentials={token:data.access_token,expires:Date.now()+Math.max(0,data.expires_in-60)*1000};
 return credentials.token;
}
export async function calendarSync(row){
 const base='https://www.googleapis.com/calendar/v3/calendars/'+encodeURIComponent(GOOGLE_CALENDAR_ID)+'/events';
 const id='fc'+row.id;
 const headers={Authorization:'Bearer '+await token(),'Content-Type':'application/json'};
 const send=(path,method,data)=>fetch(path,{method,headers,body:data?JSON.stringify(data):undefined,signal:AbortSignal.timeout(10000)});
 if(row.status==='cancelled'){
  const response=await send(base+'/'+id,'DELETE');
  if(!response.ok&&![404,410].includes(response.status))throw Error('Falha ao remover evento do Google Agenda.');
  return;
 }
 const start=new Date(row.date+'T'+row.time+':00-03:00');
 const event={id,summary:'Atendimento FullCar',description:'Pedido '+row.id,start:{dateTime:start.toISOString(),timeZone:'America/Sao_Paulo'},end:{dateTime:new Date(+start+30*60000).toISOString(),timeZone:'America/Sao_Paulo'}};
 let response=await send(base+'/'+id,'PATCH',event);
 if(response.status===404)response=await send(base,'POST',event);
 if(!response.ok)throw Error('Falha ao sincronizar evento no Google Agenda.');
}
