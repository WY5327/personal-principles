const KEY='personal-principles.library.v1';
const DRAFT='personal-principles.draft.v1.';
const copy=value=>JSON.parse(JSON.stringify(value));

export function createLibrary(storage,seeds,categoryIds){
  function read(){
    const raw=storage.getItem(KEY);
    if(raw===null)return {version:1,entries:{}};
    let data;
    try{data=JSON.parse(raw);}catch{throw new Error('本机记录无法读取。为保护数据，已停止写入。');}
    if(!data||data.version!==1||!data.entries||Array.isArray(data.entries)||typeof data.entries!=='object')throw new Error('本机记录无法读取。为保护数据，已停止写入。');
    for(const entry of Object.values(data.entries)){
      if(!entry||typeof entry.revision!=='string'||!Array.isArray(entry.history)||(!entry.deleted&&(!entry.value||typeof entry.value.id!=='string'||typeof entry.value.title!=='string'||!Array.isArray(entry.value.tags))))throw new Error('本机记录格式异常，已停止写入。');
    }
    return data;
  }
  function list(){
    const data=read(),rows=new Map(seeds.map(p=>[p.id,copy(p)]));
    for(const [id,entry] of Object.entries(data.entries))entry.deleted?rows.delete(id):rows.set(id,{...copy(entry.value),revision:entry.revision});
    return [...rows.values()];
  }
  function save(draft){
    if(!draft.title.trim())throw new Error('请先写下原则标题。');
    if(!draft.body.trim())throw new Error('请写下对这条原则的展开叙述。');
    if(!categoryIds.includes(draft.category))throw new Error('请选择有效的分类。');
    const data=read(),id=draft.id||crypto.randomUUID(),entry=data.entries[id];
    if((entry?.revision||'')!==(draft.revision||''))throw new Error('这条原则已在另一页面修改。当前草稿已保留，请重新打开最新版本后合并。');
    const previous=entry?.value||seeds.find(p=>p.id===id),now=new Date(),revision=crypto.randomUUID();
    const day=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
    const value={...previous,id,title:draft.title.trim(),core:draft.core.trim(),category:draft.category,sub:draft.sub,tags:[...new Set(draft.tags.split(/[、,，\n]/).map(t=>t.trim()).filter(Boolean))],body:draft.body,argument:draft.body,background:'',scenes:'',limits:'',related:previous?.related||[],created:previous?.created||day,updated:day,createdAt:previous?.createdAt||previous?.created||now.toISOString(),updatedAt:now.toISOString()};
    const history=[...(entry?.history||[])];
    if(previous)history.push({at:entry?.savedAt||previous.updated,value:copy(previous)});
    data.entries[id]={value,revision,savedAt:now.toISOString(),history};
    // A single atomic write: failed storage writes never update the visible collection.
    storage.setItem(KEY,JSON.stringify(data));
    return {...copy(value),revision};
  }
  function remove(id,revision){
    const data=read(),entry=data.entries[id];
    if((entry?.revision||'')!==(revision||''))throw new Error('原则已在另一页面修改，请刷新后再删除。');
    const value=entry?.value||seeds.find(p=>p.id===id);
    data.entries[id]={...entry,value,deleted:true,revision:crypto.randomUUID(),history:entry?.history||[],savedAt:new Date().toISOString()};
    storage.setItem(KEY,JSON.stringify(data));
  }
  return {list,save,remove,
    history:id=>copy(read().entries[id]?.history||[]).reverse(),
    readDraft:id=>{const raw=storage.getItem(DRAFT+(id||'new'));if(!raw)return null;const draft=JSON.parse(raw);if(!draft||!['title','core','body','category','sub','tags'].every(key=>typeof draft[key]==='string')||!categoryIds.includes(draft.category))throw new Error('草稿格式异常');return draft;},
    saveDraft:draft=>storage.setItem(DRAFT+(draft.id||'new'),JSON.stringify(draft)),
    clearDraft:id=>storage.removeItem(DRAFT+(id||'new')),
    backup:()=>JSON.stringify({format:'principles-backup',version:1,exportedAt:new Date().toISOString(),principles:list(),records:read().entries},null,2)
  };
}
