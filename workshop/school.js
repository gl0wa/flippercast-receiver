(() => {
  'use strict';
  const { text, rect, dot, line } = Workshop;
  const ink = '#141e2b', panel = '#243347', slate = '#354b65', grey = '#b6c7d9';
  const white = '#f7f9fb', mint = '#8bedcf', orange = '#ffac63', blue = '#81cdff';
  const wrap = (i, n) => (i + n) % n;
  const direction = k => k === 'left' || k === 'up' ? -1 : 1;
  function center(g, label, x, y, size, color = white, width) {
    text(g, label, x, y, size, color, 700, 'center', width);
  }
  function hints(g, ...items) {
    const w = 1104 / items.length;
    items.forEach((s, i) => {
      rect(g, 11 + i*w, 397, w-6, 48, panel, 12);
      center(g, s, 8 + (i+0.5)*w, 421, 22, white, w-24);
    });
  }
  function shuffle(items) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i+1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }

  Workshop.register('morse', () => {
    const symbols = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    const codes = [
      '.-', '-...', '-.-.', '-..', '.', '..-.', '--.', '....', '..', '.---',
      '-.-', '.-..', '--', '-.', '---', '.--.', '--.-', '.-.', '...', '-',
      '..-', '...-', '.--',
      '-..-', '-.--', '--..',
      '-----', '.----', '..---', '...--', '....-', '.....', '-....', '--...', '---..', '----.'
    ];
    let index = 0, start = null, quiz = false, deck, choices, selected, solved, missed;
    let round = 0, score = 0;
    function ask() {
      const target = deck[round];
      const others = shuffle(deck.filter(i => i !== target));
      choices = shuffle([target, ...others.slice(0, 2)]);
      selected = 1;
      solved = false;
      missed = new Set();
    }
    function begin() {
      deck = shuffle(codes.map((_, i) => i));
      round = score = 0;
      ask();
    }
    // A unit is both the duration of a dot and the gap between marks.
    function track(g, code, now) {
      const marks = [...code].map(c => c === '.' ? 1 : 3);
      const units = marks.reduce((n, m) => n + m + 1, -1);
      const step = Math.min(51, 602 / units);
      const x = 349 - units * step/2;
      for (let i = 0; i <= units; i++)
        line(g, x+i*step, 203, x+i*step, 263, slate, 2);
      let offset = 0;
      for (const length of marks) {
        rect(g, x+offset*step, 212, length*step, 42, mint, 12);
        offset += length + 1;
      }
      if (start !== null) {
        const elapsed = (now - start) / 280;
        const pos = x + Math.min(units, Math.max(0, elapsed))*step;
        line(g, pos, 196, pos, 270, orange, 5);
        dot(g, pos, 270, 6, orange);
        center(g, elapsed < units ? 'Tracing' : 'Done', 612, 175, 22, orange);
      }
    }
    function guide(g) {
      rect(g, 704, 8, 408, 377, panel);
      text(g, 'INTERNATIONAL MORSE', 728, 42, 22, blue, 800);
      text(g, 'Dot = 1 unit', 728, 91, 23);
      text(g, 'Dash = 3 units', 728, 131, 23);
      rect(g, 923, 81, 24, 20, mint, 8);
      rect(g, 923, 121, 72, 20, mint, 8);
      line(g, 728, 165, 1088, 165, slate, 2);
      text(g, 'SILENT GAPS IN UNITS', 728, 194, 19, blue);
      ['Marks', 'Letters', 'Words'].forEach((label, i) => {
        const n = [1, 3, 7][i], y = 234 + i*55;
        text(g, label, 728, y, 22);
        center(g, String(n), 838, y, 24, orange);
        for (let j = 0; j < n+2; j++)
          rect(g, 875 + j*24, y-10, 21, 20, j === 0 || j === n+1 ? mint : ink, 5);
      });
    }
    return {
      key(k, now) {
        if (k === 'up' || k === 'down') {
          quiz = k === 'down';
          if (quiz && !deck) begin();
          start = null;
        } else if (!quiz) {
          if (k === 'ok') start = now;
          else { index = wrap(index + direction(k), codes.length); start = null; }
        } else if (round === deck.length) {
          if (k === 'ok') begin();
        } else if (solved) {
          if (k === 'ok') {
            round++;
            if (round < deck.length) ask();
          }
        } else if (k !== 'ok') selected = wrap(selected + direction(k), 3);
        else if (choices[selected] === deck[round]) {
          solved = true;
          if (!missed.size) score++;
        } else missed.add(selected);
      },
      draw(g, now) {
        rect(g, 8, 8, 682, 377, panel);
        guide(g);
        if (quiz && round === deck.length) {
          center(g, 'All 36 decoded', 349, 142, 50, mint);
          center(g, score + ' correct on first try', 349, 225, 30);
          hints(g, '↑   Study', 'OK   New round');
          return;
        }
        const target = quiz ? deck[round] : index;
        text(g, quiz ? 'DECODE' : 'STUDY', 32, 42, 22, orange, 800);
        text(g, (quiz ? round+1 : index+1) + ' / 36', 662, 42, 22, grey, 700, 'right');
        const code = codes[target];
        center(g, quiz && !solved ? 'Which character?' : symbols[target], 349, 103,
          quiz && !solved ? 36 : 86, white);
        center(g, code, 349, 167, 36, blue);
        track(g, code, now);
        if (quiz) {
          choices.forEach((i, j) => {
            rect(g, 105+j*166, 283, 156, 53, j === selected ? solved ? mint : orange : slate, 12);
            center(g, symbols[i], 183+j*166, 310, 31, j === selected ? ink : white);
            if (missed.has(j)) center(g, '×', 235+j*166, 310, 29, j === selected ? ink : orange);
          });
          center(g, solved ? 'Correct!' : missed.size ? 'Try another character' : 'Read the marks above',
            349, 361, 22, solved ? mint : grey);
          if (solved) hints(g, '↑   Study', round === 35 ? 'OK   Results' : 'OK   Next');
          else hints(g, '← →   Choose', 'OK   Check', '↑   Study');
        } else {
          for (let d = -4; d <= 4; d++) {
            rect(g, 317+d*71, 297, 64, 62, d ? slate : orange, 12);
            center(g, symbols[wrap(index+d, 36)], 349+d*71, 329, 30, d ? grey : ink);
          }
          hints(g, '← →   Browse A–Z, 0–9', start === null ? 'OK   Trace timing' : 'OK   Replay',
            !deck ? '↓   Decode' : round === deck.length ? '↓   Results' : '↓   Resume quiz');
        }
      }
    };
  });

  Workshop.register('antenna', () => {
    // Integer kHz keep small adjustments exact, even after many steps.
    const presets = [
      [1000, 'AM broadcast'], [7100, 'Shortwave'], [100000, 'FM broadcast'],
      [162550, 'Weather radio'], [433920, 'UHF'], [1090000, 'Aircraft ADS-B'],
      [1575420, 'GPS L1'], [2400000, '2.4 GHz band'], [5800000, '5.8 GHz band']
    ];
    const steps = [1, 10, 100, 1000, 10000, 100000];
    let preset = 2, step = 2, frequency = presets[preset][0];
    const mhz = n => (n/1000).toFixed(3) + ' MHz';
    const stepLabel = n => n < 1000 ? n + ' kHz' : n/1000 + ' MHz';
    const length = metres => metres >= 1 ? metres.toFixed(4) + ' m' : (metres*100).toFixed(3) + ' cm';
    function sky(g) {
      const gradient = g.createLinearGradient(0, 10, 0, 305);
      gradient.addColorStop(0, '#172e56');
      gradient.addColorStop(1, '#505190');
      rect(g, 8, 8, 455, 299, gradient);
      for (let i = 0; i < 40; i++) dot(g, 22 + (i*149)%425, 131 + (i*i*11)%155, i%3 ? 1 : 2, grey);
      dot(g, 385, 180, 34, '#ffce8b');
      // Receiving element on a mast with a single incoming wave.
      line(g, 127, 296, 127, 198, ink, 9);
      line(g, 48, 198, 206, 198, white, 8);
      for (const x of [48, 127, 206]) dot(g, x, 198, 8, orange);
      for (let i = 1; i <= 160; i++) {
        const y = t => 246 + 23*Math.sin(t*Math.PI/80);
        line(g, 201+i, y(i-1), 202+i, y(i), mint, 4);
      }
      line(g, 202, 246, 219, 242, mint, 4);
      line(g, 202, 246, 207, 262, mint, 4);
      for (let i = 0; i < 15; i++) {
        const h = 12+(i*19)%28;
        rect(g, 17+i*29, 305-h, 30, h, ink, 2);
      }
    }
    return {
      static: true,
      key(k) {
        if (k === 'ok') step = (step+1) % steps.length;
        else if (k === 'up' || k === 'down') {
          preset = wrap(preset+direction(k), presets.length);
          frequency = presets[preset][0];
        } else {
          frequency = Math.min(6000000, Math.max(100, frequency + direction(k)*steps[step]));
          const match = presets.findIndex(p => p[0] === frequency);
          if (match >= 0) preset = match;
        }
      },
      draw(g) {
        sky(g);
        const match = presets.find(p => p[0] === frequency);
        text(g, 'MODEL · NO RADIO', 30, 39, 20, mint, 800);
        center(g, mhz(frequency), 235, 91, 52, white, 420);
        center(g, match ? match[1] : frequency === 100 ? 'Lower limit' : frequency === 6000000 ? 'Upper limit' : 'Fine tune',
          235, 143, 24, orange);
        rect(g, 8, 316, 455, 69, panel);
        text(g, 'TUNING STEP', 30, 351, 19, grey);
        text(g, stepLabel(steps[step]), 439, 351, 29, blue, 700, 'right');
        rect(g, 476, 8, 636, 377, panel);
        text(g, 'FREE SPACE', 502, 39, 21, mint, 800);
        text(g, 'λ = c / f', 1086, 39, 25, grey, 700, 'right');
        const wavelength = 299792458/(frequency*1000);
        ['Full wave', 'Half wave', 'Quarter wave'].forEach((name, i) => {
          const y = 83 + i*83, end = 504 + 576/(2**i);
          text(g, name, 502, y, 24);
          text(g, length(wavelength/(2**i)), 1086, y, 30, [mint, blue, orange][i], 700, 'right');
          line(g, 504, y+31, 1080, y+31, slate, 3);
          line(g, 504, y+31, end, y+31, [mint, blue, orange][i], 7);
          for (const x of [504, end]) line(g, x, y+22, x, y+40, white, 3);
        });
        text(g, 'Reference lengths only. Materials, end effects', 502, 325, 22, grey);
        text(g, 'and surroundings change practical lengths.', 502, 356, 22, grey);
        const tune = frequency === 100 ? '→   Tune up' : frequency === 6000000 ? '←   Tune down' : '← →   Tune';
        hints(g, '↑ ↓   Preset', tune, 'OK   Step → ' + stepLabel(steps[(step+1) % steps.length]));
      }
    };
  });

  Workshop.register('logic', () => {
    const gates = [
      ['AND', 'Both inputs are 1', (a,b) => a & b],
      ['OR', 'At least one input is 1', (a,b) => a | b],
      ['XOR', 'The inputs differ', (a,b) => a ^ b],
      ['NOT', 'Input A is 0', a => 1-a],
      ['NAND', 'At least one input is 0', (a,b) => 1-(a & b)],
      ['NOR', 'Both inputs are 0', (a,b) => 1-(a | b)],
      ['XNOR', 'The inputs match', (a,b) => 1-(a ^ b)]
    ];
    const rows = i => gates[i][0] === 'NOT' ? [0, 1] : [0, 1, 2, 3];
    let gate = 0, a = 1, b = 0, deck = null, turn, guess, feedback, score, saved;
    function leavePractice() {
      [gate, a, b] = saved;
      deck = null;
    }
    function ask() {
      const [i, row] = deck[turn];
      gate = i;
      a = row >> 1;
      b = row & 1;
      if (rows(i).length === 2) a = row;
      guess = 0;
      feedback = '';
    }
    const signal = value => value === null ? orange : value ? mint : '#899eba';
    function terminal(g, x, y, label, value) {
      dot(g, x, y, 39, signal(value));
      dot(g, x, y, 34, ink);
      center(g, value === null ? '?' : String(value), x, y, 38, signal(value));
      center(g, label, x, y-58, 21, grey);
    }
    function circuit(g, name, output) {
      const unary = name === 'NOT', invert = ['NOT', 'NAND', 'NOR', 'XNOR'].includes(name);
      const xor = name === 'XOR' || name === 'XNOR';
      line(g, 106, unary ? 212 : 154, 335, unary ? 212 : 154, signal(a), 7);
      terminal(g, 106, unary ? 212 : 154, 'A', a);
      if (!unary) {
        line(g, 106, 270, 335, 270, signal(b), 7);
        terminal(g, 106, 270, 'B', b);
      }
      line(g, 464, 212, 627, 212, signal(output), 7);
      terminal(g, 627, 212, 'OUT', output);
      g.save();
      g.fillStyle = '#293f6b';
      g.strokeStyle = blue;
      g.lineWidth = 6;
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(258, 113);
      if (unary) {
        g.lineTo(464, 212);
        g.lineTo(258, 311);
      } else if (name.endsWith('AND')) {
        g.lineTo(365, 113);
        g.arc(365, 212, 99, -Math.PI/2, Math.PI/2);
        g.lineTo(258, 311);
      } else {
        g.quadraticCurveTo(409, 113, 464, 212);
        g.quadraticCurveTo(409, 311, 258, 311);
        g.quadraticCurveTo(321, 212, 258, 113);
      }
      g.closePath();
      g.fill();
      g.stroke();
      if (xor) {
        g.beginPath();
        g.moveTo(236, 113);
        g.quadraticCurveTo(299, 212, 236, 311);
        g.stroke();
      }
      g.restore();
      if (invert) {
        dot(g, 480, 212, 17, blue);
        dot(g, 480, 212, 11, ink);
      }
      center(g, name, unary ? 325 : 362, 213, 30, white, unary ? 88 : 130);
    }
    return {
      static: true,
      key(k) {
        if (!deck) {
          if (k === 'ok') {
            saved = [gate, a, b];
            deck = shuffle(gates.flatMap((_, i) => rows(i).map(r => [i, r])));
            turn = score = 0;
            ask();
          } else if (k === 'up') a ^= 1;
          else if (k === 'down') { if (rows(gate).length > 2) b ^= 1; }
          else gate = wrap(gate+direction(k), gates.length);
        } else if (k === 'up') leavePractice();
        else if (k === 'ok') {
          if (turn === deck.length) leavePractice();
          else if (feedback) {
            if (++turn < deck.length) ask();
          } else if (guess === gates[gate][2](a,b)) {
            score++;
            feedback = 'Correct';
          } else feedback = 'Incorrect';
        } else if (!feedback && (k === 'left' || k === 'right')) guess = Number(k === 'right');
      },
      draw(g) {
        if (deck && turn === deck.length) {
          rect(g, 8, 8, 1104, 377, panel);
          center(g, 'Truth tables complete', 560, 121, 46, blue);
          center(g, score + ' / 26 correct', 560, 222, 62, mint);
          hints(g, 'OK   Return to gates');
          return;
        }
        const [name, rule, run] = gates[gate];
        const hidden = deck && !feedback, unary = name === 'NOT';
        rect(g, 8, 8, 712, 377, panel);
        center(g, deck ? 'PRACTICE   ' + (turn+1) + ' / 26' : 'GATE   ' + (gate+1) + ' / 7', 364, 46, 23, orange);
        circuit(g, name, hidden ? null : run(a,b));
        center(g, hidden ? 'Predict the output' : 'Output is 1 when ' + rule.toLowerCase(), 364, 351, 24, white, 680);
        rect(g, 732, 8, 380, 377, panel);
        if (hidden) {
          center(g, 'YOUR ANSWER', 922, 88, 23, grey);
          for (const n of [0, 1]) {
            rect(g, 776+156*n, 138, 136, 124, guess === n ? orange : slate);
            center(g, String(n), 844+156*n, 200, 66, guess === n ? ink : white);
          }
          center(g, score + ' correct so far', 922, 318, 23);
        } else {
          center(g, deck ? feedback + '   ·   You chose ' + guess : 'TRUTH TABLE', 922, 46, 23,
            deck && feedback === 'Incorrect' ? orange : mint);
          const columns = unary ? [852, 992] : [815, 922, 1029];
          (unary ? ['A', 'OUT'] : ['A', 'B', 'OUT']).forEach((label,i) => center(g, label, columns[i], 100, 21, grey));
          rows(gate).forEach(r => {
            const x = unary ? r : r >> 1, y = r & 1;
            const active = x === a && (unary || y === b);
            const cy = 156 + r*60;
            rect(g, 751, cy-25, 342, 50, active ? mint : ink, 10);
            (unary ? [x,run(x)] : [x,y,run(x,y)]).forEach((v,i) =>
              center(g, String(v), columns[i], cy, 27, active ? ink : white));
          });
          if (unary) center(g, 'One input only', 922, 302, 22, grey);
        }
        if (!deck) hints(g, '← →   Gate', unary ? '↑   Toggle A' : '↑   Toggle A    ↓   Toggle B', 'OK   Practice');
        else if (hidden) hints(g, '←   0     →   1', 'OK   Check ' + guess, '↑   Exit practice');
        else hints(g, score + ' / ' + (turn+1) + ' correct', turn === 25 ? 'OK   Results' : 'OK   Next', '↑   Exit practice');
      }
    };
  });

  Workshop.register('pixel', () => {
    const stamps = [
      ['Heart', [0x00,0x66,0xff,0xff,0x7e,0x3c,0x18,0x00]],
      ['Rocket', [0x03,0x07,0x0d,0x3f,0x1e,0x3a,0x52,0x80]],
      ['Cat', [0x81,0xc3,0xff,0xff,0x99,0xff,0xe7,0x7e]],
      ['Skull', [0x3c,0x7e,0xff,0x99,0x99,0xff,0x5a,0x5a]]
    ];
    const tools = ['Undo', 'Clear', ...stamps.map(s => s[0])];
    let pixels = stamps[0][1].slice(), x = 3, y = 3, tool = 0, inTools = false;
    const history = [];
    let status = '';
    const lit = (row, col) => row & (128 >> col);
    const hex = n => '0x' + n.toString(16).toUpperCase().padStart(2, '0');
    const pink = '#ff94bf';
    function sprite(g, rows, left, top, size, color) {
      rows.forEach((row, i) => {
        for (let j = 0; j < 8; j++)
          if (lit(row,j)) rect(g, left+j*size, top+i*size, size, size, color, 0);
      });
    }
    function edit(next) {
      if (next.every((v,i) => v === pixels[i])) return false;
      history.push(pixels);
      if (history.length > 128) history.shift();
      pixels = next;
      return true;
    }
    return {
      static: true,
      key(k) {
        status = '';
        if (inTools) {
          if (k === 'left' || k === 'right') {
            inTools = false;
            x = k === 'left' ? 7 : 0;
          } else if (k !== 'ok') tool = wrap(tool+direction(k), tools.length);
          else if (tool === 0) {
            status = history.length ? 'Undone' : 'Nothing to undo';
            if (history.length) pixels = history.pop();
          } else if (tool === 1) {
            status = edit(Array(8).fill(0)) ? 'Cleared' : 'Already clear';
          } else {
            status = edit(stamps[tool-2][1].slice()) ? tools[tool] + ' loaded' : 'Already loaded';
          }
        } else if (k === 'up' || k === 'down') y = wrap(y+direction(k), 8);
        else if (k === 'ok') {
          const next = pixels.slice();
          next[y] ^= 128 >> x;
          edit(next);
        } else {
          const next = x + direction(k);
          if (next < 0 || next > 7) inTools = true;
          else x = next;
        }
      },
      draw(g) {
        rect(g, 8, 8, 377, 377, panel);
        pixels.forEach((row, i) => {
          for (let j = 0; j < 8; j++) {
            const left = 22 + j*44, top = 22 + i*44;
            const active = !inTools && x === j && y === i;
            if (active) rect(g, left-3, top-3, 46, 46, orange, 8);
            rect(g, left, top, 40, 40, active ? white : lit(row,j) ? pink : ink, 5);
            if (active) {
              rect(g, left+3, top+3, 34, 34, ink, 4);
              if (lit(row,j)) rect(g, left+6, top+6, 28, 28, pink, 3);
            }
          }
        });
        rect(g, 397, 8, 267, 377, panel);
        center(g, 'TOOLS + STAMPS', 530, 39, 21, orange);
        tools.forEach((label, i) => {
          const top = 62 + i*52, active = inTools && tool === i;
          rect(g, 410, top, 241, 46, active ? orange : ink, 9);
          text(g, label, 428, top+23, 23, active ? ink : white);
          if (i >= 2) sprite(g, stamps[i-2][1], 601, top+7, 4, active ? ink : pink);
          if (i === 0) center(g, String(history.length), 618, top+23, 21, active ? ink : grey);
        });
        rect(g, 676, 8, 436, 377, panel);
        center(g, 'PREVIEW', 790, 39, 21, mint);
        rect(g, 698, 68, 184, 184, ink);
        sprite(g, pixels, 710, 80, 20, pink);
        center(g, 'ROW HEX', 991, 39, 21, mint);
        pixels.forEach((row,i) => {
          const cy = 81 + i*35;
          if (i === y && !inTools) rect(g, 910, cy-16, 177, 32, slate, 8);
          center(g, String(i+1), 941, cy, 19, grey);
          center(g, hex(row), 1024, cy, 24, white);
        });
        center(g, inTools ? status || tools[tool] : 'X ' + (x+1) + '    Y ' + (y+1), 790, 291, 23, orange, 211);
        center(g, 'Top row first   ·   Left pixel = bit 7', 894, 351, 22, grey, 408);
        if (inTools) hints(g, '↑ ↓   Choose', 'OK   ' + (tool > 1 ? 'Replace with ' + tools[tool] : tools[tool]), '← →   Edit grid');
        else hints(g, 'D-pad   Move', lit(pixels[y],x) ? 'OK   Erase pixel' : 'OK   Draw pixel',
          x === 0 ? '←   Tools' : x === 7 ? '→   Tools' : 'Past left / right edge   Tools');
      }
    };
  });
})();
