import {bytes,canvas,catURL,clamp,number,options,point,readImage,toBlob} from './utils.js';
import {sampleImage,samples} from './image-resolution.js';
export function runs(text){
  const groups=[];
  for(const char of text){
    const last=groups.at(-1);
    if(last?.[0]===char)last[1]++;
    else groups.push([char,1]);
  }
  return groups;
}
export function mount(root,signal){
  root.innerHTML=`<section class="panel stack"><h2>ファイル形式と品質を比較</h2><div class="controls"><label>見本画像<select id="compress-sample">${options(samples,'cat')}</select></label><label>画像を読み込む<br><input type="file" accept="image/*"></label><label>変換形式<select id="format">${options([['image/png','PNG'],['image/jpeg','JPEG'],['image/webp','WebP']],'image/jpeg')}</select></label><label>品質 <output id="quality-value"></output><input id="quality" type="range" min="1" max="100" value="45"></label><label>倍率 <output id="mag-value"></output><input id="mag" type="range" min="1" max="24" step=".25" value="1"></label><a class="secondary" id="save-file" hidden>画像を保存</a></div>
  <div class="split"><div><h3>元画像</h3><canvas class="display-canvas microscope" width="720" height="405" aria-label="元画像。クリックで拡大位置を選択"></canvas></div><div><h3>変換後画像</h3><canvas class="display-canvas microscope" width="720" height="405" aria-label="圧縮後画像。クリックで拡大位置を選択"></canvas></div></div>
  <output id="compression-data" class="readout" role="status"></output><p class="hint">両方の画像で同じ場所を拡大します。画像をクリックして中心を変更できます。</p></section>
  <section class="panel stack"><h2>ランレングス圧縮</h2><label>圧縮したい0と1<textarea id="run-input" rows="2" maxlength="512" spellcheck="false">1111111100000000</textarea></label><output id="run-data" class="readout"></output><p class="hint">値に1 bit、長さ（1〜256を0〜255に対応）に8 bitを使う例です。257個以上続く場合は分割します。ヘッダーは数えません。</p></section>`;
  const get=id=>root.querySelector('#'+id), views=[...root.querySelectorAll('canvas')];
  let source, original, decoded, length, url, timer, loadSequence=0, encodeSequence=0, center=[.5,.5];
  const quality={};
  const data=get('compression-data');
  function scale(view,img){return Math.min(view.width/img.width,view.height/img.height)*+get('mag').value;}
  function draw(){
    get('mag-value').textContent='×'+get('mag').value;
    views.forEach((view,i)=>{
      const g=view.getContext('2d'),img=i?decoded:source;
      g.fillStyle='#08121e';g.fillRect(0,0,view.width,view.height);if(!img)return;
      const s=scale(view,img);g.imageSmoothingEnabled=s<1;g.drawImage(img,view.width/2-img.width*s*center[0],view.height/2-img.height*s*center[1],img.width*s,img.height*s);
    });
  }
  function update(){
    const format=get('format').value,q=get('quality');
    q.disabled=format==='image/png';
    get('quality-value').textContent=q.disabled?'（PNGは可逆）':q.value+'%';
    if(!source)return;
    const revision=++encodeSequence;
    clearTimeout(timer);get('save-file').hidden=true;data.textContent='画像を生成中…';
    timer=setTimeout(async()=>{
      let bitmap;
      try{
        const blob=await toBlob(original,format,+q.value/100);
        bitmap=await createImageBitmap(blob);
        if(revision!==encodeSequence||signal.aborted){bitmap.close();return;}
        decoded?.close();decoded=bitmap;
        if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(blob);
        const link=get('save-file');link.href=url;link.download='digital-lab.'+({ 'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[blob.type]);link.hidden=false;
        const difference=length-blob.size;
        data.textContent=`元ファイル ${bytes(length)} ／ 変換後 ${bytes(blob.size)} ／ 元に対する比率 ${number(blob.size/length*100)}% ／ ${difference>=0?'削減':'増加'} ${bytes(Math.abs(difference))}`;
        draw();
      }catch(error){if(!signal.aborted&&revision===encodeSequence)data.textContent=error.message;}
    },120);
  }
  async function load(file){
    const seq=++loadSequence;++encodeSequence;clearTimeout(timer);get('save-file').hidden=true;data.textContent='読み込み中…';
    let image;
    try{
      const kind=get('compress-sample').value;
      image=await(file?readImage(file):sampleImage(kind));
      if(seq!==loadSequence||signal.aborted){image.close?.();return;}
      const staging=canvas(image.width,image.height);
      staging.getContext('2d').drawImage(image,0,0);
      const size=file?file.size:kind==='cat'?(await(await fetch(catURL)).blob()).size:(await toBlob(staging)).size;
      if(seq!==loadSequence||signal.aborted){image.close?.();return;}
      source?.close?.();source=image;original=staging;length=size;decoded?.close();decoded=null;center=[.5,.5];get('mag').value=1;
      draw();update();
    }catch(error){if(seq===loadSequence&&!signal.aborted)data.textContent=error.message;}
  }
  views.forEach(view=>{
    view.onclick=event=>{if(!source)return;const [x,y]=point(event,view),s=scale(view,source);center=[clamp(center[0]+(x-view.width/2)/(s*source.width),0,1),clamp(center[1]+(y-view.height/2)/(s*source.height),0,1)];draw();};
    view.tabIndex=0;view.onkeydown=event=>{const shifts={ArrowLeft:[-.2,0],ArrowRight:[.2,0],ArrowUp:[0,-.2],ArrowDown:[0,.2]};const shift=shifts[event.key];if(!shift)return;event.preventDefault();center=center.map((value,i)=>clamp(value+shift[i]/+get('mag').value,0,1));draw();};
  });
  get('mag').oninput=draw;
  const format=get('format'),q=get('quality');
  let previous=format.value;
  format.onchange=()=>{quality[previous]=q.value;previous=format.value;q.value=quality[previous]??45;update();};
  q.oninput=update;
  const upload=root.querySelector('input[type=file]');
  upload.onchange=()=>{if(upload.files[0])load(upload.files[0]);};get('compress-sample').onchange=()=>{upload.value='';load();};
  function renderRuns(){
    const input=get('run-input').value.replace(/\s/g,'');
    if(!/^[01]+$/.test(input)){get('run-data').textContent='0と1を入力してください。';return;}
    const parts=runs(input).flatMap(([bit,count])=>count>256?[[bit,256],[bit,count-256]]:[[bit,count]]);
    get('run-data').textContent=`${parts.map(([bit,n])=>`(${bit}, ${n})`).join(' ')} ／ 元 ${input.length} bit → 符号化後 ${parts.length*9} bit`;
  }
  get('run-input').oninput=renderRuns;renderRuns();load();
  signal.addEventListener('abort',()=>{clearTimeout(timer);source?.close?.();decoded?.close();if(url)URL.revokeObjectURL(url);});
}
