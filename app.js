'use strict';
const $=id=>document.getElementById(id), clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), mix=(a,b,t)=>a+(b-a)*t;
const defaults={w:91,h:80,rim:92,base:76,belly:48,round:75,handle:37,hh:53,thick:13,attach:50,wall:4,finish:30,shrink:12,color:'cream'};
const schema=[
 ['w','몸체 최대 지름',75,115,1,'mm'],['h','전체 높이',60,115,1,'mm'],['rim','입구 / 몸체 비율',65,100,1,'%'],['base','바닥 / 몸체 비율',45,100,1,'%'],['belly','최대 볼륨 위치 (위에서)',25,75,1,'%'],['round','몸체 곡선의 둥글기',10,100,1,'%'],
 ['handle','손잡이 돌출 폭',22,48,1,'mm'],['hh','손잡이 높이',30,70,1,'mm'],['thick','손잡이 두께',7,22,1,'mm'],['attach','손잡이 중심 위치 (위에서)',35,65,1,'%'],['wall','벽 두께',3,7,.5,'mm'],['finish','유광 정도',0,100,1,'%'],['shrink','선형 소성 수축률',0,20,.5,'%']
];
const palette={cream:['크림 베이지','#d9c4a7'],white:['아이보리','#e9e6dc'],brown:['브라운','#8d644e'],olive:['올리브','#929b76'],gray:['웜그레이','#b5b4ae'],burgundy:['버건디','#854f51']};
const presets=[['Pebble 기본',{}],['넓고 둥글게',{w:105,h:73,rim:96,base:78,round:92}],['부드러운 균형',{w:100,h:85,rim:95,base:82,round:85}],['낮고 개방적',{w:110,h:67,rim:100,base:72,round:86}]];
function readLocal(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch(e){return fallback}}
function writeLocal(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch(e){return false}}
function sanitize(value){const p={...defaults};for(const [k,label,min,max] of schema){if(Number.isFinite(Number(value?.[k])))p[k]=clamp(Number(value[k]),min,max)}if(palette[value?.color])p.color=value.color;return p}
let p=sanitize(readLocal('mug-form-settings-v1',defaults)), saved=readLocal('mug-form-designs-v1',[]);if(!Array.isArray(saved))saved=[];
let view='perspective',zoom=1,azimuth=.40,elevation=.30,rotating=false,dirty=true,geom=null,toastTimer;
const controlEls={};
function bindControl(item,root){const [key,label,min,max,step,unit]=item;const wrap=document.createElement('div');wrap.className='control';wrap.innerHTML='<label for="r-'+key+'">'+label+'</label><div class="num-wrap"><input aria-label="'+label+' 직접 입력" type="number" id="n-'+key+'" min="'+min+'" max="'+max+'" step="'+step+'"><span>'+unit+'</span></div><input id="r-'+key+'" aria-label="'+label+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'">';root.append(wrap);const range=wrap.querySelector('input[type=range]'),num=wrap.querySelector('input[type=number]');controlEls[key]={range,num,min,max};range.addEventListener('input',()=>setParam(key,+range.value));num.addEventListener('change',()=>{if(num.value.trim()!=='')setParam(key,clamp(+num.value,min,max));else syncControls()});num.addEventListener('keydown',e=>{if(e.key==='Enter')num.blur()})}
schema.slice(0,6).forEach(x=>bindControl(x,$('bodyControls')));schema.slice(6,11).forEach(x=>bindControl(x,$('handleControls')));bindControl(schema[11],$('materialControls'));bindControl(schema[12],$('shrinkControl'));
function syncControls(){for(const [k,o] of Object.entries(controlEls)){o.range.value=p[k];o.num.value=p[k];o.range.style.setProperty('--fill',((p[k]-o.min)/(o.max-o.min)*100)+'%')}document.querySelectorAll('.swatch').forEach(el=>{const on=el.dataset.color===p.color;el.classList.toggle('active',on);el.setAttribute('aria-pressed',on)});document.querySelectorAll('.preset').forEach((el,i)=>{const candidate={...defaults,...presets[i][1]};el.classList.toggle('active',schema.slice(0,11).every(([k])=>candidate[k]===p[k]))})}
Object.entries(palette).forEach(([key,[label,color]])=>{const b=document.createElement('button');b.type='button';b.className='swatch';b.dataset.color=key;b.title=label;b.setAttribute('aria-label',label);b.style.setProperty('--swatch',color);b.onclick=()=>{p.color=key;update()};$('palette').append(b)});
function tell(msg){clearTimeout(toastTimer);$('toast').textContent=msg;$('toast').classList.add('show');toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2200)}
function setParam(k,v){if(!Number.isFinite(v))return;p[k]=v;update()}
function update(){p=sanitize(p);syncControls();geom=makeGeometry(p,!shadersOK);uploadMesh();updateMetrics();dirty=true;const ok=writeLocal('mug-form-settings-v1',p);$('saveStatus').textContent=ok?'브라우저에 자동 저장':'자동 저장 사용 불가'}
/* Axisymmetric ceramic form. Coordinates use mm. The widest ring is adjustable. */
function profileAt(s,y){const r=s.w/2,b=r*s.base/100,t=r*s.rim/100,peak=s.h*(1-s.belly/100),power=mix(1.05,2.65,s.round/100);y=clamp(y,0,s.h);
 if(y<=peak){const a=y/peak;return b+(r-b)*(1-Math.pow(1-a,power))}
 const a=(y-peak)/(s.h-peak);return r-(r-t)*Math.pow(a,power);
}
function handleAt(s,t){const rad=s.thick/2,H=Math.min(s.hh,s.h-2*(rad+2)),center=clamp(s.h*(1-s.attach/100),rad+2+H/2,s.h-rad-2-H/2);const y=center+H/2*Math.cos(Math.PI*t);const ya=center+H/2,yb=center-H/2;const xa=profileAt(s,ya)-rad*.55,xb=profileAt(s,yb)-rad*.55;const amp=s.w/2+s.handle-rad-(xa+xb)/2;
return [mix(xa,xb,t)+Math.sin(Math.PI*t)*amp,y,0]}
function vectorNorm(a){const len=Math.hypot(...a)||1;return a.map(v=>v/len)}
function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
function sub(a,b){return a.map((v,i)=>v-b[i])}
function makeGeometry(s,low=false){
 const rings=[];const bottom=s.wall+1,eps=.001,N=low?40:56,lip=Math.min(1.4,s.wall*.32);
 rings.push([eps,0],[Math.max(eps,profileAt(s,0)-lip),0]);
 for(let i=0;i<=N;i++){const y=lip+(s.h-2*lip)*i/N;rings.push([profileAt(s,y),y])}
 const rTop=profileAt(s,s.h);rings.push([rTop-lip,s.h],[rTop-s.wall+lip,s.h],[rTop-s.wall,s.h-lip]);
 for(let i=N-1;i>=0;i--){const y=bottom+(s.h-lip-bottom)*i/N;rings.push([Math.max(eps,profileAt(s,y)-s.wall),y])}
 rings.push([eps,bottom]);
 const pos=[],norm=[],inds=[],S=low?80:100,scale=1/60;
 const push=(a,n)=>{pos.push(...a.map(v=>v*scale));norm.push(...n);};
 rings.forEach(([r,y],i)=>{const a=rings[Math.max(0,i-1)],b=rings[Math.min(rings.length-1,i+1)],dr=b[0]-a[0],dy=b[1]-a[1];for(let j=0;j<=S;j++){const u=j/S*Math.PI*2,co=Math.cos(u),si=Math.sin(u);push([r*co,y,r*si],vectorNorm([dy*co,-dr,dy*si]));if(i<rings.length-1&&j<S){const k=i*(S+1)+j;inds.push(k,k+S+1,k+1,k+1,k+S+1,k+S+2)}}});
 const start=pos.length/3,H=low?42:64,K=low?24:28;
 for(let i=0;i<=H;i++){const t=i/H,c=handleAt(s,t),a=handleAt(s,Math.max(0,t-.001)),b=handleAt(s,Math.min(1,t+.001)),d=vectorNorm(sub(b,a)),n=[d[1],-d[0],0];for(let j=0;j<=K;j++){const u=j/K*Math.PI*2,no=vectorNorm([n[0]*Math.cos(u),n[1]*Math.cos(u),Math.sin(u)]);push(c.map((v,k)=>v+no[k]*s.thick/2),no);if(i<H&&j<K){const k=start+i*(K+1)+j;inds.push(k,k+1,k+K+1,k+1,k+K+2,k+K+1)}}}
 const volume=fill=>{let sum=0,Y=Math.max(bottom,fill),steps=400;for(let i=0;i<steps;i++){const y=bottom+(Y-bottom)*(i+.5)/steps;let r=Math.max(0,profileAt(s,y)-s.wall);sum+=Math.PI*r*r*(Y-bottom)/steps}return Math.round(sum/1000)};
 return {pos:new Float32Array(pos),norm:new Float32Array(norm),index:new Uint16Array(inds),capacity:volume(s.h-5),full:volume(s.h),rings};
}
function mugPath(s,x,y,sc){const r=s.w/2;let d='M '+(x-profileAt(s,s.h)*sc)+' '+(y-s.h*sc);for(let i=0;i<=60;i++){const h=s.h*(1-i/60);d+=' L '+(x-profileAt(s,h)*sc)+' '+(y-h*sc)}for(let i=0;i<=60;i++){const h=s.h*i/60;d+=' L '+(x+profileAt(s,h)*sc)+' '+(y-h*sc)}return d+' Z'}
function handlePath(s,x,y,sc){let d='';for(let i=0;i<=60;i++){const a=handleAt(s,i/60);d+=(i?' L ':'M ')+(x+a[0]*sc)+' '+(y-a[1]*sc)}return d}
function miniature(s){const scale=43/(Math.max(s.h,60)),x=34,y=50;return '<svg viewBox="0 0 100 58" aria-hidden="true"><path d="'+handlePath(s,x,y,scale)+'" stroke="#b8a084" stroke-width="'+s.thick*scale+'" stroke-linecap="round" fill="none"/><path d="'+mugPath(s,x,y,scale)+'" fill="#d9c5a8" stroke="#a68b6c" stroke-width=".7"/></svg>'}
presets.forEach(([name,extra],i)=>{const b=document.createElement('button');b.className='preset';b.innerHTML=miniature({...defaults,...extra})+'<span>'+name+'</span>';b.onclick=()=>{p={...defaults,...extra,color:p.color,shrink:p.shrink,finish:p.finish};update();tell(name+' 적용')};$('presets').append(b)});
function fmt(v){return Number(v.toFixed(1)).toString()}
function updateMetrics(){const rim=p.w*p.rim/100,base=p.w*p.base/100;$('capacity').innerHTML=geom.capacity+' <small>ml</small>';$('fullCapacity').textContent=geom.full+' ml';$('diameter').textContent=fmt(p.w)+' mm';$('rimSize').textContent=fmt(rim)+' mm';$('heightSize').textContent=fmt(p.h)+' mm';$('baseSize').textContent=fmt(base)+' mm';$('ratio').textContent=(p.h/p.w).toFixed(2);
 const f=1-p.shrink/100;$('rawSizes').innerHTML='<span>몸체 폭 <b>'+fmt(p.w/f)+'</b> mm</span><span>높이 <b>'+fmt(p.h/f)+'</b> mm</span><span>입구 <b>'+fmt(rim/f)+'</b> mm</span><span>바닥 <b>'+fmt(base/f)+'</b> mm</span>';
 const s=Math.min(132/(p.w+p.handle),105/p.h),x=109-p.handle*s*.12,y=135,r=p.w*s/2,rt=r*p.rim/100,c=palette[p.color][1],top=y-p.h*s;
 $('miniDiagram').innerHTML='<path d="'+handlePath(p,x,y,s)+'" fill="none" stroke="'+c+'" stroke-width="'+p.thick*s+'" stroke-linecap="round"/><path d="'+mugPath(p,x,y,s)+'" fill="'+c+'" stroke="#8b7a65" stroke-width=".8"/><g stroke="#817468" stroke-width=".75" fill="none"><path d="M'+(x-rt)+' '+(top-14)+'H'+(x+rt)+' M'+(x-rt)+' '+(top-18)+'v8 M'+(x+rt)+' '+(top-18)+'v8"/><path d="M'+(x-r)+' 149 H'+(x+r)+' M'+(x-r)+' 145v8 M'+(x+r)+' 145v8"/><path d="M22 '+top+'V'+y+' M18 '+top+'h8 M18 '+y+'h8"/></g><g fill="#766653" font-size="9" text-anchor="middle"><text x="'+x+'" y="'+(top-18)+'">Ø '+fmt(rim)+'</text><text x="'+x+'" y="161">Ø '+fmt(p.w)+'</text><text x="14" y="'+((top+y)/2)+'" transform="rotate(-90 14 '+((top+y)/2)+')">'+p.h+' mm</text></g>';
}
function download(name,data,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function spec(){return ['MUG 001 — 형태 설계값 (소성 후 목표 치수)',...schema.map(([key,label,,, ,unit])=>label+': '+p[key]+unit),'색상: '+palette[p.color][0],'입구 외경: '+fmt(p.w*p.rim/100)+'mm','바닥 외경: '+fmt(p.w*p.base/100)+'mm','사용 용량(입구 아래 5mm): '+geom.capacity+'ml','만수 용량: '+geom.full+'ml','소성 전 몸체 폭: '+fmt(p.w/(1-p.shrink/100))+'mm','소성 전 높이: '+fmt(p.h/(1-p.shrink/100))+'mm','주의: 검토용 기하 모델. 실측 및 제조 적합성 확인 필요.'].join('\n')}
$('export').onclick=()=>{download('MUG-001-design.txt',spec(),'text/plain;charset=utf-8');tell('설계값을 내보냈어')};
$('reset').onclick=()=>{p={...defaults};zoom=1;azimuth=.40;elevation=.30;update();tell('초기값으로 돌아왔어')};
function renderSaved(){const list=$('savedList');list.replaceChildren();if(!saved.length){list.innerHTML='<div class="empty">마음에 드는 형태를 저장해 봐.</div>';return}saved.forEach((a,i)=>{const row=document.createElement('div');row.className='saved-item';const load=document.createElement('button');load.className='load';load.textContent=a.name;load.onclick=()=>{p=sanitize(a.params);update();tell(a.name+' 불러옴')};const del=document.createElement('button');del.className='delete';del.textContent='×';del.title='삭제';del.onclick=()=>{saved.splice(i,1);writeLocal('mug-form-designs-v1',saved);renderSaved()};row.append(load,del);list.append(row)})}
$('saveDesign').onclick=()=>{const name=prompt('디자인 이름','Pebble '+String(saved.length+1).padStart(2,'0'));if(name?.trim()){if(saved.length>=24){tell('최대 24개까지 저장할 수 있어');return}saved.push({name:name.trim().slice(0,80),params:{...p}});const ok=writeLocal('mug-form-designs-v1',saved);renderSaved();tell(ok?'디자인을 저장했어':'이번 세션에만 저장했어')}};
/* WebGL renderer with a smooth lathed body, a swept handle and soft ceramic lighting. */
const canvas=$('model'),drawing=$('drawing');
let gl=null,shaderProgram=null,buffers=null,shadersOK=false;
function shader(type,source){const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh}
function setupGL(){try{gl=canvas.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:true});if(!gl)return;
const vert=shader(gl.VERTEX_SHADER,`attribute vec3 aPosition; attribute vec3 aNormal; uniform mat4 uMVP; varying vec3 vPosition; varying vec3 vNormal; void main(){vPosition=aPosition;vNormal=aNormal;gl_Position=uMVP*vec4(aPosition,1.0);}`);
const frag=shader(gl.FRAGMENT_SHADER,`precision mediump float; varying vec3 vPosition; varying vec3 vNormal; uniform vec3 uColor; uniform vec3 uEye; uniform float uGloss; uniform float uShadow; uniform float uWidth; void main(){if(uShadow>0.5){float d=length(vec2((vPosition.x-.15)/uWidth,vPosition.z/.69));float a=.19*exp(-d*d*3.0)*(1.0-smoothstep(.8,1.4,d));gl_FragColor=vec4(.23,.16,.10,a);return;} vec3 n=normalize(vNormal),viewDir=normalize(uEye-vPosition);vec3 l=normalize(vec3(-.55,1.4,1.05));float key=max(dot(n,l),0.0);float fill=max(dot(n,normalize(vec3(.8,.55,-1.0))),0.0);float fres=pow(1.0-max(dot(n,viewDir),0.0),3.0);float spec=pow(max(dot(n,normalize(l+viewDir)),0.0),mix(12.0,65.0,uGloss))*(.11+.34*uGloss);float noise=fract(sin(dot(floor(vPosition*380.0),vec3(12.9898,78.233,37.719)))*43758.5453);float cavity=.86+.14*smoothstep(.0,.30,vPosition.y);vec3 color=uColor*(.64+.41*key+.12*fill)*cavity+vec3(spec*.9+fres*.055+(noise-.5)*.018);color=clamp(color,0.0,1.0);gl_FragColor=vec4(color,1.0);}`);
shaderProgram=gl.createProgram();gl.attachShader(shaderProgram,vert);gl.attachShader(shaderProgram,frag);gl.linkProgram(shaderProgram);if(!gl.getProgramParameter(shaderProgram,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(shaderProgram));gl.useProgram(shaderProgram);buffers={pos:gl.createBuffer(),norm:gl.createBuffer(),index:gl.createBuffer(),shadow:gl.createBuffer(),shadowNorm:gl.createBuffer()};
gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.clearColor(0,0,0,0);shadersOK=true;
}catch(e){console.warn('WebGL unavailable:',e);shadersOK=false}}
function uploadMesh(){if(!shadersOK||!geom)return;for(const [key,data] of [['pos',geom.pos],['norm',geom.norm]]){gl.bindBuffer(gl.ARRAY_BUFFER,buffers[key]);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW)}gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buffers.index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,geom.index,gl.DYNAMIC_DRAW);const v=3;gl.bindBuffer(gl.ARRAY_BUFFER,buffers.shadow);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-v,-.022,-v,v,-.022,-v,-v,-.022,v,v,-.022,-v,v,-.022,v,-v,-.022,v]),gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,buffers.shadowNorm);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(Array.from({length:6},()=>[0,1,0]).flat()),gl.STATIC_DRAW)}
function matMul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o}
function eyeMatrix(eye,target,up){const z=vectorNorm(sub(eye,target)),x=vectorNorm(cross(up,z)),y=cross(z,x),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1])}
function perspective(fov,aspect,near,far){const f=1/Math.tan(fov/2),nf=1/(near-far);return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*nf,-1,0,0,2*far*near*nf,0])}
function parseColor(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)}
function attrib(buffer,name){const loc=gl.getAttribLocation(shaderProgram,name);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,0,0)}
function renderGL(){const w=canvas.width,h=canvas.height,aspect=w/h;gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 const target=[p.handle/120,p.h/120,0],d=Math.max(3.4,(p.w+p.handle)/60*1.72,p.h/60*2.15)*(aspect<1?1/aspect:1)/zoom;
 const eye=[target[0]+d*Math.sin(azimuth)*Math.cos(elevation),target[1]+d*Math.sin(elevation),target[2]+d*Math.cos(azimuth)*Math.cos(elevation)];
 const mvp=matMul(perspective(.68,aspect,.1,30),eyeMatrix(eye,target,[0,1,0]));gl.useProgram(shaderProgram);
 const uni=name=>gl.getUniformLocation(shaderProgram,name);gl.uniformMatrix4fv(uni('uMVP'),false,mvp);gl.uniform3fv(uni('uEye'),eye);gl.uniform3fv(uni('uColor'),parseColor(palette[p.color][1]));gl.uniform1f(uni('uGloss'),p.finish/100);gl.uniform1f(uni('uWidth'),(p.w+p.handle*.8)/120);
 gl.uniform1f(uni('uShadow'),1);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);attrib(buffers.shadow,'aPosition');attrib(buffers.shadowNorm,'aNormal');gl.drawArrays(gl.TRIANGLES,0,6);gl.depthMask(true);gl.disable(gl.BLEND);
 gl.uniform1f(uni('uShadow'),0);attrib(buffers.pos,'aPosition');attrib(buffers.norm,'aNormal');gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buffers.index);gl.drawElements(gl.TRIANGLES,geom.index.length,gl.UNSIGNED_SHORT,0);
}
function resize(){const rect=$('stage').getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2);for(const c of [canvas,drawing]){c.width=Math.max(1,Math.round(rect.width*dpr));c.height=Math.max(1,Math.round(rect.height*dpr))}dirty=true}
function renderDrawing(mode){const ctx=drawing.getContext('2d'),dpr=Math.min(window.devicePixelRatio||1,2),w=drawing.width/dpr,h=drawing.height/dpr;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
 const dims=$('showDims').checked;const s=Math.max(.5,Math.min((w-95)/(p.w+p.handle+10),(h-120)/Math.max(p.h,p.w*(mode==='top'?1:.7)))*zoom);
 const x=w/2-(mode==='side'?0:p.handle*s*.42),y=h/2+p.h*s*.46,r=p.w/2,surf=palette[p.color][1],rim=r*p.rim/100;
 function line(points,color='#8d7862',thick=1){ctx.strokeStyle=color;ctx.lineWidth=thick;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke()}
 function label(text,x,y){ctx.font='12px system-ui,sans-serif';ctx.fillStyle='#665746';ctx.textAlign='center';ctx.fillText(text,x,y)}
 function hdim(a,b,Y,text){line([[a,Y-5],[a,Y+5]]);line([[b,Y-5],[b,Y+5]]);line([[a,Y],[b,Y]]);label(text,(a+b)/2,Y-7)}
 function vdim(X,a,b,text){line([[X-5,a],[X+5,a]]);line([[X-5,b],[X+5,b]]);line([[X,a],[X,b]]);ctx.save();ctx.translate(X-9,(a+b)/2);ctx.rotate(-Math.PI/2);label(text,0,0);ctx.restore()}
 if(mode==='top'){const yc=h/2;ctx.beginPath();ctx.ellipse(x+r*s*.78,yc,(p.handle+r*.22)*s,p.thick*s/2,0,0,2*Math.PI);ctx.fillStyle=surf;ctx.fill();ctx.strokeStyle='#a28f76';ctx.stroke();for(const [rad,col] of [[r,surf],[rim,'#f6efdf'],[Math.max(0,rim-p.wall),'#b5a18a']]){ctx.beginPath();ctx.arc(x,yc,rad*s,0,2*Math.PI);ctx.fillStyle=col;ctx.fill();ctx.strokeStyle='#9d8b76';ctx.stroke()}if(dims){hdim(x-r*s,x+r*s,yc+r*s+25,'몸체 Ø '+p.w+' mm');hdim(x-rim*s,x+rim*s,yc-r*s-17,'입구 Ø '+fmt(rim*2)+' mm')}return}
 const handle=new Path2D(handlePath(p,x,y,s));ctx.lineCap='round';ctx.lineWidth=p.thick*s+1.5;ctx.strokeStyle='#9f876d';if(mode!=='side')ctx.stroke(handle);ctx.lineWidth=p.thick*s;ctx.strokeStyle=surf;if(mode!=='side')ctx.stroke(handle);
 const outline=new Path2D(mugPath(p,x,y,s));const grad=ctx.createLinearGradient(x-r*s,0,x+r*s,0);grad.addColorStop(0,'#f0e7d8');grad.addColorStop(.38,surf);grad.addColorStop(1,'#ad9478');ctx.fillStyle=mode==='section'?'#b8a28a':grad;ctx.fill(outline);ctx.strokeStyle='#9e886f';ctx.lineWidth=1.5;ctx.stroke(outline);
 if(mode==='section'){let path='M '+(x-(rim-p.wall)*s)+' '+(y-p.h*s-1);for(let i=0;i<=80;i++){const yy=mix(p.h,p.wall+1,i/80);path+=' L '+(x-(profileAt(p,yy)-p.wall)*s)+' '+(y-yy*s)}for(let i=0;i<=80;i++){const yy=mix(p.wall+1,p.h,i/80);path+=' L '+(x+(profileAt(p,yy)-p.wall)*s)+' '+(y-yy*s)}path+=' Z';ctx.fillStyle='#efe7da';ctx.fill(new Path2D(path));ctx.strokeStyle='#8d7862';ctx.stroke(new Path2D(path));line([[x-(rim-p.wall)*s,y-(p.h-5)*s],[x+(rim-p.wall)*s,y-(p.h-5)*s]],'#8d9b8d',1.5);label('사용 수위',x,y-(p.h-5)*s+15);if(dims)label('벽 두께 '+p.wall+'mm',x,y-(p.wall+1)*s-9)}
 if(dims){hdim(x-rim*s,x+rim*s,y-p.h*s-23,'입구 Ø '+fmt(rim*2)+' mm');hdim(x-r*s,x+r*s,y+25,'몸체 Ø '+p.w+' mm');vdim(Math.max(24,x-r*s-27),y-p.h*s,y,p.h+' mm')}
}
function selectView(next){view=next;document.querySelectorAll('#viewTabs button').forEach(b=>{const on=b.dataset.view===next;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on)});canvas.hidden=next!=='perspective'||!shadersOK;drawing.hidden=next==='perspective'&&shadersOK;$('stageHint').textContent=next==='perspective'?'드래그하여 회전 · 스크롤하여 확대':(next==='section'?'단면 · 실제 내부 형상 및 벽 두께 근사':'치수 검토 · 스크롤하여 확대');$('autoRotate').hidden=next!=='perspective';if(next!=='perspective'){rotating=false;$('autoRotate').classList.remove('selected')}dirty=true}
$('viewTabs').addEventListener('click',e=>{if(e.target.dataset.view)selectView(e.target.dataset.view)});$('showDims').onchange=()=>dirty=true;
$('autoRotate').onclick=()=>{rotating=!rotating;$('autoRotate').classList.toggle('selected',rotating)};$('zoomIn').onclick=()=>{zoom=clamp(zoom*1.12,.65,1.8);dirty=true};$('zoomOut').onclick=()=>{zoom=clamp(zoom/1.12,.65,1.8);dirty=true};$('homeView').onclick=()=>{azimuth=.40;elevation=.30;zoom=1;dirty=true};
$('stage').addEventListener('wheel',e=>{if(e.target.tagName!=='CANVAS')return;e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.65,1.8);dirty=true},{passive:false});
let drag=null;for(const surface of [canvas,drawing]){surface.addEventListener('pointerdown',e=>{if(view!=='perspective')return;drag={x:e.clientX,y:e.clientY};surface.setPointerCapture(e.pointerId);rotating=false;$('autoRotate').classList.remove('selected')});surface.addEventListener('pointermove',e=>{if(!drag)return;azimuth+=(e.clientX-drag.x)*.012;elevation=clamp(elevation+(e.clientY-drag.y)*.009,-.35,1.38);drag={x:e.clientX,y:e.clientY};dirty=true});surface.addEventListener('pointerup',()=>drag=null);surface.addEventListener('pointercancel',()=>drag=null);}
$('capture').onclick=()=>{const source=canvas.hidden?drawing:canvas,out=document.createElement('canvas');out.width=source.width;out.height=source.height;const ctx=out.getContext('2d');ctx.fillStyle='#efe7d9';ctx.fillRect(0,0,out.width,out.height);ctx.drawImage(source,0,0);out.toBlob(blob=>{if(!blob){tell('이미지를 저장하지 못했어');return}const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='MUG-001-'+view+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);tell('이미지를 저장했어')})};
function update3DDims(){const el=$('dimensionBadge');el.hidden=view!=='perspective'||!$('showDims').checked;el.textContent='Ø '+fmt(p.w)+' × '+fmt(p.h)+' mm  ·  입구 Ø '+fmt(p.w*p.rim/100)+' mm'}
function renderSoftware(){
 const ctx=drawing.getContext('2d'),dpr=Math.min(window.devicePixelRatio||1,2),w=drawing.width/dpr,h=drawing.height/dpr,aspect=w/h;
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
 const target=[p.handle/120,p.h/120,0],dist=Math.max(3.4,(p.w+p.handle)/60*1.72,p.h/60*2.15)*(aspect<1?1/aspect:1)/zoom;
 const eye=[target[0]+dist*Math.sin(azimuth)*Math.cos(elevation),target[1]+dist*Math.sin(elevation),dist*Math.cos(azimuth)*Math.cos(elevation)];
 const zz=vectorNorm(sub(eye,target)),xx=vectorNorm(cross([0,1,0],zz)),yy=cross(zz,xx),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const focal=h/2/Math.tan(.68/2),project=v=>{const d=sub(v,eye),depth=-dot(d,zz);return [w/2+dot(d,xx)*focal/depth,h/2-dot(d,yy)*focal/depth,depth]};
 const pix=[],vnorm=[],constColor=parseColor(palette[p.color][1]),light=vectorNorm([-.55,1.4,1.05]),fill=vectorNorm([.8,.55,-1]);
 for(let i=0;i<geom.pos.length;i+=3){const v=[geom.pos[i],geom.pos[i+1],geom.pos[i+2]],n=[geom.norm[i],geom.norm[i+1],geom.norm[i+2]];pix.push(project(v));const eyeDir=vectorNorm(sub(eye,v)),hi=vectorNorm(light.map((a,k)=>a+eyeDir[k]));let lum=.64+.41*Math.max(dot(n,light),0)+.12*Math.max(dot(n,fill),0),spec=Math.pow(Math.max(dot(n,hi),0),12+p.finish*.53)*(.10+.34*p.finish/100);vnorm.push([lum,spec,dot(n,eyeDir)]);}
 const a=project([.1,0,0]),shadowW=Math.max(14,focal*(p.w+p.handle*.6)/120/a[2]),shadowH=shadowW*Math.max(.08,Math.sin(Math.max(elevation,.08)))*.65;
 ctx.save();ctx.translate(a[0],a[1]+2);ctx.scale(shadowW,shadowH);const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(69,43,24,.27)');g.addColorStop(1,'rgba(69,43,24,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();ctx.restore();
 const faces=[];for(let i=0;i<geom.index.length;i+=3){const ia=geom.index[i],ib=geom.index[i+1],ic=geom.index[i+2],a=pix[ia],b=pix[ib],c=pix[ic],na=vnorm[ia],nb=vnorm[ib],nc=vnorm[ic];
 if(na[2]+nb[2]+nc[2]<-.065)continue;
 const lum=(na[0]+nb[0]+nc[0])/3,spec=(na[1]+nb[1]+nc[1])/3;
 faces.push([a,b,c,(a[2]+b[2]+c[2])/3,lum,spec])}
 faces.sort((a,b)=>b[3]-a[3]);ctx.lineJoin='round';ctx.lineWidth=.65;
 for(const [a,b,c,depth,lum,spec] of faces){const color='rgb('+constColor.map(ch=>Math.round(clamp(ch*lum+spec,0,1)*255)).join(',')+')';ctx.fillStyle=color;ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(c[0],c[1]);ctx.closePath();ctx.fill();ctx.stroke()}
}
setupGL();update();renderSaved();selectView(view);resize();new ResizeObserver(resize).observe($('stage'));
function frame(){if(rotating&&view==='perspective'){azimuth+=.007;dirty=true}if(dirty&&geom){dirty=false;if(view==='perspective'){if(shadersOK)renderGL();else renderSoftware()}else renderDrawing(view);update3DDims()}requestAnimationFrame(frame)}requestAnimationFrame(frame);
