import test from 'node:test';
import assert from 'node:assert/strict';
import {open} from './fixture.mjs';

const launch = slug => open('bench', slug);
function press(app, key, times = 1) {
  for (let i = 0; i < times; i++) app.key(key, 7310 + i * 120);
}
function after(labels, title) {
  const index = labels.indexOf(title);
  assert.notEqual(index, -1, title);
  return labels[index + 1];
}
function includes(app, ...expected) {
  const labels = app.draw(15000);
  for (const label of expected) assert.ok(labels.includes(label), label + ' missing in ' + labels);
}

test('resistor decodes the stripes, example and independent tolerance band', () => {
  const app = launch('resistor');
  includes(app, '4.7 kΩ', 'Yellow', 'Violet', 'Red', 'Gold', '4.465 kΩ  –  4.935 kΩ');
  press(app, 'ok');
  includes(app, '220 Ω', '×10', '209 Ω  –  231 Ω');
  press(app, 'left');
  press(app, 'up');
  includes(app, 'Silver', '±10%', '198 Ω  –  242 Ω');
  press(app, 'down', 2);
  includes(app, '±2%', '215.6 Ω  –  224.4 Ω');
  includes(launch('resistor'), '4.7 kΩ', '±5%');
});

test('resistor traverses fractional multipliers and wraps without a leading zero', () => {
  const app = launch('resistor');
  press(app, 'down', 3);
  press(app, 'right');
  press(app, 'up', 3);
  press(app, 'right');
  press(app, 'down', 3);
  includes(app, '1 Ω', 'Gold', '×0.1');
  press(app, 'down');
  includes(app, '0.1 Ω', 'Silver', '×0.01', '0.095 Ω  –  0.105 Ω');
  press(app, 'down');
  press(app, 'left');
  press(app, 'down');
  press(app, 'left');
  press(app, 'down');
  includes(app, '99 GΩ', '×1G', '94.05 GΩ  –  103.95 GΩ');
});

test('LED selects E12 ceiling, retains exact matches and applies R tolerance', () => {
  const app = launch('led');
  includes(app, 'Ideal R  300 Ω', '330 Ω', '9.09 mA', '27.27 mW');
  press(app, 'up', 3);
  includes(app, '330 Ω', '10.00 mA', '33.00 mW');
  press(app, 'left');
  press(app, 'up', 2);
  includes(app, '±5%', '390 Ω', '8.46 mA', '27.92 mW', '8.91 mA');
  press(app, 'up', 5);
  includes(app, '±10%', '9.40 mA');
});

test('LED excludes impossible solutions, recovers at a small positive drop and clamps inputs', () => {
  const app = launch('led');
  press(app, 'ok', 4);
  includes(app, '1.8 V', 'No voltage headroom');
  press(app, 'up', 2);
  includes(app, 'No voltage headroom');
  assert.ok(!app.draw().some(label => /Ω|mW|NaN|Infinity/.test(label)));
  press(app, 'up');
  press(app, 'right', 2);
  press(app, 'up', 20);
  includes(app, '20 mA', '5.6 Ω', '17.86 mA', '1.79 mW');
  press(app, 'down', 30);
  press(app, 'left');
  press(app, 'down', 20);
  press(app, 'left');
  press(app, 'up', 240);
  includes(app, '24.0 V', '1.0 V', '1 mA', '27 kΩ');
});

test('LED selects the smallest suitable nominal E12 across a full supply sweep', () => {
  const app = launch('led');
  press(app, 'down', 29);
  const values = [10, 100, 1000].flatMap(factor =>
    [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2].map(n => Math.round(n * factor)));
  for (let drop = 1; drop <= 220; drop++) {
    const labels = app.draw();
    const [n, unit] = after(labels, 'E12  ·  ROUND UP').split(' ');
    const r = Number(n) * (unit === 'kΩ' ? 1000 : 1);
    assert.equal(r, values.find(v => v >= drop * 10));
    assert.equal(after(labels, 'LED current'), (drop * 100 / r).toFixed(2) + ' mA');
    press(app, 'up');
  }
});

