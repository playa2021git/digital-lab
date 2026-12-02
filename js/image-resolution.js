import {binary, bytes, canvas, catURL, clamp, loadImage, number, options, pixelBytes, point, readImage, toBlob} from './utils.js';
export const samples = [['cat','猫（生成見本）'],['flower','花'],['landscape','風景'],['building','建築物'],['food','食べ物'],['gradient','グラデーション'],['chart','カラーチャート'],['text','細かな文字']];
export async function sampleImage(kind) {
  if (kind === 'cat') return loadImage(catURL);
  const image = canvas(3840,2160);
  const g = image.getContext('2d');
  g.scale(4,4);
  const gradient = g.createLinearGradient(0,0,960,540);
  gradient.addColorStop(0,'#11223d'); gradient.addColorStop(.5,'#388693'); gradient.addColorStop(1,'#ffd495');
  g.fillStyle = gradient; g.fillRect(0,0,960,540);
  function circle(x,y,r,color) { g.beginPath(); g.fillStyle=color; g.arc(x,y,r,0,Math.PI*2); g.fill(); }
  if (kind === 'flower') {
    for (let k=0;k<11;k++) {
      const x=130+k*74; const y=220+80*Math.sin(k*2.8); const r=24+(k%4)*9;
      g.strokeStyle='#72b48a'; g.lineWidth=5; g.beginPath(); g.moveTo(x,540); g.quadraticCurveTo(x+25,y+80,x,y); g.stroke();
      for (let i=0;i<7;i++) circle(x+r*Math.cos(i*.9),y+r*Math.sin(i*.9),r*.68,['#de779d','#f2b2b2','#f5a35b'][k%3]);
      circle(x,y, r*.58,'#f8d47a');
    }
  } else if (kind === 'landscape') {
    circle(706,170,82,'#ffd597');
    for (let layer=0;layer<4;layer++) {
      g.beginPath(); g.moveTo(0,540);
      for (let x=0;x<=960;x+=4) g.lineTo(x,295+layer*55+Math.sin(x/(58+layer*13)+layer)*50+Math.sin(x/25+layer)*15);
      g.lineTo(960,540); g.fillStyle=['#647c9d','#417d8b','#265b69','#183c55'][layer]; g.fill();
    }
  } else if (kind === 'building') {
    for (let i=0;i<9;i++) {
      const x=i*105+10, height=180+(i*173)%310;
      g.fillStyle=['#172a47','#294762','#355973'][i%3]; g.fillRect(x,540-height,95,height);
      g.fillStyle='#f0c788';
      for (let y=555-height;y<525;y+=24) for(let a=0;a<4;a++) if((a+i+y/24|0)%3)g.fillRect(x+9+a*20,y,10,10);
    }
  } else if (kind === 'food') {
    circle(480,270,246,'#e7e9df'); circle(480,270,212,'#b66740'); circle(480,270,192,'#eda84c');
    for(let i=0;i<48;i++){
      const angle=i*2.39996, r=Math.sqrt(i/48)*175;
      circle(480+Math.cos(angle)*r,270+Math.sin(angle)*r,i%2?10:16,i%2?'#418a60':'#b64134');
    }
  } else if (kind === 'chart') {
    for(let y=0;y<8;y++) for(let x=0;x<16;x++){g.fillStyle=`hsl(${x*22.5} 75% ${10+y*11}%)`;g.fillRect(x*60,y*67.5,60,67.5);}
  } else if (kind === 'text') {
    g.fillStyle='#fff'; g.fillRect(36,32,888,476); g.fillStyle='#11223d';
    [52,36,26,18,15,12,9,7,5,3].forEach((size,i)=>{g.font=`${size}px sans-serif`;g.fillText(`デジタル実験室 DIGITAL LAB · ABC 0123456789 · ${size} px`,63,105+i*39);});
  }
  return image;
}
const sizes = [[3840,2160],[1920,1080],[1280,720],[640,360],[320,180],[160,90],[80,45],[32,18],[16,9],[8,8]];
export function mount(root, signal) {
  root.innerHTML = `<section class="panel stack"><div class="controls"><label>見本画像<select id="sample">${options(samples,'cat')}</select></label><label>画像を読み込む<br><input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif"></label><label>変換解像度<select id="resolution">${options([...sizes.map(([w,h],i)=>[i,`${w}×${h}${['（4K）','（Full HD）','（HD）'][i]??''}`]),['custom','自由入力']],0)}</select></label><label><input id="ratio" type="checkbox" checked> 元画像の比率を維持</label></div>
  <div class="controls" id="custom" hidden><label>横の画素数<input id="width" type="number" min="1" max="3840" value="640"></label><label>縦の画素数<input id="height" type="number" min="1" max="3840" value="360"></label></div><p id="image-status" class="hint" role="status"></p></section>
  <div class="split"><section class="panel"><h2>元画像 <small id="source-size" class="muted"></small></h2><canvas class="display-canvas microscope" width="800" height="450" tabindex="0" aria-label="元画像"></canvas></section><section class="panel"><h2>変換後 <small id="target-size" class="muted"></small></h2><canvas class="display-canvas microscope" width="800" height="450" tabindex="0" aria-label="変換後の画素を選択"></canvas></section></div>
  <section class="panel stack"><div class="controls"><button id="less" aria-label="縮小">−</button><label>倍率 <output id="zoom-value"></output><input id="zoom" type="range" min="0" max="11" step=".05" value="0"></label><button id="more" aria-label="拡大">＋</button><button id="left" aria-label="左へ移動">←</button><button id="up" aria-label="上へ移動">↑</button><button id="down" aria-label="下へ移動">↓</button><button id="right" aria-label="右へ移動">→</button><label><input id="grid" type="checkbox" checked> 画素格子</label><label><input id="smooth" type="checkbox"> 滑らかに拡大</label></div><output id="pixel" class="readout">変換後の画素を選択すると値が表示されます。</output><output id="pixel-data" class="stats" aria-label="画素データ量"></output></section>
  <section class="panel stack"><h2>生成ファイルのサイズ</h2><output id="file-data" class="readout"></output><p class="hint">画素データはRGB 24ビットとして計算します。ヘッダー、パレット、行パディングは含みません。変換ファイルの形式はPNGです。</p></section>`;
  const get = id => root.querySelector('#'+id);
  const views = [...root.querySelectorAll('canvas')];
  const target = canvas(1,1);
  let source, sourceBytes, fitted, selection, loading=0, revision=0, timer;
  let center = [.5,.5];
  const zoom = () => 2**+get('zoom').value;
  function geometry(view, image) {
    const scale = Math.min(view.width/image.width,view.height/image.height)*zoom();
    return [view.width/2-center[0]*image.width*scale,view.height/2-center[1]*image.height*scale,scale];
  }
  function draw() {
    if (!source || !fitted) return;
    get('zoom-value').textContent = `×${number(zoom())}`;
    for(const [index,view] of views.entries()) {
      const image=index?target:source, ctx=view.getContext('2d');
      const [x,y,scale]=geometry(view,image);
      ctx.fillStyle='#08121e'; ctx.fillRect(0,0,view.width,view.height);
      ctx.imageSmoothingEnabled = get('smooth').checked || (index===0 && scale<1);
      ctx.drawImage(image,x,y,image.width*scale,image.height*scale);
      if(get('grid').checked && scale>=7) {
        ctx.save();ctx.beginPath();ctx.rect(x,y,image.width*scale,image.height*scale);ctx.clip();ctx.beginPath();
        for(let i=((x%scale)+scale)%scale;i<view.width;i+=scale){ctx.moveTo(i,0);ctx.lineTo(i,view.height);}
        for(let j=((y%scale)+scale)%scale;j<view.height;j+=scale){ctx.moveTo(0,j);ctx.lineTo(view.width,j);}
        ctx.strokeStyle='#d4fff97c';ctx.stroke();ctx.restore();
      }
      if(index && selection) {ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.strokeRect(x+selection[0]*scale,y+selection[1]*scale,scale,scale);ctx.lineWidth=1;}
    }
  }
  function size(preferHeight=false) {
    const choice=get('resolution').value, ratio=source.width/source.height;
    let dims=choice==='custom'?[clamp(Math.round(+get('width').value||1),1,3840),clamp(Math.round(+get('height').value||1),1,3840)]:[...sizes[+choice]];
    if(get('ratio').checked) {
      if (choice==='custom' && preferHeight) dims=[Math.max(1,Math.round(dims[1]*ratio)),dims[1]];
      else if (choice==='custom') dims=[dims[0],Math.max(1,Math.round(dims[0]/ratio))];
      else if(dims[0]/dims[1]>ratio) dims[0]=Math.max(1,Math.round(dims[1]*ratio));
      else dims[1]=Math.max(1,Math.round(dims[0]/ratio));
    }
    if(Math.max(...dims)>3840) dims=dims.map(v=>Math.max(1,Math.round(v*3840/Math.max(...dims))));
    if(choice==='custom' && get('ratio').checked) get(preferHeight?'width':'height').value = dims[preferHeight?0:1];
    return dims;
  }
  function process(preferHeight=false) {
    get('custom').hidden=get('resolution').value!=='custom';
    if(!source) return;
    const seq=++revision;
    [target.width,target.height]=size(preferHeight);
    const ctx=target.getContext('2d',{willReadFrequently:true});
    ctx.fillStyle='#fff'; ctx.fillRect(0,0,target.width,target.height);
    ctx.imageSmoothingQuality='high'; ctx.drawImage(source,0,0,target.width,target.height);
    const raw=pixelBytes(target.width,target.height,24), original=pixelBytes(source.width,source.height,24);
    get('source-size').textContent=`${source.width} × ${source.height}`;
    get('target-size').textContent=`${target.width} × ${target.height}`;
    get('pixel-data').innerHTML=`<span>横 <strong>${number(target.width)}</strong></span><span>縦 <strong>${number(target.height)}</strong></span><span>総画素数 <strong>${number(target.width*target.height)}</strong></span><span>24 bit/画素</span><span>非圧縮 <strong>${bytes(raw)}</strong>（元画像の ${number(raw/original*100)}%）</span>`;
    get('file-data').textContent='PNGを生成中…';
    selection=null; get('pixel').textContent='変換後の画素を選択すると値が表示されます。';
    fitted=true; draw();
    clearTimeout(timer);
    timer=setTimeout(async()=>{
      try {
        const blob=await toBlob(target);
        if(seq!==revision || signal.aborted)return;
        get('file-data').textContent=`生成PNG ${bytes(blob.size)} ／ 元ファイル ${sourceBytes ? bytes(sourceBytes) + '（' + number(blob.size/sourceBytes*100) + '%）' : 'なし（描画した見本）'}`;
      } catch (error) {if(seq===revision && !signal.aborted)get('file-data').textContent=error.message;}
    },150);
  }
  async function load(file) {
    const seq=++loading;
    get('image-status').textContent='読み込み中…';
    let image;
    try {
      const kind=get('sample').value;
      image=await (file?readImage(file):sampleImage(kind));
      if(seq!==loading || signal.aborted){image.close?.();return;}
      let length=file?.size;
      if(!file && kind==='cat') length=(await (await fetch(catURL)).blob()).size;
      if(seq!==loading || signal.aborted){image.close?.();return;}
      source?.close?.();source=image;sourceBytes=length;center=[.5,.5];get('zoom').value=0;
      if(file)root.querySelector('input[type=file]').setAttribute('title',file.name);
      get('image-status').textContent=kind==='cat'&&!file?'猫は生成した仮画像です。元解像度は画像上部に表示しています。':'画像は端末内で処理します。';
      process();
    } catch(error){if(seq===loading && !signal.aborted)get('image-status').textContent=error.message;}
  }
  function selectPixel(x,y) {
    const view=views[1], [left,top,s]=geometry(view,target);
    const u=Math.floor((x-left)/s),v=Math.floor((y-top)/s);
    if(u<0||v<0||u>=target.width||v>=target.height)return;
    selection=[u,v];
    const rgb=[...target.getContext('2d').getImageData(u,v,1,1).data.slice(0,3)];
    get('pixel').textContent=`座標 (${u}, ${v}) ／ RGB (${rgb.join(', ')}) ／ ${rgb.map(value=>binary(value)).join(' ')}`;
    draw();
  }
  function changeZoom(value,view,x,y) {
    if(view&&source){const image=view===views[1]?target:source;const old=geometry(view,image)[2];get('zoom').value=clamp(value,0,11);const next=geometry(view,image)[2];center=center.map((c,i)=>clamp(c+([x-view.width/2,y-view.height/2][i])*(1/old-1/next)/[image.width,image.height][i],0,1));}
    else get('zoom').value=clamp(value,0,11);
    draw();
  }
  function pan(dx,dy){center=[clamp(center[0]+dx/zoom(),0,1),clamp(center[1]+dy/zoom(),0,1)];draw();}
  for (const [i,view] of views.entries()) {
    let drag;
    view.addEventListener('wheel',event=>{event.preventDefault();changeZoom(+get('zoom').value-Math.sign(event.deltaY)*.55,view,...point(event,view));},{passive:false});
    view.onpointerdown=event=>{if(event.button!==0)return;const coords=point(event,view);drag={start:coords,prev:coords,moved:false};view.setPointerCapture(event.pointerId);};
    view.onpointermove=event=>{if(!drag||!source)return;const p=point(event,view);if(Math.hypot(p[0]-drag.start[0],p[1]-drag.start[1])>4)drag.moved=true;if(!drag.moved)return;const image=i?target:source;const s=geometry(view,image)[2];pan((drag.prev[0]-p[0])*zoom()/(s*image.width),(drag.prev[1]-p[1])*zoom()/(s*image.height));drag.prev=p;};
    view.onpointerup=event=>{if(drag&&!drag.moved&&i&&source)selectPixel(...point(event,view));drag=null;};
    view.onpointercancel=()=>{drag=null;};
    view.onkeydown=event=>{if(!source)return;const moves={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,-.12],ArrowDown:[0,.12]};if(moves[event.key]){event.preventDefault();pan(...moves[event.key]);}if(i&&event.key==='Enter')selectPixel(view.width/2,view.height/2);};
  }
  for(const [id,movement] of Object.entries({left:[-.15,0],right:[.15,0],up:[0,-.15],down:[0,.15]}))get(id).onclick=()=>pan(...movement);
  get('less').onclick=()=>changeZoom(+get('zoom').value-.75);get('more').onclick=()=>changeZoom(+get('zoom').value+.75);
  for(const key of ['zoom','grid','smooth'])get(key).oninput=draw;
  for(const key of ['resolution','ratio','width','height'])get(key).oninput=()=>process(key==='height');
  const upload=root.querySelector('input[type=file]');
  upload.onchange=()=>{if(upload.files[0])load(upload.files[0]);};
  get('sample').onchange=()=>{upload.value='';load();};
  signal.addEventListener('abort',()=>{clearTimeout(timer);source?.close?.();});
  load();
}
