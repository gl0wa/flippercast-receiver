import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium} = createRequire(new URL('../phone/package.json',import.meta.url))('playwright');

const actions = {
  async relay(play) {
    await play('ok right right ok', /Lamp online! .*LIVE TILES 5 TURNS 2/);
    await play('ok', /Switchback .*TURNS 0/);
  },
  async cargo(play) {
    await play('right right ok ok', /MOVES 1 .*Move undone/);
    await play('right right', /Shipped! DOCKED 1 \/ 1 MOVES 3/);
    await play('ok', /Split shipment DOCKED 0 \/ 2 MOVES 0/);
  },
  async orbit(play) {
    await play('up', /Off course .*Retry site/);
    await play('ok', /Milk Sea .*Fuel 7 \/ 7/);
    await play('ok right up ok up down', /Touchdown! DRIFT 0 FALL 2 .*Fuel saved 3/);
  },
  async duel(play) {
    await play('right ok', /TURN 1 OF 20 Player 1 .*Needs a ring/);
    await play('down ok', /Player 2 to plant .*P1 CORAL 2 P2 BLOOM 1/);
    await play(Array(19).fill('ok').join(' '), /FINAL SCORE Player 1 wins!/);
    await play('ok', /TURN 1 OF 20 Player 2 .*P1 CORAL 1 P2 BLOOM 1/);
  },
  async display(play,page) {
    await play('right', /255 253 .*207 .*Highlight detail/);
    await play('right', /Color bars/);
    await play('ok', /^$/);
    // With the guide hidden the yellow and cyan bars extend into its old area.
    const pixels = await page.locator('canvas.activity-screen').evaluate(canvas => {
      const g = canvas.getContext('2d');
      return [210,350].map(x => [...g.getImageData(x,340,1,1).data]);
    });
    assert.deepEqual(pixels,[[191,191,0,255],[0,191,191,255]]);
    await play('ok left', /Highlight detail/);
  },
  async focus(play,page) {
    await play('down right ok', /FOCUS RUNNING 24:00 .*Break 6 min/);
    await page.clock.fastForward(10000);
    await play('ok', /FOCUS PAUSED 23:50/);
    await page.clock.fastForward(60000);
    await play('ok', /FOCUS RUNNING 23:50/);
    await page.clock.fastForward(24*60000);
    await play('up', /BREAK READY 06:00 .*Completed sessions 1/);
  },
  async score(play) {
    await play('right up up up', /Selected \/ Geckos .*Otters 00 .*Geckos 03/);
    await play('ok', /Team 2 \/ 3 pts Undo Undo last change/);
    await play('ok', /Otters 00 .*Geckos 02 SELECTED/);
  },
  async lapse(play) {
    await play('ok', /Street .*FRAMES 600 CLIP LENGTH 20\.00 s EST\. STORAGE 1\.8 GB/);
    await play('right', /Custom .*FRAMES 300 CLIP LENGTH 10\.00 s EST\. STORAGE 900 MB/);
  }
};

test('hybrid Workshop actions stay offline and return to the same app',async t => {
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL});
  t.after(() => browser.close());
  for (const [id,exercise] of Object.entries(actions)) await t.test('[app:io.github.gl0wa.workshop.'+id+']',async t => {
    const page = await browser.newPage({offline:true,viewport:{width:1280,height:720}});
    t.after(() => page.close());
    page.setDefaultTimeout(3000);
    const failures = [];
    page.on('pageerror',err => failures.push(err.message));
    page.on('websocket',socket => failures.push(socket.url()));
    page.context().on('request',req => {
      if (!req.url().startsWith('file:')) failures.push(req.url());
    });
    if (id === 'focus') {
      await page.clock.install({time:new Date('2026-01-01T00:00:00Z')});
      await page.clock.pauseAt(new Date('2026-01-01T00:01:00Z'));
    }
    await page.addInitScript(() => {
      window.egress = [];
      addEventListener('securitypolicyviolation',e => egress.push(e.blockedURI));
      addEventListener('flippercast',e => {
        if (e.detail.type === 'request') egress.push(e.detail);
      });
      // Read labels from the actual canvas draw without replacing the renderer.
      const {fillText} = CanvasRenderingContext2D.prototype;
      CanvasRenderingContext2D.prototype.fillText = function(value,...args) {
        if (this.canvas.matches('.activity-screen')) window.labels.push(value);
        return fillText.call(this,value,...args);
      };
    });
    await page.goto(new URL('index.html?mode=hybrid',import.meta.url).href);
    const play = async (keys,expected) => {
      const output = await page.evaluate(async keys => {
        for (const key of keys.split(' ')) {
          window.labels = [];
          await FlipperCastTV.receive({v:1,type:'input',player:1,key});
        }
        return labels.join(' ').replace(/\s+/g,' ');
      },keys);
      if (expected) assert.match(output,expected,keys+' drew '+output);
    };
    const appId = 'io.github.gl0wa.workshop.'+id;
    const check = async screen => {
      const state = await page.evaluate(() => FlipperCastTV.state());
      assert.equal(state.screen,screen);
      assert.equal(state.appId,appId);
    };
    const card = page.locator('.card[id$="/'+appId+'"]');
    const index = await card.evaluate(el => [...document.querySelectorAll('.card')].indexOf(el));
    await play('right '.repeat(index)+'ok');
    const canvas = page.locator('canvas.activity-screen');
    await canvas.waitFor();
    await check('app');
    await exercise(play,page);
    assert.equal(await page.locator('#notice').isVisible(),false);
    await play('back');
    await check('details');
    assert.equal(await canvas.count(),0);
    await play('back');
    await check('discover');
    assert.ok(await card.evaluate(el => el === document.activeElement));
    assert.deepEqual(await page.evaluate(() => window.egress),[]);
    assert.deepEqual(failures,[]);
  });
});
