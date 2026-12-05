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

function mountPatternDemo(root, openList) {
  const dialog = root.querySelector('#pattern-demo');
  const reveal = dialog.querySelector('#reveal-patterns');
  const result = dialog.querySelector('#pattern-reveal-result');
  const preview = dialog.querySelector('.pattern-prediction');
  const list = dialog.querySelector('#open-pattern-list');
  const field = dialog.querySelector('.pattern-field');
  const context = field.getContext('2d');

  // One canvas pixel represents one combination. Each square covers 16 by 16 pixels.
  const blockSide = 16;
  for (let y = 0; y < field.height; y += blockSide) {
    for (let x = 0; x < field.width; x += blockSide) {
      const first = x === 0 && y === 0;
      const even = (x / blockSide + y / blockSide) % 2 === 0;
      context.fillStyle = first ? '#ffd374' : even ? '#4deac7' : '#269e96';
      context.fillRect(x, y, blockSide, blockSide);
      if (!first) {
        context.fillStyle = '#081d24';
        context.fillRect(x + blockSide - 1, y, 1, blockSide);
        context.fillRect(x, y + blockSide - 1, blockSide, 1);
      }
    }
  }

  root.querySelector('#show-pattern-demo').onclick = () => {
    preview.hidden = reveal.hidden = false;
    result.hidden = list.hidden = true;
    dialog.showModal();
  };
  dialog.querySelector('#close-pattern-demo').onclick = () => dialog.close();
  reveal.onclick = () => {
    preview.hidden = reveal.hidden = true;
    result.hidden = list.hidden = false;
    result.querySelector('h3').focus();
  };
  list.onclick = () => {
    dialog.close();
    openList();
  };
}

function mountPatterns(root) {
  const maxDigits = 16;
  const pageSize = 256;
  const less = root.querySelector('#fewer-digits');
  const more = root.querySelector('#more-digits');
  const tiles = root.querySelector('.pattern-tiles');
  const pager = root.querySelector('.pattern-pagination');
  const first = root.querySelector('#patterns-first');
  const previous = root.querySelector('#patterns-previous');
  const next = root.querySelector('#patterns-next');
  const last = root.querySelector('#patterns-last');
  let digits = 1;
  let page = 0;
  const lastPage = () => Math.ceil(2 ** digits / pageSize) - 1;

  function renderPage() {
    const total = 2 ** digits;
    const start = page * pageSize;
    const end = Math.min(start + pageSize, total);
    pager.hidden = total <= pageSize;
    first.disabled = previous.disabled = page === 0;
    next.disabled = last.disabled = page === lastPage();
    root.querySelector('#patterns-shown').textContent = `${number(start + 1)}〜${number(end)} 件目 ／ 全 ${number(total)} 通り`;
    tiles.start = start + 1;
    tiles.replaceChildren(...Array.from({length: end - start}, (_, i) => {
      const tile = document.createElement('li');
      tile.className = 'pattern-tile';
      tile.textContent = binary(start + i, digits);
      return tile;
    }));
    tiles.parentElement.scrollTop = 0;
  }

  function renderDigits() {
    const total = 2 ** digits;
    tiles.classList.toggle('pattern-tiles-roomy', digits <= 4);
    root.querySelector('#digit-count').textContent = digits + ' 桁';
    root.querySelector('#pattern-count').textContent = number(total) + ' 通り';
    root.querySelector('#next-count').textContent = digits === maxDigits
      ? '8桁の256通りから、さらに256倍！'
      : `もう1桁足すと、${number(total)} 通りから ${number(total * 2)} 通りに。`;
    less.disabled = digits === 1;
    more.disabled = digits === maxDigits;
    page = 0;
    renderPage();
  }

  function showPage(index) {
    page = index;
    renderPage();
  }

  less.onclick = () => { digits--; renderDigits(); };
  more.onclick = () => { digits++; renderDigits(); };
  first.onclick = () => showPage(0);
  previous.onclick = () => showPage(page - 1);
  next.onclick = () => showPage(page + 1);
  last.onclick = () => showPage(lastPage());
  mountPatternDemo(root, () => {
    digits = maxDigits;
    renderDigits();
    tiles.parentElement.focus();
  });
  renderDigits();
}

