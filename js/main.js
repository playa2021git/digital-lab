import {catURL} from './utils.js';

const icons = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2"/>',
  moon: '<path d="M20 15a8 8 0 0 1-11-11 8.5 8.5 0 1 0 11 11Z"/>',
  search: '<circle cx="10" cy="10" r="5.5"/><path d="m14 14 5 5"/>',
  grid: '<path d="M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z"/>'
};
const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name]}</svg>`;
const labs = [
  ['character-code','2進数と文字コード','0と1の組み合わせから文字が生まれる','#55dfd3','左から3番目のビットを押して、A が何に変わるか見てみよう。','0と1を並べて数を表すしくみが2進数です。1桁増えるたびに並び方が2倍になり、それだけ多くのものを区別できます。','同じ並びでも、使う約束によって数や文字など別のデータとして読めます。画面で1文字に見える絵文字も、複数のUnicodeコードポイントから成る場合があります。',['0と1の4桁で何種類のものを区別できるか、桁を足して確かめよう。','「Aa」と入力し、大文字と小文字の並びのどこが違うか比べよう。','Aと「あ」の並びを見て、8桁のまとまりの数を比べよう。']],
  ['data-size','データ容量と単位','ビットからテラバイトまで比べる','#7cbaff','単位を変えて、ひとつ前の単位がいくつ集まったか見てみよう。','8ビットで1バイト。KBは1,000 B、KiBは1,024 Bです。','保存できる個数は同じ容量でもファイル形式や圧縮率によって変わります。',['1 GBと1 GiBの差を確かめよう。','128 GBに何時間の動画が収まるか調べよう。']],
  ['image-resolution','画像のデジタル化','拡大して、画素とRGB値を観察する','#58e9c7','画像の上でホイールを回し、見たい画素をクリックしよう。','画像は色の付いた画素の集まりです。縦横の画素数が半分なら、画素数は4分の1です。','非圧縮の画素データ量は横×縦×ビット数÷8です。PNGには圧縮やファイルの付加情報があります。',['4KとFull HDの画素データ量を比較しよう。','画素のRGB値を2進数で読み取ろう。']],
  ['bitmap-editor','文字のドット化','文字を0と1にして、ドット絵を描く','#a997ff','32×32、8×8、4×4を順に押して、どこまで読めるか試してみよう。','フォントの輪郭を格子に置き、明るさをしきい値で白と黒に分けます。','ベクターフォントの輪郭も座標や曲線で表されたデジタル情報です。',['4×4で見分けられる漢字を探そう。','0と1を入れ替えて形がどう見えるか試そう。']],
  ['rgb-color','RGB・色数','光の3原色を混ぜ、色数の違いを比べる','#f095be','赤・緑・青のスライダーやビットを動かして、好きな色を作ろう。','赤・緑・青の光を加えると明るくなり、すべて最大なら白になります。','インデックスカラーは各画素に色番号を記録します。色番号に対応するRGB値には別のパレットが必要です。',['赤と緑を最大にすると何色になるだろう。','グラデーションを白黒に減色し、ディザリングを比べよう。']],
  ['audio-lab','音声のデジタル化','波形の拡大と音質の聴き比べ','#59e1cc','①と②、次に①と③を比べよう。点の間隔や高さを見て、元の音と変換した音を聴こう。','標本化は一定間隔で振幅を測ること。量子化は測った値を決められた段階に丸めることです。','読み込んだ音源にも既に標本があります。階段はサンプル保持の模式図で、DACの出力波形は復元フィルターでも変わります。',['16ビットと2ビットの音を聴き比べよう。','440 Hzを500 Hzで標本化し、フィルターの有無を比べよう。']],
  ['compression','データ圧縮','同じ画像を圧縮し、見た目と容量を比べる','#eebe72','JPEGの品質を下げ、画像の細部とファイルサイズを比べよう。','PNGは元の画素を復元する可逆圧縮です。ここで使うJPEGやWebPの品質指定は非可逆圧縮です。','ランレングス方式は同じ値が続くときに有利です。短い連続が多いと、長さを記録する分だけ容量が増えます。',['画像の見た目を保ちながら容量を10分の1にできるか試そう。','交互の0と1をランレングス圧縮してみよう。']],
  ['analog-digital','アナログとデジタル','連続的な変化と段階的な表示を比べる','#89baff','値のスライダーをゆっくり動かし、測定間隔と精度を変えてみよう。','アナログ表現は連続的な量、デジタル表現は離散的な値で状態を表します。','測定間隔を長くすると途中の変化が抜け落ち、表示精度を下げると異なる値が同じ表示になります。',['時計の秒針と数字が変わるタイミングを比べよう。','測定を細かくしても表示が変わらない条件を探そう。']]
];
const illustrations = [
  '<rect x="34" y="32" width="46" height="42" rx="7" fill="#43cfbb18"/><text x="48" y="61" font-size="28">A</text><path d="M93 53h29m-6-6 6 6-6 6"/><text x="135" y="59" font-size="17">01000001</text>',
  '<path d="M78 73V54h21v19zm28 0V45h21v28zm28 0V34h21v39zm28 0V20h21v53z" fill="#659ffd28"/><text x="61" y="90" font-size="10">B</text><text x="109" y="90" font-size="10">KB</text><text x="140" y="90" font-size="10">MB</text><text x="174" y="90" font-size="10">GB</text>',
  '<rect x="67" y="23" width="107" height="66" rx="6"/><circle cx="96" cy="45" r="8" fill="#55e9bb35"/><path d="m70 82 37-29 20 13 19-17 24 20"/><rect x="145" y="50" width="47" height="37" rx="4" fill="#152a37"/><path d="M161 51v35m15-35v35m-30-24h45m-45 12h45"/><path d="M161 62h15v12h-15z" fill="currentColor" opacity=".55"/>',
  '<g transform="translate(88 15)" fill="currentColor"><path d="M0 0h84v84H0zM0 14h84M0 28h84M0 42h84M0 56h84M0 70h84M14 0v84M28 0v84M42 0v84M56 0v84M70 0v84" fill="none" opacity=".43"/><path d="M14 14h14v14H14zM56 14h14v14H56zM14 42h14v14H14zM56 42h14v14H56zM28 56h28v14H28z"/></g>',
  '<circle cx="109" cy="45" r="28" fill="#ff466d85" stroke="#ff7188"/><circle cx="150" cy="45" r="28" fill="#37e7b47d" stroke="#50f3bc" style="mix-blend-mode:screen"/><circle cx="130" cy="71" r="28" fill="#4280ff90" stroke="#74a7ff" style="mix-blend-mode:screen"/>',
  '<path d="M25 55h208" opacity=".3"/><path d="M25 56c12 0 13-23 23-23s13 46 24 46 15-56 26-56 14 65 24 65 15-57 27-57 12 45 23 45 12-36 22-36 10 16 25 16h14" stroke-width="2.5"/><circle cx="98" cy="23" r="3" fill="currentColor"/><circle cx="122" cy="88" r="3" fill="currentColor"/><circle cx="149" cy="31" r="3" fill="currentColor"/>',
  '<path d="M50 29h50v50H50zm7 12h36m-36 12h36M57 65h36m39-11h29m-7-7 7 7-7 7m20-26h32v38h-32zm6 12h20m-20 13h20" fill="#ddae6323"/>',
  '<path d="M34 85h193M40 84V22" opacity=".38"/><path d="m40 79 168-55" opacity=".6"/><path d="M40 79h33V69h34V58h34V47h34V36h33V24" stroke-width="2.6"/>'
];
const app = document.querySelector('#app');
const theme = document.querySelector('#theme');
function setTheme(value) {
  document.documentElement.dataset.theme = value;
  theme.innerHTML = icon(value === 'dark' ? 'sun' : 'moon');
  theme.setAttribute('aria-label', value === 'dark' ? 'ライトモードに切替' : 'ダークモードに切替');
}
setTheme(localStorage.getItem('digital-lab-theme') === 'light' ? 'light' : 'dark');
theme.onclick = () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  setTheme(next);
  localStorage.setItem('digital-lab-theme', next);
};
const fullscreen = document.querySelector('#fullscreen');
fullscreen.hidden = !document.fullscreenEnabled;
fullscreen.onclick = async () => {
  if (document.fullscreenElement) await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
};
document.addEventListener('fullscreenchange', () => fullscreen.setAttribute('aria-label', document.fullscreenElement ? '全画面を終了' : '全画面'));

function home() {
  app.innerHTML = `<section class="hero" style="--hero-photo:url('${catURL.href}')">
  <div class="hero-content"><div class="eyebrow">技術・家庭科 ／ 情報の技術</div>
  <h1>すべての情報は、<br><span>0と1</span>でできている。</h1>
  <p>文字、画像、音声。いつも見たり聞いたりしている情報を拡大して、デジタルのしくみをのぞいてみよう。</p>
  <div class="hero-actions"><a class="primary" href="#character-code">${icon('search')} 0と1の実験からはじめる</a><a class="secondary" href="#labs">${icon('grid')} 実験室一覧</a><a class="secondary" href="./network.html">通信をのぞく →</a></div></div>
  <span class="sight" aria-hidden="true"></span><span class="photo-detail" aria-hidden="true">画像のデジタル顕微鏡</span></section>
  <section id="labs" class="lab-section"><div class="section-title"><h2>実験室一覧</h2><p>気になるテーマを選んで実験しよう。</p></div>
  <div class="card-grid">${labs.map(([id, title, description, color], i) => `<a class="lab-card" style="--card-color:${color}" href="#${id}"><div class="card-art"><svg viewBox="0 0 260 110" aria-hidden="true">${illustrations[i]}</svg></div>
  <div class="card-copy"><span class="lab-number">LAB ${String(i+1).padStart(2,'0')}</span><h3>${title}</h3><p>${description}</p><span class="card-arrow" aria-hidden="true">↗</span></div></a>`).join('')}</div></section>`;
}

let current;
let version = 0;
let controller;
async function route(reset = false) {
  const id = location.hash.slice(1);
  const index = labs.findIndex(lab => lab[0] === id);
  if (index < 0 && current === 'home') {
    if (id === 'labs') document.querySelector('#labs').scrollIntoView();
    else window.scrollTo(0, 0);
    return;
  }
  controller?.abort();
  controller = new AbortController();
  const sequence = ++version;
  if (index < 0) {
    current = 'home';
    document.title = 'デジタル実験室 DIGITAL LAB';
    home();
    if (id === 'labs') document.querySelector('#labs').scrollIntoView();
    else window.scrollTo(0, 0);
    return;
  }
  current = id;
  const [, title, , , intro, explanation, advanced, missions] = labs[index];
  document.title = `${title} | DIGITAL LAB`;
  app.innerHTML = `<div class="lab-heading">
    <div><div class="lab-meta"><a class="back" href="#labs">← 実験室一覧</a><span class="lab-number">LAB ${String(index+1).padStart(2,'0')}</span></div><h1 tabindex="-1">${title}</h1></div>
    <button id="reset" type="button">↻ リセット</button></div>
    <p class="intro"><strong>まず触ってみよう</strong>　${intro}</p>
    <div id="experiment" class="stack" data-lab="${id}" aria-label="実験操作"></div>
    <section class="panel help"><details><summary>何が起きているのだろう</summary><p>${explanation}</p></details>
    <details><summary>もっと詳しく知りたい人へ</summary><p>${advanced}</p></details>
    <details open><summary>実験ミッション</summary><ol>${missions.map(text => `<li>${text}</li>`).join('')}</ol></details></section>`;
  document.querySelector('#reset').onclick = () => route(true);
  if (!reset) {
    window.scrollTo(0, 0);
    app.querySelector('h1').focus({preventScroll:true});
  } else document.querySelector('#reset').focus({preventScroll:true});
  const target = document.querySelector('#experiment');
  try {
    const module = await import(`./${id}.js`);
    if (version === sequence) await module.mount(target, controller.signal);
  } catch (error) {
    if (version === sequence) target.textContent = `実験を開けませんでした。 ${error.message}`;
  }
}
window.addEventListener('hashchange', () => route());
route();
