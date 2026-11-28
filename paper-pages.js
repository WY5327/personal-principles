import {escapeHTML as e} from './logic.js';
import {mountPaperDepth} from './paper-depth.js';
import {renderCategoryArt} from './category-art.js';

export function renderPaperIndex({categories,category,sub,query,tag,sort,allTags,records=[]}){
  const current=categories.find(c=>c.id===category);
  const number=c=>String(categories.indexOf(c)+1).padStart(2,'0');
  const latest=records.filter(p=>p.id&&p.title).sort((a,b)=>(b.updated||'').localeCompare(a.updated||''))[0];
  if(!current)return `<section class="page paper-index category-overview">
    <div class="atlas-hero"><div class="atlas-intro"><h1>把经历，<br>变成自己的<span>指南。</span></h1><p class="atlas-intro-copy">没有标准答案。只有不断更新的理解。</p></div><aside class="atlas-feature"><span class="feature-orbit" aria-hidden="true">${renderCategoryArt(latest?.category||'world')}</span><span class="feature-label">${latest?'最近修订':'开始记录'}</span><a href="${latest?'#/principle/'+e(latest.id):'#/write'}"><strong>${latest?e(latest.title):'写下第一条原则'}</strong><span class="feature-open">${latest?'继续阅读':'开始记录'} <span aria-hidden="true">↗</span></span></a></aside></div>
    <div class="atlas-section-head"><h2>从哪一面开始？</h2><p class="archive-totals">${categories.length} 个分类 · ${records.length} 条原则</p></div>
    <div class="category-board" aria-label="原则分类">${categories.map(c=>`<div class="category-item" data-subject="${e(c.id)}">
      <button class="category-button" data-category="${e(c.id)}" aria-label="${number(c)} ${e(c.name)}"><span class="folder-meta"><small>${number(c)}</small><span class="folder-count">${records.filter(p=>p.category===c.id).length} 条原则</span></span><span class="category-art">${renderCategoryArt(c.id)}</span><span class="category-name">${e(c.name)}</span><span class="category-description">${e(c.description)}</span><span class="category-open">翻阅分类 <span aria-hidden="true">↗</span></span></button>
    </div>`).join('')||'<p class="empty">还没有分类。</p>'}</div>
  <div class="library-tools"><span class="backup-status" role="status"></span><button class="text-button export-library">导出 JSON 备份 ↗</button></div></section>`;
  const choices=(items,value)=>items.map(([id,label])=>`<option value="${e(id)}" ${id===value?'selected':''}>${e(label)}</option>`).join('');
  return `<section class="page paper-index category-content">
    <div class="category-breadcrumb"><button class="text-button" data-back-categories>← 返回分类</button><a href="#/write" class="text-button">写下新原则 +</a></div>
    <div class="page-heading"><div><span class="list-chapter">${number(current)}</span><h1>${e(current.name)}</h1></div><p class="index-intro">${e(current.description)}</p><span class="chapter-art" aria-hidden="true">${renderCategoryArt(current.id)}</span></div>
    <nav class="category-switcher" aria-label="切换分类">${categories.map(c=>`<button class="category-button category-chip ${c.id===category?'selected':''}" data-category="${e(c.id)}" aria-label="${number(c)} ${e(c.name)}" aria-pressed="${c.id===category}"><small>${number(c)}</small>${e(c.name)}</button>`).join('')}</nav>
    <div class="category-sub" aria-label="二级分类">${current.children.map(child=>`<button data-sub="${e(child)}" class="${sub===child?'selected':''}" aria-pressed="${sub===child}">${e(child)}</button>`).join('')}</div>
    <div class="list-tools"><label class="local-search"><span aria-hidden="true" class="search-glyph"></span><span class="sr-only">在当前分类中搜索</span><input class="local-query" placeholder="在此分类中寻找一个想法…" value="${e(query)}" aria-label="分类内搜索"></label><div class="list-filter"><label>标签 <select id="index-tag" aria-label="筛选标签">${choices([['','全部标签'],...allTags.map(t=>[t,t])],tag)}</select></label><label class="sort-label">排序 <select id="index-sort" aria-label="原则排序">${choices([['timeline','时间顺序（早→晚）'],['created','创建时间（新→旧）'],['updated','最近修订'],['title','标题']],sort)}</select></label></div></div>
    <section class="orbit-stage" aria-label="按时间排列的原则"><div id="principle-list" class="principle-board" tabindex="0" role="region" aria-label="原则环绕浏览，可拖拽或使用左右方向键"></div><div class="orbit-controls"><button type="button" data-orbit-prev aria-label="上一条原则">←</button><output class="orbit-position" aria-live="off"></output><button type="button" data-orbit-next aria-label="下一条原则">→</button><button type="button" data-orbit-pause aria-label="切换自动浏览" aria-pressed="false">暂停</button></div></section>
    <div class="index-foot"><a href="#/write"><span aria-hidden="true">+</span> 写下一个新想法</a></div>
  </section>`;
}

export function mountPaperPage(root){
  const disposeDepth=mountPaperDepth(root);
  if(!window.gsap)return disposeDepth;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let context,observer;
  if(!reduce.matches)context=window.gsap.context(()=>{
    const tiles=root.querySelectorAll('.category-board .category-item');
    if(tiles.length){
      if(typeof IntersectionObserver==='function'){
        observer=new IntersectionObserver(entries=>{
          const visible=entries.filter(entry=>entry.isIntersecting).map(entry=>entry.target);
          if(!visible.length)return;
          context?.add(()=>window.gsap.from(visible,{y:28,rotation:i=>i%2?1:-1,opacity:.9,duration:.6,stagger:.06,ease:'power3.out',clearProps:'transform,opacity'}));
          visible.forEach(tile=>observer?.unobserve(tile));
        },{threshold:.12});
        tiles.forEach(tile=>observer.observe(tile));
      }else window.gsap.from(tiles,{y:12,opacity:.86,duration:.48,ease:'power3.out',clearProps:'transform,opacity'});
    }
    const surface=root.querySelector('.orbit-stage,.reading-essay,.editor-workspace,.empty-sheet');
    if(surface)window.gsap.from(surface,{y:12,opacity:.9,duration:.44,ease:'power2.out',clearProps:'transform,opacity'});
  },root);
  function settle(){observer?.disconnect();observer=null;context?.revert();context=null;}
  reduce.addEventListener('change',settle);
  return ()=>{disposeDepth();settle();reduce.removeEventListener('change',settle);};
}
