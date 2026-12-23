/* 수업 화면에 전달할 공개 자료만 구성한다. 토큰·주문·강사 메모는 포함하지 않는다. */
(function (root) {
  'use strict';
  const copy = (x) => JSON.parse(JSON.stringify(x));
  const Custom = root.DMCustom || (typeof require==='function'?require('./custom-activity.js'):null);
  const keys = ['id','title','sub','goal','english','levels','steps','codes','build','demo','quiz','tips','fixes','rules','settings','coreSteps','missions','starterSteps','resources','required','comparison'];
  function publicBlock(block) {
    const out = {};
    keys.forEach((k) => { if (block[k] !== undefined) out[k] = copy(block[k]); });
    if(block.custom)out.custom=Custom.normalize(block.custom);
    return out;
  }
  function queue(session, blocks) {
    return (session.blocks || []).flatMap((entry, i) => {
      if (entry && entry.note) {const note=Custom.normalize(entry.note);return [{key:'note-'+i,block:{id:'note-'+i,title:note.t,goal:note.d,steps:[],custom:note,guide:String(entry.guide||'')},review:false}];}
      const id = typeof entry === 'string' ? entry : entry.id;
      const overrides=entry && typeof entry==='object' && entry.overrides && typeof entry.overrides==='object'?copy(entry.overrides):null;
      return blocks[id] ? [{ key: id + '-' + i, block: {...publicBlock(blocks[id]),...(overrides||{}),guide:String(entry.guide||'')}, overrides, review: !!entry.review }] : [];
    });
  }
  function entries(items) {
    return items.map(it=>{const entry=it.block.id.startsWith('note-')?{note:Custom.normalize(it.block.custom||{t:it.block.title,d:it.block.goal})}:it.review?{id:it.block.id,review:true}:it.block.id;const extra={};if(it.overrides)extra.overrides=copy(it.overrides);if(it.block.guide)extra.guide=it.block.guide;return Object.keys(extra).length?{...(typeof entry==='string'?{id:entry}:entry),...extra}:entry;});
  }
  function move(items, key, before) {
    const out=items.slice(),i=out.findIndex(it=>it.key===key);
    if(i<0||key===before)return out;
    const [item]=out.splice(i,1),j=before?out.findIndex(it=>it.key===before):out.length;
    out.splice(j<0?out.length:j,0,item);return out;
  }
  function duplicateCustom(item,key,title) {
    if(!item?.block?.id?.startsWith('note-'))throw Error('직접 만든 활동만 복사할 수 있어요.');
    if(!key||key===item.key)throw Error('사본에는 새 식별자가 필요해요.');
    const note=Custom.normalize(copy(item.block.custom||{t:item.block.title,d:item.block.goal||''}));
    note.t=String(title||note.t.slice(0,115)+' (사본)').slice(0,120);
    return {key,block:{id:'note-'+key,title:note.t,goal:note.d,steps:[],custom:note,guide:String(item.block.guide||'')},review:false};
  }
  function editSession(curriculum,venueId,n,blocks,expected) {
    const next=copy(curriculum),session=next.venues.find(v=>v.id===venueId)?.sessions.find(s=>s.n===Number(n));
    if(!session)throw Error('저장할 차시를 찾을 수 없어요.');
    if(JSON.stringify(session.blocks)!==expected)throw Error('교육과정 구성이 바뀌었어요. 새 구성을 확인한 뒤 다시 편집해 주세요.');
    session.blocks=copy(blocks);return next;
  }
  function setLessonOpen(curriculum,venueId,n,open) {
    const next=copy(curriculum),session=next.venues.find(v=>v.id===venueId)?.sessions.find(s=>s.n===Number(n));
    if(!session)throw Error('공개할 차시를 찾지 못했어요.');
    if(open)for(const other of next.venues.find(v=>v.id===venueId).sessions)other.open=false;
    session.open=open===true;return next;
  }
  function preservePublishedAccess(draft,published) {
    const next=copy(draft);
    for(const venue of next.venues)for(const session of venue.sessions){
      const live=published.venues.find(v=>v.id===venue.id)?.sessions.find(s=>s.n===session.n);
      session.open=live?.open===true;
    }
    return next;
  }
  function publishVenue(draft,live,id){
    const next=copy(live),i=next.venues.findIndex(v=>v.id===id);
    const source=draft.venues.find(v=>v.id===id);
    if(!source?.sessions.length)throw Error('한 차시 이상 있어야 게시할 수 있어요.');
    const v=copy(source),old=next.venues[i];
    const active=old?.sessions.find(s=>s.open===true);
    for(const session of v.sessions){
      session.open=active?.n===session.n && old.sessions.length===v.sessions.length;
      delete session.spell;delete session.completedAt;
      for(const entry of session.blocks)if(entry && typeof entry==='object')delete entry.guide;
    }
    if(i<0)next.venues.push(v);else next.venues[i]=v;
    return next;
  }
  function hasChanges(draft,live,id){
    const original=live.venues.find(v=>v.id===id);
    if(!original)return true;
    const current=publishVenue(draft,live,id).venues.find(v=>v.id===id);
    const normalized=v=>JSON.stringify(v,(key,value)=>key==='open'||key==='spellHash'?undefined:value);
    return normalized(current)!==normalized(original);
  }
  function deferActivity(draft,id,n,blocks,expected,index,targetBlocks,targetBase){
    const next=editSession(draft,id,n,blocks,expected);
    const sessions=next.venues.find(v=>v.id===id).sessions;
    const from=sessions.find(s=>s.n===n),to=sessions.find(s=>s.n===n+1);
    if(!to||!from.blocks[index]||JSON.stringify(to.blocks)!==targetBase)throw Error('다음 차시 구성을 확인해 주세요.');
    const [entry]=from.blocks.splice(index,1);
    to.blocks=[entry,...copy(targetBlocks)];
    return next;
  }
  function payload(item, view, session) {
    return { block: publicBlock(item.block), review: !!item.review, session: String(session), view: {
      mode: ['explain','demo','review','mission'].includes(view.mode) ? view.mode : 'explain',
      step: Math.max(0, Number(view.step) || 0), code: Math.max(0, Number(view.code) || 0),
      question: Math.max(0, Number(view.question) || 0), reveal: !!view.reveal,
      level: ['min','basic','chal'].includes(view.level) ? view.level : 'min',
      codes: copy(view.codes || {}),
      hint: {target:[0,1,2,3].includes(view.hint?.target)?view.hint.target:0,visible:[0,1,2,3].map(i=>view.hint?.visible?.[i]===true),seen:[0,1,2,3].map(i=>view.hint?.seen?.[i]===true),seconds:view.hint?.seconds===10?10:5,answer:view.hint?.answer===true,problem:['none','label','room'].includes(view.hint?.problem)?view.hint.problem:'none',rooms:view.hint?.rooms===4?4:1,checked:[0,1,2,3,4].map(i=>view.hint?.checked?.[i]===true)},
      escape: {revealed:[0,1,2,3].map(i=>view.escape?.revealed?.[i]===true),descending:view.escape?.descending===true,answer:view.escape?.answer===true,setup:['ready','name','nested','anchor'].includes(view.escape?.setup)?view.escape.setup:'ready',timed:view.escape?.timed===true,opacity:[0.3,0.7,1].includes(view.escape?.opacity)?view.escape.opacity:0.7,seconds:view.escape?.seconds===10?10:5,phase:['closed','open','elapsed'].includes(view.escape?.phase)?view.escape.phase:'closed'},
      keypad: {code:['0000','2580','8392'].includes(view.keypad?.code)?view.keypad.code:null,input:/^[0-9]{0,8}$/.test(view.keypad?.input||'')?(view.keypad?.input||''):'',open:view.keypad?.open===true,result:['ready','correct','wrong','clear','closed','full'].includes(view.keypad?.result)?view.keypad.result:'ready'},
      compare: Object.fromEntries(['damage','left','right','leftBefore','rightBefore'].map(k=>[k,Number.isFinite(view.compare?.[k])?view.compare[k]:null]))
    }};
  }
  // 저장된 예전 기본 초안만 갱신한다. 사용자가 직접 바꾼 차시 구성은 보존한다.
  function upgradeLesson6(curriculum) {
    const value=copy(curriculum); let changed=false;
    for(const v of value.venues || []) for(const s of v.sessions || []) {
      if(s.n!==6 || s.lesson6Revision===2 || JSON.stringify(s.blocks)!==JSON.stringify(['j6-speed','j6-grow','j6-kill'])) continue;
      s.blocks=['j6-kill','j6-damage','j6-compare','j6-speed','j6-grow','j6-hero','j6-repeat'];
      s.title='체력을 바꾸는 두 발판'; s.lesson6Revision=2; changed=true;
    }
    return {value,changed};
  }
  function courseId(v){return v.courseId||'integrated-12';}
  function courseTitle(v){return v.courseTitle||'종합 12차시';}
  function courses(venues){return [...new Map(venues.map(v=>[courseId(v),{id:courseId(v),title:courseTitle(v)}])).values()];}
  function copyClass(curriculum,sourceId,id,name,expected){
    const source=curriculum.venues.find(v=>v.id===sourceId);
    if(!source)throw Error('복사할 기본안이나 반을 찾을 수 없어요.');
    if(JSON.stringify(source)!==expected)throw Error('원본이 변경됐어요. 최신 내용을 확인한 뒤 다시 복사해 주세요.');
    name=String(name||'').trim();
    if(!name||name.length>80)throw Error('반 이름은 1~80자로 입력해 주세요.');
    if(curriculum.venues.some(v=>courseId(v)===courseId(source)&&v.name===name))throw Error('이 과정에 같은 반 이름이 있어요. 다른 이름을 적어 주세요.');
    if(!/^[a-z0-9-]{1,100}$/.test(id)||curriculum.venues.some(v=>v.id===id))throw Error('새 반 식별자를 다시 만들어 주세요.');
    const next=copy(curriculum),v=copy(source);
    Object.assign(v,{id,name,courseId:courseId(source),courseTitle:courseTitle(source),kind:'class',copiedFrom:sourceId});
    // 새 반은 원본의 공개 이력을 물려받지 않고 전 차시 비공개로 시작한다.
    delete v.libraryOnly;v.sessions.forEach(s=>{s.date=null;s.open=false;delete s.completedAt;for(const e of s.blocks)if(e&&typeof e==='object')delete e.guide;});
    next.venues.push(v);return next;
  }
  const writable=new Set();
  const isTemplate=v=>v?.kind==='template'||v?.libraryOnly===true;
  const locked=v=>isTemplate(v)&&!writable.has(v.id);
  function toggleLock(v){if(locked(v))writable.add(v.id);else writable.delete(v.id);}
  const model = {isTemplate,locked,toggleLock, hasChanges,publishVenue,deferActivity, publicBlock, queue, entries, move, duplicateCustom, editSession, setLessonOpen, preservePublishedAccess, payload, upgradeLesson6,courseId,courseTitle,courses,copyClass };
  if (typeof module !== 'undefined') module.exports = model;
  root.DMClassModel = model;
})(typeof window === 'undefined' ? globalThis : window);
