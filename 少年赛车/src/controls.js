export class Controls {
  constructor(){
    this.keys=new Set();this.pointers=new Map();this.enabled=false;this.autoThrottle=false;this.itemPress=0;this.resetPress=0;this.stickAxis=0;this.stickId=null;this.axisX=0;this.axisY=0;this.zoneId=null;
    this.bindings={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'throttle',KeyW:'throttle',ArrowDown:'brake',KeyS:'brake',Space:'drift',ShiftLeft:'nitro',ShiftRight:'nitro',KeyE:'item',KeyR:'reset'};
    window.addEventListener('keydown',e=>{if(!this.enabled||!this.bindings[e.code])return;e.preventDefault();if(this.bindings[e.code]==='item'&&!this.keys.has(e.code))this.itemPress++;if(this.bindings[e.code]==='reset'&&!this.keys.has(e.code))this.requestReset();this.keys.add(e.code);});
    window.addEventListener('keyup',e=>this.keys.delete(e.code));
    window.addEventListener('blur',()=>this.reset());document.addEventListener('visibilitychange',()=>{if(document.hidden)this.reset();});
    document.querySelectorAll('[data-control]').forEach(button=>{
      button.addEventListener('pointerdown',e=>{if(!this.enabled)return;e.preventDefault();button.setPointerCapture(e.pointerId);this.pointers.set(e.pointerId,button.dataset.control);if(button.dataset.control==='item')this.itemPress++;button.classList.add('pressed');});
      const release=e=>{this.pointers.delete(e.pointerId);if(![...this.pointers.values()].includes(button.dataset.control))button.classList.remove('pressed');};
      button.addEventListener('pointerup',release);button.addEventListener('pointercancel',release);button.addEventListener('lostpointercapture',release);button.addEventListener('contextmenu',e=>e.preventDefault());
    });
    // 王者荣耀式左侧驾驶区：手指按在哪里，摇杆就出现在哪里。
    // 上推=油门，下拉=刹车，左右=转向；离开手指自动回中。
    this.zone=document.getElementById?.('steer-zone');this.float=document.getElementById?.('joy-float');this.floatKnob=document.getElementById?.('joy-float-knob');
    this.axisX=0;this.axisY=0;this.zoneId=null;this.originX=0;this.originY=0;
    if(this.zone){
      const radius=()=>66;
      const place=(x,y)=>{if(!this.float)return;this.float.hidden=false;this.float.style.left=x+'px';this.float.style.top=y+'px';};
      const update=e=>{
        const dx=e.clientX-this.originX,dy=e.clientY-this.originY,r=radius();
        const cx=Math.max(-r,Math.min(r,dx)),cy=Math.max(-r,Math.min(r,dy));
        if(this.floatKnob)this.floatKnob.style.transform='translate('+cx+'px,'+cy+'px)';
        const dead=0.14;
        const nx=Math.abs(dx/r)<dead?0:Math.max(-1,Math.min(1,(dx/r)/(1-dead)));
        const ny=Math.abs(dy/r)<dead?0:Math.max(-1,Math.min(1,(dy/r)/(1-dead)));
        this.axisX=nx;this.axisY=ny;
      };
      this.zone.addEventListener('pointerdown',e=>{
        if(!this.enabled||this.zoneId!==null)return;e.preventDefault();this.zone.setPointerCapture(e.pointerId);
        this.zoneId=e.pointerId;this.originX=e.clientX;this.originY=e.clientY;place(e.clientX,e.clientY);update(e);
      });
      this.zone.addEventListener('pointermove',e=>{if(e.pointerId===this.zoneId)update(e);});
      const release=e=>{
        if(e.pointerId!==this.zoneId&&e.type!=='lostpointercapture')return;
        this.zoneId=null;this.axisX=0;this.axisY=0;
        if(this.float)this.float.hidden=true;
        if(this.floatKnob)this.floatKnob.style.transform='';
      };
      for(const type of ['pointerup','pointercancel','lostpointercapture'])this.zone.addEventListener(type,release);
      this.zone.addEventListener('contextmenu',e=>e.preventDefault());
    }
  }
  requestReset(){if(this.enabled)this.resetPress++;}
  updateStick(e){
    const rect=this.stick.getBoundingClientRect(),radius=rect.width*.42;
    const dx=e.clientX-(rect.left+rect.width/2);
    const clamped=Math.max(-radius,Math.min(radius,dx));
    this.knob.style.transform=`translate(${clamped}px,0)`;
    // Dead-zone keeps a resting thumb from steering; beyond it, scale to full lock.
    const raw=dx/radius;
    this.stickAxis=Math.abs(raw)<.14?0:Math.max(-1,Math.min(1,(raw-(raw<0?-.14:.14))/(1-.14)));
  }
  reset(){this.keys.clear();this.pointers.clear();this.stickId=null;this.stickAxis=0;if(this.knob)this.knob.style.transform='';this.stick?.classList.remove('active');document.querySelectorAll('.control.pressed').forEach(b=>b.classList.remove('pressed'));}
  // itemPress is cumulative so a quick tap survives both animation and network sampling.
  // 赛道横向坐标的正方向在跟车视角中向左；触控和键盘统一转换。
  read(){if(!this.enabled||document.hidden)return {steer:0,throttle:false,brake:true,park:true,itemPress:this.itemPress,resetPress:this.resetPress};const actions=new Set([...this.pointers.values(),...[...this.keys].map(k=>this.bindings[k])]);const keySteer=Number(actions.has('left'))-Number(actions.has('right'));const padSteer=this.axisX<-0.14?this.axisX:this.axisX>0.14?this.axisX:0;const padBrake=this.axisY>0.35,padThrottle=this.axisY<-0.35;const brakeNow=actions.has('brake')||padBrake;return {steer:keySteer||-this.stickAxis||-padSteer||0,throttle:!brakeNow&&(actions.has('throttle')||padThrottle),brake:brakeNow,drift:actions.has('drift'),nitro:actions.has('nitro'),item:actions.has('item'),itemPress:this.itemPress,resetPress:this.resetPress,park:false};}
}
