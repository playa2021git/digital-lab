import {binary,bitButtons,canvas,hex,number,options,readImage} from './utils.js';
import {samples,sampleImage} from './image-resolution.js';
const modes=[
  ['rgb24','24ビットRGB（約1677万色）', [256,256,256]],
  ['rgb565','16ビットRGB565（65536色）',[32,64,32]],
  ['idx8','8ビットインデックス（最大256色）',[8,8,4]],
  ['idx4','4ビットインデックス（最大16色）',[4,2,2]],
  ...[8,4,2,1].map(n=>['gray'+n,`${n}ビット${n===1?'白黒':'グレースケール'}（${2**n}階調）`,[2**n]])
];
const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
export function reduceColors(image,mode,dither) {
  const levels=modes.find(([name])=>name===mode)[2];
  const {data,width}=image;
  for(let i=0;i<data.length;i+=4){
    const t=dither?(bayer[(Math.floor(i/4/width)%4)*4+i/4%width%4]+.5)/16-.5:0;
    const bins=(value,count)=>Math.round(Math.max(0,Math.min(count-1,value/255*(count-1)+t)))*255/(count-1);
    if(levels.length===1){
      const y=bins(data[i]*.2126+data[i+1]*.7152+data[i+2]*.0722,levels[0]);
      data[i]=data[i+1]=data[i+2]=y;
    } else if(mode!=='rgb24')for(let c=0;c<3;c++)data[i+c]=bins(data[i+c],levels[c]);
  }
  return image;
}
export function mount(root,signal) {
  root.innerHTML=`<section class="panel stack"><h2>光の3原色を混ぜる</h2><div class="split"><div class="stack">${['赤 R','緑 G','青 B'].map((name,i)=>`<div class="channel"><label>${name} <output id="val-${i}"></output><input type="range" min="0" max="255" id="rgb-${i}" value="${[47,210,180][i]}"></label><div class="bits" id="bits-${i}"></div></div>`).join('')}<output id="rgb-result" class="readout"></output><p class="hint">8 bit × 3成分 = 24 bit。全部で ${number(2**24)} 色。</p></div><div class="stack"><div class="swatch"></div><canvas class="display-canvas" width="380" height="170" aria-label="加法混色の3原色"></canvas></div></div></section>
  <section class="panel stack color-reduction"><h2>色数を減らす</h2><div class="controls"><label>見本画像<select id="rgb-sample">${options(samples,'gradient')}</select></label><label>画像を読み込む<br><input type="file" accept="image/*"></label><label>色表現<select id="palette">${options(modes.map(([id,name])=>[id,name]),'gray2')}</select></label><label><input type="checkbox" id="dither"> ディザリング</label></div>
  <div class="split"><div><h3>元画像</h3><canvas class="display-canvas" width="640" height="360" aria-label="元画像"></canvas></div><div><h3>色数削減後</h3><canvas class="display-canvas" width="640" height="360" aria-label="色数削減後"></canvas></div></div><output id="palette-result" class="hint"></output><p class="hint">ディザリングは明るい点と暗い点を混ぜ、途中の色に見えるようにします。ここでは規則的な格子を使います。</p></section>`;
  const get=id=>root.querySelector('#'+id);
  const [mix,original,result]=root.querySelectorAll('canvas');
  const sliders=[0,1,2].map(i=>get('rgb-'+i));
  function mixColors(){
    const rgb=sliders.map(input=>+input.value);
    rgb.forEach((value,i)=>{get('val-'+i).textContent=value;bitButtons(get('bits-'+i),value,weight=>{sliders[i].value=+sliders[i].value^weight;mixColors();});});
    const css='#'+rgb.map(value=>hex(value)).join('');
    root.querySelector('.swatch').style.background=css;
    get('rgb-result').textContent=`RGB (${rgb.join(', ')}) ／ ${rgb.map(value=>binary(value)).join(' ')} ／ ${css}`;
    const g=mix.getContext('2d');g.globalCompositeOperation='source-over';g.fillStyle='#000';g.fillRect(0,0,380,170);
    g.globalCompositeOperation='lighter';
    [[160,69],[220,69],[190,112]].forEach(([x,y],i)=>{g.fillStyle=`rgb(${rgb.map((n,c)=>c===i?n:0).join(',')})`;g.beginPath();g.arc(x,y,47,0,Math.PI*2);g.fill();});
    g.globalCompositeOperation='source-over';
    g.fillStyle='#fff';g.font='15px sans-serif';g.fillText('赤',125,37);g.fillText('緑',242,37);g.fillText('青',182,147);
  }
  sliders.forEach(input=>input.oninput=mixColors);mixColors();
  let loaded=false,revision=0;
  const context=original.getContext('2d',{willReadFrequently:true});
  function update(){
    if(!loaded)return;
    const mode=get('palette').value;
    result.getContext('2d').putImageData(reduceColors(context.getImageData(0,0,640,360),mode,get('dither').checked),0,0);
    get('palette-result').textContent=mode.startsWith('idx')?'固定RGBパレットを使用しています。保存時には画素の番号と、番号を色に対応させるパレットが必要です。':'';
  }
  async function load(file){
    const seq=++revision;get('palette-result').textContent='読み込み中…';
    let image;
    try{
      image=await(file?readImage(file):sampleImage(get('rgb-sample').value));
      if(signal.aborted||seq!==revision)return;
      const s=Math.min(640/image.width,360/image.height);
      context.fillStyle='#fff';context.fillRect(0,0,640,360);context.drawImage(image,(640-image.width*s)/2,(360-image.height*s)/2,image.width*s,image.height*s);
      loaded=true;update();
    }catch(error){if(!signal.aborted&&seq===revision)get('palette-result').textContent=error.message;}
    finally{image?.close?.();}
  }
  get('palette').onchange=get('dither').onchange=update;
  const file=root.querySelector('input[type=file]');
  file.onchange=()=>{if(file.files[0])load(file.files[0]);};get('rgb-sample').onchange=()=>{file.value='';load();};load();
}
