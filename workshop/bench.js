(() => {
  'use strict';

  const { text, rect, dot, line } = Workshop;
  const white = '#f7f9fb', muted = '#b6c7d9', panel = '#243347', ink = '#101b28';
  const orange = '#ffac63', mint = '#8bedcf', cyan = '#77d9ff', lilac = '#c9afff';
  const wrap = (n, length) => (n + length) % length;
  const step = k => k === 'up' ? 1 : k === 'down' ? -1 : 0;
  const move = (position, k, count) =>
    wrap(position + (k === 'right' ? 1 : k === 'left' ? -1 : 0), count);
  const hex = byte => '0x' + byte.toString(16).padStart(2, '0').toUpperCase();

  // A manual edit can already match the next sample. Always preview the actual change.
  function nextSample(samples, index, matches, delta = 1) {
    const next = wrap(index + delta, samples.length);
    return matches(samples[next]) ? wrap(next + delta, samples.length) : next;
  }

  function center(g, label, x, y, size, color = white, width, weight = 700) {
    text(g, label, x, y, size, color, weight, 'center', width);
  }

  function controls(g, select, adjust, action, down) {
    line(g, 14, 397, 1106, 397, '#34485e', 2);
    center(g, '← →  ' + select, 174, 425, 22, muted, 310);
    center(g, down ? '↑  ' + adjust + '     ↓  ' + down : '↑ ↓  ' + adjust, 536, 425, 22, white, 380);
    center(g, 'OK  ' + action, 918, 425, 22, orange, 360);
  }

  function field(g, x, y, width, title, value, active, accent) {
    rect(g, x, y, width, 86, active ? accent : panel, 14);
    center(g, title, x + width / 2, y + 23, 18, active ? ink : muted, width - 18);
    center(g, value, x + width / 2, y + 57, 30, active ? ink : white, width - 18);
  }

  function ohms(value) {
    const index = value >= 1e9 ? 3 : value >= 1e6 ? 2 : value >= 1e3 ? 1 : 0;
    return Number((value / 1000 ** index).toFixed(7)) + ' ' + ['', 'k', 'M', 'G'][index] + 'Ω';
  }

  Workshop.register('resistor', () => {
    const colors = [
      ['Black', '#18191c'], ['Brown', '#793d20'], ['Red', '#dc3036'],
      ['Orange', '#fb7917'], ['Yellow', '#ffdb26'], ['Green', '#109859'],
      ['Blue', '#175dde'], ['Violet', '#8e46cc'], ['Gray', '#82878d'],
      ['White', '#fffef6'], ['Gold', '#d6a52b'], ['Silver', '#c4ccd6']
    ];
    // Digit color numbers match their powers of ten. Gold and silver extend below zero.
    const multiplier = ['×0.01', '×0.1', '×1', '×10', '×100', '×1k', '×10k', '×100k', '×1M', '×10M', '×100M', '×1G'];
    const tolerances = [[10, 5], [11, 10], [8, 0.05], [7, 0.1], [6, 0.25], [5, 0.5], [1, 1], [2, 2]];
    const titles = ['First digit', 'Second digit', 'Multiplier', 'Tolerance'];
    const examples = [[4, 7, 2, 0], [2, 2, 1, 0], [3, 3, 1, 0], [1, 0, 2, 0], [1, 0, 3, 0], [1, 0, 4, 0], [1, 0, 5, 0]];
    let example = 0, cursor = 0, bands = examples[0].slice();
    const next = () => nextSample(examples, example, sample => sample.every((v, i) => bands[i] === v));
    const value = ([a, b, m]) => (10 * a + b) * 10 ** m;

    return {
      static: true,
      key(k, now) {
        cursor = move(cursor, k, 4);
        if (k === 'ok') {
          example = next();
          bands = examples[example].slice();
        } else if (step(k)) {
          const min = [1, 0, -2, 0][cursor];
          const count = [9, 10, 12, tolerances.length][cursor];
          bands[cursor] = min + wrap(bands[cursor] - min + step(k), count);
        }
      },
      draw(g, now) {
        const [a, b, m, t] = bands;
        const [tolColor, tolerance] = tolerances[t];
        const resistance = value(bands);
        const delta = resistance * tolerance / 100;
        center(g, ohms(resistance), 204, 48, 52, mint, 370);
        center(g, '±' + tolerance + '%', 466, 48, 34, white, 167);
        line(g, 572, 14, 572, 80, '#415165', 2);
        center(g, 'TOLERANCE RANGE', 841, 24, 18, muted);
        center(g, ohms(resistance - delta) + '  –  ' + ohms(resistance + delta), 841, 59, 28, white, 514);

        const positions = [213, 400, 587, 906];
        const values = [a, b, multiplier[m + 2], '±' + tolerance + '%'];
        const palette = [a, b, m < 0 ? 9 - m : m, tolColor];
        rect(g, 21, 166, 1078, 16, '#7f92a7', 8);
        rect(g, 23, 168, 1074, 5, '#d3e2ef', 2);
        rect(g, 114, 118, 892, 112, '#ddb688', 45);
        for (const x of [114, 828]) rect(g, x, 106, 178, 136, '#ddb688', 45);
        positions.forEach((x, i) => {
          const end = i === 0 || i === 3;
          const y = end ? 106 : 118, h = end ? 136 : 112;
          const [name, swatch] = colors[palette[i]];
          const selected = i === cursor;
          const cardX = 12 + i * 277, mid = cardX + 132;
          const guide = selected ? orange : '#57718b';
          line(g, x, y + h, mid, 266, guide, selected ? 5 : 2);
          rect(g, x - 30, y, 60, h, swatch, 1);
          if (selected) {
            rect(g, x - 34, y - 10, 68, 6, orange, 3);
            dot(g, mid, 265, 7, orange);
          }
          rect(g, cardX, 269, 264, 113, selected ? orange : panel, 15);
          if (selected) rect(g, cardX + 3, 272, 258, 107, '#354050', 12);
          rect(g, cardX + 15, 285, 20, 81, swatch, 5);
          center(g, titles[i], mid + 12, 292, 19, selected ? orange : muted);
          center(g, name, mid + 12, 324, 27);
          center(g, values[i], mid + 12, 358, 24, mint);
        });
        rect(g, 139, 133, 842, 12, 'rgba(255,255,255,0.22)', 6);
        rect(g, 140, 205, 840, 13, 'rgba(48,22,6,0.15)', 6);
        controls(g, 'Choose band', 'Change ' + titles[cursor].toLowerCase(), 'Example → ' + ohms(value(examples[next()])));
      }
    };
  });

  // Inputs are in mV and mA. Compare integers so an exact E12 match never rounds up.
  function chooseE12(drop, target, tolerance) {
    for (let scale = 1; ; scale *= 10) {
      for (const base of [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82]) {
        const tenths = base * scale;
        if (tenths * (100 - tolerance) * target >= drop * 1000) return tenths / 10;
      }
    }
  }

  function circuit(g, active, current) {
    const wire = active ? mint : muted;
    center(g, '+', 43, 82, 32, wire);
    dot(g, 75, 82, 8, wire);
    line(g, 75, 82, 162, 82, wire, 5);
    let lastY = 82;
    for (let i = 1; i <= 8; i++) {
      const y = i === 8 ? 82 : 82 + (i % 2 ? -20 : 20);
      line(g, 162 + (i - 1) * 22, lastY, 162 + i * 22, y, wire, 5);
      lastY = y;
    }
    line(g, 338, 82, 453, 82, wire, 5);
    if (active) {
      const glow = g.createRadialGradient(481, 82, 6, 481, 82, 74);
      glow.addColorStop(0, 'rgba(255,162,63,' + (0.32 + current / 40) + ')');
      glow.addColorStop(1, 'rgba(255,162,63,0)');
      dot(g, 481, 82, 74, glow);
    }
    g.save();
    g.fillStyle = active ? orange : muted;
    g.beginPath();
    g.moveTo(453, 51);
    g.lineTo(453, 113);
    g.lineTo(510, 82);
    g.closePath();
    g.fill();
    g.restore();
    line(g, 510, 51, 510, 113, wire, 5);
    line(g, 510, 82, 655, 82, wire, 5);
    for (const x of [484, 511]) {
      const color = active ? orange : '#526375';
      line(g, x, 45, x + 24, 21, color, 3);
      line(g, x + 24, 21, x + 11, 22, color, 3);
      line(g, x + 24, 21, x + 23, 34, color, 3);
    }
    dot(g, 655, 82, 8, wire);
    center(g, '0 V', 655, 119, 20, muted);
    center(g, 'Series R', 250, 133, 22, muted);
    center(g, 'LED', 481, 133, 22, active ? orange : muted);
  }

  Workshop.register('led', () => {
    const supplies = [18, 30, 33, 37, 42, 50, 90, 120, 240];
    const tolerances = [0, 1, 5, 10];
    const titles = ['Supply', 'LED forward voltage', 'Target current', 'R tolerance'];
    const limits = [[10, 240], [10, 40], [1, 20], [0, tolerances.length - 1]];
    const settings = [50, 20, 10, 0]; // tenths of a volt, tenths of a volt, mA, tolerance index
    let cursor = 0;

    return {
      static: true,
      key(k, now) {
        cursor = move(cursor, k, 4);
        if (k === 'ok') {
          settings[0] = supplies.find(v => v > settings[0]) || supplies[0];
        } else if (step(k)) {
          const [min, max] = limits[cursor];
          settings[cursor] = Math.min(max, Math.max(min, settings[cursor] + step(k)));
        }
      },
      draw(g, now) {
        const [supply, forward, target, index] = settings;
        const tolerance = tolerances[index];
        const drop = (supply - forward) * 100;
        const resistance = drop > 0 ? chooseE12(drop, target, tolerance) : 0;
        const current = resistance ? drop / resistance : 0;
        circuit(g, drop > 0, current);
        rect(g, 715, 8, 391, 145, panel, 18);
        if (resistance) {
          center(g, 'E12  ·  ROUND UP', 910, 34, 19, muted);
          center(g, ohms(resistance), 910, 82, 48, mint, 360);
          center(g, 'Ideal R  ' + Number((drop / target).toFixed(2)) + ' Ω', 910, 130, 21, white);
          const peak = current / (1 - tolerance / 100);
          const results = [
            ['Voltage across R', (drop / 1000).toFixed(1) + ' V'],
            ['LED current', current.toFixed(2) + ' mA'],
            ['Power in R', (current * drop / 1000).toFixed(2) + ' mW'],
            ['Max current at min R', peak.toFixed(2) + ' mA']
          ];
          results.forEach(([label, value], i) => {
            const x = 145 + i * 277;
            center(g, label, x, 183, 20, muted, 262);
            center(g, value, x, 219, 30, i === 1 ? mint : white, 262);
          });
          center(g, 'Only R tolerance is modeled. Check LED and supply limits.', 560, 264, 22, muted, 1080);
        } else {
          center(g, 'No voltage headroom', 910, 61, 29, orange, 365);
          center(g, 'Supply must exceed ' + (forward / 10).toFixed(1) + ' V', 910, 105, 22, white, 365);
          center(g, 'Raise the supply to ' + ((forward + 1) / 10).toFixed(1) + ' V or more.', 560, 201, 30, orange, 1070);
          center(g, 'Or choose an LED with a lower forward voltage.', 560, 249, 23, white, 1070);
        }
        const values = [(supply / 10).toFixed(1) + ' V', (forward / 10).toFixed(1) + ' V',
          target + ' mA', tolerance ? '±' + tolerance + '%' : 'Nominal'];
        values.forEach((value, i) => field(g, 12 + i * 277, 297, 264, titles[i], value, i === cursor, mint));
        const next = supplies.find(v => v > supply) || supplies[0];
        const [min, max] = limits[cursor];
        const change = ['0.1 V', '0.1 V', '1 mA', 'Tolerance'][cursor];
        const limit = settings[cursor] === min ? '  ·  Min' : settings[cursor] === max ? '  ·  Max' : '';
        controls(g, 'Choose input', change + limit, 'Supply → ' + next / 10 + ' V');
      }
    };
  });

  function ascii(byte) {
    if (byte > 127) return 'Non-ASCII';
    if (byte === 127) return 'DEL';
    if (byte === 32) return 'Space';
    if (byte < 32) {
      return ['NUL', 'SOH', 'STX', 'ETX', 'EOT', 'ENQ', 'ACK', 'BEL',
        'BS', 'HT', 'LF', 'VT', 'FF', 'CR', 'SO', 'SI',
        'DLE', 'DC1', 'DC2', 'DC3', 'DC4', 'NAK', 'SYN', 'ETB',
        'CAN', 'EM', 'SUB', 'ESC', 'FS', 'GS', 'RS', 'US'][byte];
    }
    return String.fromCharCode(byte);
  }

  Workshop.register('bits', () => {
    const presets = [0x41, 0x55, 0xaa, 0xff, 0, 0x7f, 0x80, 0x0f, 0xf0];
    let preset = 0, byte = presets[0], cursor = 7;
    const next = delta => nextSample(presets, preset, sample => sample === byte, delta);

    return {
      static: true,
      key(k, now) {
        cursor = move(cursor, k, 8);
        if (k === 'ok') byte ^= 1 << (7 - cursor);
        if (step(k)) {
          preset = next(step(k));
          byte = presets[preset];
        }
      },
      draw(g, now) {
        const readings = [
          ['Unsigned', byte, 166], ['Hex', hex(byte), 172], ['Signed', byte < 128 ? byte : byte - 256, 169],
          ['Binary', byte.toString(2).padStart(8, '0'), 300], ['ASCII', ascii(byte), 237]
        ];
        let left = 14;
        for (const [label, value, width] of readings) {
          rect(g, left, 7, width, 87, panel, 14);
          center(g, label, left + width / 2, 29, 19, muted, width - 18);
          center(g, value, left + width / 2, 64, 34, label === 'Binary' ? cyan : white, width - 18);
          left += width + 12;
        }

        rect(g, 14, 122, 1092, 203, '#214a65', 22);
        for (let i = 0; i < 8; i++) {
          const bit = 7 - i, mask = 1 << bit, on = !!(byte & mask);
          const x = 102 + 128 * i + (i >= 4 ? 20 : 0);
          const selected = cursor === i;
          for (const y of [106, 316]) rect(g, x - 16, y, 32, 25, '#91a5b6', 4);
          rect(g, x - 54, 129, 108, 189, selected ? orange : '#1a3b52', 13);
          center(g, 'D' + bit, x, 151, 21, selected ? ink : muted);
          rect(g, x - 36, 171, 72, 103, ink, 11);
          const y = on ? 176 : 219;
          rect(g, x - 31, y, 62, 50, on ? cyan : '#596f87', 8);
          rect(g, x - 24, y + 4, 48, 4, 'rgba(255,255,255,0.42)', 2);
          center(g, on ? '1' : '0', x, y + 27, 28, on ? ink : white);
          center(g, mask, x, 297, 23, selected ? ink : on ? cyan : muted);
        }
        const bit = 7 - cursor, mask = 1 << bit;
        center(g, 'D' + bit + '   ·   Mask ' + hex(mask) + '   ·   Weight ' + mask, 280, 368, 23, cyan, 524);
        center(g, 'After toggle   ' + hex(byte ^ mask) + '   /   ' + (byte ^ mask) + ' unsigned', 833, 368, 23, white, 522);
        controls(g, 'Select bit', 'Load ' + hex(presets[next(1)]), 'Set D' + bit + ' to ' + (byte & mask ? 0 : 1),
          'Load ' + hex(presets[next(-1)]));
      }
    };
  });

  function waveform(g, byte, parity, cursor) {
    const cells = [['Start', 0, orange]];
    let odd = 0;
    for (let i = 0; i < 8; i++) {
      const bit = (byte >>> i) & 1;
      odd ^= bit;
      cells.push(['D' + i, bit, cyan]);
    }
    if (parity !== 'None') cells.push(['Parity', parity === 'Even' ? odd : 1 - odd, lilac]);
    cells.push(['Stop', 1, mint]);

    const start = 92, end = 1028, width = (end - start) / cells.length;
    const high = 184, low = 255;
    rect(g, 12, 108, 1096, 212, '#0c1826', 16);
    for (const x of [51, 1069]) center(g, 'Idle', x, 135, 18, muted);
    line(g, 30, high, start, high, muted, 5);
    line(g, end, high, 1090, high, muted, 5);
    let previous = high;
    cells.forEach(([label, level, color], i) => {
      const x = start + i * width, mid = x + width / 2;
      const y = level ? high : low;
      rect(g, x + 1, 115, width - 2, 198, i % 2 ? '#16283b' : '#102132', 4);
      line(g, x, 117, x, 312, '#3e5368', 1);
      // D0–D3 belong to the right hex digit, even though they are sent first.
      const linked = cursor === 1 ? i >= 1 && i <= 4 : cursor === 0 ? i >= 5 && i <= 8 :
        cursor === 3 && label === 'Parity';
      if (linked) rect(g, x + 5, 116, width - 10, 38, lilac, 8);
      center(g, label, mid, 135, 20, linked ? ink : color, width - 4);
      center(g, level, mid, 293, 24, color);
      if (previous !== y) line(g, x, previous, x, y, color, 5);
      line(g, x, y, x + width, y, color, 5);
      dot(g, mid, y, 6, color);
      previous = y;
    });
    return cells.length;
  }

  Workshop.register('uart', () => {
    const rates = [300, 1200, 2400, 4800, 9600, 19200, 38400, 57600, 115200, 230400, 460800, 921600, 1000000];
    const parities = ['None', 'Even', 'Odd'];
    const examples = [0x53, 0x55, 0x00, 0xff, 0x41, 0x0a];
    let example = 0, byte = examples[0], rate = 4, parity = 0, cursor = 1;
    const next = () => nextSample(examples, example, sample => sample === byte);

    return {
      static: true,
      key(k, now) {
        cursor = move(cursor, k, 4);
        const delta = step(k);
        if (k === 'ok') {
          example = next();
          byte = examples[example];
        } else if (delta) {
          if (cursor === 0) byte = wrap(byte + 16 * delta, 256);
          if (cursor === 1) byte = (byte & 0xf0) | wrap((byte & 15) + delta, 16);
          if (cursor === 2) rate = wrap(rate + delta, rates.length);
          if (cursor === 3) parity = wrap(parity + delta, parities.length);
        }
      },
      draw(g, now) {
        const baud = rates[rate], mode = parities[parity];
        const digits = hex(byte);
        center(g, digits, 119, 39, 43, white);
        center(g, 'LSB first  ·  8' + mode[0] + '1', 119, 78, 20, cyan, 212);
        const labels = ['High hex digit', 'Low hex digit', 'Baud', 'Parity'];
        const values = [digits[2], digits[3], baud, mode];
        values.forEach((value, i) => field(g, 238 + 220 * i, 8, 208, labels[i], value, i === cursor, lilac));
        const count = waveform(g, byte, mode, cursor);
        const us = bits => Number((bits * 1e6 / baud).toFixed(3)) + ' µs';
        if (cursor === 2) rect(g, 14, 328, 731, 55, panel, 12);
        center(g, 'Bit time   ' + us(1), 182, 356, 23, cursor === 2 ? lilac : cyan, 340);
        center(g, 'Frame   ' + us(count), 559, 356, 23, white, 375);
        center(g, count + ' bits  ·  1 stop bit', 931, 356, 23, muted, 344);
        controls(g, 'Choose field', ['Change D4–D7', 'Change D0–D3', 'Change baud', 'Change parity'][cursor], 'Sample → ' + hex(examples[next()]));
      }
    };
  });
})();
