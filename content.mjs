export const defaults = {
 services: [
 ['mecanica','Mecânica em geral','Diagnóstico e manutenção preventiva e corretiva do veículo.',0],
 ['alinhamento','Alinhamento','Ajuste da geometria das rodas para melhorar a estabilidade e a dirigibilidade.',1],
 ['balanceamento','Balanceamento','Correção de desequilíbrios que causam vibrações e desgaste irregular.',2],
 ['freios','Freios','Inspeção e manutenção do sistema de frenagem.',3],
 ['suspensao','Suspensão','Diagnóstico e manutenção dos componentes de estabilidade e conforto.',4],
 ['injecao','Injeção eletrônica','Diagnóstico eletrônico e manutenção do gerenciamento do motor.',5],
 ['pneus','Pneus','Manutenção, substituição e conservação dos pneus.',6],
 ['veiculos','Veículos nacionais e importados','Atendimento especializado para diferentes marcas e modelos.',7]
 ].map(([id,name,description,part])=>({id,name,description,part})),
 media: ['DbaphSukc8X','DbbFUJjj5jF','DbdWUyNiIWz'].map((id,i)=>({type:'instagram',url:'https://www.instagram.com/reel/'+id+'/',title:'Vídeo da oficina '+(i+1)})),
 business:{
  address:'Av. Vereador José Monteiro, 2094, Qd. 15, Lt. 07, Setor Negrão de Lima, Goiânia – GO, 74650-300',
  hours:'Segunda a sexta, das 08:00 às 18:00\nSábado e domingo, fechado',
  phone:'5562984391697',
  whatsapp:'5562984391697',
  instagram:'https://www.instagram.com/fullcar_auto_service/',
  google:'https://share.google/DHgtim5S2BktjUpjo',
  reviewUrl:'https://www.google.com/search?q=FullCar+Auto+Service&kgmid=/g/11rrqjb_73#lrd=0x935ef349eb44df59:0x30d4a638a1f02696,3',
  rating:4.9,
  reviewCount:33
 },
 reviews:[
  {name:'Hiago Mendes',text:'Atendimento top, serviço show',stars:5,date:''},
  {name:'Priscila Quintian',text:'Sempre faço manutenção no meu carro na Fullcar.',stars:5,date:''},
  {name:'Thais Morais',text:'Atendimento rápido, ótimos profissionais',stars:5,date:''}
 ],
 hours:{}
};
