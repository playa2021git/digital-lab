import {binary, hex, bitButtons, number} from './utils.js';
const encoder = new TextEncoder();
const controls = 'NUL SOH STX ETX EOT ENQ ACK BEL BS HT LF VT FF CR SO SI DLE DC1 DC2 DC3 DC4 NAK SYN ETB CAN EM SUB ESC FS GS RS US'.split(' ');
export function describe(text) {
  return Array.from(text, character => {
    const code = character.codePointAt(0);
    return {character, code, ascii: code < 128 ? code : null, utf8: [...encoder.encode(character)]};
  });
}
function asciiName(value) {
  if (value > 127) return 'ASCII範囲外';
  if (value < 32) return `${controls[value]}（制御文字）`;
  if (value === 127) return 'DEL（制御文字）';
  if (value === 32) return 'SP（空白）';
  return String.fromCharCode(value);
}
export function mount(root) {
  root.innerHTML = `<section class="panel stack"><h2>文字を数値で見る</h2><label>入力文字列<textarea rows="2" maxlength="1000">A</textarea></label><div class="row examples"></div><output class="stats"></output>
  <div class="table-wrap"><table><thead><tr>${['文字','ASCII','Unicode','10進数','2進数','16進数','UTF-8（16進バイト列）','バイト数'].map(item => `<th scope="col">${item}</th>`).join('')}</tr></thead><tbody></tbody></table></div>
  <p class="hint">10進・2進・16進は同じコードポイントの書き方です。右側はUTF-8で保存するバイト列です。</p></section>
  <section class="panel stack"><h2>1バイトのビット操作</h2><div class="bits"></div><p class="readout bit-result"></p></section>`;
  const input = root.querySelector('textarea');
  const tbody = root.querySelector('tbody');
  function render() {
    const rows = describe(input.value);
    root.querySelector('output').textContent = `${number(rows.length)} 文字 ／ UTF-8 合計 ${number(encoder.encode(input.value).length)} バイト`;
    tbody.replaceChildren(...rows.map(({character, code, ascii, utf8}) => {
      const tr = document.createElement('tr');
      const cells = [code < 33 || code === 127 ? asciiName(code) : character, ascii ?? '—', `U+${hex(code,4)}`, code, binary(code), hex(code), utf8.map(value => hex(value)).join(' '), utf8.length];
      for (const value of cells) tr.insertCell().textContent = value;
      return tr;
    }));
  }
  for (const example of ['A','ABC','Hello','あいうえお','日本語','技術','🔬😊']) {
    const button = document.createElement('button');
    button.textContent = example;
    button.onclick = () => { input.value = example; render(); };
    root.querySelector('.examples').append(button);
  }
  let value = 65;
  const change = weight => { value ^= weight; renderBits(); };
  function renderBits() {
    bitButtons(root.querySelector('.bits'), value, change);
    root.querySelector('.bit-result').textContent = `10進数 ${value} ／ 16進数 ${hex(value)} ／ ASCII ${asciiName(value)}`;
  }
  input.oninput = render;
  render();
  renderBits();
}
