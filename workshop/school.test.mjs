import test from 'node:test';
import assert from 'node:assert/strict';
import {open} from './fixture.mjs';

function press(app, keys) {
  for (const key of keys.split(' ')) app.key(key);
  return app.draw();
}
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const morse = [
  '.-', '-...', '-.-.', '-..', '.', '..-.', '--.', '....', '..', '.---',
  '-.-', '.-..', '--', '-.', '---', '.--.', '--.-', '.-.', '...', '-',
  '..-', '...-', '.--', '-..-', '-.--', '--..', '-----', '.----', '..---',
  '...--', '....-', '.....', '-....', '--...', '---..', '----.'
];

test('Morse reference wraps, covers A–Z and digits, traces from key time', () => {
  const app = open('school','morse');
  assert.ok(press(app,'left').includes('----.'));
  for (const [i, code] of morse.entries()) {
    const labels = press(app,'right');
    assert.equal(labels[labels.indexOf(code)-1], alphabet[i]);
    assert.ok(labels.includes(code));
  }
  app.key('right');
  app.key('ok', 24000);
  assert.ok(app.draw(25399).includes('Tracing')); // A = 1 + 1 + 3 units
  assert.ok(!app.draw(25400).includes('Tracing'));
});

test('decode every character with one retry and resume after study', () => {
  const app = open('school','morse');
  app.key('down');
  const seen = new Set();
  for (let i=0; i<36; i++) {
    const labels = app.draw();
    const code = labels.find(s => /^[.-]+$/.test(s));
    const answer = alphabet[morse.indexOf(code)];
    seen.add(answer);
    const choices = labels.slice(labels.indexOf(code)+1, labels.indexOf(code)+4);
    assert.equal(new Set(choices).size, 3);
    const target = choices.indexOf(answer);
    assert.ok(target >= 0);
    let cursor = 1;
    if (i === 0) {
      if (target === 1) { app.key('left'); cursor = 0; }
      assert.ok(press(app,'ok').includes('Try another character'));
      assert.ok(press(app,'up down').includes(code));
    }
    while (cursor !== target) { app.key('right'); cursor = (cursor+1)%3; }
    assert.ok(press(app,'ok').includes('Correct!'));
    app.key('ok');
  }
  assert.equal(seen.size, 36);
  assert.ok(app.draw().includes('35 correct on first try'));
  assert.ok(press(app,'ok').includes('1 / 36'));
});

test('free-space dimensions, preset wrap, tuning precision and limits', () => {
  const app = open('school','antenna');
  assert.deepEqual(app.draw().filter(s => / (m|cm)$/.test(s)), ['2.9979 m','1.4990 m','74.948 cm']);
  assert.ok(press(app,'up up up').includes('5800.000 MHz'));
  assert.ok(press(app,'down').includes('1.000 MHz'));
  assert.ok(press(app,'ok ok ok left').includes('0.100 MHz'));
  for (let i=0; i<61; i++) app.key('right');
  assert.ok(app.draw().includes('6000.000 MHz'));
  assert.ok(press(app,'ok left').includes('5999.999 MHz'));
  assert.ok(press(app,'right').includes('6000.000 MHz'));
  assert.ok(press(app,'down down').includes('100.000 MHz'));
});

const tables = {AND:'0001', OR:'0111', XOR:'0110', NOT:'10', NAND:'1110', NOR:'1000', XNOR:'1001'};
function circuit(labels) {
  const gate = labels.find(s => Object.hasOwn(tables,s));
  const a = labels[labels.indexOf('A')-1];
  const b = labels[labels.indexOf('B')-1];
  const row = gate === 'NOT' ? Number(a) : 2*Number(a)+Number(b);
  return {gate, row, output: labels[labels.indexOf('OUT')-1]};
}

test('gate terminals compute every input pair, NOT ignores B and gates wrap', () => {
  const app = open('school','logic');
  assert.equal(circuit(press(app,'left')).gate, 'XNOR');
  for (const [name, outputs] of Object.entries(tables)) {
    app.key('right');
    const seen = new Set();
    for (const key of ['down','up','down','up']) {
      const {gate,row,output} = circuit(press(app,key));
      assert.equal(gate, name);
      assert.equal(output, outputs[row]);
      seen.add(row);
    }
    assert.equal(seen.size, outputs.length);
  }
});

