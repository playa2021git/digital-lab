import {binary, hex, number} from './utils.js';

const encoder = new TextEncoder();
const controls = 'NUL SOH STX ETX EOT ENQ ACK BEL BS HT LF VT FF CR SO SI DLE DC1 DC2 DC3 DC4 NAK SYN ETB CAN EM SUB ESC FS GS RS US'.split(' ');
const asciiGroups = [
  ['大文字', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'],
  ['小文字', 'abcdefghijklmnopqrstuvwxyz'],
  ['数字・記号・空白', Array.from({length:95}, (_, i) => String.fromCharCode(i + 32)).filter(char => !/[a-z]/i.test(char)).join('')],
];
const japanese = 'あいうえお日本語😊';

export function describe(text) {
  return Array.from(text, character => {
    const code = character.codePointAt(0);
    return {character, code, ascii: code < 128 ? code : null, utf8: [...encoder.encode(character)]};
  });
}

function visibleChar(character) {
  const code = character.codePointAt(0);
  if (code === 32) return '空白';
  if (code === 10) return '改行';
  if (code < 32) return controls[code];
  if (code === 127) return 'DEL';
  return character;
}

function mountPatterns(root) {
  const less = root.querySelector('#fewer-digits');
  const more = root.querySelector('#more-digits');
  const patternGroups = root.querySelector('.pattern-groups');
  let digits = 1;

  function render() {
    const total = 2 ** digits;
    patternGroups.classList.toggle('pattern-groups-roomy', digits <= 4);
    root.querySelector('#digit-count').textContent = digits + ' 桁';
    root.querySelector('#pattern-count').textContent = number(total) + ' 通り';
    root.querySelector('#pattern-rule').textContent = digits === 1
      ? '1桁なら、0か1の2通り。'
      : `左の桁が0のときに ${number(total / 2)} 通り、1のときにも ${number(total / 2)} 通り。`;
    const next = digits === 8 ? '1桁増えるたびに、区別できる組み合わせは2倍になります。'
      : `もう1桁足すと、${number(total)} 通りから ${number(total * 2)} 通りに。`;
    root.querySelector('#next-count').textContent = next;
    less.disabled = digits === 1;
    more.disabled = digits === 8;

    patternGroups.replaceChildren(...[0, 1].map(leading => {
      const group = document.createElement('section');
      const title = document.createElement('h3');
      title.textContent = digits === 1 ? String(leading) : `左の桁が ${leading}`;
      const tiles = document.createElement('div');
      tiles.className = 'pattern-tiles';
      for (let i = 0; i < total / 2; i++) {
        const tile = document.createElement('span');
        tile.className = 'pattern-tile';
        const first = document.createElement('b');
        first.textContent = leading;
        tile.append(first, digits > 1 ? binary(i, digits - 1) : '');
        tiles.append(tile);
      }
      group.append(title, tiles);
      return group;
    }));
  }
  less.onclick = () => { digits--; render(); };
  more.onclick = () => { digits++; render(); };
  render();
}

export function mount(root) {
  root.innerHTML = `
    <section class="panel stack binary-lesson" aria-labelledby="binary-heading">
      <div class="lesson-lead"><div>
        <h2 id="binary-heading"><span class="lesson-step">1</span> 0と1で、いくつ区別できる？</h2>
        <p>コンピュータの中では、「あ」も「A」も、すべて0と1の並びです。<br class="wide-only">コンピュータは、その並びを使って計算したり、画面に文字や画像を表示したりします。</p>
      </div><div class="binary-switch" aria-label="1桁で区別できる2つの状態"><div><strong>0</strong><span>オフ</span></div><div><strong>1</strong><span>オン</span></div></div></div>
      <div class="pattern-toolbar">
        <div class="digit-controls" aria-label="桁数を変更"><button id="fewer-digits" aria-label="1桁減らす">−</button><strong id="digit-count"></strong><button id="more-digits" aria-label="1桁増やす">＋</button></div>
        <div class="pattern-result" aria-live="polite"><strong id="pattern-count"></strong><span id="pattern-rule"></span></div>
      </div>
      <div class="pattern-scroll" tabindex="0" role="region" aria-label="0と1の組み合わせ一覧"><div class="pattern-groups"></div></div>
      <p class="binary-tip" id="next-count"></p>
    </section>
    <section class="panel stack code-lesson" aria-labelledby="code-heading">
      <div><h2 id="code-heading"><span class="lesson-step">2</span> 0と1の並びに、文字を割り当てる</h2>
      <p>人があらかじめ「<strong>01000001 は A</strong>」「<strong>01100001 は a</strong>」と決めました。この対応をまとめたものが、文字コード表です。</p></div>
      <div class="code-workbench"><div class="code-entry">
        <label for="code-input">文字を入力</label>
        <input id="code-input" type="text" maxlength="64" value="A" autocomplete="off" spellcheck="false" aria-describedby="code-hint">
        <div class="row examples"><button type="button" data-example="A">A</button><button type="button" data-example="a">a</button><button type="button" data-example="Aa">Aa</button><button type="button" data-example="あ">あ</button><button type="button" data-example="ABC">ABC</button><button type="button" data-example="😊">😊</button></div>
        <p class="hint" id="code-hint">入力した文字に対応するマスが光ります。表から文字を選ぶこともできます。</p>
      </div><div class="code-display"><div class="code-selection" aria-live="polite"></div><div class="row code-picker" aria-label="入力した文字から選ぶ" hidden></div></div></div>
      <div class="code-table"><h3>文字コード表 <small>大文字・小文字は別の文字</small></h3><div class="code-groups"></div></div>
      <details class="code-extra"><summary>おまけを見る（10進数・16進数・Unicodeなど）</summary>
        <p class="hint">Unicodeは文字に番号を割り当てます。UTF-8はその番号を0と1の列へ変換するルールです。8桁（8ビット）で1バイトです。ASCIIは7ビットの規格で、表ではUTF-8の1バイトと同じ8桁で表示しています。</p>
        <div class="table-wrap"><table><thead><tr><th>文字</th><th>ASCII</th><th>Unicode</th><th>10進数</th><th>16進数</th><th>UTF-8（16進バイト列）</th><th>バイト数</th></tr></thead><tbody></tbody></table></div>
        <p class="hint code-total"></p>
      </details>
    </section>`;
  mountPatterns(root);
  const input = root.querySelector('#code-input');
  const groups = root.querySelector('.code-groups');
  const picker = root.querySelector('.code-picker');
  const selection = root.querySelector('.code-selection');
  const buttons = new Map();
  let rows = [];
  let active;

  function digitsFor(row) {
    return row.utf8.map(byte => binary(byte)).join(' ');
  }

  function select(character) {
    input.value = character;
    update();
  }

  function makeTile(row) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'code-tile';
    const glyph = document.createElement('strong');
    glyph.textContent = visibleChar(row.character);
    const code = document.createElement('code');
    code.textContent = digitsFor(row);
    button.append(glyph, code);
    button.onclick = () => select(row.character);
    buttons.set(row.character, button);
    return button;
  }

  function addGroup(label, characters, wide = false) {
    const group = document.createElement('section');
    const heading = document.createElement('h4');
    heading.textContent = label;
    const grid = document.createElement('div');
    grid.className = wide ? 'code-grid code-grid-wide' : 'code-grid';
    grid.append(...describe(characters).map(makeTile));
    group.append(heading, grid);
    groups.append(group);
    return grid;
  }

  for (const [label, characters] of asciiGroups) addGroup(label, characters);
  const other = addGroup('日本語・絵文字など（UTF-8）', japanese, true);
  const examples = new Set(japanese);

  function renderSelection() {
    selection.replaceChildren();
    const current = rows.find(({character}) => character === active);
    if (!current) {
      selection.textContent = '文字を入力すると、ここに0と1の並びが出ます。';
      return;
    }
    const graphic = document.createElement('div');
    graphic.className = 'code-mapping';
    const glyph = document.createElement('strong');
    glyph.className = 'mapping-character';
    glyph.textContent = visibleChar(current.character);
    const arrow = document.createElement('span');
    arrow.className = 'mapping-arrow';
    arrow.textContent = '↔';
    const byteRow = document.createElement('div');
    byteRow.className = 'mapping-bytes';
    for (const byte of current.utf8) {
      const span = document.createElement('span');
      span.className = 'mapping-byte';
      const code = binary(byte);
      span.setAttribute('role', 'img');
      span.setAttribute('aria-label', [...code].join(' '));
      for (const digit of code) {
        const bit = document.createElement('b');
        bit.textContent = digit;
        bit.dataset.bit = digit;
        bit.setAttribute('aria-hidden', 'true');
        span.append(bit);
      }
      byteRow.append(span);
    }
    graphic.append(glyph, arrow, byteRow);
    const caption = document.createElement('p');
    caption.className = 'hint';
    caption.textContent = current.ascii === null
      ? `この文字はASCIIの表にありません。UTF-8では8桁ずつ、${current.utf8.length}組で表します。`
      : 'この表では、8桁の並びがこの文字を表します。';
    selection.append(graphic, caption);
  }

  function markMatches(matches) {
    for (const [character, button] of buttons) {
      button.classList.toggle('code-match', matches.has(character));
      button.classList.toggle('code-current', character === active);
      const marker = character === active ? '、表示中' : matches.has(character) ? '、入力と一致' : '';
      button.setAttribute('aria-label', `${visibleChar(character)} ${button.querySelector('code').textContent}${marker}`);
    }
  }

  function update() {
    rows = describe(input.value);
    const matches = new Set(rows.map(({character}) => character));
    active = rows[0]?.character;
    for (const [character, button] of buttons) {
      const value = character.codePointAt(0);
      if ((value < 32 || value > 126) && !examples.has(character) && !matches.has(character)) {
        button.remove();
        buttons.delete(character);
      }
    }
    for (const row of rows) {
      if (!buttons.has(row.character)) other.append(makeTile(row));
    }
    picker.hidden = matches.size < 2;
    picker.replaceChildren(...Array.from(matches, character => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = visibleChar(character);
      button.setAttribute('aria-pressed', character === active);
      button.onclick = () => {
        active = character;
        for (const item of picker.children) item.setAttribute('aria-pressed', item === button);
        renderSelection();
        markMatches(matches);
      };
      return button;
    }));
    renderSelection();
    markMatches(matches);
    root.querySelector('tbody').replaceChildren(...rows.map(row => {
      const tr = document.createElement('tr');
      for (const value of [visibleChar(row.character), row.ascii ?? '—', `U+${hex(row.code,4)}`, row.code, hex(row.code), row.utf8.map(byte => hex(byte)).join(' '), row.utf8.length]) {
        tr.insertCell().textContent = value;
      }
      return tr;
    }));
    root.querySelector('.code-total').textContent = `コードポイント ${rows.length} 個 ／ UTF-8 合計 ${encoder.encode(input.value).length} バイト`;
  }

  for (const button of root.querySelectorAll('[data-example]')) button.onclick = () => select(button.dataset.example);
  input.oninput = update;
  update();
}
