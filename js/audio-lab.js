import {binary,bytes,clamp,number,options,pcmBytes,point} from './utils.js';
import {convertSound,interpolate,synth} from './audio-signal.js';
const items=[['sine','正弦波'],['triangle','三角波'],['square','矩形波'],['saw','のこぎり波'],['noise','ホワイトノイズ'],['melody','自作メロディー'],['voice','人の声（英語）'],['instrument','ピアノ（C4）'],['file','読み込んだ音声'],['mic','マイク入力'],['record','録音した音声']];
const rates=[48000,44100,22050,16000,8000,4000,2000,1000,500,100];
const secondsLimit=15;
const maxUploadSeconds=120;
function fileDuration(file,signal){
  return new Promise((resolve,reject)=>{
    const media=new Audio();
    const url=URL.createObjectURL(file);
    function finish(error,duration){
      clearTimeout(timeout);
      signal.removeEventListener('abort',abort);
      media.onloadedmetadata=media.onerror=null;
      media.removeAttribute('src');
      media.load();
      URL.revokeObjectURL(url);
      if(error)reject(error);
      else resolve(duration);
    }
    const abort=()=>finish(new DOMException('中止しました。','AbortError'));
    const timeout=setTimeout(()=>finish(new Error('音声の長さを確認できませんでした。')),8000);
    signal.addEventListener('abort',abort,{once:true});
    media.onloadedmetadata=()=>finish(null,media.duration);
    media.onerror=()=>finish(new Error('ブラウザが対応するWAVやMP3などを選んでください。'));
    media.preload='metadata';
    media.src=url;
  });
}
const library={
  voice:[new URL('../assets/audio/voice.wav',import.meta.url),'VOiCES収録の英語音声です。'],
  instrument:[new URL('../assets/audio/piano.mp3',import.meta.url),'FluidR3 GMのピアノ音源（C4）です。']
};
export function mount(root,signal){
  root.innerHTML=`<section class="panel stack guided audio-start" aria-labelledby="audio-start-title">
  <h2 id="audio-start-title">同じ音でも、記録のしかたで変わる</h2>
  <div class="row" role="group" aria-label="音の記録条件を比較">
  <button type="button" data-audio-preset="reference">① 基準：点も段階も多い</button>
  <button type="button" data-audio-preset="time">② 点だけ減らす</button>
  <button type="button" data-audio-preset="levels">③ 段階だけ減らす</button></div>
  <p class="hint" id="audio-compare-note" aria-live="polite">①と②、①と③を比べよう。変えるのは一度に一つ。</p>
  <div class="row"><button type="button" id="quick-before">▶ 元の音</button><button type="button" id="quick-after">▶ 変換した音</button><button type="button" id="quick-stop">■ 停止</button></div></section><section class="panel stack audio-source"><div class="controls"><label>音源<select id="sound">${options(items,'sine')}</select></label><label id="tone-control">周波数 <output id="freq-value"></output><input type="range" id="frequency" min="20" max="2000" value="440"></label><label>音声ファイル（最大10 MiB）<br><input id="audio-file" type="file" accept="audio/*,.wav,.mp3,.ogg,.m4a,.flac"></label><button id="microphone">マイクを開始</button><button id="recording" disabled>録音開始</button></div>
  <output id="audio-status" role="status" class="hint"></output>
  <div class="controls"><label>標本化周波数<select id="rate">${options([...rates.map(n=>[n,n+' Hz']),['custom','自由入力']],8000)}</select></label><label id="rate-box" hidden>自由入力 Hz<input id="custom-rate" type="number" value="1200" min="100" max="48000"></label><label>量子化ビット数<select id="depth">${options([16,12,8,6,4,3,2,1].map(n=>[n,n+' bit']),8)}</select></label><label>チャンネル<select id="channels">${options([[1,'モノラル'],[2,'ステレオ']],1)}</select></label><label><input type="checkbox" id="filter"> アンチエイリアスフィルター</label></div></section>
  <section class="panel stack audio-scope"><h2>デジタルオシロスコープ</h2><p class="hint">線：元の波形　□：測った値　●：丸めて記録した値</p><canvas class="display-canvas scope" width="1100" height="386" tabindex="0" aria-label="波形。クリックで標本を選択。左右キーで標本を移動。"></canvas>
  <div class="audio-checks">${[['original','元の波形',true],['samples','標本点',true],['quantized','量子化点',true],['connected','点を結んだ波形',false],['hold','階段（保持）',false],['values','測定点の数値',false],['binary','2進数',false],['freeze','波形を一時停止',false]].map(([id,label,on])=>`<label><input type="checkbox" id="${id}" ${on?'checked':''}> ${label}</label>`).join('')}</div>
  <div class="controls"><button id="prev" aria-label="左へ移動">←</button><label>表示位置 <output id="position-value"></output><input type="range" id="position" min="0" max="2" step=".000001" value="0"></label><button id="next" aria-label="右へ移動">→</button><label>時間の拡大 <output id="window-value"></output><input type="range" id="time-zoom" min="0" max="4.3" step=".01" value="0.8"></label><label>振幅の拡大 <output id="amplification-value"></output><input type="range" id="amplification" min="1" max="8" step=".25" value="1"></label></div><output id="selected-sample" class="readout"></output></section>
  <section class="panel stack audio-playback"><h2>元の音と変換した音を聴き比べる</h2><div class="controls"><label>再生する音<select id="listen">${options([['before','元の音'],['after','変換した音']],'after')}</select></label><button id="play">▶ 再生</button><button id="pause">一時停止</button><button id="stop">停止</button><label>再生位置 <output id="seek-value"></output><input id="seek" type="range" min="0" max="2" step=".001" value="0"></label><label>音量 <output id="volume-value"></output><input id="volume" type="range" min="0" max=".5" step=".01" value=".12"></label></div><p class="hint">変換した音は表示と同じ量子化データを再生します。ブラウザの再生下限を下回る周波数では線形補間して再生します。マイクは録音後に再生できます。</p></section>
  <section class="panel stack audio-pcm"><h2>非圧縮PCM相当のデータ量</h2><output id="pcm-result" class="stats"></output><p class="hint">計算式は Hz × ビット数 × チャンネル数 × 秒数 ÷ 8。ビットを隙間なく詰めた理論値で、WAVファイルのヘッダーや実際の格納形式は含みません。</p></section>`;

  const get=id=>root.querySelector('#'+id);
  root.querySelector('.audio-playback').after(root.querySelector('.audio-source'));
  const g=root.querySelector('canvas').getContext('2d'), view=g.canvas;
  const bounds={x:49,y:20,w:1030,h:325};
  let context,gain,node,startedAt=0,playingDuration=0,seek=0,frame=0;
  let source,converted,uploaded,recorded,stream,analyser,input,recorder,liveData;
  let state='sine', selected=0,revision=0,updateTimer,micRevision=0,lastLive=0;
  const settingRate=()=>get('rate').value==='custom'?clamp(Math.round(+get('custom-rate').value||100),100,48000):+get('rate').value;
  const depth=()=>+get('depth').value;
  const windowSize=()=>10**-Number(get('time-zoom').value);
  const tLabel=t=>Math.abs(t)>=1?number(t)+' s':Math.abs(t)>=.001?number(t*1000)+' ms':number(t*1e6)+' µs';
  const status=text=>{get('audio-status').textContent=text;};
  function audioContext() {
    if(!context){
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio)throw new Error('このブラウザはWeb Audioに対応していません。');
      context=new Audio();gain=context.createGain();gain.gain.value=+get('volume').value;gain.connect(context.destination);
    }
    return context;
  }
  function pause(reset=false){
    if(node){
      seek=clamp(context.currentTime-startedAt,0,playingDuration);
      node.onended=null;node.stop();node.disconnect();node=null;
    }
    if(reset)seek=0;
    get('seek').value=seek;
    get('seek-value').textContent=tLabel(seek);
    get('play').disabled=state==='mic'||!converted;get('pause').disabled=true;
  }
  function scheduleFrame(){if(!frame&&!signal.aborted&&!document.hidden&&(node||analyser))frame=requestAnimationFrame(tick);}
  function syncPosition(time){get('position').value=clamp(time,0,source?.duration??1);}
  function tick(now) {
    frame=0;
    if(node){
      seek=clamp(context.currentTime-startedAt,0,playingDuration);
      get('seek').value=seek;get('seek-value').textContent=tLabel(seek);
      if(!get('freeze').checked){syncPosition(seek);draw();}
    }
    if(analyser&&!get('freeze').checked&&now-lastLive>65){
      lastLive=now;analyser.getFloatTimeDomainData(liveData);
      source={channels:[liveData],rate:context.sampleRate,duration:liveData.length/context.sampleRate};
      get('position').max=source.duration;
      syncPosition(0);calculate();
    }
    scheduleFrame();
  }
  function draw(){
    const {x,y,w,h}=bounds, amp=+get('amplification').value, end=source?.duration??1;
    const span=windowSize(), start=clamp(+get('position').value,0,Math.max(0,end-Math.min(span,end)));
    const xx=t=>x+(t-start)*w/span, yy=a=>y+h*(1-a*amp)/2;
    get('window-value').textContent=tLabel(span);
    get('position-value').textContent=tLabel(start);
    get('amplification-value').textContent='×'+amp;
    g.fillStyle='#07121d';g.fillRect(0,0,view.width,view.height);
    g.font='13px monospace';g.fillStyle='#a9bdcd';g.strokeStyle='#253f52';g.lineWidth=1;g.beginPath();
    for(let i=0;i<=10;i++){
      const px=x+w*i/10;g.moveTo(px,y);g.lineTo(px,y+h);
      if(i%2===0){g.textAlign=i===10?'right':'center';g.fillText(tLabel(start+span*i/10),px,y+h+22);}
    }
    g.textAlign='right';
    for(let i=0;i<=4;i++){const py=y+h*i/4;g.moveTo(x,py);g.lineTo(x+w,py);g.fillText(String((1-i/2)/amp).slice(0,6),x-6,py+4);}
    g.stroke();
    if(!source || !converted)return;
    if(depth()<=3){
      const levels=2**depth();
      g.save();g.strokeStyle='#b3e0a36e';g.setLineDash([5,5]);g.beginPath();
      for(let i=0;i<levels;i++){const line=yy(-1+2*i/(levels-1));if(line>=y&&line<=y+h){g.moveTo(x,line);g.lineTo(x+w,line);}}
      g.stroke();g.restore();
    }
    const rate=converted.rate, length=converted.raw.length, step=Math.max(1,Math.floor(span*rate/(w*1.5)));
    const first=Math.max(0,Math.floor(start*rate)),last=Math.min(length-1,Math.ceil((start+span)*rate));
    g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.lineWidth=1.7;
    if(get('original').checked){
      g.strokeStyle='#70a8d9';g.beginPath();
      // Use an envelope when multiple input samples share one screen pixel.
      const sourceChannel=source.channels[0], windowSamples=span*source.rate/w;
      for(let i=0;i<=w;i++){
        const t=start+i*span/w;
        if(t>=end)break;
        const index=t*source.rate;
        if(windowSamples>2.5){
          let lo=1,hi=-1;
          for(let j=Math.floor(index);j<index+windowSamples && j<sourceChannel.length;j++){lo=Math.min(lo,sourceChannel[j]);hi=Math.max(hi,sourceChannel[j]);}
          g.moveTo(x+i,yy(lo));g.lineTo(x+i,yy(hi));
        }else{
          const a=source.continuous?source.continuous(t):interpolate(sourceChannel,index);
          if(i===0)g.moveTo(x+i,yy(a));else g.lineTo(x+i,yy(a));
        }
      }
      g.stroke();
    }
    const quant=converted.channels[0];
    if(get('connected').checked||get('hold').checked){
      for(const mode of ['connected','hold']){
        if(!get(mode).checked)continue;
        g.strokeStyle=mode==='hold'?'#dfb76e':'#55efcc';g.beginPath();
        for(let i=first;i<=last;i+=step){
          const px=xx(i/rate);
          if(i===first)g.moveTo(px,yy(quant[i]));
          else {if(mode==='hold')g.lineTo(px,yy(quant[i-step]));g.lineTo(px,yy(quant[i]));}
        }
        g.stroke();
      }
    }
    const dense=(last-first)>110;
    for(const mode of ['samples','quantized']){
      if(!get(mode).checked)continue;
      g.fillStyle=mode==='samples'?'#b1c8ff':'#62ffcc';g.beginPath();
      for(let i=first;i<=last;i+=step){const px=xx(i/rate),py=yy(mode==='samples'?converted.raw[i]:quant[i]);if(dense)g.rect(px-1,py-1,2,2);else if(mode==='samples')g.rect(px-3,py-3,6,6);else{g.moveTo(px+3,py);g.arc(px,py,3,0,2*Math.PI);}}
      g.fill();
    }
    if(last-first<=12&&(get('values').checked||get('binary').checked)){
      g.fillStyle='#d5fff2';g.font='12px monospace';g.textAlign='center';
      for(let i=first;i<=last;i++){
        const px=xx(i/rate),py=clamp(yy(quant[i])-12,y+27,y+h-12);
        if(get('values').checked)g.fillText(quant[i].toFixed(3),px,py-14);
        if(get('binary').checked)g.fillText(binary(converted.codes[i],depth()),px,py);
      }
    }
    if(selected>=first&&selected<=last){const px=xx(selected/rate);g.strokeStyle='#ffdf7e';g.beginPath();g.moveTo(px,y);g.lineTo(px,y+h);g.stroke();}
    g.restore();
    get('selected-sample').textContent=`#${selected} ／ 時刻 ${tLabel(selected/rate)} ／ 振幅 ${converted.raw[selected].toFixed(4)} ／ 量子化 ${converted.codes[selected]}（振幅 ${quant[selected].toFixed(4)}）／ ${binary(converted.codes[selected],depth())} ／ 標本間隔 ${tLabel(1/rate)}`;
  }
  function calculate(){
    const rate=settingRate(),bits=depth(),count=+get('channels').value;
    get('rate-box').hidden=get('rate').value!=='custom';
    get('freq-value').textContent=get('frequency').value+' Hz';
    const totals=[['1秒',1],['1分',60],['音源全体',source?.duration]];
    get('pcm-result').innerHTML=`<span><strong>${number(2**bits)}</strong> 段階</span>`+totals.map(([label,time])=>`<span>${label} <strong>${time===undefined?'—':bytes(pcmBytes(rate,bits,count,time))}</strong></span>`).join('');
    if(!source){draw();return;}
    converted=convertSound(source,rate,bits,count,get('filter').checked);
    selected=clamp(selected,0,converted.raw.length-1);
    get('play').disabled=state==='mic'||Boolean(node);
    draw();
  }
  function updateSettings(){
    pause();get('play').disabled=true;clearTimeout(updateTimer);
    updateTimer=setTimeout(calculate,60);
  }
  function putSource(value){
    source=value;converted=null;selected=0;pause(true);
    get('seek').max=get('position').max=value?.duration??0;syncPosition(0);calculate();
  }
  async function play(){
    if(!converted||state==='mic'||node)return;
    try {
      const audio=audioContext();
      await audio.resume();if(signal.aborted||document.hidden||!converted||node||state==='mic')return;
      const data=get('listen').value==='before'?source:converted;
      const rate=data.rate>=8000?data.rate:audio.sampleRate, length=Math.ceil(data.duration*rate);
      const buffer=audio.createBuffer(data.channels.length,length,rate);
      for(const [c,values] of data.channels.entries()){
        if(rate===data.rate) buffer.copyToChannel(values,c);
        else {
          const samples=buffer.getChannelData(c);
          for(let i=0;i<samples.length;i++)samples[i]=interpolate(values,i*data.rate/rate);
        }
      }
      playingDuration=buffer.duration;
      if(seek>=playingDuration-.001)seek=0;
      node=audio.createBufferSource();node.buffer=buffer;node.connect(gain);
      node.onended=()=>{node?.disconnect();node=null;seek=playingDuration;get('seek').value=seek;get('seek-value').textContent=tLabel(seek);get('play').disabled=false;get('pause').disabled=true;};
      startedAt=audio.currentTime-seek;node.start(0,seek);get('play').disabled=true;get('pause').disabled=false;scheduleFrame();
    }catch(error){status('再生できませんでした。 '+error.message);}
  }
  async function decode(data){
    const audio=audioContext(), buffer=await audio.decodeAudioData(data);
    const length=Math.min(buffer.length,Math.round(buffer.sampleRate*secondsLimit));
    if(length===0)throw new Error('音声データがありません。');
    return {rate:buffer.sampleRate,duration:length/buffer.sampleRate,channels:Array.from({length:Math.min(2,buffer.numberOfChannels)},(_,i)=>buffer.getChannelData(i).slice(0,length)),truncated:buffer.length>length};
  }
  function stopMic(){
    ++micRevision;
    if(recorder?.state==='recording')recorder.stop();
    stream?.getTracks().forEach(track=>track.stop());stream=null;
    input?.disconnect();input=null;analyser=null;
    get('microphone').textContent='マイクを開始';get('recording').disabled=true;get('recording').textContent='録音開始';
  }
  async function openSound(next){
    const seq=++revision;
    if(next!=='mic')stopMic();
    state=next;get('sound').value=next;
    get('tone-control').hidden=!['sine','triangle','square','saw'].includes(next);
    clearTimeout(updateTimer);status('');putSource(null);
    if(next==='mic'){if(!stream)status('「マイクを開始」で入力を許可してください。');return;}
    if(next==='file'||next==='record'){
      const data=next==='file'?uploaded:recorded;putSource(data);
      status(data?.truncated?`先頭${secondsLimit}秒を使用しています。`:data?'':next==='file'?'音声ファイルを選択してください。':'マイクから録音してください。');
      return;
    }
    if(library[next]){
      try {
        status('音源を読み込み中…');
        const [url, credit]=library[next];
        const response=await fetch(url,{signal});
        if(!response.ok)throw new Error('音源が見つかりません。');
        const data=await decode(await response.arrayBuffer());
        if(signal.aborted||seq!==revision)return;
        putSource(data);status(credit);
      }catch(error){if(!signal.aborted&&seq===revision)status(error.message);}
      return;
    }
    putSource(synth(next,+get('frequency').value));
  }
  async function openMic(){
    if(stream){stopMic();status('マイクを停止しました。');return;}
    const seq=++micRevision;
    try {
      if(!navigator.mediaDevices?.getUserMedia)throw new Error('マイクの使用にはHTTPSまたはlocalhostが必要です。');
      const audio=audioContext();await audio.resume();
      if(seq!==micRevision||signal.aborted)return;
      const media=await navigator.mediaDevices.getUserMedia({audio:true});
      if(signal.aborted||document.hidden||seq!==micRevision){media.getTracks().forEach(track=>track.stop());return;}
      if(state!=='mic')await openSound('mic');
      stream=media;input=audio.createMediaStreamSource(stream);
      analyser=audio.createAnalyser();analyser.fftSize=8192;liveData=new Float32Array(analyser.fftSize);input.connect(analyser);
      get('freeze').checked=false;
      get('microphone').textContent='マイクを停止';get('recording').disabled=!window.MediaRecorder;
      status('マイクの入力を表示しています。');scheduleFrame();
    }catch(error){if(!signal.aborted&&seq===micRevision)status(error.name==='NotAllowedError'?'マイクの使用が許可されませんでした。他の音源は使用できます。':error.message);}
  }
  get('recording').onclick=()=>{
    if(recorder?.state==='recording'){recorder.stop();return;}
    if(!stream)return;
    const pieces=[];
    let current;
    try {current=new MediaRecorder(stream);}
    catch {status('このブラウザではマイクの入力を録音できません。');return;}
    const initialRevision=revision;
    recorder=current;
    current.ondataavailable=event=>{if(event.data.size)pieces.push(event.data);};
    current.onstop=async()=>{
      clearTimeout(limit);
      if(signal.aborted)return;
      if(recorder===current)recorder=null;
      get('recording').textContent='録音開始';
      try{
        if(!pieces.length)throw new Error('録音データがありません。');
        recorded=await decode(await new Blob(pieces,{type:current.mimeType}).arrayBuffer());
        if(signal.aborted)return;
        if(revision===initialRevision)openSound('record');
      }catch(error){if(!signal.aborted&&revision===initialRevision)status('録音を読み込めませんでした。 '+error.message);}
    };
    try {current.start();}
    catch {recorder=null;status('録音を開始できませんでした。');return;}
    const limit=setTimeout(()=>{if(current.state==='recording')current.stop();},secondsLimit*1000);
    get('recording').textContent='録音停止';status(`録音中（最大${secondsLimit}秒）`);
  };
  const upload=get('audio-file');
  let fileRevision=0;
  upload.onchange=async()=>{
    const token=++fileRevision,active=revision,file=upload.files[0];if(!file)return;
    if(file.size>10*1024**2){status('音声ファイルは10 MiB以下にしてください。');return;}
    try{
      const duration=await fileDuration(file,signal);
      if(!Number.isFinite(duration)||duration>maxUploadSeconds){
        throw new Error(`長さが${maxUploadSeconds}秒以内の音声ファイルを選んでください。`);
      }
      if(signal.aborted||token!==fileRevision)return;
      const data=await decode(await file.arrayBuffer()).catch(()=>{
        throw new Error('ブラウザが対応するWAVやMP3などを選んでください。');
      });
      if(signal.aborted||token!==fileRevision)return;
      uploaded=data;if(active===revision)openSound('file');
    }catch(error){if(!signal.aborted&&token===fileRevision&&active===revision)status('音声を読み込めませんでした。 '+error.message);}
  };
  get('microphone').onclick=openMic;get('sound').onchange=()=>openSound(get('sound').value);
  get('frequency').oninput=()=>{get('freq-value').textContent=get('frequency').value+' Hz';clearTimeout(updateTimer);updateTimer=setTimeout(()=>openSound(state),65);};
  for(const id of ['rate','custom-rate','depth','channels','filter'])get(id).oninput=updateSettings;
  for(const id of ['original','samples','quantized','connected','hold','values','binary','freeze','position','time-zoom','amplification'])get(id).oninput=draw;
  get('prev').onclick=()=>{syncPosition(+get('position').value-windowSize()/2);draw();};
  get('next').onclick=()=>{syncPosition(+get('position').value+windowSize()/2);draw();};
  view.onwheel=event=>{event.preventDefault();const zoom=get('time-zoom');zoom.value=clamp(+zoom.value-Math.sign(event.deltaY)*.18,0,4.3);draw();};
  view.onclick=event=>{if(!converted)return;const [x]=point(event,view);const span=windowSize(),start=clamp(+get('position').value,0,Math.max(0,source.duration-span));selected=clamp(Math.round((start+clamp((x-bounds.x)/bounds.w,0,1)*span)*converted.rate),0,converted.raw.length-1);draw();};
  view.onkeydown=event=>{if(!converted||!['ArrowLeft','ArrowRight'].includes(event.key))return;event.preventDefault();const delta=event.key==='ArrowLeft'?-1:1;selected=clamp(selected+delta,0,converted.raw.length-1);const time=selected/converted.rate,pos=+get('position').value;if(time<pos||time>pos+windowSize())syncPosition(Math.max(0,time-windowSize()/2));draw();};
  get('play').onclick=play;get('pause').onclick=()=>pause();get('stop').onclick=()=>{pause(true);syncPosition(0);draw();};
  get('listen').onchange=()=>pause(true);
  get('seek').oninput=()=>{const next=+get('seek').value,resume=Boolean(node);pause();seek=next;get('seek').value=seek;get('seek-value').textContent=tLabel(seek);syncPosition(seek);draw();if(resume)play();};
  get('volume').oninput=()=>{const value=+get('volume').value;get('volume-value').textContent=number(value*100)+'%';if(gain)gain.gain.setTargetAtTime(value,context.currentTime,.02);};
  document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();if(stream){stopMic();status('画面を離れたためマイクを停止しました。');}else ++micRevision;cancelAnimationFrame(frame);frame=0;}else scheduleFrame();},{signal});
  signal.addEventListener('abort',()=>{cancelAnimationFrame(frame);clearTimeout(updateTimer);stopMic();pause();context?.close();});
  const presets={
    reference:[8000,8,'基準：1秒に8,000回測り、256段階で記録。'],
    time:[1000,8,'点だけ減らした：1秒に1,000回。横に並ぶ点の間隔が広がる。段階は256のまま。'],
    levels:[8000,2,'段階だけ減らした：4段階。点が上下どの高さに丸められるか、波形の破線に注目。']
  };
  const presetButtons=[...root.querySelectorAll('[data-audio-preset]')];
  function markPreset(key){
    for(const button of presetButtons)button.setAttribute('aria-pressed',button.dataset.audioPreset===key);
  }
  function applyPreset(key){
    const [rate,bits,note]=presets[key];
    get('rate').value=rate;get('depth').value=bits;get('channels').value=1;
    get('filter').checked=false;get('frequency').value=440;
    get('position').value=0;get('time-zoom').value=2;
    get('amplification').value=1;
    for(const layer of ['original','samples','quantized','freeze'])get(layer).checked=true;
    for(const layer of ['connected','hold','values','binary'])get(layer).checked=false;
    markPreset(key);get('audio-compare-note').textContent=note;
    openSound('sine');
  }
  for(const button of presetButtons)button.onclick=()=>applyPreset(button.dataset.audioPreset);
  for(const id of ['sound','frequency','rate','custom-rate','depth','channels','filter','audio-file','microphone']){
    get(id).addEventListener(id==='sound'||id==='audio-file'?'change':id==='microphone'?'click':'input',()=>{
      markPreset('');get('audio-compare-note').textContent='手動設定で比較中。上の3つのボタンで基本の比較に戻せます。';
    });
  }
  function hear(which){
    if(!converted||state==='mic'){status('再生できる音源を選んでください。');return;}
    pause(true);syncPosition(0);get('listen').value=which;draw();play();
  }
  get('quick-before').onclick=()=>hear('before');
  get('quick-after').onclick=()=>hear('after');
  get('quick-stop').onclick=()=>get('stop').click();
  get('volume').oninput();applyPreset('reference');
}
