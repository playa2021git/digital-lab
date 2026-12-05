const assert = require('node:assert/strict');
const path = require('node:path');
const asset = (...parts) => path.join(__dirname,'..','assets',...parts);
const {chromium} = require('playwright');

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM,
    args: ['--no-sandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
  });
  const base = process.env.TEST_URL || 'http://localhost:3000/digital-lab/';
  const page = await browser.newPage({viewport: {width: 1366, height: 768}, acceptDownloads: true});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('response', response => { if (response.status() >= 400) errors.push(String(response.status())+' '+response.url()); });
  const by = id => page.locator('#' + id);
  const go = async id => {
    await page.goto(base + '#' + id);
    await page.locator('#experiment .panel').first().waitFor();
  };
  const matches = async (selector, text) => {
    await page.waitForFunction(([selector, expected]) => document.querySelector(selector)?.textContent.includes(expected),[selector,text]);
  };
  const setRange = async (id,value) => by(id).evaluate((input,next)=>{
    input.value=next;
    input.dispatchEvent(new Event('input',{bubbles:true}));
  },value);
  try {
    await page.goto(base);
    assert.equal(await page.locator('.lab-card').count(),8);
    await page.locator('.hero .primary').click();
    await matches('#pattern-count','2 通り');
    await page.goto(base);
    await by('theme').click();
    assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
    await page.reload();
    assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
    await by('theme').click();
    if(await by('fullscreen').isVisible()){
      await by('fullscreen').click();
      await page.waitForFunction(()=>Boolean(document.fullscreenElement));
      await by('fullscreen').click();
      await page.waitForFunction(()=>!document.fullscreenElement);
    }
    if (process.env.SCREENSHOT) await page.screenshot({path:process.env.SCREENSHOT,fullPage:true});
    const functions = await page.evaluate(async base => {
      const {describe}=await import(new URL('js/character-code.js',base));
      const {pixelBytes,pcmBytes}=await import(new URL('js/utils.js',base));
      const {unitBytes}=await import(new URL('js/data-size.js',base));
      const {convertSound,quantize,synth}=await import(new URL('js/audio-signal.js',base));
      const {runs}=await import(new URL('js/compression.js',base));
      const tone=synth('sine',440);
      const raw=convertSound(tone,500,16,1,false);
      const filtered=convertSound(tone,500,16,1,true);
      const reduced=convertSound(tone,8000,2,2,false);
      return {
        ascii:describe('Aあ😀'), raw:pixelBytes(3840,2160,24), ratio:pixelBytes(3840,2160,24)/pixelBytes(1920,1080,24),
        bits:unitBytes(0,1000)*8, kibi:unitBytes(2,1024), pcm:pcmBytes(48000,16,2,60), rle:runs('1111111100000000'),
        stages:[1,2,8,16].map(bits=>quantize(1,bits).code+1),
        samples:reduced.channels.length===2&&reduced.channels[0].every((sample,i)=>Math.abs(sample-(reduced.codes[i]*2/3-1))<1e-7),
        alias:Math.abs(raw.raw[112])>.2&&Math.abs(filtered.raw[112])<.08
      };
    },base);
    assert.deepEqual(functions.ascii,[{character:'A',code:65,ascii:65,utf8:[65]},{character:'あ',code:12354,ascii:null,utf8:[227,129,130]},{character:'😀',code:128512,ascii:null,utf8:[240,159,152,128]}]);
    assert.equal(functions.raw,24883200);assert.equal(functions.ratio,4);assert.equal(functions.bits,1);assert.equal(functions.kibi,1024);
    assert.equal(functions.pcm,11520000);assert.deepEqual(functions.rle,[['1',8],['0',8]]);
    assert.deepEqual(functions.stages,[2,4,256,65536]);assert.ok(functions.samples);assert.ok(functions.alias);
    await go('character-code');
    const demo=by('pattern-demo');
    await by('show-pattern-demo').click();
    assert.equal(await demo.isVisible(),true);
    assert.equal(await by('pattern-reveal-result').isVisible(),false);
    await by('reveal-patterns').click();
    assert.equal(await by('pattern-reveal-result').isVisible(),true);
    await matches('#pattern-reveal-result','65,536');
    const canvas=demo.locator('canvas');
    assert.deepEqual(await canvas.evaluate(field=>[field.width,field.height]),[256,256]);
    assert.ok(await canvas.evaluate(field=>{
      const pixels=field.getContext('2d').getImageData(0,0,17,17).data;
      return pixels[0]===255 && pixels[16*4]!==pixels[0];
    }));
    await by('open-pattern-list').click();
    assert.equal(await demo.isVisible(),false);
    await matches('#pattern-count','65,536 通り');
    await by('show-pattern-demo').click();
    assert.equal(await by('reveal-patterns').isVisible(),true);
    await page.keyboard.press('Escape');
    assert.equal(await demo.isVisible(),false);
    await by('reset').click();
    await matches('#pattern-count','2 通り');
    assert.deepEqual(await page.locator('.pattern-tile').allTextContents(), ['0','1']);
    await by('more-digits').click();
    await matches('#pattern-count','4 通り');
    assert.deepEqual(await page.locator('.pattern-tile').allTextContents(), ['00','01','10','11']);
    for(let i=2;i<8;i++) await by('more-digits').click();
    await matches('#pattern-count','256 通り');
    assert.equal(await page.locator('.pattern-tile').count(),256);
    assert.equal(await page.locator('.pattern-tiles').count(),1);
    assert.equal(await page.locator('.pattern-tile').last().textContent(),'11111111');
    assert.equal(await page.locator('.pattern-pagination').isVisible(),false);
    for(let i=8;i<16;i++) await by('more-digits').click();
    await matches('#pattern-count','65,536 通り');
    assert.equal(await by('more-digits').isEnabled(),false);
    await matches('#patterns-shown','1〜256 件目');
    assert.equal(await page.locator('.pattern-tile').count(),256);
    assert.equal(await page.locator('.pattern-tile').first().textContent(),'0000000000000000');
    await by('patterns-next').click();
    await matches('#patterns-shown','257〜512 件目');
    assert.equal(await page.locator('.pattern-tile').first().textContent(),'0000000100000000');
    await by('patterns-last').click();
    await matches('#patterns-shown','65,281〜65,536 件目');
    assert.equal(await page.locator('.pattern-tile').count(),256);
    assert.equal(await page.locator('.pattern-tile').last().textContent(),'1111111111111111');
    assert.equal(await by('patterns-next').isEnabled(),false);
    await by('patterns-previous').click();
    await matches('#patterns-shown','65,025〜65,280 件目');
    await by('patterns-first').click();
    await matches('#patterns-shown','1〜256 件目');
    await by('patterns-last').click();
    await by('fewer-digits').click();
    await matches('#pattern-count','32,768 通り');
    await matches('#patterns-shown','1〜256 件目');
    await page.locator('.pattern-scale summary').click();
    await matches('#patterns-64-count','18,446,744,073,709,551,616');
    await page.locator('.pattern-scale summary').click();
    await matches('#ascii-glyph','A');
    await page.locator('#ascii-switches button').nth(2).click();
    assert.equal(await by('ascii-glyph').textContent(),'a');
    await by('reset-ascii').click();
    assert.equal(await by('ascii-glyph').textContent(),'A');
    await by('code-input').fill('Aaあ漢');
    assert.deepEqual(await page.locator('.code-match code').allTextContents(), ['01000001','01100001','11100011 10000001 10000010','11100110 10111100 10100010']);
    assert.equal(await page.locator('.code-extra').getAttribute('open'),null);
    await page.locator('.code-picker').getByRole('button',{name:'a',exact:true}).click();
    await matches('.mapping-byte','01100001');
    await page.locator('.code-tile').filter({hasText:'あ11100011'}).click();
    assert.equal(await by('code-input').inputValue(),'あ');
    assert.equal(await page.locator('.mapping-byte').count(),3);
    await page.locator('.code-extra summary').click();
    await matches('.code-total','合計 3 バイト');
    await matches('.code-extra tbody','U+3042');
    await by('code-input').clear();
    assert.equal(await page.locator('.code-match').count(),0);
    assert.equal(await page.locator('.mapping-byte').count(),0);
    await by('reset').click();
    await matches('#pattern-count','2 通り');
    await matches('.mapping-byte','01000001');
    assert.equal(await page.locator('.code-extra').getAttribute('open'),null);
    await go('data-size');
    await matches('#unit-label','8 bit');
    await by('base').selectOption('1024');
    await by('unit').selectOption('2');
    await matches('#unit-label','1,024 B');
    await go('image-resolution');
    await matches('#pixel-data','24,883,200 B');
    await by('resolution').selectOption('1');
    await matches('#pixel-data','6,220,800 B');
    await by('resolution').selectOption('7');
    await setRange('zoom',3);
    const pixelCanvas=page.locator('canvas').last();
    await pixelCanvas.focus();await page.keyboard.press('Enter');
    await matches('#pixel','座標 (16, 9)');
    const gridOn=await pixelCanvas.evaluate(element=>element.toDataURL());
    await by('grid').uncheck();
    assert.notEqual(await pixelCanvas.evaluate(element=>element.toDataURL()),gridOn);
    await page.locator('input[type=file]').setInputFiles(asset('images','cat.webp'));
    await matches('#image-status','端末内で処理');
    await matches('#file-data','生成PNG');
    await go('bitmap-editor');
    const contents=await by('bitmap-data').inputValue();
    await page.locator('.bitmap-grid button').first().click();
    assert.notEqual(await by('bitmap-data').inputValue(),contents);
    await by('undo').click();
    assert.equal(await by('bitmap-data').inputValue(),contents);
    await by('bitmap-data').fill('1'.repeat(64));
    await by('restore').click();
    assert.equal(await page.locator('.bitmap-grid button[aria-pressed=true]').count(),64);
    await page.locator('[data-glyph-size="4"]').click();
    await matches('#glyph-count','16 マス');
    await by('edit-glyph').click();
    const transferred=await by('bitmap-data').inputValue();
    assert.match(transferred,/0/);
    assert.match(transferred,/1/);
    await matches('#glyph-count','64 マス');
    await go('rgb-color');
    await matches('#rgb-result','#2FD2B4');
    await by('bits-0').locator('button').last().click();
    await matches('#rgb-result','#2ED2B4');
    await by('palette').selectOption('idx4');
    await matches('#palette-result','パレット');
    await go('audio-lab');
    await page.locator('[data-audio-preset=time]').click();
    assert.equal(await by('rate').inputValue(),'1000');
    assert.equal(await by('depth').inputValue(),'8');
    await matches('#selected-sample','標本間隔 1 ms');
    await page.locator('[data-audio-preset=levels]').click();
    assert.equal(await by('rate').inputValue(),'8000');
    assert.equal(await by('depth').inputValue(),'2');
    await matches('#pcm-result','4 段階');
    await by('quick-before').click();
    assert.equal(await by('listen').inputValue(),'before');
    await page.waitForFunction(()=>!document.querySelector('#pause').disabled);
    await by('quick-after').click();
    assert.equal(await by('listen').inputValue(),'after');
    await page.waitForFunction(()=>!document.querySelector('#pause').disabled);
    await by('quick-stop').click();
    await by('depth').selectOption('2');
    await matches('#pcm-result','4 段階');
    await matches('#selected-sample','／ 10 ／');
    await by('play').click();await by('pause').waitFor();
    assert.equal(await by('pause').isEnabled(),true);
    await by('pause').click();
    await by('sound').selectOption('voice');await matches('#audio-status','VOiCES');
    await by('sound').selectOption('instrument');await matches('#audio-status','FluidR3');
    await by('audio-file').setInputFiles(asset('audio','voice.wav'));
    await page.waitForFunction(()=>document.querySelector('#sound')?.value==='file');
    await matches('#selected-sample','量子化');
    await page.evaluate(()=>{navigator.mediaDevices.getUserMedia=()=>Promise.reject(new DOMException('Denied','NotAllowedError'));});
    await by('microphone').click();await matches('#audio-status','許可されませんでした');
    assert.equal(await by('play').isEnabled(),true);
    await page.evaluate(()=>{delete navigator.mediaDevices.getUserMedia;});
    await by('microphone').click();await matches('#audio-status','入力を表示');
    await by('recording').click();await matches('#audio-status','録音中');
    await page.waitForTimeout(450);
    await by('recording').click();
    await page.waitForFunction(()=>document.querySelector('#sound')?.value==='record');
    await matches('#selected-sample','量子化');
    await go('compression');
    await matches('#compression-data','変換後');
    await by('format').selectOption('image/webp');
    await page.waitForFunction(()=>document.querySelector('#save-file')?.download.endsWith('.webp')&&!document.querySelector('#save-file').hidden);
    const savedSize=await by('save-file').evaluate(async element=>(await(await fetch(element.href)).blob()).size);
    await matches('#compression-data',new Intl.NumberFormat('ja-JP').format(savedSize)+' B');
    const download=page.waitForEvent('download');
    await by('save-file').click();
    assert.equal((await download).suggestedFilename(),'digital-lab.webp');
    await matches('#run-data','符号化後 18 bit');
    await go('analog-digital');
    await matches('#digital-result','00:23');
    await by('interval').selectOption('5');
    await matches('#digital-result','00:20');
    for (const mode of ['temperature','voltage','light','slope']) await by('analogue').selectOption(mode);
    await matches('#digital-result','2 m');
    const firstScreen = {
      '': ['.card-grid'],
      'character-code': ['#ascii-switches', '#ascii-glyph', '#digit-count'],
      'data-size': ['#unit-label', '#capacity-result', '.capacity-examples tbody tr:first-child'],
      'image-resolution': ['#resolution', '#pixel', '#pixel-data'],
      'bitmap-editor': ['#threshold', '#bitmap', '#restore'],
      'rgb-color': ['#rgb-result', '#palette', '.color-reduction .display-canvas'],
      'audio-lab': ['#quick-after', '.scope', '#selected-sample'],
      'compression': ['#format', '#save-file', '#compression-data'],
      'analog-digital': ['#analogue', '#digital-result', '#sampled'],
    };
    await page.setViewportSize({width:1366,height:768});
    for(const [path,selectors] of Object.entries(firstScreen)){
      if(path) await go(path); else await page.goto(base);
      for(const selector of selectors) await page.locator(selector).first().waitFor();
      const layout=await page.evaluate(selectors=>{
        const outside=selectors.filter(selector=>Array.from(document.querySelectorAll(selector)).some(element=>{
          const {top,bottom,left,right}=element.getBoundingClientRect();
          return top<0||bottom>innerHeight||left<0||right>innerWidth;
        }));
        return {outside,overflow:document.documentElement.scrollWidth>innerWidth};
      },selectors);
      assert.deepEqual(layout,{outside:[],overflow:false},`${path || 'home'} at 1366×768`);
    }
    const cdp=await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
    await page.setViewportSize({width:1366,height:768});
    await go('image-resolution');
    await matches('#pixel-data','24,883,200 B');
    await matches('#file-data','生成PNG');
    await by('resolution').selectOption('9');
    await matches('#pixel-data','総画素数');
    await matches('#file-data','生成PNG');
    await go('audio-lab');
    await by('rate').selectOption('500');
    await by('filter').check();
    await matches('#selected-sample','標本間隔 2 ms');
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});
    assert.deepEqual(errors,[]);
    console.log('PASS: 8 labs, expected Web Audio conversion, recording and denied permission, generated downloads, subpath routing, and 1366×768 classroom layout.');
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
