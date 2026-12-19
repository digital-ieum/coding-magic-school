(function () {
  'use strict';
  const M = window.DMClassModel;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const modes = {explain:'설명', demo:'시범', review:'복습', mission:'추가 미션'};
  const levels = {min:'도움받아 시작',basic:'혼자 해 보기',chal:'새롭게 도전'};
  let ctx, host, venue, session, items = [], selected = 0, currentKey = '', channel, popup, screenPayload, screenChannel;
  let view = freshView(), cleanups = [], projected = false, originalSignature = '';
  const room = 'dm-class-' + Math.random().toString(36).slice(2);
  function freshView() { return {mode:'explain',step:0,code:0,question:0,reveal:false,level:'min',codes:{},compare:{}}; }
  const button = (text, action, value='', active=false) => '<button class="btn '+(active?'':'ghost')+'" data-class="'+action+'" data-value="'+esc(value)+'"'+(active?' aria-pressed="true"':'')+'>'+esc(text)+'</button>';
  const list = (a) => '<ol class="class-actions">'+(a||[]).map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol>';
  function stopMedia() { cleanups.forEach(f=>f()); cleanups=[]; }
  function dispose() { stopMedia(); host=null; }
  function data() { const item=items[selected]; return item ? M.payload(item,view,session.n+'차시 · '+session.title) : null; }
  function send() { const p=data(); if(p && channel) channel.postMessage({type:'show',payload:p}); }
  function connect() {
    if(channel || !window.BroadcastChannel) return;
    channel=new BroadcastChannel(room);
    channel.onmessage=e=>{ if(e.data?.type==='ready') send(); };
  }
  function setSession(n) {
    session=venue.sessions.find(s=>s.n===Number(n)) || venue.sessions[0];
    if(!session) { items=[]; return; }
    currentKey=venue.id+':'+session.n;
    originalSignature=JSON.stringify(session.blocks);
    items=M.queue(session,ctx.blocks); selected=0; view=freshView();
  }
  function mount(el, context) {
    ctx=context; host=el; connect();
    const curriculum=ctx.draft || ctx.curriculum;
    venue=curriculum.venues.find(v=>v.id===(venue?.id || ctx.venue)) || curriculum.venues[0];
    const next=venue.sessions.find(s=>venue.id+':'+s.n===currentKey);
    if(!next) setSession(venue.sessions[0]?.n);
    else if (JSON.stringify(next.blocks)!==originalSignature) setSession(next.n);
    else session=next;
    draw();
  }
  function publicResources(b) {
    return (b.resources||[]).map(r=>/^https:\/\/|^assets\//.test(r.url)?'<a class="btn ghost" href="'+esc(r.url)+'" target="_blank" rel="noopener">'+esc(r.label)+'</a>':'').join('');
  }
  function stageHTML(p) {
    if(!p) return '<p>교육과정 편집에서 활동을 넣어 주세요.</p>';
    const b=p.block,v=p.view,steps=b.steps||[],q=(b.quiz||[])[v.question];
    let body='';
    if(v.mode==='explain') {
      const st=steps[v.step-1];
      body='<div class="class-kicker">'+(st?'따라 하기 '+v.step+' / '+steps.length:'오늘의 성공')+'</div><h2>'+esc(st?st.t:b.title)+'</h2><p class="class-lead">'+esc(st?st.d:(b.levels?.min || b.goal))+'</p>';
      if(!st) body+='<p>'+esc(b.goal||'')+'</p>'+(b.english?'<div class="class-hint">'+esc(b.english)+'</div>':'');
      if(st?.code) body+='<pre class="class-focus-code"><code>'+esc(st.code)+'</code></pre>';
      if(b.comparison==='health') body+=DMHealthCompare.render({},false);
      if(b.build) body+='<div class="class-build"></div>';
      if(st && b.coreSteps && v.step>b.coreSteps) body+='<p class="class-kicker">기본 성공 후 골라 하는 활동</p>';
    } else if(v.mode==='demo') {
      body='<div class="class-kicker">결과를 예상하고 실행해 봐요</div><h2>'+esc(b.title)+'</h2>';
      if(b.comparison==='hint') body+=DMHint.render(v.hint,b.id.replace('e9-',''));
      else if(b.comparison==='escape') body+=DMEscape.render(v.escape,b.id.replace('e8-',''));
      else if(b.comparison==='keypad') body+=DMKeypad.render(v.keypad,b.id==='e7-quiz'?'8392':'0000');
      else if(b.comparison==='health') body+=DMHealthCompare.render(v.compare,true);
      else if(b.codes?.length) {
        const code=b.codes[Math.min(v.code,b.codes.length-1)];
        body+='<p>'+esc(code.name)+' · 넣는 곳: '+esc(code.where)+'</p><div class="class-sim"></div><p class="class-caption">이 화면은 이해를 돕는 시뮬레이션이에요. 만든 작품은 Roblox Studio에서 Play로 확인해요.</p>';
      } else if(b.demo) body+='<div class="class-demo"></div>';
      else if(b.build) body+='<div class="class-build"></div>';
      else body+='<p class="class-lead">Roblox Studio에서 함께 확인해요.</p>'+list(steps.map(s=>s.t+' — '+s.d));
    } else if(v.mode==='review') {
      body='<div class="class-kicker">잠깐 복습 · 먼저 생각해 봐요</div><h2>'+esc(q?q.q:'내가 바꾼 것과 결과를 말해 볼까요?')+'</h2>';
      if(q) body+='<ol class="class-options">'+q.o.map((o,i)=>'<li'+(v.reveal&&i===q.a?' class="class-answer"':'')+'>'+esc(o)+'</li>').join('')+'</ol>'+(v.reveal?'<div class="class-hint">정답: '+esc(q.o[q.a])+' · '+esc(q.why||'')+'</div>':'<p>속으로 고르거나 손가락으로 번호를 표시해요.</p>');
      else body+='<p class="class-lead">'+esc(b.levels?.min||b.goal||'오늘 만든 결과를 확인해요.')+'</p><p>어디를 바꿨나요? 결과는 어떻게 달라졌나요?</p>';
    } else {
      const level=v.level, mission=b.missions?.[level];
      body='<div class="class-kicker">'+esc(levels[level])+'</div><h2>'+esc(b.levels?.[level]||b.title)+'</h2>';
      body+=list(mission || (level==='min'?(b.starterSteps||['오늘의 성공 목표부터 확인해요.','선생님과 첫 단계를 함께 하고, 결과를 실행해 봐요.']):level==='basic'?['따라 하기를 보며 내 작품에 적용해요.','실행해 보고 잘 된 점 하나를 찾아요.']:['바꿀 것 하나를 고르고 결과를 먼저 예상해요.','한 번에 하나씩 바꾸고 실행해요.','어느 결과가 내 작품에 더 잘 맞는지 설명해요.']));
      body+='<div class="class-hint">각자 자기 작품에서 해요. 막히면 선생님께 알려 주세요.</div>'+publicResources(b);
    }
    return '<div class="class-stage-head">'+esc(p.session)+(p.review?' · 지난 활동 다시 보기':'')+'</div>'+body;
  }
  function mountMedia(root,p,onChange) {
    if(!p) return;
    const b=p.block,v=p.view;
    const sim=root.querySelector('.class-sim');
    if(sim && window.DMSim) {
      const i=Math.min(v.code,b.codes.length-1), key=b.id+':'+i;
      const m=DMSim.mount(sim,v.codes[key]||b.codes[i].code,{onChange:c=>{v.codes[key]=c;if(onChange)onChange(key,c);}});
      cleanups.push(()=>m.stop());
    }
    const build=root.querySelector('.class-build');
    if(build && window.DMBuild) { DMBuild.mount(build,b); build.go(v.mode==='demo'?(b.build.steps.length-1):Math.max(0,v.step-1)); }
    const demo=root.querySelector('.class-demo');
    if(demo && window.DMDemo?.[b.demo]) DMDemo[b.demo](demo);
  }
  function draw() {
    if(!host?.isConnected) return;
    stopMedia();
    const p=data(),b=p?.block,vs=ctx.draft?.venues||ctx.curriculum.venues;
    host.innerHTML='<section class="class-console"><div class="class-heading"><div><p class="class-kicker">민영쌤의 수업 도구</p><h1>오늘 수업</h1><p>설명, 시범, 복습, 미션을 필요한 순간에 골라 보여 주세요.</p></div><a class="btn ghost" href="#teacher-edit">교육과정 편집·저장</a></div>'+
      '<div class="class-toolbar"><label>장소 <select data-class-select="venue">'+vs.map(v=>'<option value="'+esc(v.id)+'"'+(v.id===venue.id?' selected':'')+'>'+esc(v.name)+'</option>').join('')+'</select></label><label>오늘 차시 <select data-class-select="session">'+venue.sessions.map(s=>'<option value="'+s.n+'"'+(s.n===session?.n?' selected':'')+'>'+s.n+'차시 · '+esc(s.title)+'</option>').join('')+'</select></label>'+button('이 화면 크게 보여주기','project')+button('학생용 창 열기','window')+'<a class="btn ghost" href="?student=1#home" target="_blank" rel="noopener">실제 학생 화면 확인</a></div>'+
      '<p class="small">수업 중 선택·순서 변경은 지금 진행에만 적용돼요. 학생용 창은 같은 PC의 확장 화면에 옮겨 사용해요. 학생 PC에 자동 전송되는 기능은 아니에요.</p><p id="class-message" role="status"></p>'+
      '<div class="class-layout"><aside class="class-queue"><h2>오늘의 순서</h2>'+items.map((it,i)=>'<div class="class-queue-row '+(i===selected?'selected':'')+'">'+button((i+1)+'. '+(it.review?'복습 · ':'')+it.block.title,'select',i,i===selected)+(it.block.required===false?'<small>'+esc(it.block.required===false?'선택 활동':'')+'</small>':'')+'<div>'+button('위로','up',i)+button('아래로','down',i)+'</div></div>').join('')+
      '<label>지난 활동 다시 꺼내기<select data-class-select="review"><option value="">복습할 활동 선택</option>'+Object.values(ctx.blocks).filter(x=>x.status==='done').map(x=>'<option value="'+esc(x.id)+'">'+esc(x.title)+'</option>').join('')+'</select></label>'+button('원래 차시 구성으로','reset')+'</aside><div class="class-work"><div class="class-tabs" role="group" aria-label="수업 화면 종류">'+Object.entries(modes).map(([k,t])=>button(t,'mode',k,view.mode===k)).join('')+'</div>'+
      controls(b)+'<section class="class-stage" aria-label="아이들에게 보여줄 내용">'+stageHTML(p)+'</section>'+privateNotes(b)+'</div></div></section>';
    host.onclick=handle;
    host.onchange=e=>{
      const type=e.target.dataset.classSelect;
      if(type==='venue'){venue=vs.find(v=>v.id===e.target.value);setSession(venue.sessions[0]?.n);}
      else if(type==='session')setSession(e.target.value);
      else if(type==='review' && e.target.value){const block=ctx.blocks[e.target.value];items.splice(selected+1,0,{key:'review-'+Date.now(),block:M.publicBlock(block),review:true});selected++;view=freshView();view.mode='review';}
      else return;
      draw();send();
    };
    mountMedia(host.querySelector('.class-stage'),p,(k,c)=>{view.codes[k]=c;send();});
  }
  function privateNotes(b) {
    if(!b)return '';
    if(!ctx.owner)return '<div class="class-private"><p>수업 진행은 바로 사용할 수 있어요. 비공개 강사 메모와 정답을 보려면 <a href="#teacher-edit">GitHub에 연결</a>해 주세요.</p></div>';
    const n=ctx.notes[b.id]||{};
    const part=(title,a)=>a?.length?'<h3>'+title+'</h3>'+list(a):'';
    return '<details class="class-private"><summary>강사 메모 · 학생용 창에 표시되지 않아요</summary>'+part('수업 전 점검',n.check)+part('순회 포인트',n.watch)+(n.qa?.length?'<h3>강사용 문항과 정답</h3>'+list(n.qa.map(q=>q.q+' → '+q.o[q.a])):'')+'<p>확장 화면이 없으면 위의 ‘이 화면 크게 보여주기’를 사용하세요.</p></details>';
  }
  function controls(b) {
    if(!b)return '';
    let s='';
    if(view.mode==='explain') s=button('목표','step',0,view.step===0)+(b.steps||[]).map((st,i)=>button((i+1)+'. '+st.t,'step',i+1,view.step===i+1)).join('');
    if(view.mode==='demo' && !['health','escape','hint'].includes(b.comparison)) s=(b.codes||[]).map((c,i)=>button(c.name,'code',i,view.code===i)).join('')+(b.codes?.length?button('실행·멈춤','command','play')+button('밟으러 가기','command','walk'):'');
    if(view.mode==='review') s=(b.quiz||[]).map((_,i)=>button((i+1)+'번','question',i,view.question===i)).join('')+(b.quiz?.length?button(view.reveal?'정답 가리기':'정답 보여주기','answer'):'');
    if(view.mode==='mission')s=Object.entries(levels).map(([k,t])=>button(t,'level',k,view.level===k)).join('');
    return '<div class="class-controls">'+s+'</div>';
  }
  function handle(e) {
    const target=e.target.closest('[data-class]');if(!target)return;
    const a=target.dataset.class,v=target.dataset.value;
    if(a==='project'){project();return;}
    if(a==='window'){
      if(!window.BroadcastChannel){document.querySelector('#class-message').textContent='이 브라우저는 별도 창 연결을 지원하지 않아요. 이 화면 크게 보여주기를 사용해 주세요.';return;}
      if(popup && !popup.closed)popup.focus(); else popup=window.open(location.pathname+'#screen/'+room,'school-'+room);
      document.querySelector('#class-message').textContent=popup?'학생용 창을 열었어요. 보여줄 화면으로 옮겨 주세요.':'새 창이 차단됐어요. 팝업을 허용하거나 이 화면 크게 보여주기를 사용해 주세요.';send();return;
    }
    if(a==='close'){closeProjection();return;}
    if(a==='command'){command(projected?document.querySelector('#class-projector'):host,v);channel?.postMessage({type:'command',action:v});return;}
    if(a==='select'){selected=Number(v);view=freshView();}
    else if(a==='up'||a==='down'){const i=Number(v),j=i+(a==='up'?-1:1);if(j<0||j>=items.length)return;const active=items[selected];[items[i],items[j]]=[items[j],items[i]];selected=items.indexOf(active);}
    else if(a==='reset'){setSession(session.n);}
    else if(a==='mode'){view.mode=v;view.reveal=false;}
    else if(a==='step'||a==='code'||a==='question'){view[a]=Number(v);view.reveal=false;}
    else if(a==='answer')view.reveal=!view.reveal;
    else if(a==='level')view.level=v;
    else if(a==='compare')view.compare=DMHealthCompare.next(view.compare,v);
    else if(a==='escape')view.escape=DMEscape.next(view.escape,v);
    else if(a==='hint')view.hint=DMHint.next(view.hint,v);
    else if(a==='keypad')view.keypad=DMKeypad.next(view.keypad,v,items[selected].block.id==='e7-quiz'?'8392':'0000');
    else return;
    const scrollRoot=projected?document.querySelector('#class-projector'):document.scrollingElement;
    const scrollTop=scrollRoot?.scrollTop;
    if(projected)project(!['compare','keypad','escape','hint'].includes(a));else draw();
    if(['compare','keypad','escape','hint'].includes(a)){
      if(scrollRoot)scrollRoot.scrollTop=scrollTop;
      const root=projected?document.querySelector('#class-projector'):host;
      const next=root?.querySelector('[data-class="'+a+'"][data-value="'+v+'"]');
      if(next&&!next.disabled)next.focus({preventScroll:true});
    }
    send();
  }
  function command(root,action) { if(!['play','walk'].includes(action))return;root?.querySelector('.class-sim [data-a="'+action+'"]')?.click(); }
  function project(focus=true) {
    stopMedia();projected=true;
    let el=document.querySelector('#class-projector');
    if(!el){el=document.createElement('div');el.id='class-projector';el.setAttribute('role','dialog');el.setAttribute('aria-label','수업 크게 보기');el.setAttribute('aria-modal','true');document.body.appendChild(el);}
    document.querySelector('#app').inert=true;document.querySelector('header').inert=true;
    document.body.classList.add('class-projecting');
    const p=data();
    el.innerHTML='<div class="class-project-toolbar">'+Object.entries(modes).map(([k,t])=>button(t,'mode',k,view.mode===k)).join('')+button('수업 도구로 돌아가기','close')+'</div>'+controls(p?.block)+'<section class="class-stage">'+stageHTML(p)+'</section>';
    el.onclick=handle;mountMedia(el,p,(k,c)=>{view.codes[k]=c;send();});if(focus)el.querySelector('button')?.focus();
  }
  function closeProjection() {if(!projected)return;stopMedia();projected=false;document.querySelector('#class-projector')?.remove();document.querySelector('#app').inert=false;document.querySelector('header').inert=false;document.body.classList.remove('class-projecting');draw();host?.querySelector('[data-class="project"]')?.focus();}
  function screen(el,key) {
    stopMedia();document.body.classList.add('class-screen');
    el.innerHTML='<main class="class-screen-wait"><h1>수업 화면을 기다리고 있어요</h1><p>강사 창에서 활동과 설명·시범·복습·미션을 선택해 주세요.</p></main>';
    if(!window.BroadcastChannel){el.innerHTML='<p>별도 창 연결을 지원하지 않는 브라우저예요. 강사 창의 크게 보기를 사용해 주세요.</p>';return;}
    screenChannel?.close();screenChannel=new BroadcastChannel(key);
    screenChannel.onmessage=e=>{
      const m=e.data;
      if(m?.type==='command'){command(el,m.action);return;}
      if(m?.type!=='show'||!m.payload?.block)return;
      stopMedia();screenPayload=m.payload;
      el.innerHTML='<main class="class-stage class-screen-stage">'+stageHTML(screenPayload)+'</main>';
      mountMedia(el,screenPayload);
    };
    screenChannel.postMessage({type:'ready'});
  }
  document.addEventListener('keydown',e=>{if(projected&&e.key==='Escape')closeProjection();if(projected&&e.key==='Tab'){const nodes=[...document.querySelectorAll('#class-projector button,#class-projector input,#class-projector a')].filter(n=>!n.disabled);if(e.shiftKey&&document.activeElement===nodes[0]){e.preventDefault();nodes.at(-1)?.focus();}else if(!e.shiftKey&&document.activeElement===nodes.at(-1)){e.preventDefault();nodes[0]?.focus();}}});
  window.addEventListener('hashchange',()=>{closeProjection();if(!location.hash.startsWith('#screen/')){document.body.classList.remove('class-screen');screenChannel?.close();screenChannel=null;}});
  window.DMClassroom={mount,screen,dispose};
})();
