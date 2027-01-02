(() => {
  'use strict';
  const {text, rect, dot, line} = Workshop;
  const paper = '#f7f9fb', mist = '#b6c7d9', ink = '#141e2b', mint = '#8bedcf', peach = '#ffac63';
  const wrap = (i, n) => (i + n) % n;
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const pad = n => String(n).padStart(2, '0');

  function polygon(g, color, ...points) {
    g.beginPath();
    g.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i+1]);
    g.closePath();
    g.fillStyle = color;
    g.fill();
  }
  function oval(g, x, y, rx, ry, color, tilt = 0) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, tilt, 0, Math.PI * 2);
    g.fillStyle = color;
    g.fill();
  }
  function sky(g, height, top, bottom) {
    const fill = g.createLinearGradient(0, 0, 0, height);
    fill.addColorStop(0, top);
    fill.addColorStop(1, bottom);
    return fill;
  }

  Workshop.register('display', () => {
    const guides = [
      ['Shadow detail', 'Adjust black level so the dim steps separate and black stays black.'],
      ['Highlight detail', 'Lower contrast if the bright steps blend into white.'],
      ['Color bars', 'Check for distinct colors and a gray row with no color tint.'],
      ['Shape & crop', 'Look for round circles and four corners. Try Screen Fit on the TV.']
    ];
    let page = 0, guide = true;

    function steps(g, h) {
      const levels = [0, 2, 4, 6, 8, 12, 16, 24, 32, 48];
      const base = page ? '#fff' : '#000';
      rect(g, 0, 0, 1120, h, base, 0);
      levels.forEach((offset, i) => {
        const value = page ? 255 - offset : offset;
        const x = 28 + i * 108;
        rect(g, x, 26, 92, h - (guide ? 87 : 52), 'rgb(' + [value, value, value].join(',') + ')', 0);
        if (guide) text(g, value, x+46, h-33, 22, page ? '#555' : '#aaa', 600, 'center');
      });
    }
    function bars(g, h) {
      const colors = ['#bfbfbf','#bfbf00','#00bfbf','#00bf00','#bf00bf','#bf0000','#0000bf','#000'];
      colors.forEach((color, i) => rect(g, i*140, 0, 140, h-80, color, 0));
      for (let i = 0; i < 16; i++) {
        const c = i * 17;
        rect(g, i*70, h-80, 70, 80, 'rgb(' + [c,c,c].join(',') + ')', 0);
      }
    }
    function geometry(g, h) {
      rect(g, 0, 0, 1120, h, '#242424', 0);
      for (let x = 0; x <= 1120; x += 56) line(g, x, 0, x, h, '#676767', 2);
      for (let y = h/2 % 56; y < h; y += 56) line(g, 0, y, 1120, y, '#676767', 2);
      for (const x of [168, 560, 952]) {
        g.save();
        g.strokeStyle = paper;
        g.lineWidth = 4;
        g.beginPath();
        g.arc(x, h/2, x === 560 ? h/2-12 : 86, 0, 2*Math.PI);
        g.stroke();
        g.restore();
        dot(g, x, h/2, 6, peach);
      }
      for (const x of [4,1116]) for (const y of [4,h-4]) {
        line(g, x, y, x + (x === 4 ? 72 : -72), y, mint, 6);
        line(g, x, y, x, y + (y === 4 ? 72 : -72), mint, 6);
      }
    }
    return {
      static: true,
      key(k) {
        if (k === 'ok') guide = !guide;
        else page = wrap(page + (k === 'right' || k === 'down' ? 1 : -1), guides.length);
      },
      draw(g) {
        const h = guide ? 308 : 452;
        [steps, steps, bars, geometry][page](g, h);
        if (!guide) return;
        text(g, '0' + (page+1) + ' / 04', 22, 339, 20, peach);
        text(g, guides[page][0], 128, 339, 28, paper, 750);
        text(g, '← →  Pattern      OK  Hide / show guide', 1096, 339, 24, mint, 650, 'right');
        text(g, guides[page][1], 22, 382, 26, paper, 600, 'left', 1070);
        text(g, 'Visual check of the app area only. Casting can shift tones.', 22, 423, 22, mist, 500);
      }
    };
  });

  Workshop.register('focus', () => {
    const minutes = [25, 5];
    let phase = 0, sessions = 0, state = 'ready', elapsed = 0, since = 0, undo, notice = '';
    const length = () => minutes[phase] * 60000;

    function reset(next) {
      phase = next;
      state = 'ready';
      elapsed = 0;
    }
    function advance(now) {
      if (state !== 'running') return;
      elapsed += Math.max(0, now - since);
      since = now;
      // Wait at the boundary so an unattended screen never earns extra sessions.
      if (elapsed >= length()) {
        if (!phase) sessions++;
        notice = phase ? 'Break complete' : 'Focus complete';
        reset(1-phase);
      }
    }

    function garden(g, now, progress) {
      const wave = Math.sin(now / 800);
      rect(g, 0, 0, 456, 372, sky(g, 372, '#183243', '#266353'), 30);
      dot(g, 228, 166, 134, '#285951');
      dot(g, 228, 166, 108, '#32675a');
      for (let i = 0; i < 20; i++) {
        const x = 32 + (i*149) % 395, y = 31 + (i*79) % 225;
        dot(g, x, y+5*Math.sin(i+now/1400), i%3+1, '#ffeab1');
      }
      oval(g, 228, 303, 206, 52, '#15393a');
      oval(g, 229, 290, 174, 37, '#488968');
      oval(g, 229, 301, 100, 17, '#24534a');
      for (const [x,y,r] of [[74,292,22],[106,309,14],[366,303,18]]) {
        rect(g,x-5,y-23,10,26,'#ffe7c0',5);
        oval(g,x,y-23,r,r*0.68,'#ff896c');
        dot(g,x-6,y-26,3,paper);
        dot(g,x+5,y-22,3,paper);
      }
      // The seed sprouts in each block and keeps its bloom during breaks.
      const growth = phase ? 1 : progress;
      const head = 183 + wave*3;
      const bud = head - 35 - growth*50;
      line(g, 228, head, 228, bud, '#b8ee94', 8);
      for (const d of [-1,1]) {
        oval(g, 228+d*18, bud+3, 24, 11, '#b8ee94', -d*0.52);
        oval(g, 228+d*45, 292, 27, 16, '#65c9af');
      }
      if (growth >= 0.75) {
        for (let i = 0; i < 6; i++) dot(g, 228+15*Math.cos(i*Math.PI/3), bud-14+15*Math.sin(i*Math.PI/3), 11, '#ff997c');
        dot(g, 228, bud-14, 11, '#ffe398');
      }
      const body = phase ? '#fed19a' : mint;
      rect(g, 148, head-12, 160, 306-head, body, 66);
      oval(g, 228, 267, 45, 22, phase ? '#ffe4be' : '#c9ffe1');
      for (const x of [198,258]) {
        if (phase) line(g, x-8, head+39, x+8, head+39, ink, 5);
        else dot(g, x, head+39, 7, ink);
        oval(g, x+(x<228?-13:13), head+56, 10, 5, '#ff9b8a');
      }
      oval(g, 228, head+52, 6, 4, ink);
      for (let i = 0; i < Math.min(7,sessions); i++) dot(g, 228+(i-(Math.min(7,sessions)-1)/2)*19, 269, 6, '#297a71');
    }
    return {
      key(k, now) {
        advance(now);
        if (undo && k === 'left') {
          ({phase,elapsed} = undo);
          state = 'paused';
          undo = null;
          notice = '';
          return;
        }
        undo = null;
        if (k === 'ok') {
          state = state === 'running' ? 'paused' : 'running';
          notice = '';
          since = now;
        } else if (state === 'ready') {
          const i = k === 'up' || k === 'down' ? 0 : 1;
          minutes[i] = clamp(minutes[i] + (k === 'up' || k === 'right' ? 1 : -1), 1, i ? 30 : 90);
        } else if (k === 'right' || (k === 'left' && state === 'paused')) {
          undo = {phase,elapsed};
          notice = (phase ? 'Break' : 'Focus')+(k === 'right' ? ' skipped' : ' reset');
          reset(k === 'right' ? 1-phase : phase);
        }
      },
      draw(g, now) {
        advance(now);
        const accent = phase ? peach : mint;
        const seconds = Math.ceil((length()-elapsed)/1000);
        const progress = elapsed/length();
        garden(g, now, progress);
        text(g, phase ? 'BREAK' : 'FOCUS', 506, 44, 26, accent, 800);
        text(g, state.toUpperCase(), 1084, 44, 22, mist, 700, 'right');
        text(g, pad(Math.floor(seconds/60))+':'+pad(seconds%60), 795, 147, 138, paper, 750, 'center', 580);
        rect(g, 508, 239, 576, 12, '#32475a', 6);
        if (progress) rect(g, 508, 239, 576*progress, 12, accent, 6);
        text(g, 'Focus  '+minutes[0]+' min', 508, 292, 25, mint);
        text(g, 'Break  '+minutes[1]+' min', 1084, 292, 25, peach, 600, 'right');
        text(g, 'Completed sessions  '+sessions, 508, 346, 24, mist);
        if (notice) text(g,notice,1084,346,23,accent,700,'right');
        rect(g, 0, 388, 1120, 64, '#243347');
        const hint = state === 'ready' ? (undo ? '←  Undo       ↑ ↓  Focus       →  Longer break' : '↑ ↓  Focus minutes       ← →  Break minutes')+'       OK  Start '+(phase ? 'break' : 'focus')
          : state === 'paused' ? '←  Reset       →  Skip       OK  Resume' : '→  Skip       OK  Pause';
        text(g, hint, 560, 420, 24, paper, 600, 'center');
      }
    };
  });

  Workshop.register('score', () => {
    const names = ['Otters','Geckos','Puffins','Moths','Badgers','Newts','Foxes','Owls','Mantas','Wombats','Frogs','Ravens'];
    const colors = [peach, mint, '#beafff', '#ff96ae', '#fee37a', '#8ccaff'];
    const colorNames = ['Apricot','Mint','Lilac','Rose','Lemon','Sky'];
    const teams = [0,1,2,3].map(i => ({name:i, color:i, score:0}));
    let count = 2, target = 11, active = 0, menu = -1;
    const history = [];
    // Lowering the target mid-game can put several teams over the finish line.
    function winner() {
      const scores = teams.slice(0,count).map(t => t.score);
      const best = Math.max(...scores);
      const leader = scores.indexOf(best);
      return best >= target && scores.lastIndexOf(best) === leader ? leader : -1;
    }
    const rows = ['Undo', 'Teams', 'Play to', 'Team name', 'Jersey color', 'New game', 'Resume'];
    function remember(reset = false) {
      history.push({active, scores:teams.map(t => t.score), reset});
    }
    function edit(k) {
      const t = teams[active];
      if (k === 'up' || k === 'down') {
        menu = wrap(menu+(k === 'down' ? 1 : -1), rows.length);
      } else if (k === 'ok') {
        if (menu === 0 && history.length) {
          const last = history.pop();
          teams.forEach((team,i) => team.score = last.scores[i]);
          active = Math.min(count-1,last.active);
        } else if (menu === 5 && teams.some(team => team.score)) {
          remember(true);
          teams.forEach(team => team.score = 0);
          active = 0;
        }
        menu = -1;
      } else {
        const d = k === 'right' ? 1 : -1;
        if (menu === 1) {
          count = clamp(count+d, 2, 4);
          active = Math.min(count-1,active);
        }
        if (menu === 2) target = clamp(target+d, 1, 99);
        if (menu === 3 || menu === 4) {
          const field = menu === 3 ? 'name' : 'color';
          const n = menu === 3 ? names.length : colors.length;
          do { t[field] = wrap(t[field]+d,n); }
          while (teams.some(other => other !== t && other[field] === t[field]));
        }
      }
    }
    function jersey(g, x, y, size, color, num) {
      g.save();
      g.translate(x,y);
      g.scale(size,size);
      polygon(g,color, -15,-32, -40,-18, -30,1, -22,-4, -22,32, 22,32, 22,-4, 30,1, 40,-18, 15,-32);
      dot(g,0,-32,10,ink);
      text(g,pad(num),0,6,25,ink,800,'center');
      g.restore();
    }
    function settings(g) {
      const team = teams[active], color = colors[team.color];
      rect(g,0,0,410,382,'#243347',25);
      jersey(g,205,127,2.4,color,active+1);
      text(g,names[team.name],205,260,48,color,800,'center');
      text(g,'Team '+(active+1)+'   /   '+team.score+' pts',205,321,25,paper,600,'center');
      const values = [history.length ? 'Undo last change' : 'Nothing yet',count,target,names[team.name],'','Reset scores',''];
      rows.forEach((name,i) => {
        const y = 27 + i*54;
        const selected = menu === i;
        if (selected) rect(g,436,y-24,684,48,'#344a64',10);
        text(g,name,458,y,24,selected ? mint : paper);
        if (i === 4) {
          rect(g,946,y-17,122,34,color,8);
          text(g,colorNames[team.color],1007,y,21,ink,700,'center');
        }
        else text(g,values[i],i>=1 && i<=3 ? 1007 : 1092,y,23,mist,600,i>=1 && i<=3 ? 'center' : 'right');
        if (i>=1 && i<=4) {
          text(g,'‹',904,y,32,peach);
          text(g,'›',1090,y,32,peach);
        }
      });
      const last = history[history.length-1];
      let action = 'Return';
      if (menu === 0 && last) {
        action = last.reset ? 'Restore previous game' : 'Restore '+names[teams[last.active].name]+' to '+last.scores[last.active];
      } else if (menu === 5) action = 'Reset all scores';
      const adjust = menu >= 1 && menu <= 4 ? '← →  Adjust       ' : '';
      text(g,'↑ ↓  Choose       '+adjust+'OK  '+action,560,422,24,paper,600,'center');
    }
    return {
      static: true,
      key(k) {
        if (menu >= 0) return edit(k);
        if (k === 'ok') { menu = 0; return; }
        if (k === 'left' || k === 'right') {
          active = wrap(active+(k === 'right' ? 1 : -1),count);
          return;
        }
        const t = teams[active];
        if ((k === 'up' && winner() < 0) || (k === 'down' && t.score > 0)) {
          remember();
          t.score += k === 'up' ? 1 : -1;
        }
      },
      draw(g) {
        if (menu >= 0) return settings(g);
        const win = winner();
        text(g,'FIRST TO '+target,16,28,23,peach,800);
        text(g,win >= 0 ? names[teams[win].name]+' win!' : 'Selected   /   '+names[teams[active].name],
          1104,28,26,win >= 0 ? colors[teams[win].color] : paper,700,'right');
        const w = 1136/count-16;
        for (let i=0; i<count; i++) {
          const t = teams[i], x = i*(w+16), cx = x+w/2, c = colors[t.color];
          rect(g,x,60,w,318,i === active ? c : '#243347',24);
          rect(g,x+6,66,w-12,306,'#1c2a3c',19);
          rect(g,x+13,76,w-26,74,ink,14);
          jersey(g,cx-72,114,0.73,c,i+1);
          text(g,names[t.name],cx+26,115,29,c,750,'center',144);
          text(g,pad(t.score),cx,242,count === 4 ? 126 : 158,paper,800,'center',w-26);
          if (i===active || win===i) {
            rect(g,cx-88,329,176,35,c,10);
            text(g,win===i ? 'WINNER' : 'SELECTED',cx,347,19,ink,800,'center');
          }
        }
        const hint = win < 0 ? '↑  Add      ↓  Subtract      OK  Undo / setup' : '↓  Subtract      OK  Undo / new game';
        text(g,'← →  Team      '+hint,560,420,24,paper,600,'center');
      }
    };
  });

  Workshop.register('lapse', () => {
    const choices = [
      [1,2,3,5,10,15,20,30,45,60,90,120,180,300,600,900,1800,3600],
      [1,2,5,10,15,20,30,45,60,90,120,180,240,360,480,720,1440,2880,4320,10080],
      [12,15,24,25,30,50,60],
      [0.5,1,2,3,4,5,6,8,10,12,16,20,24,30,40,50,60,80,100]
    ];
    const presets = [
      ['Clouds',5,60,24,5], ['Street',1,10,30,3], ['Night sky',30,360,25,24], ['Seedling',600,10080,24,2]
    ];
    let row = 0, preset = 0, values = presets[0].slice(1), saved;
    const custom = () => preset === presets.length || values.some((v,i) => v !== presets[preset][i+1]);
    // Keep one custom plan in the rotation while comparing the presets.
    function next() {
      if (preset < presets.length-1) return preset+1;
      return saved && !custom() ? presets.length : 0;
    }
    function landscape(g, interval) {
      rect(g,0,0,536,261,'#0c1421',18);
      const night = preset === 2, sunset = night ? '#b675a9' : '#ffae73';
      rect(g,12,29,512,203,sky(g,212,night ? '#282555' : '#7662ae',sunset),4);
      for (let i=0;i<18;i++) {
        rect(g,20+i*28,9,13,10,'#506078',2);
        rect(g,20+i*28,242,13,10,'#506078',2);
        dot(g,28+(i*137)%476,44+(i*31)%83,1.5,'#fff0d3');
      }
      const x = 363+Math.log10(interval)*26;
      dot(g,x,99,42,night ? '#e5e2ff' : '#ffe897');
      if (night) dot(g,x-14,87,36,'#544078');
      polygon(g,'#765288',12,174,116,95,176,143,246,79,340,155,416,128,524,172,524,232,12,232);
      polygon(g,'#fbd3c2',209,113,246,79,292,116,260,103,251,116,234,101);
      polygon(g,'#382f58',12,174,86,151,216,198,337,158,406,172,524,121,524,232,12,232);
      polygon(g,'#1b243b',12,185,158,210,293,222,427,193,524,162,524,232,12,232);
      for (const [px,py] of [[36,194],[73,202],[481,188],[507,182]]) {
        polygon(g,ink,px-17,py,px,py-62,px+17,py);
        polygon(g,ink,px-21,py+12,px,py-41,px+21,py+12);
      }
      line(g,129,160,103,209,ink,6);
      line(g,129,160,153,213,ink,6);
      rect(g,103,132,48,31,ink,5);
      rect(g,111,125,17,10,ink,2);
      rect(g,148,138,20,20,ink,2);
      dot(g,114,145,4,peach);
    }
    return {
      static: true,
      key(k) {
        if (k === 'ok') {
          const index = next();
          if (custom()) saved = values;
          preset = index;
          values = preset === presets.length ? saved.slice() : presets[preset].slice(1);
        } else if (k === 'up' || k === 'down') row = wrap(row+(k === 'up' ? -1 : 1),4);
        else {
          const list = choices[row];
          values[row] = list[clamp(list.indexOf(values[row])+(k === 'right' ? 1 : -1),0,list.length-1)];
        }
      },
      draw(g) {
        const [interval,minutes,fps,mb] = values;
        // First exposure at t=0, stop before the shoot window closes.
        const frames = Math.ceil(minutes*60/interval), bytesMB = frames*mb;
        const storage = bytesMB >= 1000 ? (bytesMB/1000)+' GB' : bytesMB+' MB';
        const clip = (frames/fps).toFixed(2)+' s';
        landscape(g,interval);
        text(g,custom() ? 'Custom' : presets[preset][0],574,28,30,peach,750);
        text(g,'Plan only · no camera control',1102,28,20,mist,500,'right');
        const duration = minutes%60 ? minutes+' min' : minutes/60+' h';
        const labels = ['Interval','Shoot time','Playback','File size'];
        const units = [interval+' s', duration, fps+' fps', mb+' MB / shot'];
        labels.forEach((label,i) => {
          const y = 85+i*50;
          if (i === row) rect(g,558,y-23,562,46,'#34435d',10);
          text(g,label,576,y,24,i === row ? mint : paper);
          text(g,units[i],945,y,24,paper,650,'center');
          if (i === row) {
            if (values[i] > choices[i][0]) text(g,'‹',810,y,32,peach);
            if (values[i] < choices[i][choices[i].length-1]) text(g,'›',1082,y,32,peach);
          }
        });
        rect(g,0,276,1120,92,'#243347',16);
        const stats = [['FRAMES',frames],['CLIP LENGTH',clip],['EST. STORAGE',storage]];
        stats.forEach(([label,value],i) => {
          const x = 186+i*374;
          text(g,label,x,300,18,mist,700,'center');
          text(g,value,x,339,34,mint,750,'center');
        });
        text(g,frames === 1 ? 'Only one frame. Shorten the interval or extend the shoot.' : 'First shot at 0 s. End time excluded. Storage uses decimal units.',
          560,390,21,frames === 1 ? peach : mist,500,'center');
        const nextName = next() === presets.length ? 'Custom' : presets[next()][0];
        text(g,'↑ ↓  Field       ← →  Adjust       OK  Next preset · '+nextName,560,429,24,paper,600,'center');
      }
    };
  });
})();
