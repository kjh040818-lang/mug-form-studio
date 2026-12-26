'use strict';
const $=id=>document.getElementById(id), clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), mix=(a,b,t)=>a+(b-a)*t;
const defaults={w:91,h:80,rim:92,base:76,belly:48,round:75,handle:37,hh:53,thick:13,attach:50,wall:4,handleOn:true,finish:30,shrink:12,color:'cream',upperCurve:0,lowerCurve:0,waist:0,oval:100,lean:0,wave:0,lobes:3,twist:0,rimWave:0,imageData:'',imageSize:24,imageAngle:0,imageY:49,imageRotate:0,text:'',textSize:9,textAngle:0,textY:66,textRotate:0,textColor:'#584737',textFont:'sans'};
const schema=[
 ['w','몸체 최대 지름',75,115,1,'mm'],['h','전체 높이',60,115,1,'mm'],['rim','입구 / 몸체 비율',65,100,1,'%'],['base','바닥 / 몸체 비율',45,100,1,'%'],['belly','최대 볼륨 위치 (위에서)',25,75,1,'%'],['round','몸체 곡선의 둥글기',10,100,1,'%'],
 ['handle','손잡이 돌출 폭',22,48,1,'mm'],['hh','손잡이 높이',30,70,1,'mm'],['thick','손잡이 두께',7,22,1,'mm'],['attach','손잡이 중심 위치 (위에서)',35,65,1,'%'],['wall','벽 두께',3,7,.5,'mm'],['finish','유광 정도',0,100,1,'%'],['shrink','선형 소성 수축률',0,20,.5,'%']
];
const curveSchema=[['upperCurve','상부 곡률',-60,60,1,'%'],['lowerCurve','하부 곡률',-60,60,1,'%'],['waist','허리 굴곡 (오목 +)',-6,8,.5,'mm']];
const organicSchema=[['oval','타원 깊이 / 폭',70,120,1,'%'],['lean','몸체 기울기',-16,16,1,'mm'],['wave','몸체 물결 강도',0,15,1,'%'],['lobes','물결 개수',2,6,1,'개'],['twist','비틀림',-90,90,1,'°'],['rimWave','입구 물결 높이',0,6,.5,'mm']];
const imageSchema=[['imageSize','이미지 크기',5,55,1,'%'],['imageAngle','좌우 위치',-180,180,1,'°'],['imageY','상하 위치 (위에서)',10,90,1,'%'],['imageRotate','이미지 회전',-180,180,1,'°']];
const textSchema=[['textSize','글씨 크기',3,24,.5,'mm'],['textAngle','좌우 위치',-180,180,1,'°'],['textY','상하 위치 (위에서)',10,90,1,'%'],['textRotate','글씨 회전',-180,180,1,'°']];
/* Font choices are loaded only on demand. The selected text is never sent to the font service. */
const fontGroups=[
 ['기본 글꼴',[
  ['sans','기본 고딕','system-ui, sans-serif',600],['serif','기본 세리프','Georgia, "Noto Serif CJK KR", serif',600],['mono','기본 모노','monospace',600],
  ['sans-light','가는 고딕','system-ui, sans-serif',300],['sans-bold','굵은 고딕','system-ui, sans-serif',800]
 ]],
 ['한글 · 고딕 / 명조',[
  ['noto-sans','Noto Sans KR','Noto Sans KR',400,1],['noto-serif','Noto Serif KR','Noto Serif KR',400,1],['nanum-gothic','나눔고딕','Nanum Gothic',400,1],
  ['nanum-myeongjo','나눔명조','Nanum Myeongjo',400,1],['gowun-dodum','고운돋움','Gowun Dodum',400,1],['gowun-batang','고운바탕','Gowun Batang',400,1],
  ['hahmlet','함렛','Hahmlet',400,1],['song-myung','송명','Song Myung',400,1],['diphylleia','산하엽','Diphylleia',400,1],
  ['sunflower','해바라기','Sunflower',500,1],['do-hyeon','도현','Do Hyeon',400,1],['black-han','검은고딕','Black Han Sans',400,1],
  ['jua','주아','Jua',400,1],['dongle','동글','Dongle',400,1]
 ]],
 ['한글 · 손글씨 / 붓글씨',[
  ['nanum-pen','나눔손글씨 펜','Nanum Pen Script',400,1],['nanum-brush','나눔손글씨 붓','Nanum Brush Script',400,1],['gaegu','개구','Gaegu',400,1],
  ['single-day','싱글데이','Single Day',400,1],['hi-melody','하이멜로디','Hi Melody',400,1],['yeon-sung','연성','Yeon Sung',400,1],
  ['gamja','감자꽃','Gamja Flower',400,1],['cute','큐트','Cute Font',400,1]
 ]],
 ['영문 · 로고 / 세리프',[
  ['montserrat','Montserrat','Montserrat',500,1],['poppins','Poppins','Poppins',500,1],['raleway','Raleway','Raleway',400,1],
  ['quicksand','Quicksand','Quicksand',500,1],['playfair','Playfair Display','Playfair Display',400,1],['cormorant','Cormorant Garamond','Cormorant Garamond',500,1],
  ['bodoni','Bodoni Moda','Bodoni Moda',500,1],['cinzel','Cinzel','Cinzel',400,1],['abril','Abril Fatface','Abril Fatface',400,1]
 ]],
 ['영문 · 손글씨 / 필기체',[
  ['dancing','Dancing Script','Dancing Script',500,1],['great-vibes','Great Vibes','Great Vibes',400,1],['allura','Allura','Allura',400,1],['caveat','Caveat','Caveat',500,1],
  ['pacifico','Pacifico','Pacifico',400,1],['sacramento','Sacramento','Sacramento',400,1],['satisfy','Satisfy','Satisfy',400,1],['amatic','Amatic SC','Amatic SC',400,1]
 ]]
];
const fontCatalog=Object.fromEntries(fontGroups.flatMap(([group,list])=>list.map(([id,label,family,weight,web])=>[id,{label,family,weight,web:!!web,group}])));
const fontInfo=id=>fontCatalog[id]||fontCatalog.sans;
const fontStack=f=>f.web?'"'+f.family+'", '+(f.group.includes('세리프')||f.group.includes('명조')?'"Noto Serif CJK KR", serif':'"Noto Sans CJK KR", sans-serif'):f.family;
function populateFonts(){const select=$('printFont');select.replaceChildren();for(const [label,list] of fontGroups){const group=document.createElement('optgroup');group.label=label;for(const [id,name,family,weight,web] of list){const item=document.createElement('option');item.value=id;item.textContent=name;group.append(item)}select.append(group)}}
populateFonts();
const allSchema=[...schema,...curveSchema,...organicSchema,...imageSchema,...textSchema];
const printKeys=new Set([...imageSchema,...textSchema].map(a=>a[0]));
const designKeys=['imageData','imageSize','imageAngle','imageY','imageRotate','text','textSize','textAngle','textY','textRotate','textColor','textFont'];
const palette={
cream:['크림 베이지','#d9c4a7'],white:['아이보리','#e9e6dc'],snow:['퓨어 화이트','#faf9f5'],sand:['샌드','#c5ab88'],taupe:['토프','#a08a79'],gray:['웜그레이','#b5b4ae'],charcoal:['차콜','#45494b'],black:['매트 블랙','#242626'],
brown:['브라운','#8d644e'],mocha:['모카','#705044'],terracotta:['테라코타','#af725d'],burgundy:['버건디','#854f51'],rose:['더스티 로즈','#c99399'],blush:['블러시 핑크','#e8c4bd'],butter:['버터 옐로우','#e9ce85'],mustard:['머스터드','#ad914e'],
olive:['올리브','#929b76'],sage:['세이지','#a8b5a2'],forest:['포레스트 그린','#426653'],mint:['미스티 민트','#b4d0bf'],sky:['파우더 블루','#aec7db'],navy:['네이비','#3e536d'],lavender:['라벤더','#bdb4d0'],plum:['플럼','#67536f']};
const isHex=value=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value);
const colorInfo=value=>Object.prototype.hasOwnProperty.call(palette,value)?palette[value]:isHex(value)?['사용자 지정',value.toLowerCase()]:palette.cream;
const visibleHandle=s=>s.handleOn?s.handle:0;
const presets=[['Pebble 기본',{}],['넓고 둥글게',{w:105,h:73,rim:96,base:78,round:92}],['부드러운 균형',{w:100,h:85,rim:95,base:82,round:85}],['낮고 개방적',{w:110,h:67,rim:100,base:72,round:86}]];
function readLocal(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch(e){return fallback}}
function writeLocal(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch(e){return false}}
function sanitize(value){const p={...defaults};for(const [k,label,min,max] of allSchema){if(Number.isFinite(Number(value?.[k])))p[k]=clamp(Number(value[k]),min,max)}if(Object.prototype.hasOwnProperty.call(palette,value?.color)||isHex(value?.color))p.color=value.color;p.handleOn=value?.handleOn!==false;p.text=typeof value?.text==='string'?value.text.slice(0,120):'';p.textColor=isHex(value?.textColor)?value.textColor:defaults.textColor;p.textFont=Object.prototype.hasOwnProperty.call(fontCatalog,value?.textFont)?value.textFont:defaults.textFont;p.imageData=typeof value?.imageData==='string'&&/^data:image\/(png|jpeg|webp);base64,/i.test(value.imageData)&&value.imageData.length<2000000?value.imageData:'';return p}
let p=sanitize(readLocal('mug-form-settings-v1',defaults)), saved=readLocal('mug-form-designs-v1',[]);if(!Array.isArray(saved))saved=[];
let view='perspective',zoom=1,azimuth=.40,elevation=.30,rotating=false,dirty=true,geom=null,toastTimer;
const controlEls={};
function bindControl(item,root){const [key,label,min,max,step,unit]=item;const wrap=document.createElement('div');wrap.className='control';wrap.innerHTML='<label for="r-'+key+'">'+label+'</label><div class="num-wrap"><input aria-label="'+label+' 직접 입력" type="number" id="n-'+key+'" min="'+min+'" max="'+max+'" step="'+step+'"><span>'+unit+'</span></div><input id="r-'+key+'" aria-label="'+label+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'">';root.append(wrap);const range=wrap.querySelector('input[type=range]'),num=wrap.querySelector('input[type=number]');controlEls[key]={range,num,min,max};range.addEventListener('input',()=>setParam(key,+range.value));num.addEventListener('change',()=>{if(num.value.trim()!=='')setParam(key,clamp(+num.value,min,max));else syncControls()});num.addEventListener('keydown',e=>{if(e.key==='Enter')num.blur()})}
[...schema.slice(0,6),schema[10]].forEach(x=>bindControl(x,$('bodyControls')));schema.slice(6,10).forEach(x=>bindControl(x,$('handleControls')));bindControl(schema[11],$('materialControls'));bindControl(schema[12],$('shrinkControl'));curveSchema.forEach(x=>bindControl(x,$('curvatureControls')));organicSchema.forEach(x=>bindControl(x,$('organicControls')));imageSchema.forEach(x=>bindControl(x,$('imageControls')));textSchema.forEach(x=>bindControl(x,$('textControls')));
$('settingsTabs').addEventListener('click',e=>{if(!e.target.dataset.pane)return;const key=e.target.dataset.pane;document.querySelectorAll('[data-settings-pane]').forEach(el=>el.hidden=el.dataset.settingsPane!==key);document.querySelectorAll('#settingsTabs button').forEach(el=>el.classList.toggle('active',el===e.target));});
const organicPresets={round:{upperCurve:0,lowerCurve:0,waist:0,oval:100,lean:0,wave:0,lobes:3,twist:0,rimWave:0},lean:{upperCurve:30,lowerCurve:20,waist:2,oval:90,lean:13,wave:4,lobes:2,twist:0,rimWave:1},wave:{upperCurve:-25,lowerCurve:38,waist:2,oval:96,lean:0,wave:13,lobes:4,twist:0,rimWave:4},twist:{upperCurve:24,lowerCurve:18,waist:1,oval:82,lean:5,wave:10,lobes:3,twist:65,rimWave:3}};
document.querySelectorAll('[data-organic]').forEach(b=>b.onclick=()=>{p={...p,...organicPresets[b.dataset.organic]};update()});
function syncControls(){for(const [k,o] of Object.entries(controlEls)){o.range.value=p[k];o.num.value=p[k];o.range.style.setProperty('--fill',((p[k]-o.min)/(o.max-o.min)*100)+'%')}for(const k of ['handle','hh','thick','attach']){controlEls[k].range.disabled=!p.handleOn;controlEls[k].num.disabled=!p.handleOn} $('handleControls').classList.toggle('inactive',!p.handleOn);$('handleOn').setAttribute('aria-pressed',String(p.handleOn));$('handleOff').setAttribute('aria-pressed',String(!p.handleOn));$('printText').value=p.text;$('printColor').value=p.textColor;$('printFont').value=p.textFont;$('uploadLabel').textContent=p.imageData?'이미지 변경':'이미지 선택';$('removeImage').disabled=!p.imageData;const col=colorInfo(p.color);$('colorPicker').value=col[1];$('colorHex').value=col[1];$('colorName').textContent=col[0];document.querySelectorAll('.swatch').forEach(el=>{const on=el.dataset.color===p.color;el.classList.toggle('active',on);el.setAttribute('aria-pressed',on)});document.querySelectorAll('.preset').forEach((el,i)=>{const candidate={...defaults,...presets[i][1]};el.classList.toggle('active',schema.slice(0,11).every(([k])=>candidate[k]===p[k]));el.querySelector('svg').outerHTML=miniature({...candidate,handleOn:p.handleOn})})}
Object.entries(palette).forEach(([key,[label,color]])=>{const b=document.createElement('button');b.type='button';b.className='swatch';b.dataset.color=key;b.title=label;b.setAttribute('aria-label',label);b.style.setProperty('--swatch',color);b.onclick=()=>setColor(key);$('palette').append(b)});
$('handleOn').onclick=()=>{p.handleOn=true;update()};$('handleOff').onclick=()=>{p.handleOn=false;update()};
function setColor(value){p.color=value;syncControls();updateMetrics();dirty=true;writeLocal('mug-form-settings-v1',p)}
$('colorPicker').addEventListener('input',e=>setColor(e.target.value));
$('colorHex').addEventListener('change',e=>{let v=e.target.value.trim();if(!v.startsWith('#'))v='#'+v;if(/^#[0-9a-f]{3}$/i.test(v))v='#'+v.slice(1).split('').map(x=>x+x).join('');if(isHex(v))setColor(v.toLowerCase());else{syncControls();tell('HEX 색상은 #RRGGBB 형식으로 입력해 줘')}});
$('colorHex').addEventListener('keydown',e=>{if(e.key==='Enter')e.target.blur()});
function tell(msg){clearTimeout(toastTimer);$('toast').textContent=msg;$('toast').classList.add('show');toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2200)}
function setParam(k,v){if(!Number.isFinite(v))return;p[k]=v;if(printKeys.has(k)){syncControls();refreshArtwork();persist();dirty=true}else update()}
function persist(){const ok=writeLocal('mug-form-settings-v1',p);$('saveStatus').textContent=ok?'브라우저에 자동 저장':'자동 저장 사용 불가'}
function update(){p=sanitize(p);syncControls();geom=makeGeometry(p,!shadersOK);uploadMesh();updateMetrics();refreshArtwork();dirty=true;persist()}
/* Axisymmetric ceramic form. Coordinates use mm. The widest ring is adjustable. */
function profileAt(s,y){const r=s.w/2,b=r*s.base/100,t=r*s.rim/100,peak=s.h*(1-s.belly/100),power=mix(1.05,2.65,s.round/100);y=clamp(y,0,s.h);const f=y/s.h;
 const lo=clamp(power+s.lowerCurve/32,.7,4.8),hi=clamp(power+s.upperCurve/32,.7,4.8);
 const rr=y<=peak?b+(r-b)*(1-Math.pow(1-y/peak,lo)):r-(r-t)*Math.pow((y-peak)/(s.h-peak),hi);
 return Math.max(12,rr-s.waist*Math.pow(Math.sin(Math.PI*f),4));
}
function deformPoint(s,r,y,theta){const t=clamp(y/s.h,0,1),phase=s.twist*Math.PI/180*t,local=theta-phase,ov=s.oval/100;
 const shape=1/Math.sqrt(Math.cos(local)**2+Math.sin(local)**2/(ov*ov));
 const wave=1+s.wave/100*(.72*Math.sin(Math.PI*t)+.28*t)*Math.cos(Math.round(s.lobes)*local);
 const R=r*shape*wave;
 return [R*Math.cos(theta)+s.lean*t*t,y+s.rimWave*Math.pow(t,4)*Math.cos(Math.round(s.lobes)*local+.55),R*Math.sin(theta)]}
function handleAt(s,t){const rad=s.thick/2,H=Math.min(s.hh,s.h-2*(rad+2)),center=clamp(s.h*(1-s.attach/100),rad+2+H/2,s.h-rad-2-H/2);const ya=center+H/2,yb=center-H/2;
 const a=deformPoint(s,profileAt(s,ya),ya,0),b=deformPoint(s,profileAt(s,yb),yb,0),xa=a[0]-rad*.55,xb=b[0]-rad*.55;
 const amp=Math.max(8,s.w/2+s.lean*.25+s.handle-rad-(xa+xb)/2);
 return [mix(xa,xb,t)+Math.sin(Math.PI*t)*amp,mix(a[1],b[1],(1-Math.cos(Math.PI*t))/2),0]}
function vectorNorm(a){const len=Math.hypot(...a)||1;return a.map(v=>v/len)}
function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
function sub(a,b){return a.map((v,i)=>v-b[i])}
function makeGeometry(s,low=false){
 const rings=[],bottom=s.wall+1,eps=.001,N=low?40:56,lip=Math.min(1.4,s.wall*.32);
 rings.push([eps,0],[Math.max(eps,profileAt(s,0)-lip),0]);
 for(let i=0;i<=N;i++){const y=lip+(s.h-2*lip)*i/N;rings.push([profileAt(s,y),y])}
 const rTop=profileAt(s,s.h);rings.push([rTop-lip,s.h],[rTop-s.wall+lip,s.h],[rTop-s.wall,s.h-lip]);
 for(let i=N-1;i>=0;i--){const y=bottom+(s.h-lip-bottom)*i/N;rings.push([Math.max(eps,profileAt(s,y)-s.wall),y])}
 rings.push([eps,bottom]);
 const pos=[],norm=[],uv=[],inds=[],S=low?80:100,scale=1/60;
 const bodyBounds={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};
 const push=(a,n,u=-1,v=-1)=>{pos.push(...a.map(v=>v*scale));norm.push(...n);uv.push(u,v)};
 rings.forEach(([r,y],i)=>{const a=rings[Math.max(0,i-1)],b=rings[Math.min(rings.length-1,i+1)],dr=b[0]-a[0],dy=b[1]-a[1];
 for(let j=0;j<=S;j++){const theta=j/S*Math.PI*2,pt=deformPoint(s,r,y,theta),a1=deformPoint(s,a[0],a[1],theta),b1=deformPoint(s,b[0],b[1],theta),left=deformPoint(s,r,y,theta-.001),right=deformPoint(s,r,y,theta+.001),normal=cross(sub(b1,a1),sub(right,left)),no=Math.hypot(...normal)<1e-8?vectorNorm([dy*Math.cos(theta),-dr,dy*Math.sin(theta)]):vectorNorm(normal);
 if(i<=N+3)pt.forEach((v,k)=>{bodyBounds.min[k]=Math.min(bodyBounds.min[k],v);bodyBounds.max[k]=Math.max(bodyBounds.max[k],v)});
 const outer=i>=2&&i<=N+2;push(pt,no,outer?1-j/S:-1,outer?1-y/s.h:-1);
 if(i<rings.length-1&&j<S){const k=i*(S+1)+j;inds.push(k,k+S+1,k+1,k+1,k+S+1,k+S+2)}}});
 const bodyCount=pos.length/3;
 if(s.handleOn){const start=pos.length/3,H=low?42:64,K=low?24:28;
 for(let i=0;i<=H;i++){const t=i/H,c=handleAt(s,t),a=handleAt(s,Math.max(0,t-.001)),b=handleAt(s,Math.min(1,t+.001)),d=vectorNorm(sub(b,a)),n=[d[1],-d[0],0];for(let j=0;j<=K;j++){const u=j/K*Math.PI*2,no=vectorNorm([n[0]*Math.cos(u),n[1]*Math.cos(u),Math.sin(u)]);push(c.map((v,k)=>v+no[k]*s.thick/2),no);if(i<H&&j<K){const k=start+i*(K+1)+j;inds.push(k,k+1,k+K+1,k+1,k+K+2,k+K+1)}}}}
 const ringBounds=(y)=>{const xs=[],zs=[];for(let j=0;j<100;j++){const pt=deformPoint(s,profileAt(s,y),y,j*Math.PI/50);xs.push(pt[0]);zs.push(pt[2])}return {w:Math.max(...xs)-Math.min(...xs),d:Math.max(...zs)-Math.min(...zs)}};
 const volume=fill=>{let sum=0,Y=Math.max(bottom,fill),steps=180;for(let i=0;i<steps;i++){const y=bottom+(Y-bottom)*(i+.5)/steps;const r=Math.max(0,profileAt(s,y)-s.wall);let area=0;const K=48;for(let j=0;j<K;j++){const a=deformPoint(s,r,y,j/K*Math.PI*2),b=deformPoint(s,r,y,(j+1)/K*Math.PI*2);area+=a[0]*b[2]-a[2]*b[0]}sum+=Math.abs(area)/2*(Y-bottom)/steps}return Math.round(sum/1000)};
 const rim=ringBounds(s.h),base=ringBounds(0),dim={w:bodyBounds.max[0]-bodyBounds.min[0],h:bodyBounds.max[1]-bodyBounds.min[1],d:bodyBounds.max[2]-bodyBounds.min[2],rim:rim.w,base:base.w};
 const bounds={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};for(let i=0;i<pos.length;i++)if(Number.isFinite(pos[i])){const k=i%3;bounds.min[k]=Math.min(bounds.min[k],pos[i]);bounds.max[k]=Math.max(bounds.max[k],pos[i])}return {bounds,pos:new Float32Array(pos),norm:new Float32Array(norm),uv:new Float32Array(uv),index:new Uint16Array(inds),capacity:volume(s.h-s.rimWave-5),full:volume(s.h-s.rimWave),rings,dim,bodyCount,bodyBounds};
}
function mugPath(s,x,y,sc){const left=[],right=[];for(let i=0;i<=60;i++){const h=s.h*i/60;let l=null,r=null;for(let j=0;j<72;j++){let pt=deformPoint(s,profileAt(s,h),h,j/72*Math.PI*2);if(!l||pt[0]<l[0])l=pt;if(!r||pt[0]>r[0])r=pt}left.push(l);right.push(r)}return [...left.reverse(),...right].map((a,i)=>(i?'L':'M')+(x+a[0]*sc)+' '+(y-a[1]*sc)).join(' ')+' Z'}
function handlePath(s,x,y,sc){if(!s.handleOn)return '';let d='';for(let i=0;i<=60;i++){const a=handleAt(s,i/60);d+=(i?' L ':'M ')+(x+a[0]*sc)+' '+(y-a[1]*sc)}return d}
function miniature(s){const scale=43/(Math.max(s.h,60)),x=s.handleOn?34:50,y=50;return '<svg viewBox="0 0 100 58" aria-hidden="true"><path d="'+handlePath(s,x,y,scale)+'" stroke="#b8a084" stroke-width="'+s.thick*scale+'" stroke-linecap="round" fill="none"/><path d="'+mugPath(s,x,y,scale)+'" fill="#d9c5a8" stroke="#a68b6c" stroke-width=".7"/></svg>'}
presets.forEach(([name,extra],i)=>{const b=document.createElement('button');b.className='preset';b.innerHTML=miniature({...defaults,...extra})+'<span>'+name+'</span>';b.onclick=()=>{p={...defaults,...Object.fromEntries(designKeys.map(k=>[k,p[k]])),...extra,handleOn:p.handleOn,color:p.color,shrink:p.shrink,finish:p.finish};update();tell(name+' 적용')};$('presets').append(b)});
function fmt(v){return Number(v.toFixed(1)).toString()}
function updateMetrics(){const {w,h,d,rim,base}=geom.dim;$('capacity').innerHTML=geom.capacity+' <small>ml</small>';$('fullCapacity').textContent=geom.full+' ml';$('diameter').textContent=fmt(w)+' mm';$('rimSize').textContent=fmt(rim)+' mm';$('heightSize').textContent=fmt(h)+' mm';$('depthSize').textContent=fmt(d)+' mm';$('baseSize').textContent=fmt(base)+' mm';$('ratio').textContent=(h/w).toFixed(2);
 const f=1-p.shrink/100;$('rawSizes').innerHTML='<span>몸체 폭 <b>'+fmt(w/f)+'</b> mm</span><span>높이 <b>'+fmt(h/f)+'</b> mm</span><span>입구 <b>'+fmt(rim/f)+'</b> mm</span><span>바닥 <b>'+fmt(base/f)+'</b> mm</span>';
 const s=Math.min(132/(p.w+visibleHandle(p)),105/p.h),x=109-visibleHandle(p)*s*.12,y=135,r=w*s/2,rt=rim*s/2,c=colorInfo(p.color)[1],top=y-p.h*s;
 $('miniDiagram').innerHTML='<path d="'+handlePath(p,x,y,s)+'" fill="none" stroke="'+c+'" stroke-width="'+p.thick*s+'" stroke-linecap="round"/><path d="'+mugPath(p,x,y,s)+'" fill="'+c+'" stroke="#8b7a65" stroke-width=".8"/><g stroke="#817468" stroke-width=".75" fill="none"><path d="M'+(x-rt)+' '+(top-14)+'H'+(x+rt)+' M'+(x-rt)+' '+(top-18)+'v8 M'+(x+rt)+' '+(top-18)+'v8"/><path d="M'+(x-r)+' 149 H'+(x+r)+' M'+(x-r)+' 145v8 M'+(x+r)+' 145v8"/><path d="M22 '+top+'V'+y+' M18 '+top+'h8 M18 '+y+'h8"/></g><g fill="#766653" font-size="9" text-anchor="middle"><text x="'+x+'" y="'+(top-18)+'">Ø '+fmt(rim)+'</text><text x="'+x+'" y="161">Ø '+fmt(w)+'</text><text x="14" y="'+((top+y)/2)+'" transform="rotate(-90 14 '+((top+y)/2)+')">'+fmt(h)+' mm</text></g>';
}
function download(name,data,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function spec(){return ['MUG 001 — 형태 설계값 (소성 후 목표 치수)',...allSchema.filter(([key])=>p.handleOn||!['handle','hh','thick','attach'].includes(key)).map(([key,label,,, ,unit])=>label+': '+p[key]+unit),'손잡이: '+(p.handleOn?'ON':'OFF'),'인쇄 문구: '+p.text,'글꼴: '+fontInfo(p.textFont).label,'문구 색상: '+p.textColor,'이미지: '+(p.imageData?'첨부됨 (인쇄 도안 PNG 별도 저장)':'없음'),'색상: '+colorInfo(p.color)[0]+' ('+colorInfo(p.color)[1]+')','입구 X방향 외경: '+fmt(geom.dim.rim)+'mm','바닥 X방향 외경: '+fmt(geom.dim.base)+'mm','실제 모델 폭 × 깊이 × 높이: '+fmt(geom.dim.w)+' × '+fmt(geom.dim.d)+' × '+fmt(geom.dim.h)+'mm','사용 용량(가장 낮은 입구 아래 5mm): '+geom.capacity+'ml','만수 용량: '+geom.full+'ml','소성 전 몸체 폭: '+fmt(geom.dim.w/(1-p.shrink/100))+'mm','소성 전 높이: '+fmt(geom.dim.h/(1-p.shrink/100))+'mm','주의: 검토용 기하 모델. 실측 및 제조 적합성 확인 필요.'].join('\n')}
$('export').onclick=()=>{download('MUG-001-design.txt',spec(),'text/plain;charset=utf-8');tell('설계값을 내보냈어')};
$('reset').onclick=()=>{p={...defaults};zoom=1;azimuth=.40;elevation=.30;update();tell('초기값으로 돌아왔어')};
function renderSaved(){const list=$('savedList');list.replaceChildren();if(!saved.length){list.innerHTML='<div class="empty">마음에 드는 형태를 저장해 봐.</div>';return}saved.forEach((a,i)=>{const row=document.createElement('div');row.className='saved-item';const load=document.createElement('button');load.className='load';load.textContent=a.name;load.onclick=()=>{p=sanitize(a.params);update();tell(a.name+' 불러옴')};const del=document.createElement('button');del.className='delete';del.textContent='×';del.title='삭제';del.onclick=()=>{saved.splice(i,1);writeLocal('mug-form-designs-v1',saved);renderSaved()};row.append(load,del);list.append(row)})}
$('saveDesign').onclick=()=>{const name=prompt('디자인 이름','Pebble '+String(saved.length+1).padStart(2,'0'));if(name?.trim()){if(saved.length>=24){tell('최대 24개까지 저장할 수 있어');return}saved.push({name:name.trim().slice(0,80),params:{...p}});const ok=writeLocal('mug-form-designs-v1',saved);renderSaved();tell(ok?'디자인을 저장했어':'이번 세션에만 저장했어')}};
/* A transparent, cylindrical UV wrap. Image processing stays in this browser. */
const textureCanvas=document.createElement('canvas');textureCanvas.width=1024;textureCanvas.height=512;
const TX=textureCanvas.width,TY=textureCanvas.height;
let imageCache=null,imageKey='',textureSignature='',hasArtwork=false,textureMask=null,textureShades=[];
const fontCSS=new Map();let fontRequest='',fontState='idle';
function fontCSSReady(f){
 const k=f.family+'|'+f.weight;if(fontCSS.has(k))return fontCSS.get(k);
 const link=document.createElement('link');link.rel='stylesheet';link.href='https://fonts.googleapis.com/css2?family='+encodeURIComponent(f.family).replace(/%20/g,'+')+':wght@'+f.weight+'&display=swap';
 const task=new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('font timeout')),12000);link.onload=()=>{clearTimeout(timer);resolve()};link.onerror=()=>{clearTimeout(timer);reject(new Error('font unavailable'))};document.head.appendChild(link)});
 fontCSS.set(k,task);task.catch(()=>{fontCSS.delete(k);link.remove()});return task
}
function syncFontPreview(){
 const f=fontInfo(p.textFont),field=$('printText');
 field.style.fontFamily=fontStack(f);field.style.fontWeight=f.weight;
 const sample=$('fontSample');sample.style.fontFamily=fontStack(f);sample.style.fontWeight=f.weight;
 sample.textContent=f.group.startsWith('영문')?'Love & Comfort':'사랑과 위로 · Love';
 const req=p.textFont+'|'+p.text;if(req===fontRequest)return;fontRequest=req;const state=$('fontStatus');
 if(!f.web){fontState='ready';state.textContent='기본 글꼴 · 바로 적용';$('downloadTexture').disabled=false;return}
 fontState='loading';state.textContent='글꼴 불러오는 중…';$('downloadTexture').disabled=true;
 const sampleText=(f.group.startsWith('영문')?'Love & Comfort':'사랑과 위로 · Love')+' '+p.text;
 fontCSSReady(f).then(()=>Promise.race([document.fonts.load(f.weight+' 16px "'+f.family+'"',sampleText),new Promise((_,reject)=>setTimeout(()=>reject(new Error('font timeout')),12000))])).then(faces=>{
  if(req!==fontRequest)return;if(!faces.length)throw Error('font unavailable');fontState='ready';state.textContent=f.group.startsWith('영문')?'적용 완료 · 한글은 대체 글꼴':'글꼴 적용 완료';$('downloadTexture').disabled=false;textureSignature='';refreshArtwork();dirty=true
 }).catch(()=>{if(req!==fontRequest)return;fontState='failed';state.textContent='불러오기 실패 · 대체 글꼴 적용';$('downloadTexture').disabled=false;textureSignature='';refreshArtwork();dirty=true})
}
function refreshArtwork(){
 syncFontPreview();
 const key=p.imageData;
 if(key!==imageKey){imageKey=key;imageCache=null;if(key){const im=new Image();im.onload=()=>{if(imageKey===key){imageCache=im;textureSignature='';refreshArtwork();dirty=true}};im.onerror=()=>{if(imageKey===key){p.imageData='';imageKey='';syncControls();persist();tell('이미지를 읽지 못했어')}};im.src=key}}
 const signature=JSON.stringify([p.w,p.h,...designKeys.map(k=>k==='imageData'?(imageCache?imageKey:''):p[k])]);if(signature===textureSignature)return;textureSignature=signature;
 const ctx=textureCanvas.getContext('2d',{willReadFrequently:true});ctx.clearRect(0,0,TX,TY);
 const circum=Math.PI*p.w, sx=TX/circum, sy=TY/p.h;
 function wrapped(angle,y,rotation,draw){const cx=((.75+angle/360)%1+1)%1*TX,cy=y/100*TY;for(const x of [cx-TX,cx,cx+TX]){ctx.save();ctx.translate(x,cy);ctx.scale(sx,sy);ctx.rotate(rotation*Math.PI/180);draw(ctx);ctx.restore()}}
 if(imageCache){let ww=circum*p.imageSize/100,hh=ww*imageCache.height/imageCache.width;if(hh>p.h*.88){ww*=p.h*.88/hh;hh=p.h*.88}wrapped(p.imageAngle,p.imageY,p.imageRotate,c=>c.drawImage(imageCache,-ww/2,-hh/2,ww,hh))}
 if(p.text.trim()){const lines=p.text.split(/\r?\n/).slice(0,6);const font=fontInfo(p.textFont);wrapped(p.textAngle,p.textY,p.textRotate,c=>{c.font=font.weight+' '+p.textSize+'px '+fontStack(font);c.fillStyle=p.textColor;c.textAlign='center';c.textBaseline='middle';lines.forEach((line,i)=>c.fillText(line,0,(i-(lines.length-1)/2)*p.textSize*1.18,circum*.9))})}
 hasArtwork=!!(imageCache||p.text.trim());textureMask=null;textureShades=[];
 if(hasArtwork){const pixels=ctx.getImageData(0,0,TX,TY).data;textureMask=new Uint8Array(32*16);for(let y=0;y<TY;y++)for(let x=0;x<TX;x++)if(pixels[(y*TX+x)*4+3]>1)textureMask[(y>>5)*32+(x>>5)]=1;
 for(let i=0;i<9;i++){const c=document.createElement('canvas');c.width=TX;c.height=TY;const q=c.getContext('2d');q.drawImage(textureCanvas,0,0);const f=.52+i*.085;q.globalCompositeOperation='source-atop';q.fillStyle=f<1?'rgba(0,0,0,'+(1-f)+')':'rgba(255,255,255,'+(f-1)+')';q.fillRect(0,0,TX,TY);textureShades.push(c)}}
 uploadTexture();
}
function printChange(){p.text=$('printText').value.slice(0,120);p.textColor=$('printColor').value;p.textFont=$('printFont').value;refreshArtwork();persist();dirty=true}
$('printText').addEventListener('input',printChange);$('printColor').addEventListener('input',printChange);$('printFont').addEventListener('change',printChange);
$('clearText').onclick=()=>{p.text='';syncControls();refreshArtwork();persist();dirty=true};
$('removeImage').onclick=()=>{p.imageData='';$('uploadImage').value='';syncControls();refreshArtwork();persist();dirty=true};
$('uploadImage').addEventListener('change',async e=>{const file=e.target.files?.[0];if(!file)return;if(!['image/png','image/jpeg','image/webp'].includes(file.type)){tell('PNG, JPG, WEBP 이미지를 선택해 줘');return}try{const im=await createImageBitmap(file);const c=document.createElement('canvas'),sc=Math.min(1,768/Math.max(im.width,im.height));c.width=Math.max(1,Math.round(im.width*sc));c.height=Math.max(1,Math.round(im.height*sc));c.getContext('2d').drawImage(im,0,0,c.width,c.height);im.close();p.imageData=c.toDataURL('image/webp',.88);if(p.imageData.length>=2000000)p.imageData=c.toDataURL('image/webp',.65);syncControls();refreshArtwork();persist();dirty=true;tell('이미지를 컵 표면에 추가했어')}catch(e){tell('이미지를 읽을 수 없어')}});
$('downloadTexture').onclick=()=>{textureCanvas.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='MUG-001-wrap-preview.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);tell('곡면 인쇄 미리보기 도안을 저장했어')})};
function textureTouches(ua,ub,uc){if(!hasArtwork||!textureMask||ua[0]<0||ub[0]<0||uc[0]<0)return false;const x0=clamp(Math.floor(Math.min(ua[0],ub[0],uc[0])*32),0,31),x1=clamp(Math.floor(Math.max(ua[0],ub[0],uc[0])*32),0,31),y0=clamp(Math.floor(Math.min(ua[1],ub[1],uc[1])*16),0,15),y1=clamp(Math.floor(Math.max(ua[1],ub[1],uc[1])*16),0,15);for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(textureMask[y*32+x])return true;return false}
function drawDecal(ctx,a,b,c,ua,ub,uc,lum){
 const x0=ua[0]*TX,y0=ua[1]*TY,x1=ub[0]*TX,y1=ub[1]*TY,x2=uc[0]*TX,y2=uc[1]*TY;
 const dx1=x1-x0,dy1=y1-y0,dx2=x2-x0,dy2=y2-y0,det=dx1*dy2-dx2*dy1;if(Math.abs(det)<1e-7)return;
 const ax=((b[0]-a[0])*dy2-(c[0]-a[0])*dy1)/det,bx=((b[1]-a[1])*dy2-(c[1]-a[1])*dy1)/det,cx=((c[0]-a[0])*dx1-(b[0]-a[0])*dx2)/det,dx=((c[1]-a[1])*dx1-(b[1]-a[1])*dx2)/det;
 // Slightly overlap the software rasterizer's triangle clips to hide antialias seams.
 const mx=(a[0]+b[0]+c[0])/3,my=(a[1]+b[1]+c[1])/3;
 const dist=(v,w)=>Math.abs((w[0]-v[0])*(my-v[1])-(w[1]-v[1])*(mx-v[0]))/Math.max(.001,Math.hypot(w[0]-v[0],w[1]-v[1]));
 const expand=1+Math.min(1.1,.95/Math.max(.2,Math.min(dist(a,b),dist(b,c),dist(c,a))));
 const A=[mx+(a[0]-mx)*expand,my+(a[1]-my)*expand],B=[mx+(b[0]-mx)*expand,my+(b[1]-my)*expand],C=[mx+(c[0]-mx)*expand,my+(c[1]-my)*expand];
 ctx.save();ctx.beginPath();ctx.moveTo(A[0],A[1]);ctx.lineTo(B[0],B[1]);ctx.lineTo(C[0],C[1]);ctx.closePath();ctx.clip();ctx.transform(ax,bx,cx,dx,a[0]-ax*x0-cx*y0,a[1]-bx*x0-dx*y0);ctx.drawImage(textureShades[clamp(Math.round((lum-.52)/.085),0,8)]||textureCanvas,0,0);ctx.restore()
}
/* WebGL renderer with a smooth lathed body, a swept handle and soft ceramic lighting. */
const canvas=$('model'),drawing=$('drawing');
let gl=null,shaderProgram=null,buffers=null,shadersOK=false,artTexture=null;
function uploadTexture(){if(!shadersOK||!artTexture)return;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,artTexture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,textureCanvas)}
function shader(type,source){const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh}
function setupGL(){try{gl=canvas.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:true});if(!gl)return;
const vert=shader(gl.VERTEX_SHADER,`attribute vec3 aPosition; attribute vec3 aNormal; attribute vec2 aUV; varying vec2 vUV; uniform mat4 uMVP; varying vec3 vPosition; varying vec3 vNormal; void main(){vPosition=aPosition;vNormal=aNormal;vUV=aUV;gl_Position=uMVP*vec4(aPosition,1.0);}`);
const frag=shader(gl.FRAGMENT_SHADER,`precision mediump float; varying vec2 vUV; uniform sampler2D uArtwork; uniform float uHasArtwork; varying vec3 vPosition; varying vec3 vNormal; uniform vec3 uColor; uniform vec3 uEye; uniform float uGloss; uniform float uShadow; uniform float uWidth; void main(){if(uShadow>0.5){float d=length(vec2((vPosition.x-.15)/uWidth,vPosition.z/.69));float a=.19*exp(-d*d*3.0)*(1.0-smoothstep(.8,1.4,d));gl_FragColor=vec4(.23,.16,.10,a);return;} vec3 n=normalize(vNormal),viewDir=normalize(uEye-vPosition);vec3 l=normalize(vec3(-.55,1.4,1.05));float key=max(dot(n,l),0.0);float fill=max(dot(n,normalize(vec3(.8,.55,-1.0))),0.0);float fres=pow(1.0-max(dot(n,viewDir),0.0),3.0);float spec=pow(max(dot(n,normalize(l+viewDir)),0.0),mix(12.0,65.0,uGloss))*(.11+.34*uGloss);float noise=fract(sin(dot(floor(vPosition*380.0),vec3(12.9898,78.233,37.719)))*43758.5453);float cavity=.86+.14*smoothstep(.0,.30,vPosition.y);vec3 pigment=uColor;if(uHasArtwork>0.5 && vUV.x>=0.0 && vUV.y>=0.0){vec4 ink=texture2D(uArtwork,vUV);pigment=mix(pigment,ink.rgb,ink.a);}vec3 color=pigment*(.64+.41*key+.12*fill)*cavity+vec3(spec*.9+fres*.055+(noise-.5)*.018);color=clamp(color,0.0,1.0);gl_FragColor=vec4(color,1.0);}`);
shaderProgram=gl.createProgram();gl.attachShader(shaderProgram,vert);gl.attachShader(shaderProgram,frag);gl.linkProgram(shaderProgram);if(!gl.getProgramParameter(shaderProgram,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(shaderProgram));gl.useProgram(shaderProgram);buffers={pos:gl.createBuffer(),norm:gl.createBuffer(),index:gl.createBuffer(),shadow:gl.createBuffer(),shadowNorm:gl.createBuffer(),uv:gl.createBuffer()};artTexture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,artTexture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.clearColor(0,0,0,0);shadersOK=true;
}catch(e){console.warn('WebGL unavailable:',e);shadersOK=false}}
function uploadMesh(){if(!shadersOK||!geom)return;for(const [key,data] of [['pos',geom.pos],['norm',geom.norm],['uv',geom.uv]]){gl.bindBuffer(gl.ARRAY_BUFFER,buffers[key]);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW)}gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buffers.index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,geom.index,gl.DYNAMIC_DRAW);const v=3;gl.bindBuffer(gl.ARRAY_BUFFER,buffers.shadow);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-v,-.022,-v,v,-.022,-v,-v,-.022,v,v,-.022,-v,v,-.022,v,-v,-.022,v]),gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,buffers.shadowNorm);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(Array.from({length:6},()=>[0,1,0]).flat()),gl.STATIC_DRAW)}
function matMul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o}
function eyeMatrix(eye,target,up){const z=vectorNorm(sub(eye,target)),x=vectorNorm(cross(up,z)),y=cross(z,x),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1])}
function perspective(fov,aspect,near,far){const f=1/Math.tan(fov/2),nf=1/(near-far);return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*nf,-1,0,0,2*far*near*nf,0])}
function tone(hex,f){return 'rgb('+parseColor(hex).map(n=>Math.round(clamp(n*f,0,1)*255)).join(',')+')'}
function parseColor(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)}
function attrib(buffer,name,size=3){const loc=gl.getAttribLocation(shaderProgram,name);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,0,0)}
function renderGL(){const w=canvas.width,h=canvas.height,aspect=w/h;gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 const target=geom.bounds.min.map((a,i)=>(a+geom.bounds.max[i])/2),d=Math.max(3.4,(geom.bounds.max[0]-geom.bounds.min[0])*1.8,(geom.bounds.max[1]-geom.bounds.min[1])*2.15,(geom.bounds.max[2]-geom.bounds.min[2])*1.8)*(aspect<1?1/aspect:1)/zoom;
 const eye=[target[0]+d*Math.sin(azimuth)*Math.cos(elevation),target[1]+d*Math.sin(elevation),target[2]+d*Math.cos(azimuth)*Math.cos(elevation)];
 const mvp=matMul(perspective(.68,aspect,.1,30),eyeMatrix(eye,target,[0,1,0]));gl.useProgram(shaderProgram);
 const uni=name=>gl.getUniformLocation(shaderProgram,name);gl.uniformMatrix4fv(uni('uMVP'),false,mvp);gl.uniform3fv(uni('uEye'),eye);gl.uniform3fv(uni('uColor'),parseColor(colorInfo(p.color)[1]));gl.uniform1f(uni('uGloss'),p.finish/100);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,artTexture);gl.uniform1i(uni('uArtwork'),0);gl.uniform1f(uni('uHasArtwork'),hasArtwork?1:0);gl.uniform1f(uni('uWidth'),(p.w+visibleHandle(p)*.8)/120);
 gl.uniform1f(uni('uShadow'),1);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);attrib(buffers.shadow,'aPosition');attrib(buffers.shadowNorm,'aNormal');const uvLoc=gl.getAttribLocation(shaderProgram,'aUV');gl.disableVertexAttribArray(uvLoc);gl.vertexAttrib2f(uvLoc,-1,-1);gl.drawArrays(gl.TRIANGLES,0,6);gl.depthMask(true);gl.disable(gl.BLEND);
 gl.uniform1f(uni('uShadow'),0);attrib(buffers.pos,'aPosition');attrib(buffers.norm,'aNormal');attrib(buffers.uv,'aUV',2);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buffers.index);gl.drawElements(gl.TRIANGLES,geom.index.length,gl.UNSIGNED_SHORT,0);
}
function resize(){const rect=$('stage').getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2);for(const c of [canvas,drawing]){c.width=Math.max(1,Math.round(rect.width*dpr));c.height=Math.max(1,Math.round(rect.height*dpr))}dirty=true}
function renderDrawing(mode){const ctx=drawing.getContext('2d'),dpr=Math.min(window.devicePixelRatio||1,2),w=drawing.width/dpr,h=drawing.height/dpr;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
 const dims=$('showDims').checked;const s=Math.max(.5,Math.min((w-95)/(p.w+visibleHandle(p)+10),(h-120)/Math.max(p.h,p.w*(mode==='top'?1:.7)))*zoom);
 const x=w/2-(mode==='side'?0:visibleHandle(p)*s*.42),y=h/2+p.h*s*.46,r=p.w/2,surf=colorInfo(p.color)[1],rim=r*p.rim/100;
 function line(points,color='#8d7862',thick=1){ctx.strokeStyle=color;ctx.lineWidth=thick;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke()}
 function label(text,x,y){ctx.font='12px system-ui,sans-serif';ctx.fillStyle='#665746';ctx.textAlign='center';ctx.fillText(text,x,y)}
 function hdim(a,b,Y,text){line([[a,Y-5],[a,Y+5]]);line([[b,Y-5],[b,Y+5]]);line([[a,Y],[b,Y]]);label(text,(a+b)/2,Y-7)}
 function vdim(X,a,b,text){line([[X-5,a],[X+5,a]]);line([[X-5,b],[X+5,b]]);line([[X,a],[X,b]]);ctx.save();ctx.translate(X-9,(a+b)/2);ctx.rotate(-Math.PI/2);label(text,0,0);ctx.restore()}
 if(mode==='top'){const yc=h/2;if(p.handleOn){ctx.beginPath();ctx.ellipse(x+r*s*.78,yc,(p.handle+r*.22)*s,p.thick*s/2,0,0,2*Math.PI);ctx.fillStyle=surf;ctx.fill();ctx.strokeStyle='#a28f76';ctx.stroke();}for(const [rad,col] of [[r,surf],[rim,tone(surf,1.12)],[Math.max(0,rim-p.wall),tone(surf,.7)]]){ctx.beginPath();ctx.arc(x,yc,rad*s,0,2*Math.PI);ctx.fillStyle=col;ctx.fill();ctx.strokeStyle='#9d8b76';ctx.stroke()}if(dims){hdim(x-r*s,x+r*s,yc+r*s+25,'몸체 Ø '+p.w+' mm');hdim(x-rim*s,x+rim*s,yc-r*s-17,'입구 Ø '+fmt(rim*2)+' mm')}return}
 const handle=new Path2D(handlePath(p,x,y,s));ctx.lineCap='round';ctx.lineWidth=p.thick*s+1.5;ctx.strokeStyle='#9f876d';if(mode!=='side'&&p.handleOn)ctx.stroke(handle);ctx.lineWidth=p.thick*s;ctx.strokeStyle=surf;if(mode!=='side'&&p.handleOn)ctx.stroke(handle);
 const outline=new Path2D(mugPath(p,x,y,s));const grad=ctx.createLinearGradient(x-r*s,0,x+r*s,0);grad.addColorStop(0,tone(surf,1.12));grad.addColorStop(.38,surf);grad.addColorStop(1,tone(surf,.72));ctx.fillStyle=mode==='section'?tone(surf,.85):grad;ctx.fill(outline);ctx.strokeStyle='#9e886f';ctx.lineWidth=1.5;ctx.stroke(outline);
 if(mode==='section'){const inner=[];for(let i=0;i<=80;i++){const yy=mix(p.h,p.wall+1,i/80),a=deformPoint(p,profileAt(p,yy)-p.wall,yy,Math.PI);inner.push(a)}for(let i=0;i<=80;i++){const yy=mix(p.wall+1,p.h,i/80),a=deformPoint(p,profileAt(p,yy)-p.wall,yy,0);inner.push(a)}const path=inner.map((a,i)=>(i?'L ':'M ')+(x+a[0]*s)+' '+(y-a[1]*s)).join(' ')+' Z';ctx.fillStyle='#efe7da';ctx.fill(new Path2D(path));ctx.strokeStyle='#8d7862';ctx.stroke(new Path2D(path));const fillY=p.h-p.rimWave-5,il=deformPoint(p,profileAt(p,fillY)-p.wall,fillY,Math.PI),ir=deformPoint(p,profileAt(p,fillY)-p.wall,fillY,0);line([[x+il[0]*s,y-fillY*s],[x+ir[0]*s,y-fillY*s]],'#8d9b8d',1.5);label('사용 수위',x,y-fillY*s+15);if(dims)label('벽 두께 '+p.wall+'mm',x,y-(p.wall+1)*s-9)}
 if(dims){hdim(x-rim*s,x+rim*s,y-(p.h+p.rimWave)*s-23,'입구 '+fmt(geom.dim.rim)+' mm');hdim(x-r*s,x+r*s,y+25,'몸체 '+fmt(geom.dim.w)+' mm');vdim(Math.max(24,x-r*s-27),y-geom.dim.h*s,y,fmt(geom.dim.h)+' mm')}
}
/* Same-scale hand reference: an illustrative palm, calibrated from fingertip to wrist. */
let handLength=clamp(Number(readLocal('cup-hand-length-mm-v1',175))||175,130,220);
const handPhoto=new Image();
let handReady=false,handFailed=false;
const handCrop={x:.135,y:.015,w:.695,h:.885};
const handAspect=400*handCrop.w/(600*handCrop.h);
if($('handLength'))$('handLength').value=handLength;
handPhoto.onload=()=>{handReady=true;dirty=true};
handPhoto.onerror=()=>{handFailed=true;dirty=true};
if(window.CUP_HAND_REFERENCE)handPhoto.src=window.CUP_HAND_REFERENCE;else handFailed=true;
function setHandLength(v){if(!Number.isFinite(v))return;handLength=clamp(Math.round(v),130,220);if($('handLength'))$('handLength').value=handLength;writeLocal('cup-hand-length-mm-v1',handLength);dirty=true}
$('handLength')?.addEventListener('change',e=>setHandLength(e.target.valueAsNumber));
if($('resetHandLength'))$('resetHandLength').onclick=()=>setHandLength(175);
function compareLayout(w,h,span){
 const cupW=span[0]*60,cupH=span[1]*60,handW=handLength*handAspect,gap=18,total=cupW+gap+handW;
 const top=58,bottom=h-62,avail=Math.max(60,bottom-top);
 const scale=Math.max(.1,Math.min(Math.max(80,w-88)/total,avail/Math.max(cupH,handLength)));
 const left=(w-total*scale)/2,baseline=(top+bottom+Math.max(cupH,handLength)*scale)/2;
 return {scale,baseline,left,cupW,cupH,handW,cupCenter:left+cupW*scale/2,handX:left+(cupW+gap)*scale}
}
function drawCompareReference(ctx,w,h,c){
 const {scale,baseline,left,cupW,cupH,handW,cupCenter,handX}=c,handH=handLength*scale,handTop=baseline-handH;
 ctx.save();
 if(handReady){ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(handPhoto,handPhoto.naturalWidth*handCrop.x,handPhoto.naturalHeight*handCrop.y,handPhoto.naturalWidth*handCrop.w,handPhoto.naturalHeight*handCrop.h,handX,handTop,handW*scale,handH)}
 else{ctx.fillStyle='#76634d';ctx.font='12px system-ui';ctx.textAlign='center';ctx.fillText(handFailed?'손 이미지 불러오기 실패':'손 이미지 불러오는 중…',handX+handW*scale/2,baseline-handH/2)}
 ctx.fillStyle='#5c4835';ctx.font='600 14px system-ui,sans-serif';ctx.textAlign='center';
 ctx.fillText('컵 '+fmt(geom.dim.h)+' mm',cupCenter,baseline+23);ctx.fillText('손 '+handLength+' mm',handX+handW*scale/2,baseline+23);
 if($('showDims').checked){
  ctx.strokeStyle='#92816e';ctx.fillStyle='#695744';ctx.lineWidth=1;ctx.font='12px system-ui,sans-serif';
  const bar=(x,y1,y2,label)=>{ctx.beginPath();ctx.moveTo(x,y1);ctx.lineTo(x,y2);ctx.moveTo(x-4,y1);ctx.lineTo(x+4,y1);ctx.moveTo(x-4,y2);ctx.lineTo(x+4,y2);ctx.stroke();ctx.save();ctx.translate(x-8,(y1+y2)/2);ctx.rotate(-Math.PI/2);ctx.fillText(label,0,0);ctx.restore()};
  bar(Math.max(12,left-17),baseline-cupH*scale,baseline,fmt(cupH)+' mm');
  const hx=Math.min(w-12,handX+handW*scale+17);
  ctx.beginPath();ctx.moveTo(hx,handTop);ctx.lineTo(hx,baseline);ctx.moveTo(hx-4,handTop);ctx.lineTo(hx+4,handTop);ctx.moveTo(hx-4,baseline);ctx.lineTo(hx+4,baseline);ctx.stroke();
  ctx.save();ctx.translate(hx+12,(handTop+baseline)/2);ctx.rotate(-Math.PI/2);ctx.fillText(handLength+' mm',0,0);ctx.restore();
 }
 ctx.restore()
}
function selectView(next){view=next;document.querySelectorAll('#viewTabs button').forEach(b=>{const on=b.dataset.view===next;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on)});canvas.hidden=next!=='perspective'||!shadersOK;drawing.hidden=next==='perspective'&&shadersOK;$('stageHint').textContent=next==='perspective'?'드래그하여 회전 · 스크롤하여 확대':(next==='compare'?'동일 축척 · 손끝에서 손목까지 예시 길이':next==='section'?'단면 · 실제 내부 형상 및 벽 두께 근사':'치수 검토 · 스크롤하여 확대');$('autoRotate').hidden=next!=='perspective';if($('handCompareSettings'))$('handCompareSettings').hidden=next!=='compare';for(const id of ['zoomIn','zoomOut','homeView'])$(id).hidden=next==='compare';if(next!=='perspective'){rotating=false;$('autoRotate').classList.remove('selected')}dirty=true}
$('viewTabs').addEventListener('click',e=>{if(e.target.dataset.view)selectView(e.target.dataset.view)});$('showDims').onchange=()=>dirty=true;
$('autoRotate').onclick=()=>{rotating=!rotating;$('autoRotate').classList.toggle('selected',rotating)};$('zoomIn').onclick=()=>{zoom=clamp(zoom*1.12,.65,1.8);dirty=true};$('zoomOut').onclick=()=>{zoom=clamp(zoom/1.12,.65,1.8);dirty=true};$('homeView').onclick=()=>{azimuth=.40;elevation=.30;zoom=1;dirty=true};
$('stage').addEventListener('wheel',e=>{if(e.target.tagName!=='CANVAS'||view==='compare')return;e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.65,1.8);dirty=true},{passive:false});
let drag=null;for(const surface of [canvas,drawing]){surface.addEventListener('pointerdown',e=>{if(view!=='perspective')return;drag={x:e.clientX,y:e.clientY};surface.setPointerCapture(e.pointerId);rotating=false;$('autoRotate').classList.remove('selected')});surface.addEventListener('pointermove',e=>{if(!drag)return;azimuth+=(e.clientX-drag.x)*.012;elevation=clamp(elevation+(e.clientY-drag.y)*.009,-.35,1.38);drag={x:e.clientX,y:e.clientY};dirty=true});surface.addEventListener('pointerup',()=>drag=null);surface.addEventListener('pointercancel',()=>drag=null);}
$('capture').onclick=()=>{const source=canvas.hidden?drawing:canvas,out=document.createElement('canvas');out.width=source.width;out.height=source.height;const ctx=out.getContext('2d');ctx.fillStyle='#efe7d9';ctx.fillRect(0,0,out.width,out.height);ctx.drawImage(source,0,0);out.toBlob(blob=>{if(!blob){tell('이미지를 저장하지 못했어');return}const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='MUG-001-'+view+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);tell('이미지를 저장했어')})};
function update3DDims(){const el=$('dimensionBadge'),d=geom.dim;el.hidden=view!=='perspective'||!$('showDims').checked;el.textContent=fmt(d.w)+' × '+fmt(d.d)+' × '+fmt(d.h)+' mm · 입구 '+fmt(d.rim)+' mm'}
function renderSoftware(mode='perspective'){
 const ctx=drawing.getContext('2d'),dpr=Math.min(window.devicePixelRatio||1,2),w=drawing.width/dpr,h=drawing.height/dpr,aspect=w/h;
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
 const comparison=mode==='compare',ortho=mode!=='perspective',target=geom.bounds.min.map((a,i)=>(a+geom.bounds.max[i])/2),span=geom.bounds.max.map((a,i)=>a-geom.bounds.min[i]),dist=Math.max(3.4,span[0]*1.8,span[1]*2.15,span[2]*1.8)*(aspect<1?1/aspect:1)/zoom;
 let eye,up=[0,1,0];if(mode==='front'||comparison)eye=[target[0],target[1],target[2]+10];else if(mode==='side')eye=[target[0]+10,target[1],target[2]];else if(mode==='top'){eye=[target[0],target[1]+10,target[2]];up=[0,0,-1]}else eye=[target[0]+dist*Math.sin(azimuth)*Math.cos(elevation),target[1]+dist*Math.sin(elevation),target[2]+dist*Math.cos(azimuth)*Math.cos(elevation)];
 const zz=vectorNorm(sub(eye,target)),xx=vectorNorm(cross(up,zz)),yy=cross(zz,xx),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const cmp=comparison?compareLayout(w,h,span):null;const focal=h/2/Math.tan(.68/2),osc=cmp?cmp.scale*60:Math.max(15,Math.min((w-110)/Math.max(.1,mode==='side'?span[2]:span[0]),(h-115)/Math.max(.1,mode==='top'?span[2]:span[1])))*zoom;
 const project=v=>{const d=sub(v,eye),depth=-dot(d,zz),k=ortho?osc:focal/depth;return cmp?[cmp.cupCenter+dot(d,xx)*k,cmp.baseline-(v[1]-geom.bounds.min[1])*k,depth]:[w/2+dot(d,xx)*k,h/2-dot(d,yy)*k,depth]};
 const pix=[],vnorm=[],constColor=parseColor(colorInfo(p.color)[1]),light=vectorNorm([-.55,1.4,1.05]),fill=vectorNorm([.8,.55,-1]);
 for(let i=0;i<geom.pos.length;i+=3){const v=[geom.pos[i],geom.pos[i+1],geom.pos[i+2]],n=[geom.norm[i],geom.norm[i+1],geom.norm[i+2]];pix.push(project(v));const eyeDir=ortho?zz:vectorNorm(sub(eye,v)),hi=vectorNorm(light.map((a,k)=>a+eyeDir[k]));let lum=.64+.41*Math.max(dot(n,light),0)+.12*Math.max(dot(n,fill),0),spec=Math.pow(Math.max(dot(n,hi),0),12+p.finish*.53)*(.10+.34*p.finish/100);vnorm.push([lum,spec,dot(n,eyeDir)]);}
 if(!ortho){const a=project([.1,0,0]),shadowW=Math.max(14,focal*(p.w+visibleHandle(p)*.6)/120/a[2]),shadowH=shadowW*Math.max(.08,Math.sin(Math.max(elevation,.08)))*.65;
 ctx.save();ctx.translate(a[0],a[1]+2);ctx.scale(shadowW,shadowH);const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(69,43,24,.27)');g.addColorStop(1,'rgba(69,43,24,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();ctx.restore()}
 if(cmp){ctx.save();ctx.strokeStyle='#b5a58f';ctx.lineWidth=1;ctx.setLineDash([5,5]);ctx.beginPath();ctx.moveTo(Math.max(12,cmp.left-12),cmp.baseline);ctx.lineTo(Math.min(w-12,cmp.handX+cmp.handW*cmp.scale+12),cmp.baseline);ctx.stroke();ctx.restore()}
 const faces=[];for(let i=0;i<geom.index.length;i+=3){const ia=geom.index[i],ib=geom.index[i+1],ic=geom.index[i+2],a=pix[ia],b=pix[ib],c=pix[ic],na=vnorm[ia],nb=vnorm[ib],nc=vnorm[ic];
 if(na[2]+nb[2]+nc[2]<-.065)continue;
 const lum=(na[0]+nb[0]+nc[0])/3,spec=(na[1]+nb[1]+nc[1])/3;
 faces.push([a,b,c,(a[2]+b[2]+c[2])/3,lum,spec,ia,ib,ic])}
 faces.sort((a,b)=>b[3]-a[3]);ctx.lineJoin='round';ctx.lineWidth=.65;
 for(const [a,b,c,depth,lum,spec,ia,ib,ic] of faces){const color='rgb('+constColor.map(ch=>Math.round(clamp(ch*lum+spec,0,1)*255)).join(',')+')';ctx.fillStyle=color;ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(c[0],c[1]);ctx.closePath();ctx.fill();ctx.stroke();if(hasArtwork){const ua=[geom.uv[ia*2],geom.uv[ia*2+1]],ub=[geom.uv[ib*2],geom.uv[ib*2+1]],uc=[geom.uv[ic*2],geom.uv[ic*2+1]];if(textureTouches(ua,ub,uc))drawDecal(ctx,a,b,c,ua,ub,uc,lum)}}
 if(cmp){drawCompareReference(ctx,w,h,cmp)}else if(ortho&&$('showDims').checked){const all=pix.slice(0,geom.bodyCount),x0=Math.min(...all.map(a=>a[0])),x1=Math.max(...all.map(a=>a[0])),y0=Math.min(...all.map(a=>a[1])),y1=Math.max(...all.map(a=>a[1]));ctx.strokeStyle='#817468';ctx.fillStyle='#665746';ctx.lineWidth=1;ctx.font='12px system-ui';ctx.textAlign='center';const line=(ax,ay,bx,by)=>{ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke()};const X=Math.max(24,x0-25),Y=Math.min(h-48,y1+23);line(x0,Y,x1,Y);line(x0,Y-5,x0,Y+5);line(x1,Y-5,x1,Y+5);ctx.fillText('몸체 '+fmt(mode==='side'?geom.dim.d:geom.dim.w)+' mm',(x0+x1)/2,Y-7);line(X,y0,X,y1);line(X-5,y0,X+5,y0);line(X-5,y1,X+5,y1);ctx.save();ctx.translate(X-8,(y0+y1)/2);ctx.rotate(-Math.PI/2);ctx.fillText(fmt(mode==='top'?geom.dim.d:geom.dim.h)+' mm',0,0);ctx.restore()}
}
setupGL();update();renderSaved();selectView(view);resize();new ResizeObserver(resize).observe($('stage'));
function frame(){if(rotating&&view==='perspective'){azimuth+=.007;dirty=true}if(dirty&&geom){dirty=false;if(view==='perspective'){if(shadersOK)renderGL();else renderSoftware()}else if(view==='section')renderDrawing(view);else renderSoftware(view);update3DDims()}requestAnimationFrame(frame)}requestAnimationFrame(frame);
