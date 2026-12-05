'use strict';
const $=id=>document.getElementById(id);
const mint='#72f2ce',amber='#ffd486',ocean='#6898c7',land='#477c85';
const cities={
 van:['バンクーバー',-123,49],sf:['米国西海岸',-122,37],la:['ロサンゼルス',-118,34],
 dal:['米国中部',-97,33],ny:['米国東海岸',-74,41],mia:['マイアミ',-80,26],
 mex:['メキシコ',-99,19],bog:['コロンビア',-74,5],sao:['ブラジル',-47,-24],bue:['アルゼンチン',-58,-35],
 lis:['ポルトガル',-9,39],lon:['英国',-1,52],fra:['ドイツ',9,51],mad:['スペイン',-4,40],
 pmo:['イタリア',14,38],cai:['エジプト',31,30],nai:['ケニア',40,-3],jnb:['南アフリカ',27,-33],lag:['ナイジェリア',4,6],
 mum:['インド',73,19],sin:['シンガポール',104,2],hkg:['香港',114,22],tw:['台湾',121,25],tyo:['日本',140,36],sel:['韓国',127,37],
 syd:['豪州',151,-34],per:['パース',116,-32],akl:['ニュージーランド',174,-37]
};
const links='van-sf sf-la sf-dal dal-ny dal-mia dal-mex mex-bog ny-mia ny-lon ny-lis mia-bog mia-sao bog-sao sao-bue sao-lis sao-jnb lon-fra lon-lis lis-mad mad-fra fra-pmo mad-pmo pmo-cai lis-lag lag-jnb cai-nai nai-jnb cai-mum nai-mum mum-sin sin-hkg sin-per sin-syd hkg-tw hkg-sel tw-tyo sel-tyo tyo-van tyo-sf tyo-la tyo-syd syd-per syd-akl la-akl'.split(' ').map(s=>s.split('-'));
const cables=new Set('ny-lon ny-lis mia-sao sao-lis sao-jnb lis-lag cai-mum nai-mum mum-sin sin-hkg sin-per sin-syd hkg-tw hkg-sel tw-tyo sel-tyo tyo-van tyo-sf tyo-la tyo-syd syd-akl la-akl'.split(' '));
const routes={sf:['tyo','sf'],fra:['tyo','tw','hkg','sin','mum','cai','pmo','fra'],syd:['tyo','tw','hkg','sin','syd'],sao:['tyo','la','sf','dal','mia','sao'],jnb:['tyo','tw','hkg','sin','mum','nai','jnb']};
const continents=[
 [[-167,64],[-149,70],[-121,73],[-102,71],[-88,75],[-60,60],[-52,48],[-68,44],[-81,27],[-96,18],[-82,9],[-90,13],[-108,25],[-119,34],[-129,49],[-148,58]],
 [[-80,9],[-68,12],[-49,3],[-35,-8],[-44,-24],[-54,-34],[-66,-55],[-76,-45],[-72,-22],[-80,-7]],
 [[-73,78],[-48,82],[-24,73],[-36,60],[-54,63]],
 [[-11,36],[-10,52],[5,58],[17,68],[42,72],[69,69],[107,76],[141,70],[169,67],[178,55],[150,54],[131,42],[122,25],[108,10],[103,2],[96,8],[91,21],[80,8],[70,22],[57,27],[51,13],[43,12],[34,30],[30,39],[17,39],[6,45],[-3,43]],
 [[-17,15],[-10,31],[7,37],[24,34],[33,30],[43,12],[51,9],[43,-13],[32,-24],[20,-35],[11,-30],[9,-14],[1,4],[-12,5]],
 [[112,-22],[121,-15],[133,-12],[146,-18],[154,-27],[146,-39],[132,-33],[114,-35]],
 [[130,32],[138,37],[146,45],[141,34],[134,30]],[[96,5],[111,-6],[123,-8],[141,-7],[150,-5],[145,-10],[110,-11],[100,-4]],
 [[166,-46],[175,-43],[179,-36],[175,-38],[168,-44]]
];
const px=x=>20+(x+180)*2, py=y=>18+(82-y)*2.2;
const edge=(a,b)=>{let [,x,y]=cities[a], [,u,v]=cities[b];
 if(Math.abs(x-u)>180){if(x<u)[x,y,u,v]=[u,v,x,y];const mid=y+(v-y)*(180-x)/(u+360-x);return 'M'+px(x)+' '+py(y)+' L740 '+py(mid)+' M20 '+py(mid)+' L'+px(u)+' '+py(v);}
 return 'M'+px(x)+' '+py(y)+' L'+px(u)+' '+py(v);
};
const path=(d,stroke,width,op=1,cls='')=>'<path class="'+cls+'" d="'+d+'" fill="none" stroke="'+stroke+'" stroke-width="'+width+'" opacity="'+op+'" stroke-linecap="round"/>';
const label=(x,y,s,size=18,align='middle')=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" text-anchor="'+align+'">'+s+'</text>';
const dot=(x,y,r,fill,stroke='#081828')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="2"/>';
const field=(x,y,w,h)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="14" fill="#142b40" stroke="#3c5d76"/>';
const node=(x,y,s,sub)=>field(x-66,y-30,132,60)+label(x,y-2,s,19)+label(x,y+19,sub,14);
const proximity={
 local:{n:[[105,69,'PC','教室'],[105,171,'タブレット','教室'],[105,272,'先生のPC','教室'],[310,171,'Wi-Fi','アクセスポイント'],[510,171,'学校','校内ネットワーク'],[680,171,'校外へ','接続事業者']],l:[[0,3],[1,3],[2,3],[3,4],[4,5]],text:'まずは教室。複数の端末がWi-Fiにつながり、学校のネットワークから校外へ。'},
 region:{n:[[90,73,'学校','校内ネットワーク'],[90,180,'家庭','家庭内ネットワーク'],[90,286,'職場','社内ネットワーク'],[287,126,'事業者 A','アクセス網'],[287,262,'事業者 B','アクセス網'],[480,179,'接続拠点','ネットワーク同士'],[660,83,'国内へ','別の地域'],[660,277,'世界へ','国際回線']],l:[[0,3],[1,3],[2,4],[3,5],[4,5],[5,6],[5,7]],text:'学校の外へ。学校・家庭・職場の先で、異なる事業者のネットワーク同士がつながる。'}
};
let scale='local',hop=0,timer=0;
const chosen=()=>routes[$('place').value]||routes.sf;
function stopRoute(){clearInterval(timer);timer=0;$('replay').textContent='▶ 自動で追う';}
function draw(){
 $('world-controls').hidden=scale!=='world';
 for(const b of document.querySelectorAll('[data-scale]'))b.setAttribute('aria-pressed',b.dataset.scale===scale);
 const diagram=$('net-diagram');
 if(scale!=='world'){
  const {n,l,text}=proximity[scale];
  diagram.innerHTML=l.map(([a,b])=>path('M'+n[a][0]+' '+n[a][1]+' L'+n[b][0]+' '+n[b][1],ocean,4)).join('')+
   n.map(([x,y,s,sub])=>node(x,y,s,sub)).join('')+
   label(380,330,scale==='local'?'校内ネットワーク → 校外':'学校・家庭・職場 → 事業者同士 → 国内や世界',17);
  $('world-status').textContent=text;$('route-path').textContent='';return;
 }
 const route=chosen();let g='';
 for(const latitude of [-45,-20,5,30,55,80])g+=path('M20 '+py(latitude)+' H740','#315269',1,.55);
 for(const longitude of [-180,-120,-60,0,60,120,180])g+=path('M'+px(longitude)+' 15 V322','#315269',1,.5);
 for(const c of continents)g+='<polygon points="'+c.map(([x,y])=>px(x)+','+py(y)).join(' ')+'" fill="#203c47" stroke="#476170" stroke-width="1"/>';
 for(const [a,b] of links){const sea=cables.has(a+'-'+b);g+=path(edge(a,b),sea?ocean:land,sea?2.4:1.9,.66);}
 for(let i=1;i<=hop;i++)g+=path(edge(route[i-1],route[i]),mint,i===hop?4.8:3.5,i===hop?1:.84,i===hop?'route':'');
 for(const [id,[name,lon,lat]] of Object.entries(cities)){
  const x=px(lon),y=py(lat),current=route[hop]===id,end=route.at(-1)===id;
  g+=dot(x,y,current?7:end?5:3,current?mint:end?amber:'#cbe6f9');
 }
 const shown=[...new Set([route[0],route.at(-1),route[hop]])];
 for(const id of shown){
  const [name,x,y]=cities[id];g+=label(px(x)+(x>148?-8:8),py(y)+(id==='tyo'?-14:21),name,16,x>148?'end':'start');
 }
 g+=path('M36 333 h27',ocean,3)+label(71,338,'海を越える接続',14,'start')+path('M220 333 h27',land,3)+label(255,338,'地域間の接続',14,'start')+path('M409 333 h27',mint,4)+label(445,338,'選んだ通信の道',14,'start');
 diagram.innerHTML=g;
 $('hop').textContent=hop===route.length-1?'最初から':'次の中継へ';
 $('world-status').textContent=hop===0?'日本から出発。青や緑の線が、世界各地のネットワークを結んでいる。':hop===route.length-1?'到着！ この例では '+hop+' 区間を通った。':'中継 '+hop+' / '+(route.length-1)+'：'+cities[route[hop]][0]+' に到着。';
 $('route-path').textContent=route.slice(0,hop+1).map(id=>cities[id][0]).join(' → ');
}
for(const b of document.querySelectorAll('[data-scale]'))b.addEventListener('click',()=>{stopRoute();scale=b.dataset.scale;hop=0;draw();});
$('place').addEventListener('change',()=>{stopRoute();hop=0;draw();});
$('hop').addEventListener('click',()=>{stopRoute();hop=(hop+1)%chosen().length;draw();});
$('replay').addEventListener('click',()=>{
 if(timer){stopRoute();return;}
 hop=0;draw();$('replay').textContent='■ 停止';
 timer=setInterval(()=>{hop++;draw();if(hop>=chosen().length-1)stopRoute();},690);
});
draw();

