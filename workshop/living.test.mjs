import test from 'node:test';
import assert from 'node:assert/strict';
import {open} from './fixture.mjs';

function press(app, key, times = 1) {
  for (let i=0; i<times; i++) app.key(key);
}
function expect(labels, ...values) {
  for (const value of values) assert.ok(labels.includes(value), 'Missing '+value+' in '+labels.join(' / '));
}

test('display cycles both ways, including both clipping scales and an unobstructed view', () => {
  const app = open('living','display');
  expect(app.draw(), 'Shadow detail','0','2','48');
  assert.match(app.draw().join(' '), /OK +Hide \/ show guide/);
  assert.match(app.draw().join(' '), /Casting can shift tones/);
  app.key('left');
  expect(app.draw(),'Shape & crop');
  app.key('up');
  expect(app.draw(),'Color bars');
  app.key('left');
  expect(app.draw(),'Highlight detail','255','253','207');
  app.key('ok');
  for (let i=0;i<4;i++) {
    assert.deepEqual(app.draw(),[]);
    app.key('right');
  }
  app.key('ok');
  expect(app.draw(),'Highlight detail');
  app.key('down');
  expect(app.draw(),'Color bars');
});

test('focus pauses across a clock jump, counts one session and waits at each boundary', () => {
  const app = open('living','focus');
  press(app,'down',30);
  press(app,'left',10);
  expect(app.draw(),'01:00','Break  1 min');
  app.key('ok',123456);
  app.key('ok',133456);
  expect(app.draw(400000),'PAUSED','00:50');
  app.key('ok',400000);
  expect(app.draw(449999),'00:01','FOCUS');
  expect(app.draw(450000),'BREAK','READY','01:00','Completed sessions  1');
  expect(app.draw(900000),'BREAK','01:00');
  app.key('ok',900000);
  expect(app.draw(960000),'FOCUS','READY','Completed sessions  1');
});

test('focus clamps durations and gives no credit for reset or skip', () => {
  const app = open('living','focus');
  press(app,'up',100);
  press(app,'right',100);
  expect(app.draw(),'90:00','Break  30 min');
  app.key('ok',100);
  app.key('ok',20100);
  app.key('left',20101);
  expect(app.draw(20102),'READY','90:00');
  app.key('ok',20200);
  app.key('right',21000);
  expect(app.draw(22000),'BREAK','30:00','Completed sessions  0');
  expect(open('living','focus').draw(),'25:00');
});
test('focus recovers skipped or reset time paused and clears undo on start', () => {
  const app = open('living','focus');
  app.key('ok',0);
  app.key('right',30000);
  expect(app.draw(50000),'BREAK','Focus skipped');
  app.key('left',60000);
  expect(app.draw(90000),'FOCUS','PAUSED','24:30');
  app.key('left',90000);
  expect(app.draw(90000),'READY','Focus reset','25:00');
  app.key('left',95000);
  expect(app.draw(95000),'PAUSED','24:30');
  app.key('right',95000);
  app.key('ok',95000);
  app.key('left',96000);
  expect(app.draw(96000),'BREAK','RUNNING','04:59','Completed sessions  0');
  expect(app.draw(395000),'FOCUS','READY','Break complete');
});

test('score wraps selection, prevents negative points, locks a win and undoes it', () => {
  const app = open('living','score');
  app.key('down');
  app.key('ok');
  expect(app.draw(),'Nothing yet');
  press(app,'down',2);
  press(app,'left',15);
  app.key('ok');
  app.key('left');
  press(app,'up',2);
  expect(app.draw(),'FIRST TO 1','Geckos win!','WINNER');
  app.key('right');
  app.key('up');
  press(app,'ok',2);
  expect(app.draw(),'Selected   /   Geckos');
  assert.equal(app.draw().filter(s=>s==='00').length,2);
});

test('score changes roster, target, name and color, then undoes a new game', () => {
  const app = open('living','score');
  app.key('ok');
  app.key('down');
  press(app,'right',4);
  app.key('down');
  press(app,'right',100);
  app.key('down');
  app.key('right');
  app.key('down');
  app.key('right');
  expect(app.draw(),'Badgers','Jersey color','Lemon');
  app.key('ok');
  expect(app.draw(),'FIRST TO 99','Badgers','Geckos','Puffins','Moths');
  press(app,'up',7);
  app.key('ok');
  press(app,'up',2);
  app.key('ok');
  assert.equal(app.draw().filter(s=>s==='00').length,4);
  app.key('ok');
  assert.match(app.draw().join(' '),/Restore previous game/);
  app.key('ok');
  expect(app.draw(),'07');
  app.key('ok');
  app.key('down');
  press(app,'left',5);
  app.key('ok');
  assert.equal(app.draw().includes('Puffins'),false);
  expect(app.draw(),'Badgers','Geckos');
});
test('score previews the affected team even when another team is selected', () => {
  const app = open('living','score');
  press(app,'up',2);
  app.key('right');
  app.key('ok');
  assert.match(app.draw().join(' '),/Restore Otters to 1/);
  app.key('ok');
  expect(app.draw(),'Selected   /   Otters','01');
});

test('lapse presets calculate frames, clip duration and decimal storage', () => {
  const app = open('living','lapse');
  expect(app.draw(),'Clouds','720','30.00 s','3.6 GB');
  app.key('ok');
  expect(app.draw(),'Street','600','20.00 s','1.8 GB');
  app.key('ok');
  expect(app.draw(),'Night sky','720','28.80 s','17.28 GB');
  app.key('ok');
  expect(app.draw(),'Seedling','1008','42.00 s','2.016 GB');
  app.key('ok');
  expect(app.draw(),'Clouds');
});
test('lapse keeps a custom plan in the rotation and only shows available arrows', () => {
  const app = open('living','lapse');
  press(app,'left',3);
  assert.ok(!app.draw().includes('‹'));
  app.key('down');
  app.key('right');
  expect(app.draw(),'Custom','1 s','90 min','5400');
  press(app,'ok',3);
  expect(app.draw(),'Seedling');
  assert.match(app.draw().join(' '),/Next preset · Custom/);
  app.key('ok');
  expect(app.draw(),'Custom','1 s','90 min','5400');
  app.key('ok');
  expect(app.draw(),'Clouds','720');
  press(app,'right',30);
  assert.ok(!app.draw().includes('›'));
});

test('lapse rounds partial intervals up, adjusts all fields and warns for one shot', () => {
  const app = open('living','lapse');
  press(app,'right',5);
  app.key('down');
  press(app,'left',30);
  app.key('down');
  press(app,'right',20);
  app.key('down');
  press(app,'left',20);
  expect(app.draw(),'Custom','45 s','1 min','60 fps','0.5 MB / shot','2','0.03 s','1 MB');
  app.key('down');
  press(app,'right',30);
  expect(app.draw(),'3600 s','1','0.02 s','0.5 MB');
  assert.match(app.draw().join(' '),/Only one frame/);
});

test('score breaks a tie fairly after lowering the target mid-game', () => {
  const app = open('living','score');
  press(app,'up',2);
  app.key('right');
  press(app,'up',2);
  app.key('ok');
  press(app,'down',2);
  press(app,'left',10);
  app.key('ok');
  assert.equal(app.draw().includes('WINNER'),false);
  app.key('up');
  expect(app.draw(),'Geckos win!');
});
