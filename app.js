import {categories,principles,matchPrinciples} from './data.js';
import {escapeHTML as e,highlight,renderMarkdown} from './logic.js';
import {renderPaperHome,mountPaperHome} from './paper-v2.js';
import {renderPaperIndex,mountPaperPage} from './paper-pages.js';
import {mountPrincipleOrbit} from './principle-orbit.js';
import {createLibrary} from './storage.js';
import {renderCategoryArt} from './category-art.js';

const library=createLibrary({getItem:key=>localStorage.getItem(key),setItem:(key,value)=>localStorage.setItem(key,value),removeItem:key=>localStorage.removeItem(key)},structuredClone(principles),categories.map(c=>c.id));
let loadError='';
function refreshLibrary(){const rows=library.list();principles.splice(0,principles.length,...rows);}
try{refreshLibrary();}catch(error){loadError=error.message;}

const main=document.querySelector('main');
const searchDialog=document.querySelector('#search-dialog');
const historyDialog=document.querySelector('#history-dialog');
const searchInput=document.querySelector('#search-input');
const direction=new URLSearchParams(location.search).get('direction')||'a';
if(direction==='b'||direction==='c')document.body.classList.add(`direction-${direction}`);
let category='',sub='',tag='',sort='timeline',query='',activeResult=0,searchMatches=[],returnFocus=null;
let draft=null,unsafeDraft=false;
let disposeHome=()=>{};
let disposePage=()=>{};
let disposeOrbit=()=>{};
function enterPaperPage(){disposePage();disposePage=mountPaperPage(main);}
const categoryName=id=>categories.find(c=>c.id===id)?.name??'';
const date=value=>value.replaceAll('-','.');
const number=p=>String(principles.indexOf(p)+1).padStart(2,'0');
const options=(items,selected='')=>items.map(([value,label])=>`<option value="${e(value)}" ${value===selected?'selected':''}>${e(label)}</option>`).join('');
const allTags=()=>[...new Set(principles.flatMap(p=>p.tags))];
const categoryOptions=()=>[['','全部分类'],...categories.map(c=>[c.id,c.name])];
const deleteIcon='<svg class="delete-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg>';

const studioPaths={
  back:'<path d="m10 5-7 7 7 7M3 12h18"/>',
  pen:'<path d="m15 4 5 5M4 20l5-1L21 7l-5-5L4 14Z"/>',
  save:'<path d="M5 3h12l4 4v14H3V3ZM7 3v6h10V3M7 21v-8h10v8"/>',
  split:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M12 4v16"/>',
  eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  export:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>'
};
const studioIcon=name=>`<svg class="button-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${studioPaths[name]}</svg>`;