test('logic practice hides results, reveals corrections and scores each row once', () => {
  const app = open('school','logic');
  app.key('ok');
  const seen = new Set();
  for (let i=0; i<26; i++) {
    const {gate,row,output} = circuit(app.draw());
    assert.equal(output,'?');
    seen.add(gate+row);
    const expected = tables[gate][row];
    app.key((expected === '1') !== (i === 0) ? 'right' : 'left');
    const reveal = press(app,'ok');
    assert.equal(circuit(reveal).output, expected);
    assert.ok(reveal.some(s => s.startsWith(i ? 'Correct' : 'Incorrect')));
    app.key('ok');
  }
  assert.equal(seen.size, 26);
  assert.ok(app.draw().includes('25 / 26 correct'));
  assert.ok(press(app,'ok').includes('TRUTH TABLE'));
});

const bytes = labels => labels.filter(s => /^0x/.test(s));
test('pixel tools, both grid edges, wrapped rows, MSB order, stamps and undo', () => {
  const app = open('school','pixel');
  const original = bytes(app.draw());
  assert.deepEqual(bytes(press(app,'left left left left ok')),original);
  assert.deepEqual(bytes(press(app,'down ok')),Array(8).fill('0x00'));
  assert.equal(bytes(press(app,'right up up up ok'))[0],'0x80');
  assert.equal(bytes(press(app,'up left left ok'))[7],'0x01');
  const work = bytes(app.draw());
  const rocket = bytes(press(app,'right down down ok'));
  assert.notDeepEqual(rocket,work);
  assert.equal(bytes(press(app,'right ok'))[7],'0x00');
  assert.deepEqual(bytes(press(app,'left up up up ok')),rocket);
  assert.deepEqual(bytes(press(app,'ok')),work);
  assert.deepEqual(bytes(press(app,'down ok up ok')),work);
  assert.deepEqual(bytes(open('school','pixel').draw()),original);
});

test('Morse reports trace completion and keeps missed choices marked across study breaks', () => {
  const app = open('school','morse');
  app.key('ok', 0);
  assert.ok(app.draw(1400).includes('Done'));
  const question = press(app,'down');
  const code = question.find(s => /^[.-]+$/.test(s));
  if (question[question.indexOf(code)+2] === alphabet[morse.indexOf(code)]) app.key('left');
  assert.ok(press(app,'ok').includes('×'));
  assert.ok(press(app,'up').includes('↓   Resume quiz'));
  assert.ok(press(app,'down right').includes('×'));
});

test('tuning onto another preset updates the next preset and step preview', () => {
  const app = open('school','antenna');
  assert.ok(app.draw().includes('OK   Step → 1 MHz'));
  assert.ok(press(app,'ok ok ok').includes('100 MHz'));
  for (let i=0; i<23; i++) app.key('right');
  assert.ok(app.draw().includes('2.4 GHz band'));
  assert.ok(press(app,'down').includes('5.8 GHz band'));
  assert.ok(press(app,'right right').includes('←   Tune down'));
});

test('leaving logic practice restores the selected gate and both test inputs', () => {
  const app = open('school','logic');
  const before = press(app,'left down');
  assert.ok(press(app,'ok right').includes('OK   Check 1'));
  assert.ok(press(app,'ok').some(s => /^[01] \/ 1 correct$/.test(s)));
  assert.deepEqual(press(app,'up'), before);
});

test('pixel tool feedback distinguishes edits from empty undo and duplicate stamps', () => {
  const app = open('school','pixel');
  assert.ok(app.draw().includes('OK   Erase pixel'));
  assert.ok(press(app,'ok').includes('OK   Draw pixel'));
  assert.ok(press(app,'left left left').includes('←   Tools'));
  assert.ok(press(app,'left ok').includes('Undone'));
  assert.ok(press(app,'ok').includes('Nothing to undo'));
  assert.ok(press(app,'down ok').includes('Cleared'));
  assert.ok(press(app,'ok').includes('Already clear'));
  assert.ok(press(app,'down ok').includes('Heart loaded'));
  assert.ok(press(app,'ok').includes('Already loaded'));
  assert.deepEqual(bytes(press(app,'up up ok')),Array(8).fill('0x00'));
});
