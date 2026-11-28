export const categories = [
  {id:'self',name:'自我与生活',description:'照顾自己，也安排好日常。',children:['习惯与节律','情绪与健康']},
  {id:'learning',name:'学习与知识',description:'让理解发生，让知识留下。',children:['学习方法','阅读与研究']},
  {id:'work',name:'工作与实践',description:'在具体的事情中检验想法。',children:['项目执行','团队合作']},
  {id:'relations',name:'人际与关系',description:'在彼此靠近时，保有各自的空间。',children:['个人边界','沟通与信任']},
  {id:'choices',name:'决策与选择',description:'想清楚代价，再选择方向。',children:['风险与机会','长期规划']},
  {id:'society',name:'社会与制度',description:'理解规则，也审视规则。',children:['公共生活','组织与制度']},
  {id:'resources',name:'金钱与资源',description:'让有限的资源流向值得的地方。',children:['消费与储蓄','时间成本']},
  {id:'world',name:'世界与规律',description:'从现象里寻找可以解释的联系。',children:['因果与证据','科学与哲学']}
];
export const principles = [];
export function matchPrinciples({query='',category='',tag='',sub='',sort='updated'}={}) {
  const terms=query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return principles.filter(p=>{
    const name=categories.find(c=>c.id===p.category)?.name??'';
    const text=[p.title,p.core,p.argument,p.background,p.scenes,p.limits,name,p.sub,...p.tags].join(' ').toLocaleLowerCase();
    return (!category||p.category===category)&&(!tag||p.tags.includes(tag))&&(!sub||p.sub===sub)&&terms.every(t=>text.includes(t));
  }).sort((a,b)=>sort==='title'?a.title.localeCompare(b.title,'zh-CN'):(b[sort+'At']||b[sort]).localeCompare(a[sort+'At']||a[sort]));
}
