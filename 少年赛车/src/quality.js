// Hardware hints select the first frame; sustained render timing makes the decision.
// Missing Safari memory/core hints deliberately do not imply a low-end phone.
// `post` is the finishing-pipeline budget: 0 = direct render, 1 = graded HDR
// composite, 2 = graded composite plus bloom. Bloom cost scales with mips and
// MSAA samples, so low tiers keep the direct path.
export const QUALITY_LEVELS = [
  {name:'流畅',pixelRatio:.72,maxPixels:650000,shadows:false,shadowSize:512,particles:18,detail:false,fps:30,post:0,postSamples:0,bloomMips:0,bloomStrength:0},
  {name:'均衡',pixelRatio:1,maxPixels:1250000,shadows:false,shadowSize:512,particles:36,detail:false,fps:60,post:1,postSamples:0,bloomMips:0,bloomStrength:0},
  {name:'高清',pixelRatio:2,maxPixels:4200000,shadows:true,shadowSize:1024,particles:64,detail:true,fps:60,post:2,postSamples:0,bloomMips:4,bloomStrength:.62,sharpen:.22},
  {name:'精细',pixelRatio:3,maxPixels:5200000,shadows:true,shadowSize:1024,particles:72,detail:true,fps:60,post:2,postSamples:0,bloomMips:4,bloomStrength:.72,sharpen:.3},
];
export function deviceBudget(nav={}) {
  const cores=Number(nav.hardwareConcurrency)||0,memory=Number(nav.deviceMemory)||0;
  // iOS Safari 不提供 deviceMemory，不能因此把 iPhone 判成中端机。
  const touch=(Number(nav.maxTouchPoints)||0)>0;
  const dpr=Number(nav.devicePixelRatio)||1;
  // 微信/WKWebView 可能把 devicePixelRatio 报成 2，光看内核和 DPR 会把 iPhone 误判成中端机。
  const ua=String(nav.userAgent||''),ios=/iPhone|iPad|iPod/i.test(ua);
  // 旗舰触屏：按原生分辨率固定精细档，运行期不再降档（用户明确要求顶配不降级）。
  if(touch&&(ios||cores>=6||dpr>=2.5))return {level:3,ceiling:3,pinned:true};
  if(touch&&cores>=4)return {level:2,ceiling:3};
  if(touch)return {level:1,ceiling:2};
  if((cores>0&&cores<=2)||(memory>0&&memory<=2))return {level:0,ceiling:1};
  if(cores>0&&cores<=4&&memory>0&&memory<=4)return {level:1,ceiling:2};
  // 旗舰机默认直接给到精细档；缺少内存提示时仍保守，交给运行时实测升档。
  if(cores>=8&&memory>=8)return {level:3,ceiling:3};
  if(cores>=6&&memory>=6)return {level:2,ceiling:3};
  return {level:1,ceiling:3};
}
export function renderRatio(level,width,height,dpr=1) {
  const p=QUALITY_LEVELS[level];
  return Math.min(dpr||1,p.pixelRatio,Math.sqrt(p.maxPixels/Math.max(1,width*height)));
}
export class AdaptiveQuality {
  constructor(nav={},forced=undefined) {
    const budget=deviceBudget(nav);this.level=budget.level;this.ceiling=budget.ceiling;this.pinned=!!budget.pinned;
    // ?q=0..3 手动锁档，用于真机测出各档的真实帧率（也方便弱机用户自救）。
    if(Number.isInteger(forced)&&forced>=0&&forced<QUALITY_LEVELS.length){this.level=forced;this.ceiling=forced;this.pinned=true;}
    this.reset();this.fps=0;this.frameMs=0;
  }
  get profile(){return QUALITY_LEVELS[this.level];}
  reset(){this.elapsed=0;this.frames=0;this.cost=0;this.slow=0;this.fast=0;this.warmup=3;}
  observe(seconds,drawMs) {
    // Tab restoration and first shader compilations are not device measurements.
    if(!Number.isFinite(seconds)||seconds<=0||seconds>.25)return false;
    if(this.warmup>0){this.warmup-=seconds;return false;}
    this.elapsed+=seconds;this.frames++;this.cost+=drawMs;
    if(this.elapsed<2)return false;
    this.frameMs=this.elapsed/this.frames*1000;this.fps=1000/this.frameMs;
    const cost=this.cost/this.frames,budget=1000/this.profile.fps;
    const slow=this.frameMs>budget*1.32||cost>budget*.88;
    const fast=this.frameMs<budget*1.09&&cost<10;
    this.slow=slow?this.slow+this.elapsed:0;this.fast=fast?this.fast+this.elapsed:0;
    this.elapsed=0;this.frames=0;this.cost=0;
    // pinned：只测帧率用于显示，永不因掉帧降档。
    const next=this.pinned?this.level:this.slow>=4?Math.max(0,this.level-1):this.fast>=12?Math.min(this.ceiling,this.level+1):this.level;
    if(next===this.level)return false;
    this.level=next;this.reset();return true;
  }
}
