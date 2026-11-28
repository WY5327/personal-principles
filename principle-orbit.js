export function orbitPose(offset,viewport,width=280,height=430){
  const radius=Math.max(viewport*.43,width*1.1,1);
  const d=Math.min(1.35,Math.abs(offset)/radius);
  const edge=x=>Math.min(height-4,320+78*Math.min(1.4,Math.abs(x)/radius)**2.6);
  const left=(height-edge(offset-width/2))/2,right=(height-edge(offset+width/2))/2,r=20;
  const path=`M ${r} ${left} L ${width-r} ${right} Q ${width} ${right} ${width} ${right+r} L ${width} ${height-right-r} Q ${width} ${height-right} ${width-r} ${height-right} L ${r} ${height-left} Q 0 ${height-left} 0 ${height-left-r} L 0 ${left+r} Q 0 ${left} ${r} ${left} Z`;
  return {x:offset*.083*d*d,y:-12*d*d,rotateY:-Math.sign(offset)*Math.min(32,d*25),scaleX:1+.12*d*d,path};
}

export function mountPrincipleOrbit(track){
  if(!track)return ()=>{};
  const cards=[...track.querySelectorAll('.principle-row')];
  if(!cards.length)return ()=>{};
  const stage=track.closest('.orbit-stage');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const previous=stage.querySelector('[data-orbit-prev]'),next=stage.querySelector('[data-orbit-next]'),pause=stage.querySelector('[data-orbit-pause]'),position=stage.querySelector('.orbit-position');
  let frame=0,last=0,velocity=0,remainder=0,direction=1,drag=null,hover=false,focused=false,paused=reduce.matches,suppressUntil=0;
  const max=()=>Math.max(0,track.scrollWidth-track.clientWidth);
  function draw(){
    const width=track.clientWidth,center=track.scrollLeft+width/2;
    let active=0,best=Infinity;
    cards.forEach((card,i)=>{
      const offset=card.offsetLeft+card.offsetWidth/2-center;
      const pose=orbitPose(offset,width,card.offsetWidth,card.offsetHeight);
      card.style.transform=reduce.matches?'none':`translate3d(${pose.x}px,${pose.y}px,0) rotateY(${pose.rotateY}deg) scaleX(${pose.scaleX})`;
      card.style.clipPath=reduce.matches?'none':`path("${pose.path}")`;
      if(Math.abs(offset)<best){best=Math.abs(offset);active=i;}
    });
    position.textContent=`${String(active+1).padStart(2,'0')} / ${String(cards.length).padStart(2,'0')}`;
    previous.disabled=next.disabled=pause.disabled=cards.length<2;
    pause.textContent=paused?'自动浏览':'暂停';pause.setAttribute('aria-pressed',String(paused));
  }
  function tick(now){
    const dt=Math.min(.05,(now-(last||now))/1000);last=now;
    if(!drag&&!hover&&!focused&&!paused&&!document.hidden&&cards.length>1){
      const end=max();
      // Retain subpixel travel: native scrollLeft can round away slow movement.
      if(Math.abs(velocity)>3){remainder+=velocity*dt;direction=Math.sign(velocity);velocity*=Math.exp(-2.1*dt);}
      else remainder+=direction*18*dt;
      const travel=Math.trunc(remainder);remainder-=travel;track.scrollLeft+=travel;
      if(track.scrollLeft>=end-.5){direction=-1;velocity=0;}
      if(track.scrollLeft<=.5){direction=1;velocity=0;}
    }
    draw();if(!reduce.matches&&cards.length>1)frame=requestAnimationFrame(tick);
  }
  function down(event){
    if(event.button!==0||cards.length<2||event.target.closest('button'))return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,scroll:track.scrollLeft,lastX:event.clientX,lastTime:event.timeStamp,moved:false};velocity=0;remainder=0;
  }
  function move(event){
    if(!drag||event.pointerId!==drag.id)return;
    const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
    if(!drag.moved&&Math.abs(dx)>6&&Math.abs(dx)>Math.abs(dy)){
      drag.moved=true;track.setPointerCapture(event.pointerId);track.classList.add('dragging');
    }
    if(!drag.moved)return;
    event.preventDefault();
    const dt=Math.max(8,event.timeStamp-drag.lastTime);
    velocity=-(event.clientX-drag.lastX)/dt*1000;
    track.scrollLeft=drag.scroll-dx;drag.lastX=event.clientX;drag.lastTime=event.timeStamp;
  }
  function up(event){
    if(!drag||event.pointerId!==drag.id)return;
    if(drag.moved){suppressUntil=performance.now()+300;if(event.timeStamp-drag.lastTime>100)velocity=0;if(track.hasPointerCapture(event.pointerId))track.releasePointerCapture(event.pointerId);}
    drag=null;hover=false;track.classList.remove('dragging');
  }
  function click(event){if(!event.target.closest('button')&&performance.now()<suppressUntil){event.preventDefault();event.stopPropagation();}}
  function step(delta){
    velocity=0;paused=true;
    const centers=cards.map(card=>card.offsetLeft+card.offsetWidth/2-track.clientWidth/2);
    const closest=centers.reduce((best,value,i)=>Math.abs(value-track.scrollLeft)<Math.abs(centers[best]-track.scrollLeft)?i:best,0);
    track.scrollTo({left:centers[Math.max(0,Math.min(cards.length-1,closest+delta))],behavior:reduce.matches?'instant':'smooth'});draw();
  }
  function key(event){
    if(event.target.closest('button'))return;
    if(!event.ctrlKey&&!event.metaKey&&!event.altKey&&['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){
      event.preventDefault();step(event.key==='Home'?-cards.length:event.key==='End'?cards.length:event.key==='ArrowLeft'?-1:1);
    }
  }
  function focusIn(event){focused=event.target.matches(':focus-visible');const card=event.target.closest('.principle-row');if(focused&&card)track.scrollTo({left:card.offsetLeft+card.offsetWidth/2-track.clientWidth/2,behavior:'instant'});}
  function focusOut(event){focused=track.contains(event.relatedTarget);}
  function enter(){hover=true;}function leave(){hover=false;}
  function toggle(){paused=!paused;draw();}
  function preference(){paused=reduce.matches;velocity=0;cancelAnimationFrame(frame);last=0;draw();if(!reduce.matches&&cards.length>1)frame=requestAnimationFrame(tick);}
  const onPrevious=()=>step(-1),onNext=()=>step(1);
  const bindings=[[track,'pointerdown',down],[track,'pointermove',move],[track,'pointerup',up],[track,'pointercancel',up],[track,'click',click,true],[track,'keydown',key],[track,'scroll',draw],[track,'focusin',focusIn],[track,'focusout',focusOut],[track,'pointerenter',enter],[track,'pointerleave',leave],[previous,'click',onPrevious],[next,'click',onNext],[pause,'click',toggle],[window,'resize',draw],[reduce,'change',preference]];
  bindings.forEach(([node,event,handler,options])=>node.addEventListener(event,handler,options));
  if(cards.length===2&&track.clientWidth>=650)track.scrollLeft=max()/2;
  draw();if(!reduce.matches&&cards.length>1)frame=requestAnimationFrame(tick);
  return ()=>{cancelAnimationFrame(frame);bindings.forEach(([node,event,handler,options])=>node.removeEventListener(event,handler,options));};
}
