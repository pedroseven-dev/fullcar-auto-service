const TAU=Math.PI*2;
const rgb=hex=>[16,8,0].map(shift=>((hex>>shift)&255)/255);
const paint=rgb(0x9d1825), steel=rgb(0x9ba4ad), dark=rgb(0x181a20), rubber=rgb(0x242529), glass=rgb(0x222e39), red=rgb(0xff0714), white=rgb(0xeef7ff);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const length=Math.hypot(...a)||1;return a.map(x=>x/length);};
const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
function model(){
 const data=[];
 function triangle(a,b,c,color,metal=0,normals,glow=0){
  const normal=unit(cross(sub(b,a),sub(c,a)));
  [a,b,c].forEach((p,i)=>data.push(...p,...(normals?.[i]||normal),...color,metal,glow));
 }
 function quad(a,b,c,d,col,metal=0,glow=0){
  triangle(a,b,c,col,metal,undefined,glow);triangle(a,c,d,col,metal,undefined,glow);
 }
 function shell(sections,profile,color,metal){
  const rings=sections.map(([x,base,top,width])=>profile.map(([w,y])=>[x,base+(top-base)*y,w*width]));
  for(let j=1;j<rings.length;j++){
   const first=rings[j-1],next=rings[j];
   first.forEach((a,i)=>{const k=(i+1)%first.length;quad(a,first[k],next[k],next[i],color,metal);});
  }
  const center=ring=>ring.reduce((out,p)=>out.map((x,i)=>x+p[i]/ring.length),[0,0,0]);
  for(const ring of [rings[0],rings.at(-1)])ring.forEach((p,i)=>triangle(center(ring),p,ring[(i+1)%ring.length],color,metal));
 }
 function box(x,y,z,w,h,d,color,metal=0,glow=0){
  const a=[x-w/2,y-h/2,z-d/2],b=[x+w/2,y-h/2,z-d/2],c=[x+w/2,y+h/2,z-d/2],e=[x-w/2,y+h/2,z-d/2];
  const back=p=>[p[0],p[1],p[2]+d],f=back(a),g=back(b),i=back(c),j=back(e);
  [[a,e,c,b],[f,g,i,j],[a,f,j,e],[b,c,i,g],[e,j,i,c],[a,b,g,f]].forEach(face=>quad(...face,color,metal,glow));
 }
 function revolve(x,y,z,profile,color,metal=0,count=48){
  const point=([ax,r],a)=>[x+r*Math.cos(a),y+r*Math.sin(a),z+ax];
  for(let s=1;s<profile.length;s++){
   const a=profile[s-1],b=profile[s];
   const radial=a[0]-b[0],axial=b[1]-a[1];
   const normal=t=>unit([radial*Math.cos(t),radial*Math.sin(t),axial]);
   for(let i=0;i<count;i++){
    const t=i/count*TAU,u=(i+1)/count*TAU;
    triangle(point(a,t),point(a,u),point(b,u),color,metal,[normal(t),normal(u),normal(u)]);
    triangle(point(a,t),point(b,u),point(b,t),color,metal,[normal(t),normal(u),normal(t)]);
   }
  }
 }
 return {data,triangle,quad,shell,box,revolve};
}
function wheel(m,x,y,z,side=1,tire=true,rim=true){
 const face=z+side*.19;
 if(tire)m.revolve(x,y,z,[[-.19,.29],[-.21,.37],[-.17,.435],[-.11,.46],[.11,.46],[.17,.435],[.21,.37],[.19,.29]],rubber,.15);
 m.revolve(x,y,z,[[-.10,0],[-.10,.25],[.07,.25],[.07,0]],steel,.86);
 m.box(x+.21,y+.025,z,.13,.24,.19,red,.4);
 if(rim){
  m.revolve(x,y,face,[[-.08,.31],[-.01,.31],[.02,.35],[-.02,.37],[-.08,.36]],steel,1);
  m.revolve(x,y,face,[[0,0],[0,.105],[.04,.105],[.04,0]],steel,.85);
  for(let i=0;i<10;i++){
   const a=i/10*TAU;
   const p=(r,t)=>[x+r*Math.cos(a+t),y+r*Math.sin(a+t),face];
   m.quad(p(.06,-.33),p(.33,-.09),p(.33,.05),p(.065,.38),steel,1);
  }
 }
}
function car(){
 const m=model();
 const lower=[[-.86,0],[-1,.22],[-1,.67],[-.88,.9],[-.7,1],[.7,1],[.88,.9],[1,.67],[1,.22],[.86,0]];
 m.shell([[-2.42,.56,.79,.83],[-2.21,.44,1.02,1.01],[-1.59,.53,1.14,1.11],[-1.05,.41,1.13,1.04],[-.46,.36,1.04,1.00],[.55,.36,1.01,1.02],[1.36,.48,1.03,1.11],[1.92,.45,.89,1.05],[2.28,.41,.72,.86]],lower,paint,.8);
 const canopy=[[-1,0],[-.86,.18],[-.72,.73],[-.53,1],[.53,1],[.72,.73],[.86,.18],[1,0]];
 m.shell([[-1.33,1.05,1.09,.82],[-.85,1.05,1.33,.84],[-.37,1.05,1.59,.81],[.24,1.03,1.6,.78],[.48,1.02,1.54,.75],[1.11,1.0,1.04,.80]],canopy,glass,.93);
 m.quad([-.38,1.599,-.43],[.24,1.61,-.42],[.24,1.61,.42],[-.38,1.599,.43],paint,.85);
 for(const side of [-1,1]){
  const z=side;
  for(const x of [-1.54,1.44])wheel(m,x,.48,z,side);
  m.quad([.18,.48,1.055*z],[.20,.65,1.048*z],[.76,.75,1.078*z],[.65,.47,1.08*z],dark,.75);
  m.box(-.48,1.10,1.00*z,.29,.11,.18,paint,.86);
  m.box(-.40,1.06,.92*z,.11,.055,.26,dark,.5);
  m.quad([-2.4,.75,.65*z],[-2.30,.81,.86*z],[-2.08,.94,.98*z],[-2.15,.856,.94*z],white,.4,1.2);
  m.quad([2.17,.75,.57*z],[2.20,.737,.85*z],[2.21,.68,.83*z],[2.21,.68,.57*z],red,.5,1.4);
 }
 m.box(-2.32,.58,0,.18,.16,1.43,dark,.4);
 m.box(-2.37,.47,0,.21,.045,1.73,dark,.5);
 m.box(2.18,.60,0,.22,.18,1.11,dark,.5);
 return m;
}
function component(part){
 if(part===7)return car();
 const m=model();
 if([1,2,3,6].includes(part)){
  wheel(m,0,0,0,1,part!==3,part!==3&&part!==6);
  for(let i=0;i<18 && part===3;i++){
   const a=i*TAU/18, x=.18*Math.cos(a),y=.18*Math.sin(a);
   m.revolve(x,y,.072,[[0,0],[0,.016]],dark,.1,10);
  }
 }else if(part===4){
  m.revolve(0,0,0,[[-.55,0],[-.55,.12],[.04,.12],[.04,.085],[.5,.085],[.5,0]],steel,.9);
  for(let i=0;i<180;i++){
   const p=(j,k)=>{const t=j/180,angle=t*TAU*7,ring=k/8*TAU,r=.215+.033*Math.cos(ring);return [r*Math.cos(angle),r*Math.sin(angle),t-.5+.033*Math.sin(ring)];};
   for(let k=0;k<8;k++)m.quad(p(i,k),p(i+1,k),p(i+1,k+1),p(i,k+1),red,.72);
  }
 }else{
  m.box(0,-.04,0,.85,.39,.62,steel,.75);
  m.box(0,.21,0,.81,.18,.51,dark,.7);
  for(const x of [-.30,-.10,.10,.30]){
   m.box(x,.33,0,.15,.085,.43,paint,.85);
   m.revolve(x,-.07,.31,[[0,.048],[.17,.048],[.17,0]],steel,.9);
   m.box(x,-.24,0,.09,.085,.68,steel,.78);
  }
  m.revolve(.37,-.13,.35,[[0,0],[0,.1],[.09,.1],[.09,0]],dark,.7);
 }
 return m;
}
const vertex=`
 attribute vec3 p,n,c;
 attribute float metal,glow;
 uniform mat4 projection,view;
 varying vec3 P,N,C;
 varying vec2 surface;
 void main(){P=p;N=n;C=c;surface=vec2(metal,glow);gl_Position=projection*view*vec4(p,1.);}
`;
const fragment=`
 precision mediump float;
 uniform vec3 eye;
 varying vec3 P,N,C;
 varying vec2 surface;
 void main(){
  vec3 n=normalize(N),v=normalize(eye-P),r=reflect(-v,n);
  if(dot(n,v)<0.){n=-n;r=reflect(-v,n);}
  float top=max(dot(n,normalize(vec3(-.4,.9,.2))),0.);
  float rim=max(dot(n,normalize(vec3(.25,.45,-1.))),0.);
  float edge=pow(1.-max(dot(n,v),0.),2.7);
  float strip=pow(max(dot(r,normalize(vec3(-.5,.74,.45))),0.),19.);
  float redstrip=pow(max(dot(r,normalize(vec3(.44,.5,-.9))),0.),9.);
  vec3 light=C*(.30+.81*top+.5*rim)+surface.x*(strip*.9*vec3(.93,.96,1.)+redstrip*.77*vec3(1.,.065,.09)+edge*.13);
  light+=C*surface.y*2.+.09*rim*vec3(1.,.025,.06);
  gl_FragColor=vec4(light,1.);
 }
`;
function projection(aspect){
 const s=1/Math.tan(.60/2),near=.1,far=60;
 return [s/aspect,0,0,0,0,s,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0];
}
function look(eye,center){
 const z=unit(sub(eye,center)),x=unit(cross([0,1,0],z)),y=cross(z,x);
 return [x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1];
}
export function mount(canvas,hero=false){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:hero?'default':'low-power'});
 if(!gl)return null;
 const program=gl.createProgram();
 for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const shader=gl.createShader(kind);gl.shaderSource(shader,source);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))return null;
  gl.attachShader(program,shader);gl.deleteShader(shader);
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
 gl.useProgram(program);
 const uniforms=Object.fromEntries(['projection','view','eye'].map(name=>[name,gl.getUniformLocation(program,name)]));
 const buffer=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 let count=0,part=0,visible=false,frame=0,rotation=0,target=0,drag=null;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function setPart(value){
  part=value;
  const mesh=hero?car():component(part);
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh.data),gl.STATIC_DRAW);
  count=mesh.data.length/11;
  schedule();
 }
 function draw(){
  frame=0;
  const dpr=Math.min(devicePixelRatio||1,1.5);
  const width=Math.max(1,Math.round(canvas.clientWidth*dpr)),height=Math.max(1,Math.round(canvas.clientHeight*dpr));
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
  gl.viewport(0,0,width,height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  rotation+=(target-rotation)*(reduced.matches?1:.13);
  const scroll=hero&&!reduced.matches?Math.min(1,scrollY/Math.max(1,innerHeight*.65)):0;
  const angle=(hero?-.77:.94)+rotation+scroll*1.6;
  const aspect=width/height;
  const distance=hero?Math.max(6.9,7.9/Math.max(.85,aspect)):part===7?Math.max(7,7/aspect):Math.max(2.7,2.5/aspect);
  const eye=[Math.sin(angle)*distance,hero?2.1+scroll:part===7?2.7:1.0,Math.cos(angle)*distance];
  const center=hero?[0,aspect<1.1?.72:.90,0]:[0,part===7?.8:0,0];
  gl.uniformMatrix4fv(uniforms.projection,false,projection(aspect));gl.uniformMatrix4fv(uniforms.view,false,look(eye,center));gl.uniform3fv(uniforms.eye,eye);
  gl.drawArrays(gl.TRIANGLES,0,count);
  if(Math.abs(target-rotation)>.001)schedule();
 }
 function schedule(){if(visible&&!frame)frame=requestAnimationFrame(draw);}
 for(const [name,size,offset] of [['p',3,0],['n',3,3],['c',3,6],['metal',1,9],['glow',1,10]]){
  const attribute=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(attribute);gl.vertexAttribPointer(attribute,size,gl.FLOAT,false,44,offset*4);
 }
 gl.enable(gl.DEPTH_TEST);
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule();}).observe(canvas);
 new ResizeObserver(schedule).observe(canvas);
 if(hero)addEventListener('scroll',schedule,{passive:true});
 canvas.addEventListener('pointerdown',event=>{drag={x:event.clientX,start:target};canvas.setPointerCapture(event.pointerId);});
 canvas.addEventListener('pointermove',event=>{
  if(drag)target=drag.start+(event.clientX-drag.x)*.012;
  else if(hero&&event.pointerType==='mouse'&&!reduced.matches)target=(event.offsetX/canvas.clientWidth-.5)*.28;
  else return;
  schedule();
 });
 for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>{drag=null;});
 canvas.tabIndex=0;
 canvas.addEventListener('keydown',event=>{if(['ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();target+=event.key==='ArrowRight'?.22:-.22;schedule();}});
 setPart(0);
 return {setPart};
}