test('switches cover every byte and printable ASCII with correct signed interpretation', () => {
  const app = launch('bits');
  press(app, 'up', 4);
  includes(app, '0x00', 'NUL');
  for (let n = 0; n < 256; n++) {
    const labels = app.draw();
    assert.equal(after(labels, 'Unsigned'), String(n));
    assert.equal(after(labels, 'Hex'), '0x' + n.toString(16).padStart(2, '0').toUpperCase());
    assert.equal(after(labels, 'Binary'), n.toString(2).padStart(8, '0'));
    assert.equal(after(labels, 'Signed'), String(Int8Array.of(n)[0]));
    if (n >= 32) assert.equal(after(labels, 'ASCII'),
      n > 127 ? 'Non-ASCII' : n === 127 ? 'DEL' : n === 32 ? 'Space' : String.fromCharCode(n));
    // Add one using only the visible switches, carrying through trailing ones.
    let bit = 0;
    while (bit < 7 && (n & (1 << bit))) {
      press(app, 'ok');
      press(app, 'left');
      bit++;
    }
    press(app, 'ok');
    press(app, 'right', bit);
  }
  includes(app, '0x00');
  press(app, 'right');
  press(app, 'ok');
  includes(app, '0x80', '-128');
  press(app, 'down');
  includes(app, '0xFF', '-1');
});

test('UART sends each byte LSB first with correct start, stop and parity bits', () => {
  const app = launch('uart');
  press(app, 'ok', 2);
  for (let n = 0; n < 256; n++) {
    const bits = n.toString(2).padStart(8, '0').split('').reverse();
    const ones = bits.filter(b => b === '1').length;
    press(app, 'right', 2);
    for (const parity of ['None', 'Even', 'Odd']) {
      const labels = app.draw();
      assert.equal(after(labels, 'Parity'), parity);
      const frame = labels.slice(labels.indexOf('Start'), labels.indexOf('Stop') + 2);
      const expected = ['Start', '0'];
      bits.forEach((value, i) => expected.push('D' + i, value));
      if (parity !== 'None') expected.push('Parity', String((ones + Number(parity === 'Odd')) % 2));
      assert.deepEqual(frame, [...expected, 'Stop', '1']);
      press(app, 'up');
    }
    press(app, 'left', 2);
    press(app, 'up');
    if (n % 16 === 15) {
      press(app, 'left');
      press(app, 'up');
      press(app, 'right');
    }
  }
  includes(app, '0x00');
});

test('UART frame timing excludes idle and includes optional parity at each baud', () => {
  const app = launch('uart');
  includes(app, '0x53', 'LSB first  ·  8N1', 'Bit time   104.167 µs', 'Frame   1041.667 µs');
  press(app, 'right');
  press(app, 'up', 4);
  includes(app, '115200', 'Bit time   8.681 µs', 'Frame   86.806 µs');
  press(app, 'right');
  press(app, 'down');
  includes(app, 'LSB first  ·  8O1', 'Frame   95.486 µs');
  press(app, 'left');
  press(app, 'up', 4);
  includes(app, '1000000', 'Bit time   1 µs', 'Frame   11 µs');
  press(app, 'up');
  includes(app, '300', 'Frame   36666.667 µs');
});

test('resistor previews skip a sample already set by hand', () => {
  const app = launch('resistor');
  includes(app, 'OK  Example → 220 Ω');
  press(app, 'ok');
  press(app, 'up');
  press(app, 'right');
  press(app, 'up');
  includes(app, '330 Ω', 'OK  Example → 1 kΩ');
  press(app, 'ok');
  includes(app, '1 kΩ', 'OK  Example → 10 kΩ');
});

test('LED shows the next viable voltage setting and the selected input limits', () => {
  const app = launch('led');
  press(app, 'ok', 4);
  press(app, 'right');
  press(app, 'up');
  includes(app, 'Raise the supply to 2.2 V or more.', '↑ ↓  0.1 V');
  press(app, 'left');
  press(app, 'up', 4);
  includes(app, 'LED current');
  press(app, 'right', 2);
  press(app, 'up', 10);
  includes(app, '↑ ↓  1 mA  ·  Max');
  press(app, 'right');
  includes(app, '↑ ↓  Tolerance  ·  Min');
});

test('bit controls preview both preset directions and the next switch state', () => {
  const app = launch('bits');
  includes(app, '↑  Load 0x55     ↓  Load 0xF0', 'OK  Set D0 to 0');
  press(app, 'ok');
  includes(app, 'OK  Set D0 to 1');
  press(app, 'down');
  includes(app, '0xF0', '↑  Load 0x41     ↓  Load 0x0F');
  press(app, 'up');
  includes(app, '0x41');
});

test('UART ties the selected digit to its wire bits and skips duplicate sample bytes', () => {
  const app = launch('uart');
  includes(app, '↑ ↓  Change D0–D3', 'OK  Sample → 0x55');
  press(app, 'up', 2);
  press(app, 'left');
  includes(app, '0x55', '↑ ↓  Change D4–D7', 'OK  Sample → 0x00');
  press(app, 'ok');
  includes(app, '0x00', 'OK  Sample → 0xFF');
});
