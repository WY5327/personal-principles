const typefaces=new Set(['bodoni','instrument','dm-serif']);

export function renderPaperHome(typeface='bodoni'){
  const font=typefaces.has(typeface)?typeface:'bodoni';
  return `<section class="paper-scene font-${font}" aria-label="个人原则封面">
    <div class="scene-collage">
      <div class="back-paper paper-surface" aria-hidden="true"><img src="assets/paper-v2/sheet.webp" alt="" width="1536" height="1024"></div>
      <div class="paper-rig">
        <div class="main-folio">
          <img class="folio-material" src="assets/paper-v2/accordion.webp" alt="" width="2172" height="724" fetchpriority="high">
          <h1 class="folio-title" aria-label="PRINCIPLES"><span class="word-part part-start" aria-hidden="true"><span>PRIN</span></span><span class="word-part part-fold" aria-hidden="true"><span>CI</span></span><span class="word-part part-end" aria-hidden="true"><span>PLES</span></span></h1>
        </div>
      </div>
    </div>
    <div class="scene-footer">
      <p class="paper-manifesto"><span>把经验留下，</span><span>让判断生长。</span></p>
      <div class="paper-actions"><a class="paper-button" href="#/index"><span>EXPLORE</span><span class="button-arrow" aria-hidden="true">↗</span><span class="sr-only">浏览原则</span></a><button type="button" class="paper-search search-trigger"><svg class="home-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true" focusable="false"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></svg><span>SEARCH</span><span class="sr-only">搜索原则</span></button></div>
    </div>
  </section>`;
}

export function parallaxForPointer(x,y,width,height){
  if(width<=0||height<=0)return {x:0,y:0,rotateX:0,rotateY:0};
  const horizontal=Math.max(-1,Math.min(1,x/width*2-1));
  const vertical=Math.max(-1,Math.min(1,y/height*2-1));
  return {x:horizontal*10,y:vertical*7,rotateX:-vertical*1.4,rotateY:horizontal*1.8};
}

export function mountPaperHome(scene){
  if(!scene)return ()=>{};
  let disposed=false,context;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const pointer=matchMedia('(hover: hover) and (pointer: fine)');
  const rig=scene.querySelector('.paper-rig');
  const back=scene.querySelector('.back-paper');
  function move(event){
    if(reduce.matches||!pointer.matches||!window.gsap)return;
    const rect=scene.getBoundingClientRect();
    const pose=parallaxForPointer(event.clientX-rect.left,event.clientY-rect.top,rect.width,rect.height);
    window.gsap.to(rig,{...pose,duration:.85,ease:'power3.out',overwrite:'auto'});
    window.gsap.to(back,{x:-pose.x*.7,y:-pose.y*.6,duration:1.1,ease:'power3.out',overwrite:'auto'});
  }
  function reset(){
    if(!window.gsap)return;
    window.gsap.to(rig,{x:0,y:0,rotateX:0,rotateY:0,duration:reduce.matches?0:.9,ease:'power3.out',overwrite:'auto'});
    window.gsap.to(back,{x:0,y:0,duration:reduce.matches?0:.9,ease:'power3.out',overwrite:'auto'});
  }
  function motionPreference(){context?.revert();context=null;reset();}
  scene.addEventListener('pointermove',move,{passive:true});
  scene.addEventListener('pointerleave',reset);
  reduce.addEventListener('change',motionPreference);
  // Keep the cover usable immediately if the optional animation script or font request fails.
  Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,1200))]).then(()=>{
    if(disposed||!scene.isConnected||reduce.matches||!window.gsap)return;
    context=window.gsap.context(()=>{
      window.gsap.timeline({defaults:{ease:'power3.out'}})
        .from(back,{y:45,rotation:-12,opacity:0,duration:.85},0)
        .from(scene.querySelector('.main-folio'),{y:70,rotation:3,opacity:0,duration:1.05},.16)
        .from(scene.querySelectorAll('.word-part>span'),{yPercent:115,rotation:3,duration:.95,stagger:.09},.43)
        .from(document.querySelector('.site-header'),{y:-10,opacity:0,duration:.55},.7)
        .from(scene.querySelectorAll('.paper-manifesto>span'),{y:12,opacity:0,duration:.65,stagger:.09},.94)
        .from(scene.querySelector('.paper-actions'),{y:12,opacity:0,duration:.65},1.04);
    },scene);
  });
  return ()=>{
    disposed=true;context?.revert();
    scene.removeEventListener('pointermove',move);scene.removeEventListener('pointerleave',reset);
    reduce.removeEventListener('change',motionPreference);
    window.gsap?.killTweensOf([rig,back]);
  };
}
