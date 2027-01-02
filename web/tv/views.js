'use strict';
// A package selects one built-in view. No package code, paths or URLs run here.
function openView({manifest,main}, ui) {
  const {view,box,title,label,el,row,button,text,focusOn,notice,back,request,preview,gameMode} = ui;
  const stage = box('stage');
  // The offline playground embeds the TV in a srcdoc frame with simulated inputs.
  const demo = location.href === 'about:srcdoc';
  const desktop = !ui.hybrid;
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
    const description = count === 1 ? 'One ' + sides + '-sided die' : count + ' dice · ' + sides + ' sides each';
    const recent = text(description);
    const key = desktop ? 'Enter' : 'OK';
    const prompt = text('Press ' + key + ' to roll.');
    const summary = label('Ready');
    result.setAttribute('role','status');
    let rolls = 0;
    const clear = button('clear','Clear history',() => {
      history.length = 0;
      rolls = 0;
      result.textContent = '–';
      summary.textContent = 'Cleared';
      recent.textContent = description;
      prompt.textContent = 'Press ' + key + ' to roll.';
      clear.remove();
      focusOn('roll');
    });
    const roll = () => {
      const dice = Array.from({length:count}, () => random(sides)+1);
      const total = dice.reduce((a,b) => a+b);
      result.textContent = total;
      history.unshift(total);
      history.length = Math.min(history.length,8);
      summary.textContent = 'Roll ' + (++rolls) + (count > 1 ? ' · ' + dice.join(' + ') : '');
      recent.textContent = 'Recent rolls · newest first    ' + history.join(' · ');
      prompt.textContent = 'Press ' + key + ' to roll again.';
      if (!clear.isConnected) backButton.before(clear);
    };
    const backButton = exit();
    stage.append(box('center',label(count + 'D' + sides),result,summary,recent,
      row(button('roll',main.label,roll),backButton),prompt));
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
    const deadlines = {};
    const guide = box('');
    guide.setAttribute('role','status');
    const bands = main.bands.length > 1 ? main.bands.map(b => button(b,b === 'wifi' ? '2.4 GHz Wi-Fi' : 'Sub-GHz',() => {
      band = b; render(); focusOn('scan');
    })) : [];
    const scan = button('scan','Sample', () => {
      if (deadlines[band] > Date.now()) return;
      deadlines[band] = Date.now() + 15000;
      status();
      request('scan',{band});
    });
    const controls = row(...bands,scan,exit());
    stage.append(box('panel signal',box('spread',caption,current),chart,trend,recent,controls),guide);
    function status() {
      const list = samples[band];
      const last = list[list.length-1];
      const age = last && Math.floor((Date.now() - last.time)/1000);
      const remaining = deadlines[band] === undefined ? 0 : Math.ceil((deadlines[band] - Date.now())/1000);
      const waiting = remaining > 0;
      const expired = deadlines[band] !== undefined && !waiting;
      // Keep focus while waiting so OK works immediately after a reply or timeout.
      scan.setAttribute('aria-disabled',String(waiting));
      scan.textContent = waiting ? 'Waiting · ' + remaining + ' s' : expired ? 'Retry' : last ? 'Sample again' : 'Sample';
      const idle = demo || ui.hybrid ? 'Ready to sample' : 'Waiting for simulator';
      current.textContent = !last ? (expired ? 'No reply' : waiting ? 'Sample requested' : idle) : (age >= 15 ? 'Stale · ' : '') +
        (last.peak === null ? 'No networks found' : last.peak + ' dBm') + ' · ' + age + 's ago';
      current.className = age >= 15 || expired ? 'warning' : last ? 'good' : '';
      const hint = demo ? 'Simulated readings · Choose Sample to add a reading. Back clears the chart.' :
        desktop && (expired || waiting || !last) ? 'Sample requests a reading from a simulator. This browser cannot scan nearby signals.' :
        expired ? 'No reply. Check the TV connection on your Flipper, then select Retry.' :
        waiting ? (band === 'wifi' ? 'Sample requested. Waiting for the Wi-Fi board.' :
          'On your Flipper, hold OK in TV remote. Then confirm Sample for one reading.') :
        !last ? (band === 'wifi' ? 'Press OK on Sample to scan nearby Wi-Fi channels with your board.' :
          'Press OK on Sample. Your Flipper will ask before taking a reading.') :
        age >= 15 ? 'This reading is at least 15 seconds old. Select Sample again to refresh it.' :
        last.peak === null ? 'No access points on channels 1–14. Move closer to a router and sample again.' :
        'Taller orange bars mean a stronger signal. Newest on the right. Back clears the chart.';
      if (guide.textContent !== hint) guide.textContent = hint;
      guide.className = expired ? 'warning' : '';
    }
    function bar(value,max,cls) {
      const b = box(cls);
      b.style.height = Math.max(0, value*100/max) + '%';
      return b;
    }
    function render() {
      const list = samples[band];
      const last = list[list.length-1];
      status();
      chart.replaceChildren();
      trend.replaceChildren();
      bands.forEach(b => {
        const active = b.id === 'b-' + band;
        b.classList.toggle('active',active);
        b.setAttribute('aria-pressed',String(active));
      });
      caption.textContent = band === 'wifi' ? '2.4 GHz Wi-Fi · Access points per channel' : 'Sub-GHz · Receive only';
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
      for (const sample of list) target.append(bar(sample.peak === null ? 0 : Math.max(1,sample.peak+140),140,'strength'));
      const total = last?.channels.reduce((sum,c) => sum+c[1],0);
      const count = band === 'wifi' && total ? total + (total === 1 ? ' access point · ' : ' access points · ') : '';
      recent.textContent = list.length ? count + 'Recent peaks · ' + list.slice(-4).map(s =>
        s.peak === null ? 'None' : s.peak + ' dBm').join('   /   ') :
        'No readings yet. The newest reading appears on the right.';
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
      delete deadlines[data.band];
      list.push({time:Date.now(),channels:readings,frequency,peak:readings.length ? Math.max(...readings.map(c => c[2])) : null});
      if (list.length > 60) list.shift();
      if (data.band === band) render();
    };
    const timer = setInterval(status,1000);
    viewApi.close = () => clearInterval(timer);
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
    const clock = n => Math.floor(n/60) + ':' + String(Math.floor(n%60)).padStart(2,'0');
    if (ui.hybrid) return music();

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
    const source = button('sd','Request test tracks',() => {
      notice('Request sent to the simulator. You can also open local MP3s.');
      request('player',{command:'list'});
    });
    const filesButton = button('files','Open local MP3s', () => files.click());
    const playback = box('');
    progress.setAttribute('aria-label','Track position');
    stage.append(box('player',cover,box('copy',now,meta,playback)),
      row(filesButton,...(demo ? [] : [source]),exit()),queue);
    const empty = 'Select Open local MP3s to play files from this computer. Use Google Cast to browse your Flipper’s microSD card.';
    let message = '';
    function update() {
      const t = track();
      now.textContent = t?.title || (t ? 'Untitled track' : 'Choose an MP3');
      meta.textContent = message || (t ? [t.file ? 'Local file' : 'Simulator', (index+1) + ' of ' + tracks.length,
        t.artist].filter(Boolean).join(' · ') : empty);
      progress.max = duration || 1;
      progress.value = position;
      time.textContent = clock(position) + '  /  ' + (duration ? clock(duration) : '–:––');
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
      message = '';
      index = i;
      for (const [n,b] of Array.from(queue.children).entries()) {
        b.setAttribute('aria-current',String(n === index));
        b.textContent = (n === index ? '●  ' : '') + (n+1) + '   ' + (tracks[n].title || 'Untitled track');
      }
      const t = track();
      if (t?.file) {
        url = URL.createObjectURL(t.file);
        audio.src = url;
        const selected = url;
        tags(t.file).then(({title,artist,image}) => {
          if (selected !== url) return;
          if (title) {
            t.title = title;
            queue.children[index].textContent = '●  ' + (index+1) + '   ' + title;
          }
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
      if (!t) return notice('Open a local MP3 or load test tracks first.');
      if (command === 'seek' && !duration) return notice('Wait for the track length before skipping.');
      message = '';
      if (!t.file) return request('player',{command,id:t.id,position:at ?? position});
      if (command === 'play') audio.play().catch(err => {
        if (t === track() && url && err.name !== 'AbortError') notice('Playback failed. Check this MP3 or select another file.');
      });
      else if (command === 'pause') audio.pause();
      else audio.currentTime = at;
    }
    const seek = amount => control('seek',Math.max(0,Math.min(duration,position + amount)));
    function load(list) {
      if (url || list[0]?.file) stop();
      playing = false; position = 0;
      tracks = list;
      playback.replaceChildren(...(tracks.length ? [progress,time,controls] : []));
      queue.replaceChildren(...tracks.map((_,i) => button('track' + i,'',() => choose(i,true),'track')));
      index = 0;
      choose(0,false,true);
      focusOn(tracks.length ? 'play' : 'files');
    }
    files.onchange = () => {
      const list = Array.from(files.files).filter(f => /\.mp3$/i.test(f.name));
      if (list.length > 128) notice('Only the first 128 MP3s were added.');
      else if (files.files.length && !list.length) notice('Choose a file ending in .mp3.');
      list.length = Math.min(list.length,128);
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
        if (!list.length && url) return notice('No test tracks received. Your local queue is still open.');
        load(list);
        if (!list.length) {
          message = 'No test tracks received. Open a local MP3 to try the player.';
          update();
        }
      } else if (data.type === 'player' && track() && !url && data.id === track().id) {
        if (data.error) { playing = false; message = 'Stream stopped. Retry playback or open a local MP3.'; }
        else if (data.ended) return change(1);
        else {
          message = '';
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
    update(); focusOn('files');

    // Cast owns the media URL. The renderer only handles titles and opaque IDs.
    function music() {
      view.classList.add('music');
      const cover = illustration(main,manifest);
      const source = button('sd','Browse SD',browse);
      const intro = text('Browse MP3s on your Flipper’s microSD card. Hold OK on your Flipper when asked to share.');
      intro.setAttribute('role','status');
      const manual = button('manual','Choose on Flipper',() => {
        if (pending) return;
        error = '';
        prompt = 'Select an MP3 on your Flipper, then press Play here.';
        if (welcome.isConnected) intro.textContent = prompt;
        else update();
        request('player',{command:'list'});
      });
      const actions = row(source,exit());
      const welcome = box('music-welcome',cover,box('copy',label('Flipper  /  microSD'),
        box('name','Your music on TV'),intro,actions));
      stage.append(welcome);
      focusOn('sd');

      const library = [], queue = [], known = new Set();
      const utf8 = new TextEncoder();
      let seq = random(65535), expected, pending, timer;
      let page = 0, more = true, offset = 0, visible = [];
      let tracksOffset = 0, searchKey = 'key-A', pageTarget;
      let remoteTarget, remoteTimer;
      let prompt = '', feedback = '', feedbackTimer;
      let filter = '', queued = false, listError = '', nextAfterPage = false;
      let current, ready = false, playing = false, position = 0, duration = 0, error = '';
      const now = box('name');
      const state = box('good');
      const progress = el('progress','progress');
      progress.setAttribute('aria-label','Track position');
      const time = box('music-time');
      const toggle = button('play','Play',() => control(playing ? 'pause' : 'play'));
      const prevTrack = button('prev','Previous',() => change(-1));
      const nextTrack = button('next','Next',() => change(1));
      const rewind = button('less','−10 s',() => seek(-10));
      const forward = button('more','+10 s',() => seek(10));
      const halt = button('stop','Stop',stop);
      const controls = row(prevTrack,rewind,toggle,forward,nextTrack,halt);
      const bar = box('music-bar',box('copy',box('spread',state,time),now,progress),controls);
      const keys = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      const query = button('search','Search by title',() => focusOn(searchKey),'music-query');
      const keypad = box('music-keys',...Array.from(keys,k => button('key-'+k,k,() => search(filter+k))),
        button('delete','Delete',() => search(filter.slice(0,-1))),button('clear','Clear',() => search('')));
      const results = box('music-results');
      const retry = button('retry','Retry',() => { fetchPage(); render(); });
      const all = button('all','Tracks',() => show(false));
      const playlist = button('queue','Queue',() => show(true));
      const previous = button('earlier','‹',() => turn(-4));
      const following = button('later','›',() => turn(4));
      previous.setAttribute('aria-label','Previous page');
      following.setAttribute('aria-label','Next page');
      const counter = box('music-count');
      const tabs = box('music-tabs',all,playlist,previous,counter,following);
      const status = box('music-status');
      status.setAttribute('role','status');
      const browser = box('music-browser',box('music-search',query,keypad),box('music-list',tabs,results));
      const fold = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]/g,'');
      const matches = () => queued ? queue : filter ? library.filter(t => t.key.includes(filter)) : library;
      const hasMore = () => !queued && more;

      function send(command,fields = {}) {
        seq = seq % 65535 + 1;
        // Closing a transfer must not invalidate an outstanding search page.
        if (command !== 'close') expected = seq;
        request('music',{command,seq,...fields});
      }
      function cancel() {
        clearTimeout(timer);
        pending = null;
        prompt = '';
      }
      function timeout(ms) {
        clearTimeout(timer);
        timer = setTimeout(() => fail('timeout'),ms);
      }
      function fetchPage() {
        if (pending || !more) return;
        listError = '';
        pending = 'list';
        timeout(20000);
        send('list',{page});
      }
      function browse() {
        if (pending) return;
        manual.remove();
        prompt = '';
        intro.textContent = 'Checking your SD card… Approve sharing on your Flipper if prompted.';
        fetchPage();
      }
      function fail(reason) {
        const message = ({
          denied:'Sharing declined. Reconnect to ask again.',busy:'Flipper is busy. Try again.',
          unsupported:'SD browsing is unavailable. You can choose a track on your Flipper.',
          missing:'Track or SD card unavailable. Check your Flipper.',
          timeout:'No reply. Check your Flipper connection and try again.'
        })[reason] || 'Unable to read the SD card. Check your Flipper and try again.';
        if (pending === 'play') {
          if (reason === 'timeout') send('close');
          error = message;
        } else listError = message;
        cancel();
        nextAfterPage = false;
        if (welcome.isConnected) {
          intro.textContent = message;
          if (reason === 'unsupported' || reason === 'timeout') actions.insertBefore(manual,actions.lastChild);
        } else render();
      }
      function receivePage(data) {
        if (pending !== 'list' || data.page !== page || typeof data.more !== 'boolean' ||
            !Array.isArray(data.items) || data.items.length > 4 || (data.more && !data.items.length) ||
            !data.items.every(t => Number.isInteger(t?.id) && valid(t.id,1,65535) && !known.has(t.id) &&
              typeof t.title === 'string' && t.title.length && t.title.length <= 64 && utf8.encode(t.title).length <= 64) ||
            new Set(data.items.map(t => t.id)).size !== data.items.length) return;
        cancel();
        page++;
        more = data.more;
        for (const {id,title} of data.items) {
          known.add(id);
          library.push({id,title,key:fold(title)});
        }
        if (!library.length) {
          intro.textContent = 'No MP3s found. Add MP3 files to the microSD card and try again.';
          page = 0; more = true;
          return;
        }
        const first = welcome.isConnected;
        if (first) openBrowser();
        if (nextAfterPage) {
          nextAfterPage = false;
          if (!data.items.length) return stop();
          return change(1);
        }
        render();
        if (first) focusOn('song0');
      }
      function openBrowser() {
        bar.prepend(cover);
        stage.replaceChildren(bar,browser,status);
      }
      function show(queueOnly) {
        if (queued === queueOnly) return;
        if (queueOnly) tracksOffset = offset;
        queued = queueOnly;
        offset = queued ? 0 : tracksOffset;
        feedback = '';
        render();
      }
      function search(value) {
        if (keypad.contains(document.activeElement)) searchKey = document.activeElement.id.slice(2);
        filter = value.slice(0,32);
        queued = false;
        offset = 0;
        feedback = '';
        render();
      }
      function turn(step) {
        if (offset+step < 0 || (step > 0 && offset+step >= matches().length && !hasMore())) return;
        if (step > 0 && offset >= matches().length) return;
        offset += step;
        render();
      }
      function enqueue(t) {
        const i = queue.indexOf(t);
        if (i >= 0) queue.splice(i,1);
        else if (queue.length < 128) queue.push(t);
        else return notice('Queue full. Remove a track to add another.');
        feedback = (i >= 0 ? 'Removed from queue' : 'Added to queue')+' · '+t.title;
        clearTimeout(feedbackTimer);
        feedbackTimer = setTimeout(() => { feedback = ''; update(); },2200);
        render();
      }
      function render() {
        const list = matches();
        if (!hasMore() && offset >= list.length) offset = Math.max(0,Math.floor((list.length-1)/4)*4);
        if (!listError && hasMore() && (filter || list.length < offset+4)) fetchPage();
        const retrying = !!listError && !queued;
        if (retrying !== tabs.contains(retry)) {
          const focused = tabs.contains(document.activeElement);
          tabs.replaceChildren(all,playlist,...(retrying ? [retry] : [previous,counter,following]));
          if (focused) focusOn(retrying ? 'retry' : queued ? 'queue' : 'all');
        }
        const queryText = filter ? 'Search   /   '+filter : 'Search by title';
        if (query.textContent !== queryText) {
          query.textContent = queryText;
          query.classList.toggle('good',!!filter);
          query.scrollLeft = query.scrollWidth;
        }
        all.setAttribute('aria-pressed',String(!queued));
        playlist.setAttribute('aria-pressed',String(queued));
        playlist.textContent = 'Queue · '+queue.length;
        previous.setAttribute('aria-disabled',String(!offset));
        following.setAttribute('aria-disabled',String(offset >= list.length || (!hasMore() && offset+4 >= list.length)));
        counter.textContent = 'Page '+(offset/4+1)+(hasMore() ? '' : ' / '+Math.max(1,Math.ceil(list.length/4)));
        // Reuse focused rows while the rest of the library arrives.
        visible = list.slice(offset,offset+4);
        const focused = document.activeElement;
        const hadFocus = results.contains(focused);
        if (!visible.length) results.replaceChildren(text(queued ? 'Select + beside a track to build your queue.' :
          listError ? 'Choose Retry to continue browsing.' :
          hasMore() ? 'Searching your SD card…' : 'No matches. Delete a letter or clear your search.'));
        else {
          results.querySelector('p')?.remove();
          while (results.childElementCount > visible.length) results.lastChild.remove();
          for (const [i,t] of visible.entries()) {
            if (!results.children[i]) {
              const song = button('song'+i,box('name'),() => {
                if (ready && visible[i] === current) toggle.click();
                else play(visible[i]);
              },'music-song');
              song.prepend(box('music-number'));
              results.append(box('music-entry',song,button('add'+i,'',() => enqueue(visible[i]),'music-add')));
            }
            const [song,add] = results.children[i].children;
            song.firstChild.textContent = t === current ? '♪' : String(offset+i+1).padStart(2,'0');
            song.lastChild.textContent = t.title;
            song.setAttribute('aria-current',String(t === current));
            const added = queue.includes(t);
            add.textContent = added ? '−' : '+';
            add.setAttribute('aria-label',(added ? 'Remove from queue · ' : 'Add to queue · ')+t.title);
            add.setAttribute('aria-pressed',String(added));
          }
        }
        if (hadFocus && !results.contains(document.activeElement)) {
          const column = focused.matches('.music-add') ? 'add' : 'song';
          focusOn(visible.length ? column+(visible.length-1) : queued ? 'queue' : 'all');
        }
        // A slow SD read must not pull the user back from another control.
        if (pageTarget && (visible.length || document.activeElement !== following)) {
          if (document.activeElement === following) focusOn(pageTarget);
          pageTarget = null;
        }
        update();
      }
      function update() {
        now.textContent = current?.title || 'Choose a track';
        state.textContent = pending === 'play' ? 'Opening…' : playing ? 'Playing' : ready ? 'Paused' : 'Flipper SD';
        time.textContent = clock(position)+' / '+(duration ? clock(duration) : '–:––');
        progress.max = duration || 1;
        progress.value = position;
        toggle.textContent = playing ? 'Pause' : 'Play';
        for (const [i,t] of visible.entries()) {
          const song = results.children[i].firstChild;
          const action = ready && t === current ? (playing ? 'Pause' : 'Resume') : 'Play';
          song.setAttribute('aria-label',action+' '+t.title);
        }
        const hint = prompt || error || (!queued && listError) || (remoteTarget ?
          'TV remote   ← → Move   ·   OK  '+(remoteTarget.getAttribute('aria-label') || remoteTarget.textContent) :
          feedback) || (
          !library.length ? 'Select another MP3 on your Flipper to change tracks.' :
          nextAfterPage ? 'Loading the next track…' :
          pending === 'list' ? 'Reading SD · '+library.length+' tracks found' :
          ready ? 'Flipper ↑ ↓ Tracks   ·   TV remote ← → Browse   ·   OK Play selection or pause' :
          queued ? 'Back to tracks  ·  OK to play  ·  − to remove' :
          filter ? 'Back to clear search  ·  OK to play  ·  + to queue' :
          queue.length ? 'Next and Previous follow your queue. Use − to remove a track.' :
          'OK to play  ·  + to queue  ·  Use the letters to search');
        const back = queued ? 'Tracks' : filter ? 'Clear search' : '';
        if (status.dataset.back !== back) {
          status.dataset.back = back;
          ui.backHint(back);
        }
        if (hint !== status.textContent) status.textContent = hint;
        status.classList.toggle('choosing',!!remoteTarget);
        status.classList.toggle('warning',!!(error || (!queued && listError)));
      }
      // Some TV remotes only send seek steps and play/pause during playback.
      // Keep the letters in a separate loop so changing tracks takes one step.
      function clearRemote() {
        clearTimeout(remoteTimer);
        remoteTarget = null;
      }
      function cancelRemote() {
        if (!remoteTarget) return;
        clearRemote();
        update();
      }
      stage.addEventListener('click',cancelRemote,true);
      viewApi.mediaRemote = key => {
        if (!ready || !library.length) return false;
        if (key === 'hasQueue') return true;
        const focused = document.activeElement;
        if (key === 'select') {
          if (!remoteTarget || remoteTarget !== focused || !stage.contains(focused)) {
            cancelRemote();
            return false;
          }
          focused.click();
          if (focused === query) highlight(document.activeElement);
          return true;
        }
        if (key === 'highlight' && stage.contains(focused) && focused.matches('button')) {
          highlight(focused);
          return true;
        }
        if (key !== 'left' && key !== 'right') return false;
        const buttons = keypad.contains(focused)
          ? [query,...keypad.children]
          : [prevTrack,previous,...results.querySelectorAll('.music-song'),following,nextTrack,forward,toggle,rewind,halt,
              all,playlist,retry,...results.querySelectorAll('.music-add'),query];
        const order = buttons.filter(b => b.isConnected && b.getAttribute('aria-disabled') !== 'true');
        const index = order.indexOf(focused);
        const delta = key === 'right' ? 1 : -1;
        const target = order[index < 0 ? 0 : (index+delta+order.length)%order.length];
        target.focus({preventScroll:true});
        highlight(target);
        return true;
      };
      function highlight(target) {
        clearRemote();
        remoteTarget = target;
        remoteTimer = setTimeout(cancelRemote,8000);
        update();
      }
      function stop() {
        clearRemote();
        if (ready) request('player',{command:'stop',id:'sd'});
        if (ready || pending === 'play') send('close');
        if (pending === 'play') cancel();
        nextAfterPage = ready = playing = false;
        position = duration = 0;
        error = '';
        update();
      }
      function play(t) {
        if (pending === 'play') return;
        if (ready) request('player',{command:'stop',id:'sd'});
        cancel();
        clearRemote();
        feedback = '';
        current = t;
        ready = playing = nextAfterPage = false;
        position = duration = 0;
        error = '';
        pending = 'play';
        timeout(20000);
        send('play',{id:t.id});
        render();
      }
      function change(delta,auto = false) {
        if (pending === 'play') return;
        const order = queue.length ? queue : library;
        if (!order.length) return auto ? stop() : notice('Choose a track first.');
        const index = order.indexOf(current);
        if (!queue.length && more && index+delta === order.length) {
          nextAfterPage = true;
          fetchPage();
          return update();
        }
        if (auto && index+1 === order.length) return stop();
        const next = index < 0 ? (delta > 0 ? 0 : order.length-1) : (index+delta+order.length)%order.length;
        const follow = document.activeElement === results.querySelector('[aria-current=true]');
        play(order[next]);
        if (follow && visible.includes(current)) focusOn('song'+visible.indexOf(current));
      }
      function control(command,at) {
        if (pending === 'play') return;
        if (!ready) {
          if (command === 'play') {
            const t = current || queue[0] || matches()[offset];
            if (t?.id) play(t);
            else if (current) manual.click();
            else notice('Choose a track first.');
          }
          return;
        }
        request('player',{command,id:'sd',...(command === 'seek' ? {position:at} : {})});
      }
      function seek(amount) {
        if (!duration) return notice('Skipping is available once the track length is known.');
        control('seek',Math.max(0,Math.min(duration,position+amount)));
      }
      viewApi.receive = data => {
        if (data.type === 'music' && pending && data.seq === expected) {
          if (data.status === 'page') return receivePage(data);
          if (data.status === 'waiting') {
            prompt = 'Approve MP3 sharing on your Flipper. Hold OK to share or press Back to decline.';
            if (welcome.isConnected) intro.textContent = prompt;
            else update();
            timeout(60000);
          } else if (data.status === 'playing') {
            if (pending === 'play') {
              prompt = '';
              update();
              timeout(20000);
            }
          } else fail(data.status);
        } else if (data.type === 'tracks' && Array.isArray(data.tracks) && data.tracks[0]?.id === 'sd') {
          const autoplay = pending === 'play';
          if (!autoplay && (pending || library.length)) return;
          cancel();
          ready = true;
          if (autoplay) {
            request('player',{command:'play',id:'sd'});
            render();
          } else {
            current = {title:'Selected SD track'};
            playing = false; error = ''; position = duration = 0;
            bar.prepend(cover);
            stage.replaceChildren(bar,row(manual,exit()),status);
            update();
          }
          if (!autoplay) focusOn('play');
        } else if (data.type === 'player' && data.id === 'sd' && ready) {
          if (data.error) {
            stop();
            error = 'Stream stopped. Select Play to retry.';
          } else if (data.ended) return change(1,true);
          else {
            playing = data.playing === true;
            if (valid(data.position,0,86400)) position = data.position;
            if (valid(data.duration,0,86400)) duration = data.duration;
          }
          update();
        }
      };
      viewApi.input = (key,player) => {
        if (player === 2) return false;
        cancelRemote();
        if (key === 'back' && queued) { show(false); focusOn('all'); }
        else if (key === 'back' && filter) { search(''); focusOn('song0'); }
        else if (key === 'playpause') toggle.click();
        else if (key === 'play' || key === 'pause') control(key);
        else if (key === 'next' || key === 'previous') change(key === 'next' ? 1 : -1);
        else if ((key === 'up' || key === 'down') && controls.contains(document.activeElement) && library.length) {
          focusOn(visible.length ? 'song'+Math.max(0,visible.indexOf(current)) : queued ? 'queue' : 'all');
        } else if (key === 'up' && tabs.contains(document.activeElement)) focusOn('play');
        else if (key === 'up' && results.firstElementChild?.contains(document.activeElement)) {
          focusOn(queued ? 'queue' : 'all');
        } else if (key === 'down' && visible.length === 4 && results.lastChild.contains(document.activeElement) &&
                 following.getAttribute('aria-disabled') === 'false') {
          if (listError && !queued) focusOn('retry');
          else {
            pageTarget = document.activeElement.matches('.music-add') ? 'add0' : 'song0';
            focusOn('later');
            turn(4);
          }
        } else if (key === 'left' && document.activeElement.matches('.music-song,#b-all')) focusOn(searchKey);
        else if (key === 'left' && keypad.contains(document.activeElement) &&
                 document.activeElement.matches(':nth-child(6n+1)')) focusOn(visible.length ? 'song0' : 'all');
        else if (key === 'right' && keypad.contains(document.activeElement) &&
                 document.activeElement.matches(':nth-child(6n),#b-clear')) focusOn(visible.length ? 'song0' : 'all');
        else return false;
        return true;
      };
      viewApi.close = () => {
        clearTimeout(feedbackTimer);
        stop();
        cancel();
        view.classList.remove('music');
      };
    }
  }
  function controller() {
    const noBoardBLE = ui.hybrid && ui.board === 'esp32-s2';
    const slots = Array.from({length:main.players}, (_,i) => ({
      name:'P' + (i+1),path:'',last:0,dir:null,axes:[0,0,0,0],buttons:0,
      status:box('good'),panel:box('slot'),lights:box('lights'),dots:[box('dot'),box('dot')]
    }));
    const slotsBox = box('slots');
    let game, deadline = 0, pending, ble = '', lastResponse = '';
    const status = text('');
    const actions = row();
    function drawSlot(slot) {
      const idle = ui.hybrid && slot === slots[0] ? 'Flipper arrows' :
        noBoardBLE ? 'Board has no Bluetooth' : 'Move a stick to test';
      slot.status.textContent = slot.path || (slot.last ? 'No recent input' : idle);
      slot.status.className = slot.path ? 'good' : slot.last ? 'warning' : '';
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
      if (deadline) {
        request('cancel',{player:2});
        lastResponse = 'Cancel requested. Check TV remote on your Flipper for a confirmation prompt.';
      }
      deadline = 0; pending = null;
    }
    function dismiss() {
      const target = pending || (deadline ? 'pair' : 'game');
      cancel();
      hub(target);
    }
    function hub(target) {
      if (game) gameMode(false);
      game = null;
      slots.forEach(drawSlot);
      const help = noBoardBLE ? 'Use the Flipper arrows for P1. ESP32-S2 has no Bluetooth for P2.' :
        desktop ? 'P1 uses the arrow keys. P2 can join with WASD. The lights show gamepad input only.' :
        'Pair P2 and Forget P2 control a compatible Bluetooth board. Pair TV gamepads in TV settings.';
      stage.replaceChildren(slotsBox,actions,status,box('',help));
      actions.replaceChildren();
      ui.backHint(pending || deadline ? 'Cancel' : '');
      if (pending) {
        actions.append(button('cancel','Cancel',dismiss),button('approve',pending === 'pair' ? 'Confirm pairing' : 'Forget P2',() => {
          const action = pending;
          pending = null;
          if (action === 'pair') deadline = Date.now()+30000;
          lastResponse = 'On your Flipper, open TV remote and hold OK to review the request.';
          hub();
          request(action,{player:2});
        }));
      } else if (deadline) actions.append(button('cancel','Cancel pairing',dismiss));
      else {
        if (slots.length >= 2) {
          actions.append(button('game','Play Star Chase',start));
          if (ui.hybrid && !noBoardBLE) actions.append(button('pair','Pair P2',() => {pending='pair';hub();}),
            button('forget','Forget P2',() => {pending='forget';hub();}));
        }
        actions.append(exit());
      }
      showStatus(); focusOn(target || actions.firstChild.id.slice(2));
    }
    function showStatus() {
      const message = slots.length < 2 ? 'Move a stick or press a button to test your gamepad.' :
        pending ? (pending === 'pair' ? 'Ask your Flipper to pair a second controller?' : 'Ask your Flipper to forget the saved P2 controller?') :
        deadline ? 'Looking for P2 · ' + Math.ceil((deadline-Date.now())/1000) + ' s · Hold OK in TV remote on your Flipper to review.' :
        lastResponse || (ble ? 'Board Bluetooth · ' + ble : 'Collect 5 stars to win. Play solo or race a second player.');
      if (status.textContent !== message) status.textContent = message;
    }
    function start() {
      const field = box('field');
      const scores = box('spread');
      slots.forEach(slot => { slot.dir = null; });
      game = {positions:[18,slots[1].path ? 26 : -1],points:[0,0],star:22,field,scores};
      for (let n = 0; n < 45; n++) field.append(box('cell'));
      const help = desktop ? 'P1 · Arrow keys     P2 · WASD or gamepad     Collect 5 stars. Esc exits.' :
        noBoardBLE ? 'Use the Flipper arrows to collect 5 stars. Back returns to Controller Hub.' :
        'P1 · Flipper or TV arrows     P2 · Gamepad     Collect 5 stars. Back exits.';
      stage.replaceChildren(scores,field,text(help));
      drawGame(); gameMode(true);
    }
    function drawGame() {
      const {positions,points,field,scores,star} = game;
      const winner = points.indexOf(5);
      const solo = positions[1] < 0;
      const headline = winner < 0 ? (solo ? 'Star Chase · Solo' : 'Star Chase') :
        'P' + (winner+1) + ' wins · ' + (desktop ? 'Enter' : 'OK') + ' to replay';
      scores.replaceChildren(label('P1   ' + points[0] + ' / 5'),box('name',headline),
        label(solo ? (winner < 0 && !noBoardBLE ? 'P2 · Move to join' : '') : 'P2   ' + points[1] + ' / 5'));
      [...field.children].forEach((cell,n) => {
        const p = positions.indexOf(n);
        cell.className = 'cell ' + (p >= 0 ? 'p' + p : '');
        cell.textContent = p >= 0 ? p+1 : n === star && winner < 0 ? '★' : '';
      });
    }
    function step(i,dir) {
      if (i > 1 || game.points.includes(5)) return;
      const delta = {left:-1,right:1,up:-9,down:9}[dir];
      if (!delta) return;
      if (game.positions[i] < 0) {
        // A late join must leave the current player and star visible.
        game.positions[i] = [26,17,35].find(n => n !== game.star && n !== game.positions[0]);
        drawGame();
      }
      const pos = game.positions[i];
      const next = pos + delta;
      if (next < 0 || next >= 45 || game.positions.includes(next) ||
        (dir === 'left' && pos%9 === 0) || (dir === 'right' && pos%9 === 8)) return;
      game.positions[i] = next;
      if (next === game.star) {
        game.points[i]++;
        const free = Array.from({length:45},(_,n) => n).filter(n => !game.positions.includes(n));
        game.star = free[random(free.length)];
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
          deadline = 0;
          lastResponse = ble === 'connected' ? 'P2 connected. Select Play Star Chase to start.' :
            ble === 'failed' ? 'Pairing failed. Put the controller in pairing mode and select Pair P2 again.' :
            'Bluetooth unavailable. Check your board or play solo.';
          hub(ble === 'connected' ? 'game' : 'pair');
        }
        showStatus();
      } else if (data.type === 'pad' && Number.isInteger(data.player) && slots[data.player-1]) {
        if (data.connected === false) sample(data.player-1,'',[0,0,0,0],0);
        else if (data.connected === true && Array.isArray(data.axes) && data.axes.length === 4 &&
          data.axes.every(n => valid(n,-1000,1000)) && Number.isInteger(data.buttons) && valid(data.buttons,0,255)) {
          sample(data.player-1,desktop ? 'Simulator' : 'Bridge',data.axes,data.buttons);
        }
      }
    };
    viewApi.input = (key,player) => {
      if (key === 'back' && (game || pending || deadline)) { dismiss();return true; }
      if (!game) return false;
      if (game.points.includes(5) && key === 'ok') start();
      else if (player === 1 || player === 2) step(player-1,key);
      return true;
    };
    const timer = setInterval(() => {
      if (deadline && Date.now() >= deadline) {
        cancel(); lastResponse = 'No P2 input received. Check the controller and board, then try Pair P2 again.'; hub('pair');
      }
      if (deadline) showStatus();
      let pads = [];
      try { pads = Array.from(navigator.getGamepads?.() || []).filter(p => p?.connected && p.mapping === 'standard'); } catch {}
      slots.forEach((s,i) => {
        const pad = pads[i];
        if (pad) {
          const axes = [0,1,2,3].map(n => Math.round((pad.axes[n] || 0)*1000));
          const held = n => !!pad.buttons[n]?.pressed;
          if (held(12) || held(13)) axes[1] = held(12) ? -1000 : 1000;
          if (held(14) || held(15)) axes[0] = held(14) ? -1000 : 1000;
          sample(i,'TV gamepad',axes,(held(0)||held(10)) | ((held(1)||held(11))<<1) | (held(4)<<2) | (held(5)<<3) | (held(2)<<4) | (held(3)<<5));
        } else if (s.path && (s.path === 'TV gamepad' || Date.now() - s.last > 3000)) sample(i,'',[0,0,0,0],0);
      });
    },50);
    viewApi.close = () => {clearInterval(timer);cancel();};
    hub();
  }
  function workshop() {
    view.classList.add('activity');
    const canvas=el('canvas','activity-screen');
    canvas.setAttribute('aria-label',manifest.name + '. ' + manifest.description);
    canvas.tabIndex=0;
    const keys=['left','up','down','right','ok'];
    const device = desktop ? 'Enter' : 'OK';
    const pad=row(...keys.map((k,i) => {
      const b=button('activity-'+k,['←','↑','↓','→',device][i],()=>app.input(k));
      b.setAttribute('aria-label',k);
      return b;
    }),exit());
    stage.append(canvas,pad);
    const app=Workshop.mount(canvas,main.activity);
    canvas.focus({preventScroll:true});
    viewApi.input=(key,player)=>{
      if (key==='back') return false;
      if (key==='ok' && document.activeElement?.id==='b-exit') { back(); return true; }
      if (player===1) {
        if (document.activeElement?.id==='b-exit') canvas.focus({preventScroll:true});
        app.input(key);
      }
      return true;
    };
    viewApi.close=()=>{app.close();view.classList.remove('activity');};
  }
  ({action,signal,player,controller,workshop})[main.type]();
  return viewApi;
}
