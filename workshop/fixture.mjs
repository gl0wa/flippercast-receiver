import vm from 'node:vm';
import fs from 'node:fs';
export function open(file, slug) {
  let factory;
  const labels=[];
  const empty = () => {};
  const gradient = {addColorStop:empty};
  const g = new Proxy({
    fillText(value){labels.push(String(value));},
    measureText(value){return {width:String(value).length*12};},
    canvas:{width:1120,height:452},createLinearGradient:()=>gradient,createRadialGradient:()=>gradient
  },{get(t,k){return t[k]??empty;}});
  const Workshop = {register(name,fn){if(name===slug)factory=fn;},text(g,value){labels.push(String(value));},rect:empty,dot:empty,line:empty};
  vm.runInNewContext(fs.readFileSync(new URL(file+'.js', import.meta.url),'utf8'),{Workshop});
  if (!factory) throw Error('Unknown activity '+slug);
  const api=factory();
  return {key:(key,ms=0)=>api.key(key,ms),draw(ms=0){labels.length=0;api.draw(g,ms);return labels.slice();}};
}
