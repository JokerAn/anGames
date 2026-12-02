// 真机性能读数：地址加 ?perf=1 打开。只读渲染统计，不参与游戏逻辑。
export class PerfHud {
  constructor({enabled=false,samples=180}={}) {
    this.enabled=!!enabled;this.max=samples;this.samples=[];this.acc=0;this.el=null;
    if(!this.enabled)return;
    const el=document.createElement('div');
    el.id='perf-hud';
    el.style.cssText='position:fixed;left:8px;top:8px;z-index:60;pointer-events:none;'
      +'font:11px/1.45 ui-monospace,SFMono-Regular,monospace;color:#cfe8e2;'
      +'background:#0b1418d9;border:1px solid #2d444a;border-radius:4px;'
      +'padding:6px 8px;white-space:pre;text-shadow:0 1px 2px #000';
    el.textContent='perf…';document.body.append(el);this.el=el;
  }
  tick(frameMs,graphics,jsWork) {
    if(!this.enabled||!this.el)return;
    if(Number.isFinite(frameMs)&&frameMs>0){this.samples.push(frameMs);if(this.samples.length>this.max)this.samples.shift();}
    this.acc+=Number(frameMs)||0;
    if(this.acc<250)return;
    this.acc=0;
    const list=this.samples.slice().sort((a,b)=>a-b);
    const q=p=>list.length?list[Math.min(list.length-1,Math.max(0,Math.round((list.length-1)*p)))]:0;
    const p50=q(.5),p95=q(.95),fps=p50>0?1000/p50:0;
    const info=graphics?.renderer?.info?.render||{};
    const name=graphics?.quality?.name||'-',lvl=graphics?.adaptive?.level??'-';
    const pr=Number(graphics?.pixelRatio)||0;
    const c=graphics?.renderer?.domElement;
    const drawMs=Number(graphics?.lastDrawMs)||0;
    const jsMs=Number.isFinite(jsWork)&&jsWork>=0?jsWork:Math.max(0,p50-drawMs);
    this.el.textContent=
      fps.toFixed(0)+' fps  p50 '+p50.toFixed(1)+'  p95 '+p95.toFixed(1)+' ms'+"\n"
      +'draws '+Math.trunc(info.calls||0)+'  tris '+Math.round((info.triangles||0)/1000)+'k  '+(c?c.width+'x'+c.height:'-')+"\n"
      +'render '+drawMs.toFixed(1)+' ms  js ~'+jsMs.toFixed(1)+' ms'+"\n"
      +name+' L'+lvl+'  dpr '+(pr?pr.toFixed(2):'-');
  }
  dispose(){this.el?.remove();this.el=null;}
}