// Some HEIF writers include a nonzero TIFF offset in their Exif item.
// Read the HEIF item table locally, then pass only the TIFF payload to exifr.
async function heifGps(blob){
 if(blob.size>96*1024*1024)return;
 const signature=new Uint8Array(await blob.slice(0,12).arrayBuffer());
 if(signature.length<12||String.fromCharCode(...signature.slice(4,8))!=='ftyp')return;
 const bytes=new Uint8Array(await blob.arrayBuffer()), d=new DataView(bytes.buffer);
 const name=p=>String.fromCharCode(...bytes.subarray(p,p+4));
 function number(p,n,end){
  if(n>8||p<0||p+n>end)throw Error('HEIF bounds');
  let val=0;for(let i=0;i<n;i++)val=val*256+bytes[p+i];
  if(!Number.isSafeInteger(val))throw Error('HEIF size');
  return val;
 }
 function* boxes(start,end){
  for(let p=start;p+8<=end;){
   let length=d.getUint32(p),header=8;
   if(length===1){header=16;length=number(p+8,8,end);}
   if(length===0)length=end-p;
   if(length<header||p+length>end)break;
   yield {type:name(p+4),start:p+header,end:p+length};p+=length;
  }
 }
 const meta=[...boxes(0,bytes.length)].find(b=>b.type==='meta');
 if(!meta)return;
 const inner=[...boxes(meta.start+4,meta.end)];
 const info=inner.find(b=>b.type==='iinf'),loc=inner.find(b=>b.type==='iloc'),idat=inner.find(b=>b.type==='idat');
 if(!info||!loc)return;
 const items=new Set();
 for(const entry of boxes(info.start+(bytes[info.start]===0?6:8),info.end)){
  const ver=bytes[entry.start],idLen=ver===2?2:ver===3?4:0;
  if(entry.type==='infe'&&idLen&&entry.start+10+idLen<=entry.end&&name(entry.start+6+idLen)==='Exif')items.add(number(entry.start+4,idLen,entry.end));
 }
 if(!items.size)return;
 let p=loc.start;const version=bytes[p];if(version>2)return;
 p+=4;const sizes=number(p++,1,loc.end),more=number(p++,1,loc.end),offLen=sizes>>4,lenLen=sizes&15,baseLen=more>>4,indexLen=version?more&15:0;
 const read=n=>{const x=number(p,n,loc.end);p+=n;return x;};
 const count=read(version<2?2:4);
 for(let i=0;i<count;i++){
  const id=read(version<2?2:4),method=version?read(2)&15:0,dataRef=read(2),base=read(baseLen),extents=read(2);
  const supported=items.has(id)&&dataRef===0&&(method===0||(method===1&&idat));
  const parts=[];let total=0;
  for(let j=0;j<extents;j++){
   read(indexLen);const offset=read(offLen),length=read(lenLen);
   if(!supported||length===0)continue;
   const begin=base+offset+(method===1?idat.start:0),end=begin+length,cap=method===1?idat.end:bytes.length;
   if(Number.isSafeInteger(end)&&begin>=0&&end<=cap&&total+length<=4*1024*1024){parts.push(bytes.subarray(begin,end));total+=length;}
  }
  if(total<12)continue;
  const payload=new Uint8Array(total);let pos=0;
  for(const part of parts){payload.set(part,pos);pos+=part.length;}
  const at=4+new DataView(payload.buffer).getUint32(0);
  for(const start of [at,at+6,4,10]){
   const t=String.fromCharCode(...payload.subarray(start,start+4));
   if(t!=='II*\u0000'&&t!=='MM\u0000*')continue;
   const tags=await exifr.gps(payload.slice(start));if(tags)return tags;
  }
 }
}

