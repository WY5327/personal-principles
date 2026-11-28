// React Bits' Tilted Card / Glare Hover principles, adapted for matte paper.
export function paperPose(x,y,width,height){
  if(width<=0||height<=0)return {rx:0,ry:0,x:50,y:50};
  const px=Math.max(0,Math.min(1,x/width)),py=Math.max(0,Math.min(1,y/height));
  return {rx:(.5-py)*6,ry:(px-.5)*6,x:px*100,y:py*100};
}

export function mountPaperDepth(root){
  const tiles=[...root.querySelectorAll('.category-board .category-button')];
  if(!tiles.length)return ()=>{};
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const fine=matchMedia('(hover: hover) and (pointer: fine)');
  const properties=['--paper-rx','--paper-ry','--paper-light-x','--paper-light-y'];
  const cleanups=tiles.map(tile=>{
    let frame=0,pose;
    function reset(){
      if(frame)cancelAnimationFrame(frame);
      frame=0;pose=null;
      properties.forEach(name=>tile.style.removeProperty(name));
    }
    function move(event){
      if(reduced.matches||!fine.matches||event.pointerType==='touch'||event.buttons||tile.matches(':focus-visible'))return;
      const rect=tile.parentElement.getBoundingClientRect();
      pose=paperPose(event.clientX-rect.left,event.clientY-rect.top,rect.width,rect.height);
      if(frame)return;
      frame=requestAnimationFrame(()=>{
        frame=0;
        tile.style.setProperty('--paper-rx',pose.rx+'deg');
        tile.style.setProperty('--paper-ry',pose.ry+'deg');
        tile.style.setProperty('--paper-light-x',pose.x+'%');
        tile.style.setProperty('--paper-light-y',pose.y+'%');
      });
    }
    tile.addEventListener('pointermove',move,{passive:true});
    tile.addEventListener('pointerleave',reset);
    tile.addEventListener('pointercancel',reset);
    tile.addEventListener('focusin',reset);
    reduced.addEventListener('change',reset);
    fine.addEventListener('change',reset);
    return ()=>{
      reset();
      tile.removeEventListener('pointermove',move);
      tile.removeEventListener('pointerleave',reset);
      tile.removeEventListener('pointercancel',reset);
      tile.removeEventListener('focusin',reset);
      reduced.removeEventListener('change',reset);
      fine.removeEventListener('change',reset);
    };
  });
  return ()=>cleanups.forEach(dispose=>dispose());
}
