// Activities are part of the receiver. A package selects one by its validated
// enum value. Nothing in package data is interpreted as code or HTML.
const Workshop = (() => {
  const activities = new Map();
  function register(id,factory) {
    if (activities.has(id)) throw Error('Repeated activity ' + id);
    activities.set(id,factory);
  }
  function text(g,value,x,y,size=24,color='#f7f9fb',weight=600,align='left',maxWidth) {
    g.font = weight+' '+size+'px system-ui, sans-serif';
    g.textAlign=align;
    g.textBaseline='middle';
    g.fillStyle=color;
    if (maxWidth === undefined) g.fillText(String(value),x,y);
    else g.fillText(String(value),x,y,maxWidth);
  }
  function rect(g,x,y,w,h,fill,radius=14) {
    g.fillStyle=fill;
    if (!radius || !g.roundRect) return g.fillRect(x,y,w,h);
    g.beginPath(); g.roundRect(x,y,w,h,radius); g.fill();
  }
  function dot(g,x,y,radius,fill) {
    g.fillStyle=fill;g.beginPath();g.arc(x,y,radius,0,Math.PI*2);g.fill();
  }
  function line(g,x1,y1,x2,y2,stroke,width=3) {
    g.strokeStyle=stroke;g.lineWidth=width;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();
  }
  function mount(canvas,id) {
    const make=activities.get(id);
    if (!make) throw Error('This activity needs a newer receiver.');
    const app=make();
    const scale=canvas.clientWidth > 1300 ? 1.5 : 1;
    canvas.width=1120*scale;
    canvas.height=452*scale;
    const g=canvas.getContext('2d',{alpha:false});
    let frame=0, last=-Infinity, closed=false;
    const draw=now=>{
      if (closed) return;
      last=now;
      g.save();
      g.scale(scale,scale);
      g.fillStyle='#141e2b';
      g.fillRect(0,0,1120,452);
      app.draw(g,now);
      g.restore();
    };
    function tick(now) {
      if (closed || !canvas.isConnected) return;
      if (now-last >= 32) draw(now);
      frame=requestAnimationFrame(tick);
    }
    draw(performance.now());
    if (!app.static) frame=requestAnimationFrame(tick);
    return {
      input(key) {
        if (closed || !['left','right','up','down','ok'].includes(key)) return false;
        const now=performance.now();
        app.key(key,now); draw(now); return true;
      },
      close(){ closed=true;cancelAnimationFrame(frame); }
    };
  }
  return Object.freeze({register,text,rect,dot,line,mount,ids:()=>Array.from(activities.keys())});
})();
