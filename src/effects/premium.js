// Standalone Pixi v5 effect implementation. Copy this module when integrating v2 effects.
export const PREMIUM_IMPLEMENTATION='particle-studio-premium-v2';
export const PREMIUM_TIMINGS={collectBurstPremium:2.5,fireworkPremium:3.4,rewardRevealPremium:3.6};
const TAU=Math.PI*2;
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
const easeOut=t=>1-Math.pow(1-clamp(t),3);
const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
function colorMix(a,b,t){return ((mix(a>>16&255,b>>16&255,t)|0)<<16)|((mix(a>>8&255,b>>8&255,t)|0)<<8)|(mix(a&255,b&255,t)|0);}

export function createPremiumScene(name,opts={},random=Math.random){
  const intensity=clamp(Number.isFinite(opts.intensity)?opts.intensity:1,.25,2);
  const scene={name,x:opts.x??187.5,y:opts.y??333.5,color:opts.color??{collectBurstPremium:0x65e6ff,fireworkPremium:0xff875b,rewardRevealPremium:0xffd166}[name],age:0,duration:PREMIUM_TIMINGS[name],particles:[]};
  const rand=(a,b)=>mix(a,b,random());
  const add=(motion,kind,values={})=>scene.particles.push({motion,kind,phase:random()*TAU,size:rand(4,8),white:random()*.5,...values});
  if(name==='collectBurstPremium'){
    for(let i=0;i<Math.round(34*intensity);i++)add('attract',i%5===0?'diamond':'glow',{angle:i*TAU/(34*intensity),radius:rand(95,170),delay:rand(0,.14),tail:true,size:rand(4,9)});
    add('charge','glow',{size:54});add('implosion','ring',{size:170});
    for(let i=0;i<Math.round(48*intensity);i++)add('burst',i%4===0?'star':'glow',{angle:i*TAU/(48*intensity),radius:rand(100,180),delay:rand(0,.07),tail:true,size:rand(4,10)});
    add('shock','ring',{size:235});add('flash','glow',{size:95});
  }else if(name==='fireworkPremium'){
    const launches=[{x:-67,y:-52,delay:0},{x:72,y:-88,delay:.42},{x:6,y:15,delay:.9}];
    for(const [index,launch]of launches.entries()){
      add('rocket','glow',{...launch,size:10,tail:true,white:.6,index});
      add('fireRing','ring',{...launch,size:90,index});
      for(let i=0;i<Math.round(36*intensity);i++)add('fireSpark',i%7===0?'star':'glow',{...launch,angle:i*TAU/(36*intensity)+rand(-.07,.07),speed:rand(85,175),life:rand(1.25,1.65),tail:true,size:rand(3,7),index});
    }
  }else if(name==='rewardRevealPremium'){
    add('pillar','pillar',{size:118,white:.18});add('gem','diamond',{size:56,white:.15});
    add('halo','ring',{radius:95,size:1});add('halo','ring',{radius:67,size:.65,phase:Math.PI});
    for(let i=0;i<12;i++)add('rays','beam',{angle:i*TAU/12,radius:rand(43,56),size:rand(22,38),white:.3});
    for(let i=0;i<Math.round(15*intensity);i++)add('orbit',i%3===0?'star':'glow',{angle:i*TAU/(15*intensity),radius:rand(65,96),size:rand(4,9)});
    for(let i=0;i<Math.round(26*intensity);i++)add('rise',i%5===0?'star':'glow',{x:rand(-78,78),delay:rand(.2,1.6),life:rand(.8,1.5),size:rand(3,6),tail:i%5===0});
  }else throw Error('Unknown premium effect: '+name);
  return scene;
}

