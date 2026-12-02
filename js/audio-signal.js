import {clamp} from './utils.js';

export const originRate = 48000;
const tone = (type, phase) => {
  const x = phase - Math.floor(phase);
  if (type === 'sine') return Math.sin(2 * Math.PI * x);
  if (type === 'triangle') return 1 - 4 * Math.abs(x - .5);
  if (type === 'square') return x < .5 ? 1 : -1;
  return 2 * x - 1;
};
export function synth(type, hz) {
  const duration = type === 'melody' ? 4 : 2;
  const notes = [261.63,329.63,392,523.25,440,392,329.63,261.63];
  let random = 413;
  const channels = [new Float32Array(duration * originRate)];
  const continuous = ['sine','triangle','square','saw'].includes(type) ? t => .77 * tone(type, t * hz) : null;
  for (let i = 0; i < channels[0].length; i++) {
    const t = i / originRate;
    if (continuous) channels[0][i] = continuous(t);
    else if (type === 'noise') {
      random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
      channels[0][i] = .62 * (random / 2 ** 31 - 1);
    } else {
      const d = t % .5, f = notes[Math.floor(t * 2)];
      const p = 2 * Math.PI * f * d;
      const envelope = Math.min(1, d * 180) * Math.exp(-d * 5);
      channels[0][i] = envelope * (.64 * Math.sin(p) + .18 * Math.sin(2 * p) + .08 * Math.sin(3.01 * p));
    }
  }
  return {channels, rate:originRate, duration, continuous};
}
export function interpolate(samples, index) {
  const low = clamp(Math.floor(index),0,samples.length-1);
  return samples[low] + (samples[Math.min(low+1,samples.length-1)]-samples[low])*clamp(index-low,0,1);
}
export function quantize(value,bits) {
  const max=2**bits-1;
  const code=Math.round((clamp(value,-1,1)+1)*max/2);
  return {code, amplitude:2*code/max-1};
}
function lowPass(input, rate, cutoff) {
  const angle=2*Math.PI*cutoff/rate, cos=Math.cos(angle), sin=Math.sin(angle);
  let first=input;
  // Fourth-order Butterworth, implemented as two biquad sections.
  for (const q of [.5411961,1.306563]) {
    const alpha=sin/(2*q), norm=1/(1+alpha);
    const b0=(1-cos)*.5*norm,b1=2*b0,a1=-2*cos*norm,a2=(1-alpha)*norm;
    const result=new Float32Array(first.length);
    let x1=0,x2=0,y1=0,y2=0;
    for(let i=0;i<first.length;i++){
      const x=first[i];const y=b0*x+b1*x1+b0*x2-a1*y1-a2*y2;
      result[i]=y;x2=x1;x1=x;y2=y1;y1=y;
    }
    first=result;
  }
  return first;
}
export function convertSound(source,rate,bits,count,filter) {
  const channels = [];
  let raw, codes;
  for(let c=0;c<count;c++){
    let input=source.channels[Math.min(c,source.channels.length-1)];
    if(count===1&&source.channels.length>1) input=input.map((value,i)=>(value+source.channels[1][i])*.5);
    const filtered=filter&&rate<source.rate;
    if(filtered)input=lowPass(input,source.rate,rate*.42);
    const length=Math.max(1,Math.floor(source.duration*rate));
    const channel=new Float32Array(length);
    if(c===0){raw=new Float32Array(length);codes=new Uint16Array(length);}
    const max=2**bits-1;
    for(let i=0;i<length;i++){
      const value=source.continuous&&!filtered?source.continuous(i/rate):interpolate(input,i*source.rate/rate);
      const code=Math.round((clamp(value,-1,1)+1)*max*.5);
      channel[i]=code*2/max-1;
      if(c===0){raw[i]=value;codes[i]=code;}
    }
    channels.push(channel);
  }
  return {channels,raw,codes,rate,duration:channels[0].length/rate};
}
