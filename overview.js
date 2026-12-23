(function(){
'use strict';
const M=window.DMClassModel;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const btn=(a,t,n='')=>`<button type="button" data-board="${a}" data-number="${n}">${esc(t)}</button>`;
const label=v=>({'jump-basic-12':'점프맵 기초','tower-studio-12':'타워 제작','escape-studio-12':'방탈출 게임 만들기'}[v.id]||v.name.replace(/ · 기본안$/,''));
function preview(entry,blocks){
 const b=M.queue({blocks:[entry]},blocks)[0]?.block;if(!b)return;
 const n=b.custom;
 const steps=n?window.DMCustom.steps(n).map(s=>s.split('|').join(' → ')):(b.steps||[]).map(s=>[s.t,s.d,s.code].filter(Boolean).join('\n'));
 const quiz=n?[{q:n.review,why:n.answer}]:b.quiz||[];
 const body=[
  esc(n?.d||b.goal||b.sub),
  steps.map((s,i)=>'<p><b>'+(i+1)+'. </b>'+esc(s)+'</p>').join(''),
  quiz.map(q=>'<p>'+esc(q.q)+'</p><details><summary>답 확인</summary>'+esc([q.o?.[q.a],q.why].filter(Boolean).join(' · '))+'</details>').join(''),
  ['min','basic','chal'].map((k,i)=>'<h3>'+['도움받아 시작','혼자 해 보기','추가 도전'][i]+'</h3>'+esc(n?.[k]||b.levels?.[k]||b.missions?.[k]?.join('\n')||'별도 미션 없음')).join('')
 ];
 const modal=document.createElement('dialog');modal.className='activity-look';modal.setAttribute('aria-label','활동 미리보기');
 modal.innerHTML='<header><div><small>활동 미리보기</small><h2>'+esc(b.title)+'</h2></div>'+btn('close','닫기')+'</header><nav>'+['설명','시범','복습','미션'].map((t,i)=>btn('tab',t,i)).join('')+'</nav><section></section>';
 function tab(i){
  modal.querySelectorAll('nav button').forEach((el,k)=>el.setAttribute('aria-pressed',k===i));
  const pane=modal.querySelector('section');pane.innerHTML=body[i]||'등록된 내용이 없습니다.';pane.scrollTop=0;
 }
 modal.onclick=e=>{const t=e.target.closest('button');if(!t)return;if(t.dataset.board==='close')modal.close();else tab(+t.dataset.number);};
 document.body.append(modal);modal.onclose=()=>modal.remove();tab(0);modal.showModal();
}
function mount(root,{draft,live,blocks,go,mark,library,copy,dirty,manage,pendingPlan}){
 const all=draft.venues,templates=all.filter(M.isTemplate),classes=all.filter(v=>!M.isTemplate(v));
 const published=v=>live.venues.find(x=>x.id===v.id);
 const current=v=>published(v)?.sessions.find(s=>s.open===true);
 let pending=false;
 const retired=draft.retired||[];
 const collection=(state,title)=>{
  const list=retired.filter(x=>x.state===state);
  return `<details class="org-shelf"><summary>${title} · ${list.length}개</summary>${list.map(({venue:v,at})=>`<article data-id="${esc(v.id)}"><strong>${esc(v.name)}</strong><span>${esc(M.courseTitle(v))} · ${v.sessions.filter(s=>s.completedAt).length}/${v.sessions.length}차시 완료 · ${esc(at.slice(0,10))}</span>${btn('restore','운영 목록으로 복원')}${state==='archive'?btn('trash','휴지통으로 이동'):''}</article>`).join('')||'비어 있습니다.'}</details>`;
 };
 function management(v){
  const count=v.sessions.filter(s=>s.completedAt).length;
  return `<div class="org-tools" hidden><b>${esc(v.name)}</b>
    ${btn('rename','기관·반 이름 수정')}${btn('edit','수업 구성 수정')}${btn('copy','새 반으로 복사')}
    ${count?btn('reset','진도 초기화'):draft.progressBackup?.[v.id]?btn('undoReset','초기화 되돌리기'):''}
    ${btn('archive','종강 보관')}${btn('trash','삭제')}
    <small>다음 기수는 새 반으로 복사하세요. 종강 보관과 삭제는 이 반의 게시를 철회합니다.</small></div>`;
 }
 const row=v=>{
  const open=current(v),done=v.sessions.filter(s=>s.completedAt),next=v.sessions.find(s=>!s.completedAt);
  const state=!published(v)?'미게시':open?open.n+'차시 열림':'모두 닫힘';
  return `<article data-id="${esc(v.id)}" class="org-row"><div class="org-data">
  <div><strong>${esc(v.name)}</strong><small>${esc(M.courseTitle(v))}${dirty(v.id)?' · 저장 전':''}</small></div>
  <div><b>${done.length} / ${v.sessions.length}차시 완료</b><progress max="${v.sessions.length}" value="${done.length}"></progress><small>${done.length?'완료한 차시 '+done.map(s=>s.n).join(', '):'완료 기록 없음'}</small></div>
  <div><em class="${open?'on':''}">${state}</em><small>${esc(open?.title||(!published(v)?'PC 초안':'학생 접근 닫힘'))}</small></div>
  <div>${btn('tools','관리')}${btn('record','진도 기록')}${btn('go',open?'열린 수업 보기':next?next.n+'차시 준비':'수업 보기',(open&&v.sessions.find(s=>s.n===open.n)||next||v.sessions[0]).n)}</div></div>
  ${management(v)}<div class="org-log" hidden><p>실제로 마친 차시를 누르면 이 PC에 저장됩니다. 다시 누르면 취소됩니다.</p>${v.sessions.map(s=>`<button data-board="mark" data-number="${s.n}" aria-pressed="${!!s.completedAt}" title="${esc(s.title)}">${s.completedAt?'✓ ':''}${s.n}차시</button>`).join('')}</div></article>`;
 };
 const card=v=>`<article data-id="${esc(v.id)}" data-course-key="${esc(v.id)}"><small>${v.sessions.length}차시 · 활동 ${v.sessions.reduce((a,s)=>a+s.blocks.length,0)}개 · <b data-lock-state>${M.locked(v)?"잠김":"편집 가능"}</b></small><strong>${esc(label(v))}</strong><div>${btn('lock',M.locked(v)?'잠금 해제':'다시 잠그기')}${btn('copy','기관에 복사')}${btn('go','수업 보기',1)}</div><details><summary>차시별 활동 보기</summary>${v.sessions.map(s=>`<h4>${s.n}차시 · ${esc(s.title)}</h4>${s.blocks.map((e,i)=>btn('preview',e.note?.t||e.overrides?.title||blocks[e.id||e]?.title||'활동',s.n+'-'+i)).join('')}`).join('')}</details></article>`;
 root.innerHTML=`<main class="org"><header><div><small>디지털이음　/　수업관리</small><h1>기관별 수업 현황</h1></div><div>${btn('courses','과정 기본안 ↓')}${btn('library','수업 자료실')}${btn('today','오늘 수업 →')}</div></header>
 <div class="org-heading"><h2>기관·반 ${classes.length}개　·　열린 수업 ${classes.filter(current).length}개</h2><span>저장한 진도와 마지막 게시 상태를 표시합니다.</span></div>
 <div role="status"></div>
 <input type="search" id="org-search" aria-label="기관 또는 과정 찾기" placeholder="기관·반 또는 과정 검색"><div class="org-rows"><div class="org-data org-labels"><span>기관 / 과정</span><span>수업 진도</span><span>학생 공개 상태</span><span>수업 관리</span></div>${classes.map(row).join('')}</div>
 <div class="org-shelves">${collection('archive','종강 보관함')}${collection('trash','휴지통')}</div>
 <div class="org-heading"><h2>과정 기본안</h2><span>기본안은 잠금 상태로 시작합니다. 잠금 해제는 현재 탭에서만 유지됩니다.</span></div>
 <div class="org-grid">${templates.map(card).join('')}</div></main>`;
 const status=root.querySelector('[role=status]');
 root.querySelector('#org-search').oninput=e=>{
   const q=e.target.value.trim().toLowerCase();
   for(const r of root.querySelectorAll('.org-row'))r.hidden=!r.querySelector('.org-data>div').textContent.toLowerCase().includes(q);
 };
 root.onclick=async e=>{
   const el=e.target.closest('button[data-board]');if(!el||pending)return;
   const article=el.closest('article'),v=all.find(x=>x.id===article?.dataset.id),a=el.dataset.board,n=el.dataset.number;
   try{
    if(a==='courses')root.querySelector('.org-grid').scrollIntoView({block:'start'});
    if(a==='tools'){const tools=article.querySelector('.org-tools');tools.hidden=!tools.hidden;}
    if(a==='edit')library(v.id);
    if(['rename','archive','trash','restore','reset','undoReset'].includes(a)){
      const target=v||retired.find(x=>x.venue.id===article.dataset.id)?.venue;
      if(!target)return;
      const count=target.sessions.filter(s=>s.completedAt).length;
      const explain={
       reset:'완료 표시만 지웁니다. 수업 내용과 메모는 남습니다. 새 진도를 기록하기 전까지 되돌릴 수 있습니다.',
       undoReset:'초기화 직전 진도를 복원할까요?',
       archive:'종강 보관함으로 옮깁니다. 수업 자료와 진도, 강사 메모를 보존합니다.',
       trash:'휴지통으로 옮깁니다. 휴지통에서 복원할 수 있습니다.',
       restore:'운영 목록에 복원합니다. 학생에게 보여 주려면 다시 게시하세요.'
      };
      let name;
      if(a==='rename'){
        name=prompt('기관·반 이름을 수정하세요. 학생용 이름은 이 반만 게시 후 변경됩니다.',target.name);
        if(!name||name.trim()===target.name)return;
      }else{
        const warning=published(target)&&['archive','trash'].includes(a)?'\n이 반의 학생 주소도 배포 후 닫힙니다.':'';
        if(!confirm(target.name+' · '+count+'/'+target.sessions.length+'차시 완료\n'+explain[a]+warning))return;
      }
      pending=true;root.inert=true;status.textContent='처리 중…';
      try{await manage(target.id,a,name);}finally{root.inert=false;}
      const notice=document.querySelector('#org-root [role=status]');
      if(notice)notice.textContent=target.name+' · '+({rename:'이름을 수정했어요. 학생 화면은 이 반만 게시 후 반영됩니다.',archive:'종강 보관 완료',trash:'휴지통으로 이동했어요.',restore:'비공개 초안으로 복원했어요.',reset:'진도만 초기화했어요.',undoReset:'진도를 복원했어요.'})[a];
    }
    if(a==='today')location.hash='teacher';
    if(a==='library')library();
    if(a==='go')go(v.id,+n);
    if(a==='record'){const log=article.querySelector('.org-log');log.hidden=!log.hidden;}
    if(a==='preview'){const [sn,i]=n.split('-');preview(v.sessions.find(s=>s.n===+sn).blocks[+i],blocks);}
    if(a==='lock'){
      if(!M.locked(v)&&(dirty(v.id)||pendingPlan(v)))throw Error('저장 전 편집이 있습니다. 오늘 수업에서 저장한 뒤 잠가 주세요.');
      if(M.locked(v)&&!confirm(v.name+' 원본을 이 탭에서 수정할까요? 기관 수업은 복사해서 쓰는 것을 권장합니다.'))return;
      M.toggleLock(v);article.querySelector('[data-lock-state]').textContent=M.locked(v)?'잠김':'편집 가능';el.textContent=M.locked(v)?'잠금 해제':'다시 잠그기';status.textContent=v.name+(M.locked(v)?' · 잠금':' · 편집 가능');
    }
    if(a==='mark'){
      pending=true;status.textContent='진도 저장 중…';
      const updated=await mark(v.id,+n);
      const changed=updated.sessions.find(s=>s.n===+n);
      v.sessions.find(s=>s.n===+n).completedAt=changed.completedAt;
      article.outerHTML=row(v);const fresh=[...root.querySelectorAll('.org-row')].find(r=>r.dataset.id===v.id);
      fresh.querySelector('.org-log').hidden=false;
      fresh.querySelector('[data-number="'+n+'"][data-board=mark]').focus({preventScroll:true});
      status.textContent=v.name+' · '+n+'차시 '+(v.sessions.find(s=>s.n===+n).completedAt?'완료 기록 저장':'완료 기록 취소');
    }
    if(a==='copy'){
      if(dirty(v.id)||pendingPlan(v))throw Error('원본의 편집 내용을 먼저 저장해 주세요.');
      const name=prompt(v.name+'을 복사할 기관·반 이름을 입력하세요.');if(!name?.trim())return;
      pending=true;const result=await copy(v.id,'class-'+crypto.randomUUID(),name.trim(),JSON.stringify(v));go(result.id,1);
    }
   }catch(error){status.textContent=error.message;}finally{pending=false;}
 };
}
window.DMOverview={mount,preview};
})();
