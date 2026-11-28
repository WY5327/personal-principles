export function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
export function highlight(value,query) {
  const terms=query.trim().split(/\s+/).filter(Boolean);
  if(!terms.length)return escapeHTML(value);
  const pattern=new RegExp('('+terms.map(t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')','gi');
  return String(value).split(pattern).map((part,i)=>i%2?`<mark>${escapeHTML(part)}</mark>`:escapeHTML(part)).join('');
}
// shortcut: review-only Markdown supports headings, paragraphs, lists and bold; use a full safe renderer in phase 3.
export function renderMarkdown(value) {
  return value.split(/\n\s*\n/).map(block=>{
    const text=escapeHTML(block.trim()).replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>');
    if(!text)return '';
    if(text.startsWith('## '))return `<h2>${text.slice(3)}</h2>`;
    if(text.split('\n').every(line=>line.startsWith('- ')))return `<ul>${text.split('\n').map(line=>`<li>${line.slice(2)}</li>`).join('')}</ul>`;
    return `<p>${text.replace(/\n/g,'<br>')}</p>`;
  }).join('');
}
