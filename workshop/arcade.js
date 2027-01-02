(() => {
  'use strict';
  const {text, rect, dot, line} = Workshop;
  const white = '#f7f9fb', mist = '#b6c7d9', ink = '#101b29', mint = '#8bedcf';
  const gold = '#ffda73', coral = '#ff927b', blue = '#7ddbff';
  const keys = ['up', 'right', 'down', 'left'];
  const dx = [0, 1, 0, -1], dy = [-1, 0, 1, 0];

  function polygon(g, color, ...points) {
    g.beginPath();
    g.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i+1]);
    g.closePath();
    g.fillStyle = color;
    g.fill();
  }
  function panel(g, tag, title, accent) {
    rect(g, 701, 12, 405, 428, '#202f43', 22);
    rect(g, 726, 37, 10, 18, accent, 4);
    text(g, tag, 747, 47, 19, accent, 800, 'left', 330);
    text(g, title, 726, 91, 35, white, 800, 'left', 356);
  }
  function note(g, y, label, color = mist, size = 23) {
    text(g, label, 726, y, size, color, 600, 'left', 356);
  }
  function action(g, label, color) {
    rect(g, 724, 363, 359, 55, color, 13);
    text(g, label, 904, 391, 24, ink, 800, 'center', 335);
  }
  function meter(g, x, label, value, color) {
    rect(g, x, 127, 173, 79, ink, 12);
    text(g, label, x+15, 149, 18, mist, 700);
    text(g, value, x+15, 181, 27, color, 800, 'left', 145);
  }
  function advance(index, list, noun) {
    return index === list.length - 1 ? 'OK   Replay all' : 'OK   Next ' + noun;
  }

  Workshop.register('relay', () => {
    // Each tile has two ports. Bits run clockwise from north.
    const ports = {'└':3, '│':5, '┌':6, '┘':9, '─':10, '┐':12};
    const boards = [
      ['First spark', 1, 1, '└─┘┌┐ ─│─│─ ┌┐│└└ ─┘┌┐│', 6],
      ['Switchback', 2, 2, '└─┘┌┐ │└┌─┘ ─┐┘│─ ─┘┌┐│', 11],
      ['Deep dive', 0, 0, '─┌┘└│ ││└┐┘ ┌┘┐└└ ─┘┌┐│', 1],
      ['High wire', 3, 1, '└─│┌┐ ┘┌└│┌ └┐│┘┐ ┘┘┌┐│', 10],
      ['Night shift', 1, 1, '└─┌┌┐ ┐└──┌ ┌└┐└─ ─┘─│┐', 5]
    ];
    let stage = 0, tiles, x, y, turns, live, lit;
    function trace() {
      live = new Set();
      lit = false;
      let col = 0, row = boards[stage][1], entry = 8;
      while (col >= 0 && col < 5 && row >= 0 && row < 4) {
        const i = row*5 + col;
        if (!(tiles[i] & entry) || live.has(i)) return;
        live.add(i);
        const dir = Math.log2(tiles[i] ^ entry);
        col += dx[dir];
        row += dy[dir];
        entry = 1 << ((dir+2)%4);
      }
      lit = col === 5 && row === boards[stage][2];
    }
    function reset() {
      tiles = [...boards[stage][3].replaceAll(' ', '')].map(c => ports[c]);
      turns = [];
      trace();
      const firstTurn = boards[stage][4];
      x = firstTurn%5;
      y = Math.floor(firstTurn/5);
    }
    reset();
    return {
      static: true,
      key(k) {
        if (lit) {
          if (k === 'ok') {
            stage = (stage+1)%boards.length;
            reset();
          }
        } else if (k === 'ok') {
          if (y === 4) return reset();
          const i = y*5 + x;
          tiles[i] = ((tiles[i]<<1) & 15) | (tiles[i]>>3);
          turns.push(i);
          trace();
        } else if (y === 4 && k === 'left' && turns.length) {
          const i = turns.pop();
          tiles[i] = (tiles[i]>>1) | ((tiles[i]&1)<<3);
          x = i%5;
          y = Math.floor(i/5);
          trace();
        } else {
          const d = keys.indexOf(k);
          if (y < 4) x = Math.max(0, Math.min(4, x+dx[d]));
          y = Math.max(0, Math.min(4, y+dy[d]));
        }
      },
      draw(g) {
        const [name, start, end] = boards[stage];
        const sy = 76 + 100*start, ey = 76 + 100*end;
        const lamp = lit ? gold : '#657991';
        rect(g, 96, 20, 512, 412, '#0a1422', 17);
        line(g, 50, sy, 105, sy, mint, 12);
        line(g, 599, ey, 652, ey, lamp, 12);
        dot(g, 51, sy, 32, mint);
        polygon(g, ink, 56,sy-23, 36,sy+3, 49,sy+3, 45,sy+23, 66,sy-4, 53,sy-4);
        dot(g, 651, ey-6, 25, lamp);
        rect(g, 638, ey+6, 26, 18, lamp, 5);
        for (const h of [25,32]) rect(g, 641, ey+h, 20, 4, white, 2);
        if (lit) for (let i = 0; i < 7; i++) {
          const a = i*Math.PI/6 + Math.PI;
          line(g, 651+31*Math.cos(a), ey-6+31*Math.sin(a),
            651+41*Math.cos(a), ey-6+41*Math.sin(a), gold, 4);
        }
        tiles.forEach((mask,i) => {
          const cx = 152+(i%5)*100, cy = 76+Math.floor(i/5)*100;
          const selected = !lit && i === y*5+x;
          const on = live.has(i), wire = on ? mint : '#889eb7';
          if (selected) rect(g, cx-50, cy-50, 100, 100, gold, 13);
          rect(g,cx-46,cy-46,92,92,selected ? '#59472a' : on ? '#1b4446' : '#253447',10);
          for (let d=0; d<4; d++) {
            if (!(mask & (1<<d))) {
              dot(g,cx+dx[d]*34,cy+dy[d]*34,3,'#101c2a');
              continue;
            }
            for (const [width,color] of [[23,ink],[12,wire],[4,on ? '#edfff8':'#afc1d6']]) {
              line(g,cx,cy,cx+dx[d]*48,cy+dy[d]*48,color,width);
            }
          }
          dot(g,cx,cy,17,ink);
          dot(g,cx,cy,12,selected ? gold : wire);
          dot(g,cx,cy,5,on ? white : ink);
        });
        panel(g, 'CIRCUIT   '+(stage+1)+' / '+boards.length, lit ? 'Lamp online!' : name, mint);
        meter(g, 726, 'LIVE TILES', live.size, mint);
        meter(g, 909, 'TURNS', turns.length, gold);
        if (lit) {
          note(g,256,'Power reached the lamp.',mint);
          note(g,301,stage === boards.length-1 ? 'All circuits live!' : 'Circuit complete.');
          action(g, advance(stage,boards,'circuit'),mint);
        } else if (y === 4) {
          note(g,242,'Up   Return to grid',white);
          note(g,280,turns.length ? 'Left   Undo last turn' : 'No turns to undo',mint);
          note(g,322,'Reset clears all turns.');
          action(g,'OK   Reset circuit',coral);
        } else {
          note(g,239,'Join the bolt to the bulb.',white);
          note(g,278,'D-pad   Select a tile');
          note(g,319,'Below grid   Undo / reset',mist,22);
          action(g,'OK   Turn clockwise',gold);
        }
      }
    };
  });

  Workshop.register('cargo', () => {
    const bays = [
      ['On the clock', [
        '#########',
        '#       #',
        '#  #    #',
        '# @ $ . #',
        '#    #  #',
        '#       #',
        '#########'
      ]],
      ['Split shipment', [
        '#########',
        '#   .   #',
        '#   $   #',
        '# @   # #',
        '#  $  . #',
        '#       #',
        '#########'
      ]],
      ['Fork lift', [
        '#########',
        '#   .   #',
        '# # $ # #',
        '# . $ @ #',
        '# # $ # #',
        '#   .   #',
        '#########'
      ]],
      ['Scenic route', [
        '#########',
        '#  #    #',
        '# .   $ #',
        '#  ##   #',
        '# $  .# #',
        '# @     #',
        '#########'
      ]],
      ['Last dispatch', [
        '#########',
        '#  .# . #',
        '#   $   #',
        '# $  #  #',
        '#   $   #',
        '# .   @ #',
        '#########'
      ]]
    ];
    const steps = [-9,1,9,-1];
    let level = 0, board, robot, crates, history, facing, menu, message, reachable;
    const docked = () => crates.filter(i => board[i] === '.').length;
    const shipped = () => docked() === crates.length;
    function load() {
      board = bays[level][1].join('');
      robot = board.indexOf('@');
      crates = [...board].flatMap((c,i) => c === '$' ? [i] : []);
      // Trace pushes backwards from every pad, ignoring movable obstacles.
      // A crate outside this set is stuck even if it isn't in a corner.
      reachable = new Set([...board].flatMap((c,i) => c === '.' ? [i] : []));
      for (const pad of reachable) for (const step of steps) {
        if (board[pad-step] !== '#' && board[pad-2*step] !== '#') reachable.add(pad-step);
      }
      history = [];
      facing = 1;
      menu = -1;
      message = '';
    }
    load();
    function move(d) {
      facing = d;
      const next = robot+steps[d], box = crates.indexOf(next), dest = next+steps[d];
      if (board[next] === '#') {
        message = 'Wall ahead!';
        return;
      }
      if (box >= 0 && (board[dest] === '#' || crates.includes(dest))) {
        message = 'No room to push.';
        return;
      }
      history.push({robot, crates});
      message = '';
      if (box >= 0) {
        crates = crates.slice();
        crates[box] = dest;
        if (board[dest] === '.') message = 'Crate docked!';
        else if (!reachable.has(dest)) message = 'Crate stuck! OK twice to undo.';
      }
      robot = next;
    }
    function drawBot(g,x,y) {
      line(g,x,y-17,x+5,y-24,white,3);
      dot(g,x+5,y-24,4,coral);
      rect(g,x-25,y-9,50,16,'#e5933d',5);
      rect(g,x-19,y+10,38,15,ink,6);
      rect(g,x-21,y-18,42,38,gold,10);
      rect(g,x-17,y-12,34,21,ink,8);
      for (const offset of [-7,7]) rect(g,x+offset-3+dx[facing]*3,y-6+dy[facing]*3,6,9,mint,3);
      line(g,x-6,y+14,x+6,y+14,ink,3);
    }
    return {
      static: true,
      key(k) {
        if (shipped()) {
          if (k === 'ok') {
            level = (level+1)%bays.length;
            load();
          }
        } else if (menu >= 0) {
          if (k === 'left' || k === 'right') menu = 1-menu;
          else if (k === 'ok') {
            if (menu === 1) return load();
            const prior = history.pop();
            robot = prior.robot;
            crates = prior.crates;
            message = 'Move undone.';
            menu = -1;
          } else menu = -1;
        } else if (k === 'ok') {
          if (history.length) menu = 0;
          else message = 'No moves to undo.';
        } else move(keys.indexOf(k));
      },
      draw(g) {
        rect(g,72,11,550,430,'#101722',16);
        [...board].forEach((c,i) => {
          const x = 107+i%9*60, y = 46+Math.floor(i/9)*60;
          if (c === '#') {
            rect(g,x-29,y-29,58,58,'#314055',7);
            rect(g,x-29,y-29,58,50,'#54637a',7);
            line(g,x-20,y-23,x+20,y-23,'#758399',3);
            for (const a of [-16,0,16]) line(g,x+a-4,y+5,x+a+4,y-8,'#39495e',6);
            return;
          }
          rect(g,x-29,y-29,58,58,c === '.' ? '#224d4a' : '#263344',5);
          dot(g,x,y,3,'#465976');
          if (c === '.') {
            for (const a of [-1,1]) for (const b of [-1,1]) {
              line(g,x+a*26,y+b*26,x+a*13,y+b*26,mint,4);
              line(g,x+a*26,y+b*26,x+a*26,y+b*13,mint,4);
            }
            dot(g,x,y,14,mint);
            dot(g,x,y,8,ink);
          }
          if (i === robot) drawBot(g,x,y);
          if (!crates.includes(i)) return;
          const color = c === '.' ? mint : coral;
          rect(g,x-23,y-21,46,48,ink,7);
          rect(g,x-23,y-24,46,46,color,6);
          rect(g,x-18,y-19,36,36,c === '.' ? '#276462' : '#a34c3c',4);
          if (c === '.') {
            line(g,x-12,y,x-3,y+8,mint,6);
            line(g,x-3,y+8,x+12,y-10,mint,6);
          } else {
            for (const a of [-1,1]) line(g,x-17,y+a*16,x+17,y-a*16,color,6);
            rect(g,x+3,y-15,12,8,white,1);
          }
        });
        panel(g,'BAY   '+(level+1)+' / '+bays.length,shipped() ? 'Shipped!' : bays[level][0],coral);
        meter(g,726,'DOCKED',docked()+' / '+crates.length,mint);
        meter(g,909,'MOVES',history.length,gold);
        if (shipped()) {
          note(g,255,level === bays.length-1 ? 'Warehouse cleared!' : 'All crates on their pads.',mint);
          note(g,302,'Solved in '+history.length+' moves.');
          action(g,advance(level,bays,'bay'),mint);
        } else if (menu >= 0) {
          note(g,242,menu ? '← →   Switch to undo' : '← →   Switch to reset');
          note(g,278,'Up / Down   Cancel');
          note(g,322,menu ? 'Reset the whole bay?' : 'Take back one step?',white);
          action(g,menu ? 'OK   Reset bay' : 'OK   Undo move',menu ? coral : gold);
        } else {
          note(g,241,'Push crates onto mint pads.',white);
          note(g,280,history.length ? 'D-pad   Walk or push' : 'Walk into a crate to push.');
          note(g,320,message || 'One crate at a time.',message ? gold : mist,22);
          if (history.length) action(g,'OK   Undo / reset',coral);
          else action(g,'D-pad   Move robot',gold);
        }
      }
    };
  });

  Workshop.register('orbit', () => {
    // Launch column, altitude row, lateral velocity, left pad column, fuel.
    const sites = [
      ['Milk Sea',1,0,0,5,7],
      ['Plum Ridge',10,0,-1,2,6],
      ['Ion Basin',0,1,1,9,6],
      ['Far Horizon',11,1,-1,0,5]
    ];
    let stage = 0, x, y, vx, vy, pad, fuel, result, track;
    function launch() {
      [,x,y,vx,pad,fuel] = sites[stage];
      vy = 0;
      track = [];
      result = '';
    }
    launch();
    const px = n => 51+54*n, py = n => 40+39*n;
    const onPad = n => n === pad || n === pad+1;
    function outcome(col,row,drift,fall) {
      if (col < 0 || col >= 12 || row < 0) return 'Off course';
      if (row < 9) return '';
      if (!onPad(col)) return 'Missed pad';
      if (drift) return 'Sideways skid';
      return fall > 2 ? 'Hard landing' : 'Touchdown!';
    }
    const advice = {
      'Off course': 'Stay inside the dotted grid.',
      'Missed pad': 'Aim for the two mint columns.',
      'Sideways skid': 'Down stops sideways drift.',
      'Hard landing': 'Up slows your fall by 1.'
    };
    return {
      static: true,
      key(k) {
        if (result) {
          if (k === 'ok') {
            if (result === 'Touchdown!') stage = (stage+1)%sites.length;
            launch();
          }
          return;
        }
        if (k !== 'ok' && !fuel) return;
        track.push([x,y]);
        if (k !== 'ok') fuel--;
        if (k === 'left') vx--;
        if (k === 'right') vx++;
        if (k === 'down') vx = 0;
        vy += k === 'up' ? -1 : 1;
        x += vx;
        y += vy;
        result = outcome(x,y,vx,vy);
      },
      draw(g) {
        const won = result === 'Touchdown!';
        const sky = g.createLinearGradient(0,12,0,440);
        sky.addColorStop(0,'#0c1027');
        sky.addColorStop(1,'#433968');
        rect(g,12,12,671,428,sky,21);
        for (let i=1;i<75;i++) dot(g,22+i*137%650,24+i*i*53%346,i%3 ? 1 : 2,'#acb7e5');
        dot(g,495,116,69,'#594e87');
        dot(g,512,102,57,'#847ab2');
        for (const [a,b,r] of [[504,78,10],[544,103,16],[481,123,6]]) dot(g,a,b,r,'#74689e');
        for (let i=0;i<12;i++) {
          const cx = px(i);
          if (onPad(i)) rect(g,cx-27,19,54,390,'#8bedcf17',0);
          for (let j=0;j<=9;j++) dot(g,cx,py(j),3,onPad(i) ? mint : '#8992b4');
          if (!onPad(i)) polygon(g,'#716684',cx-27,419,cx-27,408,cx,394+i*11%21,cx+27,409,cx+27,419);
        }
        rect(g,px(pad)-27,409,108,9,mint,4);
        for (const a of [-23,77]) rect(g,px(pad)+a,398,5,20,mint,2);
        for (const [a,b] of track) dot(g,px(a),py(b),5,'#c2afee');
        const cx = px(Math.max(0,Math.min(11,x))), cy = py(Math.max(0,Math.min(9,y)));
        if (!result && x+vx>=0 && x+vx<12 && y+vy+1>=0) {
          const tx = px(x+vx), ty = py(Math.min(9,y+vy+1));
          g.save();
          g.setLineDash([5,5]);
          line(g,cx,cy,tx,ty,gold,3);
          g.restore();
          dot(g,tx,ty,10,gold);
          dot(g,tx,ty,6,ink);
        }
        if (result && !won) {
          for (let i=0;i<12;i++) {
            const a = i*Math.PI/6;
            line(g,cx,cy,cx+22*Math.cos(a),cy+22*Math.sin(a),coral,6);
          }
          dot(g,cx,cy,12,gold);
        } else {
          for (const a of [-1,1]) {
            line(g,cx+a*8,cy+4,cx+a*18,cy+16,white,4);
            line(g,cx+a*13,cy+16,cx+a*23,cy+16,gold,4);
          }
          dot(g,cx,cy-4,14,white);
          dot(g,cx,cy-5,10,ink);
          dot(g,cx+2,cy-7,5,blue);
          rect(g,cx-17,cy+3,34,8,gold,3);
        }
        panel(g,'SITE   '+(stage+1)+' / '+sites.length,result || sites[stage][0],blue);
        const drift = vx ? Math.abs(vx)+(vx<0 ? ' left' : ' right') : '0';
        meter(g,726,'DRIFT',drift,vx ? gold : mint);
        meter(g,909,'FALL',vy,vy>2 ? coral : mint);
        note(g,229,'Fuel   '+fuel+' / '+sites[stage][5]+'     •     Turn '+(result ? track.length : track.length+1),fuel ? blue : coral,21);
        if (result) {
          note(g,270,won ? 'Safe on the mint pad!' : advice[result],won ? mint : gold);
          note(g,313,won ? 'Fuel saved   '+fuel : 'Drift 0   •   Fall 1 or 2');
          action(g,won ? advance(stage,sites,'site') : 'OK   Retry site',won ? mint : coral);
        } else {
          note(g,266,'Mint pad: drift 0, fall 1 or 2',mint,22);
          note(g,299,fuel ? 'Left / Right   Drift −1 / +1' : 'Fuel empty. Coast only.',white,21);
          if (fuel) note(g,331,'Up   Fall −1     Down   Stop drift',white,21);
          const coast = outcome(x+vx,y+vy+1,vx,vy+1);
          action(g,'OK   Coast  •  '+(coast || 'Fall to '+(vy+1)),coast === 'Touchdown!' ? mint : coast ? coral : gold);
          text(g,'Ring = coast   •   Fall +1 unless ↑   •   D-pad costs 1 fuel',346,432,21,white,600,'center',610);
        }
      }
    };
  });

  Workshop.register('duel', () => {
    const pearls = [2,4,10,24,30,32];
    const colors = [coral,blue];
    const offsets = [-7,1,7,-1];
    let cells, player, cursor, anchors, turns, finished, starter = 0;
    function neighbor(i,d) {
      const col = i%7 + dx[d], row = Math.floor(i/7) + dy[d];
      return col<0 || col>=7 || row<0 || row>=5 ? -1 : i+offsets[d];
    }
    const value = i => pearls.includes(i) ? 3 : 1;
    const score = p => cells.reduce((s,c,i) => s+(c === p ? value(i) : 0),0);
    function legal(i) {
      return cells[i] === -1 && offsets.some((_,d) => cells[neighbor(i,d)] === player);
    }
    // A one-space gap between two friendly colonies fills on the placing turn.
    function growth(i) {
      const claim = [i];
      for (let d=0;d<4;d++) {
        const gap = neighbor(i,d);
        if (cells[gap] === -1 && cells[neighbor(gap,d)] === player) claim.push(gap);
      }
      return claim;
    }
    function nearest(from) {
      const choices = cells.map((_,i)=>i).filter(legal);
      const distance = i => Math.abs(i%7-from%7) +
        Math.abs(Math.floor(i/7)-Math.floor(from/7));
      return choices.sort((a,b)=>distance(a)-distance(b) || (player ? b-a : a-b))[0];
    }
    function select() {
      cursor = nearest(anchors[player]);
      return cursor !== undefined;
    }
    function direction() {
      const target = nearest(cursor);
      if (target%7 !== cursor%7) return target%7 < cursor%7 ? 'Left' : 'Right';
      return target < cursor ? 'Up' : 'Down';
    }
    function start() {
      cells = Array(35).fill(-1);
      anchors = [14,20];
      cells[14] = 0;
      cells[20] = 1;
      turns = 0;
      finished = false;
      player = starter;
      select();
    }
    start();
    function colony(g,x,y,p) {
      const color = colors[p];
      if (p === 0) {
        for (const a of [-1,1]) {
          line(g,x,y+9,x+a*17,y-1,color,8);
          line(g,x+a*17,y-1,x+a*17,y-13,color,8);
          dot(g,x+a*17,y-13,5,color);
        }
        line(g,x,y+20,x,y-19,color,8);
        dot(g,x,y-19,6,color);
        rect(g,x-14,y+15,28,8,color,4);
      } else {
        for (let i=0;i<6;i++) {
          const a = i*Math.PI/3;
          dot(g,x+14*Math.cos(a),y+14*Math.sin(a),10,color);
        }
        dot(g,x,y,10,ink);
        dot(g,x,y,5,white);
      }
    }
    return {
      static: true,
      key(k) {
        if (finished) {
          if (k === 'ok') {
            starter = 1-starter;
            start();
          }
        } else if (k !== 'ok') {
          const next = neighbor(cursor,keys.indexOf(k));
          if (next !== -1) cursor = next;
        } else if (legal(cursor)) {
          for (const i of growth(cursor)) cells[i] = player;
          anchors[player] = cursor;
          turns++;
          player = 1-player;
          if (turns === 20) finished = true;
          else if (!select()) {
            player = 1-player;
            if (!select()) finished = true;
          }
        }
      },
      draw(g) {
        const scores = [score(0),score(1)];
        const canPlay = !finished && legal(cursor);
        const claim = canPlay ? growth(cursor) : [];
        const color = colors[player];
        rect(g,42,8,610,436,'#0e2433',25);
        cells.forEach((p,i) => {
          const x = 95+84*(i%7), y = 58+84*Math.floor(i/7);
          const active = !finished && i === cursor;
          const ready = !finished && legal(i);
          if (active || claim.includes(i)) rect(g,x-41,y-41,82,82,active ? gold : color,16);
          rect(g,x-36,y-36,72,72,p === 0 ? '#59313a' : p === 1 ? '#194c6d' : '#1a3949',12);
          if (p !== -1) colony(g,x,y,p);
          else if (ready) {
            dot(g,x,y,12,color);
            dot(g,x,y,7,ink);
          } else {
            dot(g,x-12,y+7,4,'#325162');
            dot(g,x-5,y-3,2,'#325162');
          }
          if (pearls.includes(i)) {
            dot(g,x+22,y-22,11,ink);
            dot(g,x+22,y-22,8,gold);
            dot(g,x+20,y-25,3,white);
          }
        });
        if (finished) {
          const tie = scores[0] === scores[1], winner = scores[0]>scores[1] ? 0 : 1;
          panel(g,'REEF   /   FINAL SCORE',tie ? 'Shared reef!' : 'Player '+(winner+1)+' wins!',tie ? gold : colors[winner]);
          note(g,255,'Pass the controller.');
          note(g,301,'Player '+(2-starter)+' starts next.',white);
          action(g,'OK   Rematch',mint);
        } else {
          panel(g,'REEF   /   TURN '+(turns+1)+' OF 20','Player '+(player+1)+' to plant',color);
          note(g,235,canPlay ? 'D-pad   Choose a ring' : cells[cursor] === -1 ? 'Grow beside your own tiles.' : 'Tile already taken.',white,22);
          note(g,271,'Tile 1 pt   •   Gold pearl 3 pts',gold,21);
          note(g,306,claim.length > 1 ? 'Bonus! Gap fills for free.' : 'Bridge a gap to fill it.',claim.length > 1 ? mint : mist,22);
          note(g,337,'Pass the remote after planting.',mist,21);
          action(g,canPlay ? 'OK   Plant   +'+claim.reduce((s,i)=>s+value(i),0) : 'Needs a ring   •   Move '+direction(),canPlay ? color : gold);
        }
        meter(g,726,'P1   CORAL',scores[0],coral);
        meter(g,909,'P2   BLOOM',scores[1],blue);
      }
    };
  });
})();
