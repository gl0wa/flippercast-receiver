'use strict';
// A package selects one built-in view. No package code, paths or URLs run here.
function openView({manifest,main}, ui) {
  const {view,box,title,label,el,row,button,text,focusOn,notice,back,request,preview,gameMode} = ui;
  const stage = box('stage');
  view.append(box('spread',title(manifest.name),label(preview ? 'Private preview' : manifest.author)),stage);
  const exit = () => button('exit','Back',back);
  const noop = () => {};
  const viewApi = {receive:noop,input:noop,close:noop};
  const random = n => Math.floor(Math.random()*n);
  const valid = (value,min,max) => Number.isFinite(value) && value >= min && value <= max;

  function action() {
    const {count,sides} = main.action;
    const history = [];
    const result = box('result','–');
    const recent = text(count + ' dice · ' + sides + ' sides');
    const roll = () => {
      const dice = Array.from({length:count}, () => random(sides)+1);
      const total = dice.reduce((a,b) => a+b);
      result.textContent = total;
      history.unshift(total);
      history.length = Math.min(history.length,8);
      recent.textContent = dice.join(' + ') + '    /    Recent rolls   ' + history.join(' · ');
    };
    stage.append(box('center',label(count + 'D' + sides),result,recent,row(button('roll',main.label,roll),exit())));
    focusOn('roll');
  }
  function signal() {
    const samples = {wifi:[],subghz:[]};
    let band = main.bands[0];
    const current = box('good');
    const chart = box('chart');
    const trend = box('trend');
    const recent = text('');
    const caption = label('');
    const controls = row(...main.bands.map(b => button(b,b === 'wifi' ? '2.4 GHz Wi-Fi' : 'Sub-GHz',() => {
      band = b; render();
    })),button('scan','Sample', () => {
      request('scan',{band}); notice('Requested a passive sample from the device.');
    }),exit());
    stage.append(box('panel signal',box('spread',caption,current),chart,trend,recent,controls));
    function status() {
      const list = samples[band];
      const last = list[list.length-1];
      const age = last && Math.floor((Date.now() - last.time)/1000);
      current.textContent = !last ? 'Waiting for device' : (age >= 15 ? 'Stale · ' : '') +
        (last.peak === null ? 'No observations' : last.peak + ' dBm') + ' · ' + age + 's ago';
      current.className = age >= 15 ? 'warning' : 'good';
    }
    function bar(value,max,cls) {
      const b = box(cls);
      b.style.height = Math.max(1, value*100/max) + '%';
      return b;
    }
    function render() {
      const list = samples[band];
      const last = list[list.length-1];
      status();
      chart.replaceChildren();
      trend.replaceChildren();
      caption.textContent = band === 'wifi' ? 'Wi-Fi · AP count by channel' : 'Receive only · RSSI history';
      if (band === 'subghz' && last?.frequency) caption.textContent = 'Receive only · ' + (last.frequency / 1e6).toFixed(3) + ' MHz';
      if (band === 'wifi') {
        const channels = last?.channels || [];
        const max = Math.max(1,...channels.map(c => c[1]));
        for (let ch = 1; ch <= 14; ch++) {
          const count = channels.find(c => c[0] === ch)?.[1] || 0;
          chart.append(box('column',box('meter',bar(count,max,'level')),box('tick',String(ch)),box('count',count || '')));
        }
      }
      const target = band === 'wifi' ? trend : chart;
      for (const sample of list) target.append(bar((sample.peak ?? -140)+140,140,'strength'));
      recent.textContent = list.length ? 'Recent peaks   ' + list.slice(-4).map(s =>
        new Date(s.time).toLocaleTimeString() + '  ' + (s.peak === null ? '–' : s.peak + ' dBm')).join('   /   ') :
        'No readings yet. Connect a compatible host and select Sample.';
    }
    viewApi.receive = data => {
      if (data.type !== 'signal' || !main.bands.includes(data.band)) return;
      const wifi = data.band === 'wifi';
      const channels = wifi ? data.channels || [[data.channel,data.count ?? 1,data.rssi]] : [[1,1,data.rssi]];
      if (!Array.isArray(channels) || channels.length > 14 || !channels.every(a =>
        Array.isArray(a) && a.length === 3 && a.every(Number.isInteger) &&
        valid(a[0],1,14) && valid(a[1],0,65535) && valid(a[2],-140,0))) return;
      const readings = channels.filter(c => c[1]).map(c => [c[0],c[1],c[2]]);
      const list = samples[data.band];
      const frequency = !wifi && valid(data.frequency,1,999999999) ? data.frequency : null;
      list.push({time:Date.now(),channels:readings,frequency,peak:readings.length ? Math.max(...readings.map(c => c[2])) : null});
      if (list.length > 60) list.shift();
      if (data.band === band) render();
    };
    const timer = setInterval(status,1000);
    viewApi.close = () => clearInterval(timer);
    stage.append(text('Sampled activity only. Signal bars show recent peak RSSI. History clears when you leave.'));
    render();
    focusOn('scan');
  }

  // Read only simple ID3v2.3/4 frames in a bounded prefix. Unsupported tags
  // fall back to the local file name and the built-in player illustration.
  async function tags(file) {
    const data = new Uint8Array(await file.slice(0,512 * 1024).arrayBuffer());
    const ascii = array => new TextDecoder('latin1').decode(array);
    if (ascii(data.slice(0,3)) !== 'ID3' || ![3,4].includes(data[3]) || (data[5] & 0xc0)) return {};
    const number = (i,base) => data.slice(i,i+4).reduce((n,b) => n*base+b,0);
    const end = Math.min(data.length,10+number(6,128));
    const result = {};
    let offset = 10;
    for (let n = 0; n < 128 && offset + 10 <= end; n++) {
      const key = ascii(data.slice(offset,offset+4));
      const size = number(offset+4,data[3] === 4 ? 128 : 256);
      const flags = data[offset+9];
      offset += 10;
      if (!size || offset+size > end) break;
      const frame = data.subarray(offset,offset+size);
      offset += size;
      if (flags || frame[0] > 3) continue;
      if (key === 'TIT2' || key === 'TPE1') {
        const decoder = new TextDecoder(['latin1','utf-16','utf-16be','utf-8'][frame[0]]);
        const value = decoder.decode(frame.slice(1,513)).split('\0')[0].trim().slice(0,160);
        if (value) result[key === 'TIT2' ? 'title' : 'artist'] = value;
      } else if (key === 'APIC' && (frame[0] === 0 || frame[0] === 3)) {
        const mimeEnd = frame.indexOf(0,1);
        const descriptionEnd = frame.indexOf(0,mimeEnd+2);
        if (mimeEnd < 2 || descriptionEnd < 0) continue;
        const type = ascii(frame.slice(1,mimeEnd));
        const image = frame.subarray(descriptionEnd+1);
        if ((type === 'image/png' && image[0] === 137 && ascii(image.slice(1,4)) === 'PNG') ||
            (type === 'image/jpeg' && image[0] === 255 && image[1] === 216)) {
          result.image = new Blob([image],{type});
        }
      }
    }
    return result;
  }

  function player() {
    const audio = new Audio();
    const files = document.getElementById('tracks');
    let tracks = [], index = 0, url, playing = false, position = 0, duration = 0;
    const track = () => tracks[index];
    const queue = box('queue');
    const now = box('name');
    const meta = text('');
    const progress = el('progress','progress');
    const time = label('');
    const toggle = button('play','Play', () => control(playing ? 'pause' : 'play'));
    const controls = row(button('prev','Previous',() => change(-1)),button('less','−10 s',() => seek(-10)),
      toggle,button('more','+10 s',() => seek(10)),button('next','Next',() => change(1)));
    const cover = illustration(main,manifest);
    const original = cover.firstChild;
    let artUrl;
    function clearArt() {
      if (artUrl) URL.revokeObjectURL(artUrl);
      artUrl = null;
      cover.replaceChildren(original);
    }
    stage.append(box('player',cover,box('copy',now,meta,progress,time,controls)),
      row(button('sd','Browse SD', () => {request('player',{command:'list'}); notice('Requested the SD queue from the host.');}),
        button('files','Open local MP3s', () => files.click()),exit()),queue);
    const clock = n => Math.floor(n/60) + ':' + String(Math.floor(n%60)).padStart(2,'0');
    function update() {
      const t = track();
      now.textContent = t?.title || 'No tracks queued';
      meta.textContent = t ? (t.file ? 'Local file' : 'SD') + ' · ' + (index+1) + ' / ' + tracks.length + '   ' + (t.artist || '') : 'Connect an SD host or choose local files.';
      progress.max = duration || 1;
      progress.value = position;
      time.textContent = clock(position) + '  /  ' + clock(duration);
      toggle.textContent = playing ? 'Pause' : 'Play';
    }
    function stop() {
      clearArt();
      if (url) {
        audio.pause(); audio.removeAttribute('src'); audio.load();
        URL.revokeObjectURL(url); url = null;
      } else if (track() && !track().file) request('player',{command:'stop',id:track().id});
      position = duration = 0; playing = false;
    }
    function choose(i, play, initial = false) {
      if (!initial) stop();
      index = i;
      const t = track();
      if (t?.file) {
        url = URL.createObjectURL(t.file);
        audio.src = url;
        const selected = url;
        tags(t.file).then(({title,artist,image}) => {
          if (selected !== url) return;
          if (title) t.title = title;
          if (artist) t.artist = artist;
          if (image) {
            const img = el('img','cover');
            img.alt = '';
            img.onerror = () => { if (selected === url) clearArt(); };
            img.src = artUrl = URL.createObjectURL(image);
            cover.replaceChildren(img);
          }
          update();
        }).catch(noop);
      }
      duration = t?.duration || 0;
      update();
      if (play) control('play');
    }
    function change(delta) {
      if (tracks.length) choose((index + delta + tracks.length) % tracks.length,true);
    }
    function control(command,at) {
      const t = track();
      if (!t) return notice('Select an audio source first.');
      if (!t.file) return request('player',{command,id:t.id,position:at ?? position});
      if (command === 'play') audio.play().catch(() => notice('Playback failed. Check this MP3 or select another file.'));
      else if (command === 'pause') audio.pause();
      else audio.currentTime = at;
    }
    const seek = amount => control('seek',Math.max(0,Math.min(duration,position + amount)));
    function load(list) {
      if (url) stop();
      playing = false; position = 0;
      tracks = list;
      queue.replaceChildren(...tracks.map((t,i) => button('track' + i, (i+1) + '   ' + t.title, () => choose(i,true),'track')));
      index = 0;
      choose(0,false,true);
      focusOn('play');
    }
    files.onchange = () => {
      const list = Array.from(files.files).filter(f => /\.mp3$/i.test(f.name)).slice(0,128);
      files.value = '';
      if (list.length) load(list.map(file => ({file,title:file.name.slice(0,160)})));
    };
    for (const event of ['timeupdate','durationchange','play','pause']) audio.addEventListener(event,() => {
      if (!url) return;
      position = audio.currentTime;
      duration = Number.isFinite(audio.duration) ? audio.duration : 0;
      playing = !audio.paused;
      update();
    });
    audio.onended = () => change(1);
    audio.onerror = () => { if (url) notice('Cannot read this MP3. Choose another track.'); };
    viewApi.close = () => { files.onchange = null; stop(); };
    viewApi.receive = data => {
      if (data.type === 'tracks' && Array.isArray(data.tracks) && data.tracks.length <= 128) {
        const list = data.tracks.filter(t => t && typeof t.id === 'string' && t.id.length <= 64 &&
          typeof t.title === 'string' && t.title.length <= 160).map(t => ({
          id:t.id,title:t.title,artist:typeof t.artist === 'string' ? t.artist.slice(0,100) : '',
          duration:valid(t.duration,0,86400) ? t.duration : 0
        }));
        load(list);
        if (!list.length) notice('No SD tracks available. Check the card and retry.');
      } else if (data.type === 'player' && track() && !url && data.id === track().id) {
        if (data.error) { playing = false; notice('SD playback interrupted. Check the connection and retry.'); }
        else if (data.ended) return change(1);
        else {
          playing = data.playing === true;
          if (valid(data.position,0,86400)) position = data.position;
          if (valid(data.duration,0,86400)) duration = data.duration;
        }
        update();
      }
    };
    viewApi.input = key => {
      if (key === 'playpause') toggle.click();
      else if (key === 'play' || key === 'pause') control(key);
      else if (key === 'next' || key === 'previous') change(key === 'next' ? 1 : -1);
      else return false;
      return true;
    };
    update(); focusOn('sd');
    request('player',{command:'list'});
  }
  function controller() {
    const slots = Array.from({length:main.players}, (_,i) => ({
      name:'P' + (i+1),path:'',last:0,dir:null,axes:[0,0,0,0],buttons:0,
      status:box('good'),panel:box('slot'),lights:box('lights'),dots:[box('dot'),box('dot')]
    }));
    const slotsBox = box('slots');
    let game, deadline = 0, pending, ble = '', lastResponse = '';
    const status = text('');
    const actions = row();
    function drawSlot(slot) {
      slot.status.textContent = slot.path || (slot.last ? 'Disconnected' : 'Waiting for input');
      slot.dots.forEach((dot,i) => {
        dot.style.transform = 'translate(' + slot.axes[2*i]*.16 + '%, ' + slot.axes[2*i+1]*.16 + '%)';
      });
      [...slot.lights.children].forEach((lamp,i) => lamp.classList.toggle('on',!!(slot.buttons & (1 << i))));
    }
    for (const slot of slots) {
      slot.lights.append(...['A','B','L','R','X','Y'].map(name => box('lamp',name)));
      slot.panel.append(box('spread',label(slot.name),slot.status),box('sticks',...slot.dots.map(d => box('stick',d))),slot.lights);
      slotsBox.append(slot.panel);
      drawSlot(slot);
    }
    function cancel() {
      if (deadline) request('cancel',{player:2});
      deadline = 0; pending = null;
    }
    function hub() {
      if (game) gameMode(false);
      game = null;
      stage.replaceChildren(slotsBox,actions,status,text('TV remote stays separate. Pair Bluetooth pads in TV settings or use a compatible ESP bridge.'));
      actions.replaceChildren();
      if (pending) {
        actions.append(button('cancel','Cancel',() => {cancel();hub();}),button('approve','Confirm ' + pending,() => {
          const action = pending;
          pending = null;
          if (action === 'pair') deadline = Date.now()+30000;
          request(action,{player:2});
          lastResponse = 'Requested ' + action + ' on host';
          hub();
        }));
      } else if (deadline) actions.append(button('cancel','Cancel pairing',() => {cancel();hub();}));
      else {
        if (slots.length >= 2) {
          actions.append(button('game','Play Star Chase',start),
            button('pair','Pair P2',() => {pending='pair';hub();}),
            button('forget','Forget P2',() => {pending='forget';hub();}));
        }
        actions.append(exit());
      }
      showStatus(); focusOn(actions.firstChild.id.slice(2));
    }
    function showStatus() {
      status.textContent = pending ? (pending === 'pair' ? 'Open the host pairing window for 30 seconds?' : 'Remove the saved controller on the host?') :
        deadline ? 'Looking for P2 · ' + Math.ceil((deadline-Date.now())/1000) + ' s' :
        lastResponse || (ble ? 'Host · ' + ble : 'Move a stick or press a button to test an input.');
    }
    function start() {
      const field = box('field');
      const scores = box('spread');
      game = {positions:[18,26],points:[0,0],star:22,field,scores};
      for (let n = 0; n < 45; n++) field.append(box('cell'));
      stage.replaceChildren(scores,field,text('P1 arrows   /   P2 WASD or pad     •     Collect five stars     •     Back exits'));
      drawGame(); gameMode(true);
    }
    function drawGame() {
      const {positions,points,field,scores,star} = game;
      scores.replaceChildren(label('P1   ' + points[0]),box('name',points.includes(5) ? 'P' + (points.indexOf(5)+1) + ' wins · OK to replay' : 'Star Chase'),label('P2   ' + points[1]));
      [...field.children].forEach((cell,n) => {
        const p = positions.indexOf(n);
        cell.className = 'cell ' + (p >= 0 ? 'p' + p : '');
        cell.textContent = p >= 0 ? p+1 : n === star ? '★' : '';
      });
    }
    function step(i,dir) {
      if (i > 1 || game.points.includes(5)) return;
      const pos = game.positions[i];
      const next = pos + ({left:-1,right:1,up:-9,down:9}[dir] || 0);
      if (next < 0 || next >= 45 || game.positions.includes(next) ||
        (dir === 'left' && pos%9 === 0) || (dir === 'right' && pos%9 === 8)) return;
      game.positions[i] = next;
      if (next === game.star) {
        game.points[i]++;
        do { game.star = random(45); } while (game.positions.includes(game.star));
      }
      drawGame();
    }
    function sample(index,path,axes,buttons) {
      const s = slots[index];
      if (!s) return;
      s.last = Date.now(); s.path = path; s.axes = axes; s.buttons = buttons;
      if (deadline && index === 1 && path && path !== 'TV gamepad') {
        deadline = 0; lastResponse = 'P2 connected'; hub();
      }
      const [x,y] = axes;
      const dir = Math.abs(x) > 550 ? (x > 0 ? 'right':'left') : Math.abs(y) > 550 ? (y > 0 ? 'down':'up') : null;
      if (game && dir && (s.dir !== dir || s.last - s.moved > 180)) {
        step(index,dir); s.moved = s.last;
      }
      s.dir = dir;
      if (!game) drawSlot(s);
    }
    viewApi.receive = data => {
      if (data.type === 'status' && typeof data.ble === 'string') {
        ble = data.ble.slice(0,40); lastResponse = '';
        if (deadline && ['failed','unavailable','connected'].includes(ble)) {
          deadline = 0; hub();
        }
        showStatus();
      } else if (data.type === 'pad' && Number.isInteger(data.player) && slots[data.player-1]) {
        if (data.connected === false) sample(data.player-1,'',[0,0,0,0],0);
        else if (data.connected === true && Array.isArray(data.axes) && data.axes.length === 4 &&
          data.axes.every(n => valid(n,-1000,1000)) && Number.isInteger(data.buttons) && valid(data.buttons,0,255)) {
          sample(data.player-1,window.LocalTV ? 'Android input' : 'Bridge',data.axes,data.buttons);
        }
      }
    };
    viewApi.input = (key,player) => {
      if (key === 'back' && (game || pending || deadline)) { cancel();hub();return true; }
      if (!game) return false;
      if (game.points.includes(5) && key === 'ok') start();
      else if (player === 1 || player === 2) step(player-1,key);
      return true;
    };
    const timer = setInterval(() => {
      if (deadline && Date.now() >= deadline) {
        cancel(); lastResponse = 'Pairing timed out. Check host support and retry.'; hub();
      }
      if (deadline) showStatus();
      let pads = [];
      try { pads = Array.from(navigator.getGamepads?.() || []).filter(p => p?.connected && p.mapping === 'standard'); } catch {}
      slots.forEach((s,i) => {
        const pad = window.LocalTV ? null : pads[i];
        if (pad) {
          const axes = [0,1,2,3].map(n => Math.round((pad.axes[n] || 0)*1000));
          const held = n => !!pad.buttons[n]?.pressed;
          if (held(12) || held(13)) axes[1] = held(12) ? -1000 : 1000;
          if (held(14) || held(15)) axes[0] = held(14) ? -1000 : 1000;
          sample(i,'TV gamepad',axes,(held(0)||held(10)) | ((held(1)||held(11))<<1) | (held(4)<<2) | (held(5)<<3));
        } else if (s.path && (s.path === 'TV gamepad' || Date.now() - s.last > 3000)) sample(i,'',[0,0,0,0],0);
      });
    },50);
    viewApi.close = () => {clearInterval(timer);cancel();};
    hub();
  }
  ({action,signal,player,controller})[main.type]();
  return viewApi;
}
