import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium} = createRequire(new URL('../phone/package.json',import.meta.url))('playwright');

// Each step checks the last key's redraw. A pipe separates adjacent canvas labels.
const actions = {
  resistor: [
    ['ok','220 Ω','209 Ω – 231 Ω'],
    ['left up','Silver','±10%','198 Ω – 242 Ω']
  ],
  led: [
    ['ok ok ok ok','1.8 V','No voltage headroom'],
    ['up up up','2.1 V','10 Ω','10.00 mA','1.00 mW']
  ],
  bits: [
    ['ok','Hex | 0x40','ASCII | @'],
    ['right ok','Unsigned | 192','Signed | -64','Binary | 11000000','ASCII | Non-ASCII']
  ],
  uart: [
    ['ok','0x55','D0 | 1 | D1 | 0','Frame 1041.667 µs'],
    ['right up right up','19200','Even','Parity | 0 | Stop | 1','Frame 572.917 µs']
  ],
  morse: [
    ['right ok','B | -... | Tracing'],
    ['down','DECODE','Which character?'],
    ['up','STUDY','B | -...']
  ],
  antenna: [
    ['down','Weather radio','162.550 MHz','Full wave | 1.8443 m'],
    ['ok right','Fine tune','163.550 MHz','Full wave | 1.8330 m']
  ],
  logic: [
    ['down','1 | A | 1 | B | 1 | OUT | AND'],
    ['right right','1 | A | 1 | B | 0 | OUT | XOR'],
    ['ok','? | OUT','Predict the output'],
    ['right ok',/(?:Correct|Incorrect) · You chose 1/],
    ['ok','PRACTICE 2 / 26','? | OUT']
  ],
  pixel: [
    ['ok','4 | 0xEF','Undo | 1'],
    ['left left left left ok','4 | 0xFF','Undo | 0'],
    ['down ok','1 | 0x00 | 2 | 0x00 | 3 | 0x00 | 4 | 0x00']
  ]
};

async function exercise(page,slug,steps) {
  const failures = [];
  page.on('pageerror',error => failures.push(error.message));
  page.on('request',req => { if (!req.url().startsWith('file:')) failures.push(req.url()); });
  page.on('websocket',socket => failures.push(socket.url()));
  await page.addInitScript(() => {
    window.unexpected = [];
    addEventListener('securitypolicyviolation',e => unexpected.push(e.blockedURI));
    addEventListener('flippercast',e => {
      if (!['ready','state'].includes(e.detail.type)) unexpected.push(e.detail);
    });
  });
  await page.goto(new URL('index.html?mode=hybrid',import.meta.url).href);
  const appId = 'io.github.gl0wa.workshop.' + slug;
  const card = page.locator(`.card[id$="/${appId}"]`);
  const canvas = page.locator('canvas.activity-screen');
  const input = keys => page.evaluate(async keys => {
    const g = document.querySelector('canvas.activity-screen')?.getContext('2d');
    const labels = [];
    // Observe the real draw without keeping frames from Morse's animation loop.
    const fillText = g?.fillText;
    if (g) g.fillText = function(value,...args) {
      labels.push(String(value).replace(/\s+/g,' '));
      return fillText.call(this,value,...args);
    };
    try {
      for (const key of keys.split(' ')) {
        labels.length = 0;
        await FlipperCastTV.receive({v:1,type:'input',player:1,key});
      }
      return labels.join(' | ');
    } finally {
      if (g) delete g.fillText;
    }
  },keys);
  const checkScreen = async screen => {
    const state = await page.evaluate(() => FlipperCastTV.state());
    assert.equal(state.screen,screen);
    assert.equal(state.appId,appId);
  };

  const index = await card.evaluate(el => Array.from(el.parentElement.children).indexOf(el));
  await input('right '.repeat(index) + 'ok');
  await canvas.waitFor();
  await checkScreen('app');
  for (const [keys,...expected] of steps) {
    const labels = await input(keys);
    for (const value of expected) {
      if (value instanceof RegExp) assert.match(labels,value);
      else assert.ok(` | ${labels} | `.includes(` | ${value} | `),`${keys}: missing ${value} in ${labels}`);
    }
  }
  await input('back');
  await checkScreen('details');
  assert.equal(await canvas.count(),0);
  assert.equal(await page.locator('#b-launch:focus').count(),1);
  await input('back');
  await checkScreen('discover');
  assert.ok(await card.evaluate(el => document.activeElement === el));
  assert.deepEqual(await page.evaluate(() => window.unexpected),[]);
  assert.deepEqual(failures,[]);
}

test('hybrid Workshop utilities respond to remote input and return to their cards offline',async t => {
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL});
  t.after(() => browser.close());
  for (const [slug,steps] of Object.entries(actions)) {
    await t.test('[app:io.github.gl0wa.workshop.'+slug+']',async t => {
      const page = await browser.newPage({offline:true,viewport:{width:1280,height:720}});
      t.after(() => page.close());
      page.setDefaultTimeout(5000);
      await exercise(page,slug,steps);
    });
  }
});