function home(){
  category='';sub='';tag='';query='';
  document.body.classList.add('paper-home');
  main.innerHTML=renderPaperHome(new URLSearchParams(location.search).get('typeface'));
  disposeHome=mountPaperHome(main.querySelector('.paper-scene'));
}
function index(){
  disposeOrbit();disposeOrbit=()=>{};
  main.innerHTML=renderPaperIndex({categories,category,sub,query,tag,sort,allTags:allTags(),records:principles});
  updateList();
  main.querySelectorAll('[data-category]').forEach(b=>b.addEventListener('click',()=>{category=b.dataset.category;sub='';index();window.scrollTo(0,0);main.querySelector(`[data-category="${CSS.escape(category)}"]`).focus({preventScroll:true});}));
  main.querySelectorAll('[data-sub]').forEach(b=>b.addEventListener('click',()=>{const selectedSub=b.dataset.sub;sub=sub===selectedSub?'':selectedSub;index();main.querySelector(`[data-sub="${CSS.escape(selectedSub)}"]`).focus({preventScroll:true});}));
  main.querySelector('[data-back-categories]')?.addEventListener('click',()=>{category='';sub='';tag='';query='';index();window.scrollTo(0,0);main.querySelector('[data-category]')?.focus({preventScroll:true});});
  main.querySelector('.local-query')?.addEventListener('input',event=>{query=event.target.value;updateList();});
  main.querySelector('#index-tag')?.addEventListener('change',event=>{tag=event.target.value;updateList(true);});
  main.querySelector('#index-sort')?.addEventListener('change',event=>{sort=event.target.value;updateList(true);});
  enterPaperPage();
}
function updateList(animate=false){
  if(!main.querySelector('#principle-list'))return;
  disposeOrbit();
  const rows=matchPrinciples({category,sub,tag,sort:sort==='timeline'?'created':sort,query});
  if(sort==='timeline')rows.reverse();
  document.querySelector('#principle-list').innerHTML=rows.length?rows.map((p,i)=>`<article class="principle-row" data-principle-id="${e(p.id)}"><span class="row-number">${String(i+1).padStart(2,'0')}</span><span class="row-emblem" aria-hidden="true">${renderCategoryArt(p.category)}</span><a class="principle-open" href="#/principle/${e(p.id)}" aria-label="阅读：${e(p.title)}"><h2>${highlight(p.title,query)}</h2><p class="core">${highlight(p.core,query)}</p><span class="row-arrow" aria-hidden="true">↗</span></a><div class="row-actions"><div class="row-meta"><span>${e(categoryName(p.category))} / ${e(p.sub)}</span><span>${e(p.tags.slice(0,2).join('、'))}</span><time datetime="${sort==='updated'?p.updated:p.created}">${date(sort==='updated'?p.updated:p.created)}</time></div><button type="button" class="delete-trigger" data-delete="${e(p.id)}" aria-label="删除原则：${e(p.title)}">${deleteIcon}删除</button></div></article>`).join(''):'<p class="empty" tabindex="-1">还没有匹配的想法。<small>换一个关键词，或试着选择其他分类和标签。</small></p>';
  disposeOrbit=mountPrincipleOrbit(main.querySelector('#principle-list'));
  if(animate&&window.gsap&&!matchMedia('(prefers-reduced-motion: reduce)').matches)gsap.from(main.querySelector('.orbit-stage'),{y:7,opacity:.5,duration:.25,clearProps:'transform,opacity'});
}
function detail(id){
  const p=principles.find(p=>p.id===id);
  if(!p){main.innerHTML='<section class="page paper-empty"><div class="empty-sheet"><h1>这条原则不存在。</h1><p>可以回到索引，继续翻阅已有的想法。</p><a class="text-button" href="#/index">返回索引 ↗</a></div></section>';enterPaperPage();return;}
  main.innerHTML=`<section class="page paper-reading">
    <div class="reading-head"><a href="#/index" class="crumb">← ${e(categoryName(p.category))} / ${e(p.sub)}</a><div><button class="text-button history-trigger">修订历史</button><a class="text-button edit-principle" href="#/write/${p.id}">编辑 ↗</a><button type="button" class="delete-trigger" data-delete="${e(p.id)}">${deleteIcon}删除原则</button></div></div>
    <article class="reading-essay">
      <header class="essay-cover">
        <div class="essay-folio"><span>原则档案 / ${number(p)}</span><span>修订于 <time datetime="${e(p.updated)}">${date(p.updated)}</time></span></div>
        <div class="essay-intro"><div class="essay-title"><span class="essay-category">${e(categoryName(p.category))} / ${e(p.sub)}</span><h1>${e(p.title)}</h1>${p.core?`<p class="essay-lead">${e(p.core)}</p>`:''}</div><div class="essay-art" aria-hidden="true">${renderCategoryArt(p.category)}</div></div>
      </header>
      <div class="essay-page"><div class="essay-body">${renderMarkdown(p.body??[p.argument,p.background,p.scenes,p.limits].filter(Boolean).join('\n\n'))}</div>
        <details class="reading-records"><summary>关联与记录</summary><div class="record-metadata"><span>${e(categoryName(p.category))} / ${e(p.sub)}</span><span>创建 ${date(p.created)} / 修订 ${date(p.updated)}</span></div><div class="tag-list">${p.tags.map(t=>`<a href="#/index" class="tag-link" data-tag="${e(t)}">${e(t)}</a>`).join('')}</div><div class="related">${p.related.map(r=>{const related=principles.find(item=>item.id===r.id);return related?`<a href="#/principle/${related.id}">${e(related.title)}<small>${e(r.type)} ↗</small></a>`:'';}).join('')}</div></details>
      </div>
    </article>
  </section>`;
  enterPaperPage();
}
function editor(id){
  const p=principles.find(p=>p.id===id);
  if(id&&!p){detail(id);return;}
  let draftMessage='草稿自动保存';
  if(!draft||draft.id!==id){
    draft={id,revision:p?.revision||'',title:p?.title||'',core:p?.core||'',category:p?.category||category||'relations',sub:p?.sub||'',tags:p?.tags.join('、')||'',body:p?(p.body??[p.argument,p.background,p.scenes,p.limits].filter(Boolean).join('\n\n')):''};
    try{const saved=library.readDraft(id);if(saved){draft=saved;draftMessage='已恢复草稿';}}catch{draftMessage='草稿无法读取，请先导出备份，避免清除浏览器数据。';}
    if(!draft.sub)draft.sub=categories.find(c=>c.id===draft.category)?.children[0]||'';
  }
  const selected=categories.find(c=>c.id===draft.category);
  main.innerHTML=`<section class="page paper-writing">
    <div class="editor-head">
      <div class="editor-heading"><span class="studio-emblem" aria-hidden="true">${studioIcon('pen')}</span><div><span class="studio-title">写作工作台</span><p id="draft-status" role="status">${e(draftMessage)}</p></div></div>
      <div class="editor-actions"><a class="text-button" href="${id?'#/principle/'+id:'#/index'}">${studioIcon('back')}<span>${id?'返回阅读':'返回目录'}</span></a><button class="solid-button save-principle">${studioIcon('save')}<span>保存原则</span></button></div>
    </div>
    <p class="save-error" role="alert" hidden></p>
    <div class="editor-layout">
      <aside class="editor-sidebar"><h1>${id?'再想一遍。':'写下此刻。'}</h1>
        <details class="editor-metadata" ${matchMedia('(max-width:850px)').matches?'':'open'}><summary>分类与标签</summary><div class="editor-fields"><div><label for="editor-category">主要分类</label><select id="editor-category">${options(categories.map(c=>[c.id,c.name]),draft.category)}</select></div><div><label for="editor-sub">二级分类</label><select id="editor-sub">${options(selected.children.map(c=>[c,c]),draft.sub)}</select></div><div class="tags-field"><label for="editor-tags">关键词标签</label><input id="editor-tags" value="${e(draft.tags)}" placeholder="用顿号分隔"></div></div></details>
        <div class="editor-art" aria-hidden="true">${renderCategoryArt(draft.category)}</div>
      </aside>
      <div class="editor-workspace">
        <div class="editor-title-panel"><div class="editor-field-group"><label class="field-label" for="principle-title">原则标题</label><textarea id="principle-title" class="title-input" rows="1" aria-required="true" placeholder="为这个想法，写一个标题。">${e(draft.title)}</textarea></div><div class="editor-field-group"><label class="field-label" for="principle-core">一句话核心观点</label><textarea id="principle-core" class="core-input" rows="1" placeholder="用一句话，说清核心观点。">${e(draft.core)}</textarea></div></div>
        <div class="editor-toolbar"><div class="editor-tabs" role="tablist" aria-label="编辑视图"><button role="tab" data-mode="split" aria-selected="true">${studioIcon('split')}<span>对照</span></button><button role="tab" data-mode="edit" aria-selected="false">${studioIcon('pen')}<span>写作</span></button><button role="tab" data-mode="preview" aria-selected="false">${studioIcon('eye')}<span>预览</span></button></div></div>
        <div class="editor-panes"><div class="writing-pane"><label for="markdown-body">${studioIcon('pen')}原文</label><textarea id="markdown-body" spellcheck="false" aria-required="true" placeholder="写下你的理解、经历，以及仍待思考的部分…">${e(draft.body)}</textarea></div><div class="preview-pane"><span class="preview-label">${studioIcon('eye')}阅读预览</span><div class="markdown-preview"></div></div></div>
        <div class="editor-foot"><span id="word-count"></span><button class="text-button export-library">${studioIcon('export')}导出 JSON 备份 ↗</button></div>
      </div>
    </div>
  </section>`;
  const update=()=>{main.querySelector('.markdown-preview').innerHTML=renderMarkdown(draft.body)||'<p class=preview-empty>你的文字会在这里展开。</p>';main.querySelector('#word-count').textContent=`${draft.body.replace(/\s/g,'').length} 字符`;};update();
  main.querySelector('#markdown-body').addEventListener('input',event=>{draft.body=event.target.value;update();saveDraft();});
  for(const [field,key] of [['principle-title','title'],['principle-core','core'],['editor-tags','tags']])main.querySelector('#'+field).addEventListener('input',event=>{draft[key]=event.target.value;saveDraft();});
  main.querySelector('#editor-category').addEventListener('change',event=>{draft.category=event.target.value;draft.sub=categories.find(c=>c.id===draft.category).children[0];const child=main.querySelector('#editor-sub');child.innerHTML=options(categories.find(c=>c.id===draft.category).children.map(c=>[c,c]),draft.sub);main.querySelector('.editor-art').innerHTML=renderCategoryArt(draft.category);saveDraft();});
  main.querySelector('#editor-sub').addEventListener('change',event=>{draft.sub=event.target.value;saveDraft();});
  main.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>setEditorMode(b.dataset.mode)));
  main.querySelector('.save-principle').addEventListener('click',savePrinciple);
  setEditorMode(matchMedia('(max-width:850px)').matches?'edit':'split');
  main.querySelectorAll('[role=tab]').forEach(tab=>tab.addEventListener('keydown',event=>{if(!['ArrowRight','ArrowLeft','Home','End'].includes(event.key))return;event.preventDefault();const tabs=[...main.querySelectorAll('[role=tab]')];let index=tabs.indexOf(tab);index=event.key==='Home'?0:event.key==='End'?tabs.length-1:(index+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;setEditorMode(tabs[index].dataset.mode);tabs[index].focus();}));
  enterPaperPage();
}
function storageMessage(error){return error.name==='QuotaExceededError'?'本机存储空间不足，未完成保存。请先导出备份；当前编辑仍在页面中。':error.message||'保存失败，请检查浏览器是否允许本机存储。';}
function saveDraft(){
  main.querySelector('.save-error').hidden=true;
  try{library.saveDraft(draft);unsafeDraft=false;main.querySelector('#draft-status').textContent='草稿已保存 · '+new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'});}
  catch(error){unsafeDraft=true;main.querySelector('#draft-status').textContent='草稿未保存：'+storageMessage(error);}
}
function savePrinciple(){
  const errorNode=main.querySelector('.save-error');
  try{
    const value=library.save(draft);
    try{library.clearDraft(draft.id);}catch{/* Saved principle remains durable even if draft cleanup fails. */}
    refreshLibrary();draft=null;unsafeDraft=false;category=value.category;sub='';tag='';query='';
    location.hash='#/principle/'+value.id;
  }catch(error){errorNode.textContent=storageMessage(error);errorNode.hidden=false;if(!draft.title.trim())main.querySelector('#principle-title').focus();}
}
function openHistory(){
  const p=principles.find(p=>p.id===location.hash.split('/')[2]);if(!p)return;
  try{
    const history=library.history(p.id);
    historyDialog.querySelector('.muted').textContent=history.length?'':'还没有历史版本。';
    historyDialog.querySelector('.history-list').innerHTML=history.map(({at,value})=>`<li><time>${e(at.includes('T')?new Date(at).toLocaleString('zh-CN',{hour12:false}):at)}</time><h3>${e(value.title)}</h3><details><summary>阅读此版本</summary>${value.core?`<p>${e(value.core)}</p>`:''}${renderMarkdown(value.body??[value.argument,value.background,value.scenes,value.limits].filter(Boolean).join('\n\n'))}</details></li>`).join('');
  }catch(error){historyDialog.querySelector('.muted').textContent=storageMessage(error);historyDialog.querySelector('.history-list').innerHTML='';}
  historyDialog.showModal();
}
function exportLibrary(){
  try{const url=URL.createObjectURL(new Blob([JSON.stringify({...JSON.parse(library.backup()),...(draft?{unsavedDraft:draft}:{})},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='PRINCIPLES-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  catch(error){const status=main.querySelector('#draft-status,.backup-status');if(status)status.textContent=storageMessage(error);}
}
let pendingDelete=null;
function confirmDelete(){
  if(!pendingDelete)return;
  const selected=pendingDelete,fromList=location.hash==='#/index';
  const position=[...main.querySelectorAll('.principle-row')].findIndex(row=>row.dataset.principleId===selected.id);
  try{
    library.remove(selected.id,selected.revision);
    try{library.clearDraft(selected.id);}catch{}
    refreshLibrary();
    if(draft?.id===selected.id){draft=null;unsafeDraft=false;}
    pendingDelete=null;document.querySelector('#delete-dialog').close();
    if(fromList){
      updateList();
      const rows=main.querySelectorAll('.principle-row');
      const target=rows[Math.min(Math.max(0,position),rows.length-1)]?.querySelector('.principle-open')||main.querySelector('.empty');
      target?.focus({preventScroll:true});
      target?.scrollIntoView({block:'nearest',inline:'center',behavior:'instant'});
    }else{
      category=selected.category;sub='';query='';tag='';location.hash='#/index';
    }
  }
  catch(error){document.querySelector('#delete-error').textContent=storageMessage(error);}
}
document.querySelector('#confirm-delete').addEventListener('click',confirmDelete);
document.querySelector('#delete-dialog').addEventListener('close',()=>{if(!document.querySelector('#delete-dialog').open)pendingDelete=null;});
window.addEventListener('storage',event=>{if(event.key==='principles.library.v1'){try{refreshLibrary();if(!location.hash.startsWith('#/write'))render();}catch(error){loadError=storageMessage(error);}}});
function setEditorMode(mode){
  const panel=main.querySelector('.editor-panes');
  panel.className=`editor-panes ${mode==='edit'?'edit-only':mode==='preview'?'preview-only':''}`;panel.id='editor-view';panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby','mode-'+mode);
  main.querySelectorAll('[data-mode]').forEach(b=>{b.id='mode-'+b.dataset.mode;b.setAttribute('aria-controls','editor-view');b.setAttribute('aria-selected',b.dataset.mode===mode);b.tabIndex=b.dataset.mode===mode?0:-1;});
}
function directions(){
  main.innerHTML=`<section class="review-page"><div class="review-intro"><h1>思想，可以有不同的形状。</h1><p>PRINCIPLES / 三种视觉方向<br>推荐 A，已展开为五个可交互页面。</p></div><div class="direction-grid">${[['a','A — 未定稿','以纸张、整行大字与偏轴留白构成封面。目录和正文沿同一阅读轴展开，适合长期积累。'],['b','B — 判断场','拆开字标，以左右位移建立张力。冷白与钴蓝承接实验排版，更鲜明、更外向。'],['c','C — 静夜书','把书名放回页面中央。深色纸面、宋体和安静的停顿，构成更内省的阅读空间。']].map(([d,title,description])=>`<div class="direction-tile tile-${d}"><a class="mini-cover" href="?direction=${d}#/" aria-label="查看${e(title)}首页"><div class="mini-nav"><b>PRINCIPLES</b><span>INDEX　 SEARCH　 +</span></div><div class="mini-title">${d==='b'?'<span>PRIN</span><span>CIPLES</span>':'PRINCIPLES'}</div><div class="mini-sub">记录经验，形成判断，沉淀原则。</div><div class="mini-actions">EXPLORE ↗　 SEARCH ↗</div></a><a class="direction-caption" href="?direction=${d}#/"><h2>${e(title)}${d==='a'?' / 推荐':''}</h2><p>${e(description)}</p><span>打开完整首页 ↗</span></a></div>`).join('')}</div><div class="review-links"><a href="?direction=a#/">A / 首页</a><a href="?direction=a#/index">原则索引</a><a href="?direction=a#/principle/boundary">原则详情</a><a href="?direction=a#/write/boundary">专注编辑</a><a href="?direction=a#/search">搜索界面</a></div></section>`;
}
function render(){
  disposeHome();disposeHome=()=>{};
  disposePage();disposePage=()=>{};
  disposeOrbit();disposeOrbit=()=>{};
  cancelSearchClose();
  document.querySelectorAll('dialog[open]').forEach(dialog=>{dialog.classList.remove('closing');dialog.close();});
  pendingDelete=null;returnFocus=null;
  document.body.classList.remove('paper-home');
  const [,route,id]=(location.hash||'#/').split('/');
  document.querySelector('.index-link').removeAttribute('aria-current');
  if(route==='index'){document.querySelector('.index-link').setAttribute('aria-current','page');index();}
  else if(route==='principle')detail(id);
  else if(route==='write')editor(id);
  else if(route==='directions')directions();
  else if(route==='search'){index();openSearch();}
  else home();
  document.title=`${({index:'原则索引',principle:'原则阅读',write:'写下原则',directions:'设计审阅',search:'搜索原则'})[route]||'个人原则'} — PRINCIPLES`;
  if(loadError&&route){const error=document.createElement('p');error.className='storage-warning';error.setAttribute('role','alert');error.textContent=loadError;main.prepend(error);}
  window.scrollTo(0,0);
}
function openSearch(presetTag=''){
  if(searchDialog.open)return;
  cancelSearchClose();
  returnFocus=document.activeElement;
  document.querySelector('#search-category').innerHTML=options(categoryOptions());
  document.querySelector('#search-tag').innerHTML=options([['','全部标签'],...allTags().map(t=>[t,t])]);
  document.querySelector('#search-tag').value=presetTag;
  searchInput.value='';document.querySelector('#search-sort').value='updated';activeResult=0;
  searchDialog.classList.remove('closing');searchDialog.showModal();updateSearch();searchInput.focus();
}
let searchCloseTimer=0;
function cancelSearchClose(){
  clearTimeout(searchCloseTimer);searchCloseTimer=0;
  searchDialog.removeEventListener('animationend',finishSearchClose);
  searchDialog.classList.remove('closing');
}
function closeSearch(){
  if(!searchDialog.open||searchDialog.classList.contains('closing'))return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){finishSearchClose();return;}
  searchDialog.classList.add('closing');searchDialog.addEventListener('animationend',finishSearchClose);
  // An interrupted animation must not leave the modal blocking the page.
  searchCloseTimer=setTimeout(finishSearchClose,550);
}
function finishSearchClose(event){
  if(event&&event.target!==searchDialog)return;
  cancelSearchClose();if(!searchDialog.open)return;
  searchDialog.close();
  if(location.hash==='#/search')location.hash='#/index';else if(returnFocus?.isConnected)returnFocus.focus();
}
function updateSearch(){
  const q=searchInput.value;
  searchMatches=matchPrinciples({query:q,category:document.querySelector('#search-category').value,tag:document.querySelector('#search-tag').value,sort:document.querySelector('#search-sort').value});
  activeResult=0;
  document.querySelector('#search-feedback').textContent=q?`找到 ${searchMatches.length} 个相连的想法`:'从一个关键词开始，也可以直接阅读。';
  document.querySelector('#search-results').innerHTML=searchMatches.length?searchMatches.map((p,i)=>{
    const relevant=[p.core,p.argument,p.background,p.scenes,p.limits,p.sub,...p.tags].find(t=>q.trim()&&t.includes(q.trim()))||p.core;
    const pos=q.trim()?relevant.indexOf(q.trim()):-1;
    const snippet=relevant.slice(Math.max(0,pos-24),Math.max(0,pos-24)+85);
    return `<button type="button" class="search-result" role="option" id="result-${i}" aria-selected="${i===0}" data-result="${p.id}" tabindex="-1"><h3>${highlight(p.title,q)}</h3><p>${highlight(snippet,q)}</p><small>${highlight(categoryName(p.category)+' / '+p.sub+'　 '+p.tags.join('、'),q)}</small></button>`;
  }).join(''):'<p class="empty">没有找到匹配的原则。<small>试试“边界”“学习”，或者清除筛选。</small></p>';
  setActiveResult(0);
}
function setActiveResult(index){
  if(!searchMatches.length){searchInput.removeAttribute('aria-activedescendant');return;}
  activeResult=(index+searchMatches.length)%searchMatches.length;
  document.querySelectorAll('[data-result]').forEach((b,i)=>b.setAttribute('aria-selected',i===activeResult));
  searchInput.setAttribute('aria-activedescendant','result-'+activeResult);
  document.querySelector('#result-'+activeResult)?.scrollIntoView({block:'nearest'});
}
document.addEventListener('click',event=>{
  if(event.target.closest('.search-trigger'))openSearch();
  if(event.target.closest('.history-trigger'))openHistory();
  if(event.target.closest('.export-library'))exportLibrary();
  const deletion=event.target.closest('[data-delete]');if(deletion){event.preventDefault();pendingDelete=principles.find(p=>p.id===deletion.dataset.delete);if(!pendingDelete)return;document.querySelector('#delete-name').textContent=pendingDelete.title;document.querySelector('#delete-error').textContent='';document.querySelector('#delete-dialog').showModal();return;}
  const indexLink=event.target.closest('.index-link');if(indexLink){category='';sub='';tag='';query='';if(location.hash==='#/index')index();}
  const tagLink=event.target.closest('[data-tag]');if(tagLink){event.preventDefault();openSearch(tagLink.dataset.tag);}
  const result=event.target.closest('[data-result]');if(result){searchDialog.close();location.hash='#/principle/'+result.dataset.result;}
});
document.querySelector('.close-search').addEventListener('click',event=>{event.preventDefault();closeSearch();});
searchDialog.addEventListener('cancel',event=>{event.preventDefault();closeSearch();});
searchDialog.addEventListener('click',event=>{if(event.target===searchDialog){const r=searchDialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)closeSearch();}});
searchInput.addEventListener('input',updateSearch);
for(const id of ['search-category','search-tag','search-sort'])document.querySelector('#'+id).addEventListener('change',updateSearch);
searchInput.addEventListener('keydown',event=>{if(event.isComposing)return;if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();setActiveResult(activeResult+(event.key==='ArrowDown'?1:-1));}if(event.key==='Enter'&&searchMatches[activeResult]){event.preventDefault();searchDialog.close();location.hash='#/principle/'+searchMatches[activeResult].id;}});
document.addEventListener('keydown',event=>{if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='s'&&main.querySelector('.save-principle')){event.preventDefault();savePrinciple();return;}if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();openSearch();}});
window.addEventListener('beforeunload',event=>{if(unsafeDraft){event.preventDefault();event.returnValue='';}});
window.addEventListener('hashchange',()=>{render();if(!searchDialog.open)main.focus({preventScroll:true});});
render();