// Analytical positions keep each animation's timing consistent at different frame rates.
export function samplePremiumParticle(scene,p,time){
  let x=0,y=0,sx=p.size,sy=p.size,rotation=0,alpha=0;
  const endFade=1-smooth((time-(scene.duration-.55))/.55);
  if(p.motion==='attract'){
    const t=clamp((time-p.delay)/.78),radius=p.radius*Math.pow(1-t,2.1),angle=p.angle+t*1.65;
    x=Math.cos(angle)*radius;y=Math.sin(angle)*radius;alpha=time>=p.delay&&time<.86?Math.sin(Math.PI*clamp((time-p.delay)/.1)/2)*(1-t*.35):0;rotation=angle;
  }else if(p.motion==='charge'){
    const t=clamp(time/.85);sx=sy=14+40*t*t;alpha=(.1+.9*t)*(1-smooth((time-.86)/.2));
  }else if(p.motion==='implosion'){
    sx=sy=170*(1-clamp(time/.8));alpha=.28*Math.sin(Math.PI*clamp(time/.8));
  }else if(p.motion==='burst'){
    const t=(time-.92-p.delay)/1.35;if(t>=0&&t<1){const radius=8+p.radius*easeOut(t);x=Math.cos(p.angle)*radius;y=Math.sin(p.angle)*radius+30*t*t;alpha=(1-t)*Math.min(1,t*18);sx=sy=p.size*(1-.55*t);rotation=p.phase+t*4;}
  }else if(p.motion==='shock'){
    const t=(time-.9)/.7;if(t>=0&&t<1){sx=sy=25+p.size*easeOut(t);alpha=.8*(1-t)*(1-t);}
  }else if(p.motion==='flash'){
    const t=(time-.84)/.35;if(t>=0&&t<1){sx=sy=p.size*(.6+t);alpha=Math.sin(t*Math.PI)*.9;}
  }else if(p.motion==='rocket'){
    const t=(time-p.delay)/.64;if(t>=0&&t<1){const rise=1-Math.pow(1-t,1.6);x=p.x+Math.sin(t*9+p.phase)*3;y=mix(155,p.y,rise);alpha=Math.min(1,t*10);sx=sy=p.size*(.75+t*.25);}
  }else if(p.motion==='fireSpark'){
    const age=time-p.delay-.64,t=age/p.life;if(t>=0&&t<1){const travel=(1-Math.exp(-1.15*age))/1.15;x=p.x+Math.cos(p.angle)*p.speed*travel;y=p.y+Math.sin(p.angle)*p.speed*travel+65*age*age;alpha=Math.pow(1-t,.65)*Math.min(1,age*25);if(t>.6)alpha*=.65+.35*Math.sin(time*35+p.phase);sx=sy=p.size*(1-t*.6);rotation=p.angle+age*.8;}
  }else if(p.motion==='fireRing'){
    const t=(time-p.delay-.64)/.35;if(t>=0&&t<1){x=p.x;y=p.y;sx=sy=12+p.size*easeOut(t);alpha=.55*(1-t);}
  }else if(p.motion==='pillar'){
    const reveal=easeOut((time-.05)/.55);x=0;y=-58;sx=p.size*reveal*(1+.05*Math.sin(time*3));sy=250*reveal;alpha=.45*reveal*endFade;
  }else if(p.motion==='gem'){
    const reveal=easeOut((time-.35)/.55);y=-5+Math.sin(time*2.8)*4;sx=p.size*.72*reveal;sy=p.size*1.08*reveal;alpha=reveal*endFade;rotation=Math.sin(time*1.4)*.06;
  }else if(p.motion==='halo'){
    const reveal=easeOut((time-.15)/.75);y=52;x=0;sx=p.radius*2*reveal*(1+.04*Math.sin(time*3+p.phase));sy=sx*.26;alpha=(.5+.17*Math.sin(time*2+p.phase))*reveal*endFade;
  }else if(p.motion==='rays'){
    const t=easeOut((time-.5)/.4),a=p.angle+time*.16;const length=p.size*(.8+.2*Math.sin(time*3+p.phase));x=Math.cos(a)*(p.radius+length/2);y=Math.sin(a)*(p.radius+length/2)-5;sx=length*t;sy=2.5*t;rotation=a;alpha=t*.7*endFade;
  }else if(p.motion==='orbit'){
    const a=p.angle+time*.95,reveal=easeOut((time-.42)/.65);x=Math.cos(a)*p.radius*reveal;y=-5+Math.sin(a)*p.radius*.37;alpha=reveal*(.55+.45*(Math.sin(a)+1)/2)*endFade;rotation=p.phase+time*.8;
  }else if(p.motion==='rise'){
    const t=(time-p.delay)/p.life;if(t>=0&&t<1){x=p.x+Math.sin(t*3+p.phase)*8;y=48-150*t;sx=sy=p.size*(1-t*.4);alpha=Math.sin(t*Math.PI)*endFade;rotation=time+p.phase;}
  }
  return {x:scene.x+x,y:scene.y+y,width:Math.max(0,sx),height:Math.max(0,sy),rotation,alpha:clamp(alpha)};
}