let currentUrl='',request=0,samplePromise;
function resetPicture(){
 if(currentUrl){URL.revokeObjectURL(currentUrl);currentUrl='';}
 $('preview').hidden=true;$('preview').removeAttribute('src');$('preview').alt='';
 $('coordinates').hidden=$('map-out').hidden=$('map-note').hidden=true;
 $('map-out').removeAttribute('href');$('lat').textContent=$('lon').textContent=$('gps-detail').textContent='';
}
$('preview').addEventListener('error',()=>{$('preview').hidden=true;});
function clearPicture(){
 request++;resetPicture();$('picture').value='';
 $('photo-name').textContent='教材画像から始められます。';
 $('gps-status').textContent='画像を選ぶと、ファイル内のExif GPSを確認します。';
 $('clear-photo').hidden=true;
}
$('clear-photo').addEventListener('click',clearPicture);
async function showPicture(source,name,alt){
 const id=++request;
 resetPicture();$('clear-photo').hidden=false;$('photo-name').textContent=name;
 $('gps-status').textContent='Exif GPSを読み取り中…';
 try{
  const blob=await source;if(id!==request)return;
  if(!blob.size)throw Error('empty');
  currentUrl=URL.createObjectURL(blob);$('preview').alt=alt;$('preview').src=currentUrl;$('preview').hidden=false;
  if(!window.exifr){$('gps-status').textContent='読み取り機能を読み込めませんでした。ページを開き直してください。';return;}
  let tags;
  try{tags=await exifr.gps(blob);}catch(error){
   if(!/\.(heic|heif)$/i.test(name)&&!/^image\/hei[cf]/i.test(blob.type))throw error;
  }
  if(!Number.isFinite(tags?.latitude)||!Number.isFinite(tags?.longitude))tags=(await heifGps(blob))||tags;
  if(id!==request)return;
  if(!tags||!Number.isFinite(tags.latitude)||!Number.isFinite(tags.longitude)||Math.abs(tags.latitude)>90||Math.abs(tags.longitude)>180){
   $('gps-status').textContent='読み取れるExif GPS座標はありません。';
   $('gps-detail').textContent='座標が記録されていない、共有時に消えた、または対応外の保存方法の可能性があります。';
   return;
  }
  const lat=String(tags.latitude),lon=String(tags.longitude);
  $('lat').textContent=lat;$('lon').textContent=lon;
  $('coordinates').hidden=$('map-out').hidden=$('map-note').hidden=false;
  $('gps-status').textContent='Exif GPSの緯度・経度が見つかった！';
  $('gps-detail').textContent='ファイルに保存された度・分・秒を、地図に入れられる小数の座標に換算しました。';
  $('map-out').href='https://www.openstreetmap.org/?mlat='+encodeURIComponent(lat)+'&mlon='+encodeURIComponent(lon)+'#map=17/'+lat+'/'+lon;
 }catch{
  if(id!==request)return;
  $('gps-status').textContent='このファイルからはExif GPSを読み取れませんでした。';
  $('gps-detail').textContent='オリジナルのJPEG・PNG・HEIC/HEIF・TIFFで試してください。';
 }
}
$('picture').addEventListener('change',e=>{
 const file=e.target.files[0];e.target.value='';if(file)showPicture(file,file.name,'選んだ写真のプレビュー');
});
function sampleJpeg(){
 if(!samplePromise)samplePromise=new Promise((resolve,reject)=>{
  const canvas=document.createElement('canvas');canvas.width=640;canvas.height=310;
  const c=canvas.getContext('2d'),sky=c.createLinearGradient(0,0,0,230);
  sky.addColorStop(0,'#155e9a');sky.addColorStop(1,'#89d1ca');c.fillStyle=sky;c.fillRect(0,0,640,310);
  c.fillStyle='#ffdf83';c.beginPath();c.arc(500,76,31,0,Math.PI*2);c.fill();
  for(const [color,points] of [['#407680',[[0,185],[118,88],[220,174],[310,109],[415,195],[560,118],[640,180],[640,310],[0,310]]],['#214e54',[[0,264],[130,179],[227,243],[350,158],[497,257],[640,189],[640,310],[0,310]]]]){
   c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();
  }
  c.fillStyle='#092031c9';c.fillRect(0,252,640,58);c.fillStyle='#fff';c.font='bold 24px sans-serif';c.fillText('教材イラスト / SAMPLE',22,289);
  canvas.toBlob(blob=>blob?resolve(blob):reject(Error('JPEG')), 'image/jpeg',.9);
 });
 return samplePromise;
}
async function addSampleGps(jpeg){
 // Valid JPEG APP1 Exif, little-endian TIFF, GPS IFD with 4 fields.
 const exif=new Uint8Array(138), dv=new DataView(exif.buffer);
 exif.set([255,225,0,136,69,120,105,102,0,0,73,73,42,0,8,0,0,0]);
 const base=10,u16=(o,n)=>dv.setUint16(base+o,n,true),u32=(o,n)=>dv.setUint32(base+o,n,true);
 const entry=(o,tag,type,count,value)=>{u16(o,tag);u16(o+2,type);u32(o+4,count);u32(o+8,value);};
 u16(8,1);entry(10,0x8825,4,1,26);u32(22,0);
 u16(26,4);entry(28,1,2,2,78);entry(40,2,5,3,80);entry(52,3,2,2,69);entry(64,4,5,3,104);
 // The fixture represents a public landmark.
 [[80,36,1],[88,33,1],[96,4464,100],[104,136,1],[112,39,1],[120,4374,100]].forEach(([o,p,q])=>{dv.setUint32(base+o,p,true);dv.setUint32(base+o+4,q,true);});
 return new Blob([jpeg.slice(0,2),exif,jpeg.slice(2)],{type:'image/jpeg'});
}
$('sample-on').addEventListener('click',()=>showPicture(sampleJpeg().then(addSampleGps),'教材画像・GPSあり（座標は公開施設「兼六園」付近に設定）','教材用の山のイラスト'));
$('sample-off').addEventListener('click',()=>showPicture(sampleJpeg(),'教材画像・GPSなし','教材用の山のイラスト'));
