import {bytes, number, options} from './utils.js';
export const examples = [
  ['半角英数字1文字',1,'UTF-8のASCII文字'],['日本語1文字',3,'UTF-8の「あ」'],['短い文章',300,'「あ」と同じ3バイトの文字100字'],
  ['低解像度の画像',320*180*3,'320×180、24ビット非圧縮'],['スマートフォンの写真',3e6,'JPEG 約3 MB／枚','枚'],
  ['4Kの非圧縮画像',3840*2160*3,'3840×2160、24ビット'],['音楽1曲',192000/8*240,'192 kbps、4分間','曲'],
  ['動画1分間',8000000/8*60,'音声込み8 Mbps、1分間','分'],['128 GBストレージ',128e9,'10進表記'],['1 TBストレージ',1e12,'10進表記']
];
export const unitBytes = (index, base) => index === 0 ? 1/8 : base ** (index - 1);
export function mount(root) {
  root.innerHTML = `<section class="panel stack"><h2>データのまとまりを観察</h2><div class="controls"><label>単位系<select id="base"><option value="1000">10進（KB・MB）</option><option value="1024">2進（KiB・MiB）</option></select></label><label>観察する単位<select id="unit"></select></label><button id="unit-down">小さい単位へ</button><button id="unit-up">大きい単位へ</button></div><div class="unit-tiles" aria-hidden="true"></div><output id="unit-label"></output></section>
  <section class="panel stack"><h2>保存できる量を計算</h2><div class="controls"><label>容量<input id="capacity" type="number" min="0" max="1000000" value="128"></label><label>単位<select id="capacity-unit"></select></label><label>データの種類<select id="data-type">${options(examples.slice(0,8).map(([name],i)=>[i,name]),4)}</select></label></div><output id="capacity-result" class="readout"></output></section>
  <section class="panel capacity-examples"><h2>身近なデータの容量</h2><p class="hint">写真・音楽・動画は条件を仮定した概算です。</p><div class="table-wrap"><table><thead><tr><th>データ</th><th>容量</th><th>計算条件</th></tr></thead><tbody></tbody></table></div></section>`;
  const get = id => root.querySelector('#'+id);
  let base = 1000;
  function units() { return ['bit','B',...(base === 1000 ? ['KB','MB','GB','TB'] : ['KiB','MiB','GiB','TiB'])]; }
  function selectOptions(unit = 1, capacity = 4) {
    const list = units().map((name,index)=>[index,name]);
    get('unit').innerHTML = options(list,unit);
    get('capacity-unit').innerHTML = options(list.slice(1),capacity);
  }
  function render() {
    const index = +get('unit').value;
    const total = index === 0 ? 1 : index === 1 ? 8 : base;
    const cells = index < 2 ? total : base === 1000 ? 25 : 32;
    const tiles = root.querySelector('.unit-tiles');
    tiles.style.gridTemplateColumns = `repeat(${Math.min(8,cells)},1fr)`;
    tiles.innerHTML = '<span class="active"></span>' + '<span></span>'.repeat(cells-1);
    get('unit-label').textContent = index === 0 ? '1 bitは0または1を表す単位です。' : `1 ${units()[index]} = ${number(total)} ${units()[index-1]}${index > 1 ? `（${cells}区画 × ${total/cells} ${units()[index-1]}）` : ''} ／ ${bytes(unitBytes(index,base))}`;
    get('unit-down').disabled = index === 0;
    get('unit-up').disabled = index === 5;
    const [, size, , suffix = '個'] = examples[+get('data-type').value];
    const count = Math.max(0, +get('capacity').value) * unitBytes(+get('capacity-unit').value,base) / size;
    get('capacity-result').textContent = suffix === '分' ? `約 ${number(count/60)} 時間（${number(count)} 分）` : `約 ${number(Math.floor(count))} ${suffix}`;
    root.querySelector('tbody').innerHTML = examples.map(([name,size,note]) => {
      const level = Math.min(5, Math.max(1,1+Math.floor(Math.log(size)/Math.log(base))));
      return `<tr><td>${name}</td><td>${number(size/unitBytes(level,base))} ${units()[level]}</td><td>${note}</td></tr>`;
    }).join('');
  }
  get('base').onchange = () => { base = +get('base').value; selectOptions(+get('unit').value,+get('capacity-unit').value); render(); };
  root.oninput = render;
  get('unit-down').onclick = () => { get('unit').value = +get('unit').value-1; render(); };
  get('unit-up').onclick = () => { get('unit').value = +get('unit').value+1; render(); };
  selectOptions();
  render();
}