export function createPremiumEffects(name){
  let runtime,layer,textures,paused=false,bursts=[],pool=[];
  function texture(draw){const canvas=document.createElement('canvas');canvas.width=canvas.height=64;draw(canvas.getContext('2d'));return runtime.PIXI.Texture.from(canvas);}
  function init({runtime:rt}){runtime=rt;layer=new rt.PIXI.Container();rt.app.stage.addChild(layer);
    textures={
      glow:texture(c=>{const g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.12,'#fff');g.addColorStop(.4,'#ffffff65');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,64,64);}),
      star:texture(c=>{c.translate(32,32);c.fillStyle='#fff';c.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,r=i%2?7:29;i?c.lineTo(Math.cos(a)*r,Math.sin(a)*r):c.moveTo(Math.cos(a)*r,Math.sin(a)*r);}c.closePath();c.fill();}),
      ring:texture(c=>{c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.arc(32,32,28,0,TAU);c.stroke();}),
      beam:texture(c=>{const g=c.createLinearGradient(0,0,64,0);g.addColorStop(0,'#ffffff00');g.addColorStop(.4,'#ffffff99');g.addColorStop(.85,'#fff');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,21,64,22);}),
      pillar:texture(c=>{const g=c.createLinearGradient(0,0,0,64);g.addColorStop(0,'#ffffff00');g.addColorStop(.75,'#ffffff70');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.lineTo(64,0);c.lineTo(39,64);c.lineTo(25,64);c.closePath();c.fill();}),
      diamond:texture(c=>{c.strokeStyle='#fff';c.lineWidth=2;c.fillStyle='#ffffff45';c.beginPath();c.moveTo(32,2);c.lineTo(57,24);c.lineTo(32,62);c.lineTo(7,24);c.closePath();c.fill();c.stroke();c.beginPath();c.moveTo(7,24);c.lineTo(57,24);c.moveTo(32,2);c.lineTo(22,24);c.lineTo(32,62);c.lineTo(42,24);c.lineTo(32,2);c.stroke();}),
    };
  }
  function sprite(kind,tint){const s=pool.pop()||new runtime.PIXI.Sprite();s.texture=textures[kind];s.anchor.set(.5);s.visible=false;s.alpha=0;s.rotation=0;s.tint=tint;s.blendMode=runtime.PIXI.BLEND_MODES.ADD;layer.addChild(s);return s;}
  function release(s){if(!s)return;s.parent?.removeChild(s);s.visible=false;if(pool.length<1000)pool.push(s);else s.destroy();}
  function dispose(scene){for(const p of scene.particles){release(p.sprite);release(p.tailSprite);}}
  function play(opts={}){if(!runtime)return;if(bursts.length>=3)dispose(bursts.shift());const v=runtime.view;const scene=createPremiumScene(name,{...opts,x:opts.x??v.baseW/2,y:opts.y??v.baseH/2});
    for(const p of scene.particles){let color=scene.color;if(name==='fireworkPremium'&&p.index===1)color=((color&255)<<16)|(color>>8&0xffff);if(name==='fireworkPremium'&&p.index===2)color=colorMix(color,0xff6fb7,.55);p.sprite=sprite(p.kind,colorMix(color,0xffffff,p.white));if(p.tail)p.tailSprite=sprite('beam',colorMix(color,0xffffff,.25));}
    bursts.push(scene);paused=false;update(0);
  }
  function update(dt){if(paused)return;for(let i=bursts.length-1;i>=0;i--){const scene=bursts[i];scene.age+=dt;if(scene.age>=scene.duration){dispose(scene);bursts.splice(i,1);continue;}
      for(const p of scene.particles){const point=samplePremiumParticle(scene,p,scene.age),s=p.sprite;s.visible=point.alpha>.005;s.alpha=point.alpha;s.position.set(point.x,point.y);s.scale.set(point.width/64,point.height/64);s.rotation=point.rotation;
        if(p.tailSprite){const previous=samplePremiumParticle(scene,p,Math.max(0,scene.age-.065)),tail=p.tailSprite,dx=point.x-previous.x,dy=point.y-previous.y;tail.visible=s.visible&&previous.alpha>0;tail.position.set((point.x+previous.x)/2,(point.y+previous.y)/2);tail.scale.set(Math.hypot(dx,dy)/64,Math.max(2,point.width*.45)/22);tail.rotation=Math.atan2(dy,dx);tail.alpha=point.alpha*.55;}
      }
    }
  }
  function clear(){for(const scene of bursts)dispose(scene);bursts=[];}
  function destroy(){clear();for(const s of pool)s.destroy();pool=[];layer?.destroy();for(const t of Object.values(textures||{}))t.destroy(true);textures=null;runtime=null;}
  return {name,duration:PREMIUM_TIMINGS[name],implementation:PREMIUM_IMPLEMENTATION,init,play,update,clear,destroy,pause(){paused=true;},resume(){paused=false;},getStats(){return {particles:bursts.reduce((n,scene)=>n+scene.particles.filter(p=>p.sprite.visible).length,0),bursts:bursts.length};}};
}
