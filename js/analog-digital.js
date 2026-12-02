import {number,options} from './utils.js';
const modes=[['clock','時計'],['temperature','温度計'],['voltage','電圧計'],['light','明るさ'],['slope','坂道と階段']];
export function mount(root) {
  root.innerHTML=`<section class="panel stack"><div class="controls"><label>題材<select id="analogue">${options(modes,'clock')}</select></label><label>連続時間 <output id="anal-time"></output><input id="time" type="range" min="0" max="60" step=".01" value="23.45"></label><label>測定間隔<select id="interval">${options([.1,.5,1,2,5,10].map(v=>[v,v+' 秒']),1)}</select></label><label>小数の桁数<select id="precision">${options([0,1,2],0)}</select></label></div></section>
  <div class="split"><section class="panel stack"><h2>アナログ表現（連続）</h2><canvas class="display-canvas" width="550" height="300" aria-label="連続した変化の模式図"></canvas><output id="analogue-result" class="readout"></output></section><section class="panel stack"><h2>デジタル表現（離散）</h2><canvas class="display-canvas" width="550" height="300" aria-label="離散的な変化の模式図"></canvas><output class="clock-readout" id="digital-result"></output><output id="sampled" class="hint"></output></section></div>`;
  const get=id=>root.querySelector('#'+id), [analog,digital]=root.querySelectorAll('canvas');
  function render(){
    const mode=get('analogue').value,t=+get('time').value,step=+get('interval').value,digits=+get('precision').value;
    const sampled=Math.floor((t+1e-9)/step)*step;
    const base={clock:[0,1,'秒'],temperature:[-10,.9,'°C'],voltage:[0,.2,'V'],light:[0,100/60,'%'],slope:[0,.1,'m']}[mode];
    const value=time=>base[0]+time*base[1], discrete=time=>Number(value(Math.floor((time+1e-9)/step)*step).toFixed(digits));
    get('anal-time').textContent=number(t)+' 秒';
    get('analogue-result').textContent=`${number(value(t))} ${base[2]}`;
    const seconds=discrete(t), wholeMinutes=Math.floor(seconds/60);
    get('digital-result').textContent=mode==='clock'?`${String(wholeMinutes).padStart(2,'0')}:${(seconds%60).toFixed(digits).padStart(2+(digits?digits+1:0),'0')}`:`${seconds.toFixed(digits)} ${base[2]}`;
    get('sampled').textContent=`最後に測定した時刻 ${number(sampled)} 秒 ／ 測定間隔 ${step} 秒`;
    for(const view of [analog,digital]){
      const g=view.getContext('2d'), digit=view===digital;
      g.fillStyle='#0a1625';g.fillRect(0,0,550,300);g.strokeStyle='#6cebd5';g.fillStyle='#d0e9ed';g.lineWidth=2;
      if(!digit&&mode==='clock'){
        const cx=275,cy=150;g.beginPath();g.arc(cx,cy,111,0,7);g.stroke();
        for(let j=0;j<60;j++){const a=j*Math.PI/30;g.beginPath();g.moveTo(cx+Math.sin(a)*(j%5===0?96:104),cy-Math.cos(a)*(j%5===0?96:104));g.lineTo(cx+Math.sin(a)*108,cy-Math.cos(a)*108);g.stroke();}
        const a=t*Math.PI/30;g.lineWidth=4;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.sin(a)*92,cy-Math.cos(a)*92);g.stroke();
      } else if(!digit&&mode==='temperature'){
        g.strokeRect(249,40,48,188);g.fillStyle='#ef7171';g.fillRect(257,220-t*2.8,32,t*2.8+13);
        g.beginPath();g.arc(273,240,27,0,7);g.fill();g.fillStyle='#d0e9ed';
        for(let j=0;j<7;j++){const y=220-j*28;g.fillRect(299,y,12,2);g.fillText(`${Math.round(value(j*10))}°`,316,y+4);}
      } else if(!digit&&mode==='voltage'){
        const a=Math.PI*(1+t/60);g.beginPath();g.arc(275,225,130,Math.PI,Math.PI*2);g.stroke();
        for(let j=0;j<=12;j++){const d=Math.PI*(1+j/12);g.beginPath();g.moveTo(275+Math.cos(d)*117,225+Math.sin(d)*117);g.lineTo(275+Math.cos(d)*129,225+Math.sin(d)*129);g.stroke();}
        g.beginPath();g.moveTo(275,225);g.lineTo(275+Math.cos(a)*111,225+Math.sin(a)*111);g.stroke();g.font='20px sans-serif';g.fillText('V',266,261);
      } else if(mode==='light'&&!digit){
        g.fillStyle=`hsl(46 85% ${5+t*1.3}%)`;g.fillRect(35,35,480,230);
      } else {
        const low=value(0),high=value(60);
        const x=time=>45+time/60*465,y=v=>252-(v-low)/(high-low)*204;
        g.strokeStyle='#3e5063';g.beginPath();g.moveTo(44,32);g.lineTo(44,254);g.lineTo(512,254);g.stroke();
        g.strokeStyle='#6cebd5';g.beginPath();g.moveTo(x(0),y(value(0)));
        if(digit){for(let p=step;p<=60+.00001;p+=step){g.lineTo(x(p),y(discrete(p-step+.00001)));g.lineTo(x(p),y(discrete(p)));}}
        else g.lineTo(x(60),y(value(60)));
        g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(x(t),y(digit?discrete(t):value(t)),5,0,7);g.fill();
        g.fillText(mode==='slope'?'高さ':'値',12,28);g.fillText('0 秒',42,275);g.fillText('60 秒',479,275);
      }
    }
  }
  root.oninput=render;render();
}
