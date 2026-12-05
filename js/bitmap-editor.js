import {canvas, options} from './utils.js';
const patterns = {
  'ハート':['00000000','01100110','11111111','11111111','01111110','00111100','00011000','00000000'],
  '顔':['00111100','01000010','10100101','10000001','10100101','10011001','01000010','00111100'],
  'A':['00111100','01100110','11000011','11000011','11111111','11000011','11000011','11000011'],
  'ロボット':['00011000','00111100','01111110','01011010','01111110','00111100','00100100','01100110']
};
export function parseBitmap(text,size) {
  const bits=text.replace(/\s/g,'');
  return bits.length===size*size && /^[01]+$/.test(bits)?Uint8Array.from(bits,Number):null;
}
function drawGlyph(g,text,w,h) {
  g.fillStyle='#fff';g.fillRect(0,0,w,h);
  g.fillStyle='#121923';g.font=`700 ${w*(text.length>2?.65:.82)}px sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(text,w/2,h*.52,w*.93);
}
export function mount(root) {
  root.innerHTML=`<section class="panel stack"><h2>同じ文字、マスの数を減らすと読める？</h2>
  <div class="row" role="group" aria-label="マスの数を比較"><button type="button" data-glyph-size="32">32×32（細かい）</button><button type="button" data-glyph-size="8">8×8（粗い）</button><button type="button" data-glyph-size="4">4×4（もっと粗い）</button></div>
  <p class="hint">黒いマスは1、白いマスは0。右の文字は、マスごとの0と1で形を表している。</p>
  <div class="controls"><label>文字 <input id="glyph" maxlength="8" value="技" size="6"></label><label>解像度<select id="glyph-size">${options([128,64,32,24,16,12,8,4].map(n=>[n,`${n}×${n}`]),16)}</select></label><label>白黒のしきい値 <output id="threshold-value"></output><input type="range" id="threshold" min="0" max="255" value="145"></label></div>
  <div class="split"><div><h3>滑らかな文字</h3><canvas class="display-canvas square" width="384" height="384" aria-label="元の文字"></canvas></div><div><h3>2値化した文字</h3><canvas class="display-canvas square" width="384" height="384" aria-label="ドット化した文字"></canvas></div></div>
  <div class="row"><output id="glyph-count" aria-live="polite"></output><button type="button" id="edit-glyph">この形を8×8の格子で編集 ↓</button></div></section>
  <section class="panel stack"><h2>0・1のお絵描き</h2><div class="controls"><label>格子<select id="grid-size">${options([8,16,32].map(n=>[n,`${n}×${n}`]),8)}</select></label><label>見本<select id="pattern">${options([['','選択'],...Object.keys(patterns)],'')}</select></label><label>ツール<select id="tool">${options([['toggle','0・1を反転'],['pen','ペン（1）'],['erase','消しゴム（0）']],'toggle')}</select></label><label><input id="labels" type="checkbox" checked> 0・1を表示</label></div>
  <div class="split"><div id="bitmap" class="bitmap-grid" role="group" aria-label="ドット絵の格子"></div><div class="stack"><label>2進数データ<textarea id="bitmap-data" rows="8" maxlength="2200" spellcheck="false"></textarea></label><div class="row"><button id="copy">コピー</button><button id="restore">データから復元</button></div><output id="bitmap-status" class="hint"></output></div></div>
  <div class="row"><button id="invert">白黒反転</button><button id="clear">全消去</button><button id="undo">元に戻す</button><button id="redo">やり直す</button></div></section>`;
  const get=id=>root.querySelector('#'+id);
  const [smooth,pixel]=root.querySelectorAll('canvas');
  const low=canvas(1,1);
  function glyph() {
    const text=get('glyph').value, n=+get('glyph-size').value, limit=+get('threshold').value;
    get('threshold-value').textContent=limit;
    get('glyph-count').textContent=`${n} × ${n} ＝ ${n*n} マス（1マス1ビット）`;
    for(const button of root.querySelectorAll('[data-glyph-size]'))button.setAttribute('aria-pressed',+button.dataset.glyphSize===n);
    drawGlyph(smooth.getContext('2d'),text,384,384);
    low.width=low.height=n;
    const l=low.getContext('2d',{willReadFrequently:true});
    l.drawImage(smooth,0,0,n,n);
    const data=l.getImageData(0,0,n,n).data,g=pixel.getContext('2d'),step=384/n;
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const dark=data[(y*n+x)*4]<limit;
      g.fillStyle=dark?'#121923':'#fff';g.fillRect(x*step,y*step,Math.ceil(step),Math.ceil(step));
      if(n<=16){g.strokeStyle='#8594a264';g.strokeRect(x*step,y*step,step,step);g.fillStyle=dark?'#fff':'#182635';g.font=`${step*.45}px monospace`;g.textAlign='center';g.textBaseline='middle';g.fillText(Number(dark),x*step+step/2,y*step+step/2);}
    }
  }
  for(const id of ['glyph','glyph-size','threshold'])get(id).oninput=glyph;
  for(const button of root.querySelectorAll('[data-glyph-size]'))button.onclick=()=>{get('glyph-size').value=button.dataset.glyphSize;glyph();};
  glyph();
  let size=8, bits=new Uint8Array(64), undo=[], redo=[];
  const grid=get('bitmap');
  function result() {
    get('bitmap-data').value=Array.from({length:size},(_,y)=>bits.slice(y*size,(y+1)*size).join('')).join('\n');
    get('undo').disabled=!undo.length;get('redo').disabled=!redo.length;
  }
  function paint(i) {
    const button=grid.children[i];
    button.setAttribute('aria-pressed',Boolean(bits[i]));
    button.setAttribute('aria-label',`行 ${Math.floor(i/size)+1}、列 ${i%size+1}、値 ${bits[i]}`);
    button.textContent=get('labels').checked?bits[i]:'';
  }
  function build() {
    grid.style.gridTemplateColumns=`repeat(${size},1fr)`;
    if(grid.children.length!==bits.length)grid.replaceChildren(...Array.from(bits,(_,i)=>{
      const button=document.createElement('button');button.type='button';
      button.tabIndex=i===0?0:-1;
      button.onclick=()=>{const tool=get('tool').value;const next=tool==='toggle'?1-bits[i]:+(tool==='pen');if(next===bits[i])return;save();bits[i]=next;paint(i);result();};
      button.onfocus=()=>{for(const item of grid.children)item.tabIndex=item===button?0:-1;};
      button.onkeydown=event=>{const offset={ArrowLeft:-1,ArrowRight:1,ArrowUp:-size,ArrowDown:size}[event.key];if(offset){event.preventDefault();grid.children[i+offset]?.focus();}};
      return button;
    }));
    for(let i=0;i<bits.length;i++)paint(i);
    result();
  }
  function save(){undo.push([size,bits.slice()]);if(undo.length>64)undo.shift();redo=[];get('bitmap-status').textContent='';}
  function history(from,to){if(!from.length)return;to.push([size,bits]);[size,bits]=from.pop();get('grid-size').value=size;get('pattern').value='';build();}
  get('edit-glyph').onclick=()=>{
    get('glyph-size').value='8';glyph();
    const data=low.getContext('2d',{willReadFrequently:true}).getImageData(0,0,8,8).data;
    save();size=8;
    bits=Uint8Array.from({length:64},(_,i)=>+(data[i*4]<+get('threshold').value));
    get('grid-size').value='8';get('pattern').value='';build();
    grid.firstElementChild.focus();
    get('bitmap-status').textContent='上の文字を写しました。マスを押して、0と1を入れ替えよう。';
  };
  get('undo').onclick=()=>history(undo,redo);get('redo').onclick=()=>history(redo,undo);
  get('labels').onchange=()=>{for(let i=0;i<bits.length;i++)paint(i);};
  get('grid-size').onchange=()=>{save();size=+get('grid-size').value;bits=new Uint8Array(size*size);get('pattern').value='';build();};
  get('pattern').onchange=()=>{const pattern=patterns[get('pattern').value];if(!pattern)return;save();bits=Uint8Array.from({length:size*size},(_,i)=>+pattern[Math.floor(Math.floor(i/size)*8/size)][Math.floor(i%size*8/size)]);build();};
  get('invert').onclick=()=>{save();bits=bits.map(value=>1-value);build();};
  get('clear').onclick=()=>{save();bits.fill(0);build();};
  get('restore').onclick=()=>{const value=parseBitmap(get('bitmap-data').value,size);if(!value){get('bitmap-status').textContent=`0と1を合わせて${size*size}個入力してください。`;return;}save();bits=value;build();get('bitmap-status').textContent='復元しました。';};
  get('copy').onclick=async()=>{try{await navigator.clipboard.writeText(get('bitmap-data').value);get('bitmap-status').textContent='コピーしました。';}catch{get('bitmap-data').select();get('bitmap-status').textContent='テキストを選択しました。Ctrl+Cでコピーできます。';}};
  get('pattern').value='ハート';get('pattern').onchange();undo=[];build();
}