export function mount(root) {
  root.innerHTML = `
    <section class="panel stack guided" aria-labelledby="bit-switch-title">
      <h2 id="bit-switch-title">1つだけ変えると、別の文字になる？</h2>
      <p class="hint">最初は大文字の A。左から3番目のスイッチを押してみよう。</p>
      <div class="guided-code"><div id="ascii-switches" class="bit-switches" role="group" aria-label="8個のビットスイッチ"></div>
      <span aria-hidden="true">→</span><output id="ascii-glyph" aria-label="表示される文字" aria-live="polite"></output></div>
      <div class="row"><button id="reset-ascii" type="button">A に戻す</button><a href="#bitmap-editor">文字の形をドットで見る →</a></div>
      <p class="hint">これは文字の形ではなく、どの文字を表示するかを表す番号。下の表で日本語や絵文字は何バイトか比べてみよう。</p>
    </section>
    <section class="panel stack binary-lesson" aria-labelledby="binary-heading">
      <div class="lesson-lead"><div>
        <h2 id="binary-heading"><span class="lesson-step">1</span> 0と1で、いくつ区別できる？</h2>
        <p>コンピュータの中では、「あ」も「A」も、すべて0と1の並びです。<br class="wide-only">コンピュータは、その並びを使って計算したり、画面に文字や画像を表示したりします。</p>
      </div><div class="binary-switch" aria-label="1桁で区別できる2つの状態"><div><strong>0</strong><span>オフ</span></div><div><strong>1</strong><span>オン</span></div></div></div>
      <div class="pattern-toolbar">
        <div class="digit-controls" aria-label="桁数を変更"><button id="fewer-digits" aria-label="1桁減らす">−</button><strong id="digit-count"></strong><button id="more-digits" aria-label="1桁増やす">＋</button></div>
        <div class="pattern-result" aria-live="polite"><strong id="pattern-count"></strong></div>
        <p class="binary-tip" id="next-count"></p>
        <button id="show-pattern-demo" type="button" aria-haspopup="dialog">8桁 → 16桁、何倍？</button>
        <details class="pattern-scale"><summary>64ビットだと？</summary>
          <p>64個の0・1を並べると、2<sup>64</sup> ＝ <strong id="patterns-64-count">${number(2n ** 64n)}</strong> 通り。64ビットのCPUでは、整数を扱うときの基本的な幅が64ビットです。データの長さは用途によって変わります。</p>
        </details>
      </div>
      <div class="pattern-scroll" tabindex="0" role="region" aria-label="0と1の組み合わせ一覧"><ol id="pattern-list" class="pattern-tiles"></ol></div>
      <div class="pattern-pagination" role="group" aria-label="組み合わせ一覧のページ操作" hidden>
        <p id="patterns-shown" aria-live="polite"></p>
        <div class="row">
          <button id="patterns-first" type="button" aria-controls="pattern-list">最初</button>
          <button id="patterns-previous" type="button" aria-controls="pattern-list">前へ</button>
          <button id="patterns-next" type="button" aria-controls="pattern-list">次へ</button>
          <button id="patterns-last" type="button" aria-controls="pattern-list">最後</button>
        </div>
      </div>
      <dialog id="pattern-demo" class="pattern-demo" aria-labelledby="pattern-demo-heading">
        <div class="demo-heading">
          <div>
            <p class="demo-kicker">8桁 → 16桁</p>
            <h2 id="pattern-demo-heading">桁を2倍にすると、何通りになる？</h2>
          </div>
          <button id="close-pattern-demo" type="button" aria-label="比較を閉じる">×</button>
        </div>
        <div class="demo-stage">
          <div class="demo-reference">
            <p>8桁の組み合わせ</p>
            <p class="demo-count"><strong>256</strong> 通り</p>
            <div class="demo-tile-frame"><span class="demo-tile" aria-hidden="true"></span></div>
            <p class="demo-caption">黄色い四角1個ぶん</p>
          </div>
          <div class="demo-target">
            <div class="pattern-prediction">
              <span class="demo-question" aria-hidden="true">?</span>
              <p>16桁にすると、黄色い四角<br>何個ぶんになると思う？</p>
            </div>
            <div id="pattern-reveal-result" hidden>
              <h3 tabindex="-1" class="demo-count"><strong>65,536</strong> 通り</h3>
              <canvas class="pattern-field" width="256" height="256" role="img" aria-label="8桁ぶんの黄色い四角1個と、同じ大きさの緑の四角255個が縦横16個ずつ並ぶ図"></canvas>
              <p class="demo-caption">黄色い四角と同じ大きさの四角が、縦16個 × 横16個。<br>8桁のときの<strong>256倍</strong>！</p>
            </div>
          </div>
        </div>
        <div class="demo-actions">
          <p>小さな点1つが、0と1の並び1通り。</p>
          <button id="reveal-patterns" type="button" autofocus>16桁の答えを見る →</button>
          <button id="open-pattern-list" type="button" hidden>16桁の一覧を見る</button>
        </div>
      </dialog>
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
  const switches = root.querySelector('#ascii-switches');
  const result = root.querySelector('#ascii-glyph');
  let value = 65;
  const bits = Array.from({length: 8}, (_, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.onclick = () => { value ^= 1 << (7 - index); renderBits(); };
    return button;
  });
  switches.append(...bits);
  function renderBits() {
    [...binary(value)].forEach((digit, i) => {
      bits[i].textContent = digit;
      bits[i].setAttribute('aria-label', `左から${i + 1}番目、${digit}`);
      bits[i].setAttribute('aria-pressed', digit === '1');
    });
    result.textContent = value > 127 ? 'ASCIIの範囲外' : value >= 33 && value < 127
      ? String.fromCharCode(value) : value === 32 ? '空白' : '制御文字';
  }
  root.querySelector('#reset-ascii').onclick = () => { value = 65; renderBits(); };
  renderBits();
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
