(function () {
  'use strict';
  const M = window.DMClassModel;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const modes = {explain:'설명', demo:'시범', review:'복습', mission:'추가 미션'};
  const levels = {min:'도움받아 시작',basic:'혼자 해 보기',chal:'새롭게 도전'};
  let ctx, host, venue, session, items = [], selected = 0, currentKey = '', channel, popup, screenPayload, screenChannel;
  let view = freshView(), cleanups = [], projected = false, originalSignature = '';
  let parked=[],history=[],busy=false,message='',drag=null,suppressClick=false;
  const buffers={};
  function stash(){if(!session)return;const value={base:originalSignature,blocks:M.entries(items),parked:M.entries(parked)};buffers[currentKey]=value;try{sessionStorage.setItem('dm-class-plan:'+currentKey,JSON.stringify(value));}catch{message='탭 보관을 사용할 수 없어요. 연결 후 초안을 저장해 주세요.';}}
  function remember(){history.push({items:items.slice(),parked:parked.slice(),selected});if(history.length>40)history.shift();}
  const room = 'dm-class-' + Math.random().toString(36).slice(2);
  function freshView() { return {mode:'explain',step:0,code:0,question:0,reveal:false,level:'min',codes:{},compare:{}}; }
  const button = (text, action, value='', active=false) => '<button class="btn '+(active?'':'ghost')+'" data-class="'+action+'" data-value="'+esc(value)+'"'+(active?' aria-pressed="true"':'')+'>'+esc(text)+'</button>';
  const list = (a) => '<ol class="class-actions">'+(a||[]).map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol>';
  function stopMedia() { cleanups.forEach(f=>f()); cleanups=[]; }
  function dispose() { stopMedia(); host=null; }
  function data() { const item=items[selected]; return item ? {...M.payload(item,view,session.n+'차시 · '+session.title),courseId:M.courseId(venue)} : null; }
  function send() { const p=data(); if(channel) channel.postMessage(p?{type:'show',payload:p}:{type:'clear'}); }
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
    items=M.queue(session,ctx.blocks);parked=[];history=[]; selected=0; view=freshView();message='';
    let saved=buffers[currentKey];try{saved=saved||JSON.parse(sessionStorage.getItem('dm-class-plan:'+currentKey)||'null');}catch{}
    if(saved&&saved.base===originalSignature&&Array.isArray(saved.blocks)&&Array.isArray(saved.parked)){
      items=M.queue({blocks:saved.blocks},ctx.blocks);parked=M.queue({blocks:saved.parked},ctx.blocks).map(it=>({...it,key:'parked-'+it.key}));
      if(JSON.stringify(saved.blocks)!==originalSignature)message='이 탭에서 편집하던 순서를 복구했어요. 아직 초안 저장·게시 전이에요.';
    }else if(saved)message='저장된 교육과정이 바뀌어 최신 순서를 불러왔어요. 이전 탭 편집은 자동으로 덮어쓰지 않았어요.';
  }
  function mount(el, context) {
    ctx=context; host=el; connect();
    const curriculum=ctx.draft || ctx.curriculum;
    let remembered;try{remembered=localStorage.getItem('dm-class-selected-venue');}catch{}
    venue=curriculum.venues.find(v=>v.id===(ctx.selectedClass || venue?.id || remembered || ctx.venue)) || curriculum.venues[0];
    ctx.selectClass?.(venue.id);
    const next=venue.sessions.find(s=>venue.id+':'+s.n===currentKey);
    if(ctx.requested)setSession(ctx.requested);else if(!next) setSession(venue.sessions[0]?.n);
    else if (JSON.stringify(next.blocks)!==originalSignature) setSession(next.n);
    else session=next;
    draw();
  }
  function publicResources(b) {
    return (b.resources||[]).map(r=>/^https:\/\/|^assets\//.test(r.url)?'<a class="btn ghost" href="'+esc(r.url)+'" target="_blank" rel="noopener">'+esc(r.label)+'</a>':'').join('');
  }
  function editCustom(index) {
    const item=index==null?null:items[index];
    if(item&&!item.block.id.startsWith('note-'))return;
    const n=DMCustom.normalize(item?.block.custom||{t:item?.block.title||'',d:item?.block.goal||''});
    const fields=[['t','활동 제목',1],['d','설명 · 아이들에게 설명할 내용',5],['demo','시범 요약 · 단계별 시범이 비어 있을 때 표시',5],['demoSteps','단계별 시범 · 한 줄에 고를 것 | 할 일 | 확인',8],['start','학생용 시작 조건 · 이전에 필요한 것',3],['words','복사할 이름 · 한 줄에 하나',3],['code','시범 코드 · 필요한 경우에만 입력',6],['review','복습 · 아이들에게 물어볼 질문',3],['answer','복습 답 · 답 보여주기를 누르면 표시',3],['min','추가 미션 · 도움받아 시작',3],['basic','추가 미션 · 혼자 해 보기',3],['chal','추가 미션 · 새롭게 도전',3]];
    const dialog=document.createElement('dialog');dialog.className='custom-editor';
    dialog.innerHTML='<h2 id="custom-editor-heading">'+(item?'내 활동 수정':'직접 만든 활동 넣기')+'</h2><p>설명·시범·복습·추가 미션을 채워 주세요. 입력한 내용은 게시하면 학생도 볼 수 있어요.</p><form>'+fields.map(([key,label,rows])=>'<label>'+label+(rows===1?'<input name="'+key+'" maxlength="'+DMCustom.fields[key]+'" required value="'+esc(item?n[key]||'':key==='t'?'':n[key]||'')+'">':'<textarea name="'+key+'" rows="'+rows+'" maxlength="'+DMCustom.fields[key]+'"'+(key==='code'?' spellcheck="false"':'')+'>'+esc(n[key]||'')+'</textarea>')+'</label>').join('')+'<p class="small">비워 둔 화면은 준비 중 안내가 표시돼요. 시범 코드는 자동 실행하지 않고 복사해서 Studio에서 확인해요.</p><div class="custom-editor-actions"><button type="button" class="btn ghost" data-custom-cancel>취소</button><button class="btn">'+(item?'수정 적용':'활동 넣기')+'</button></div></form>';
    dialog.setAttribute('aria-labelledby','custom-editor-heading');document.body.append(dialog);
    dialog.querySelector('[data-custom-cancel]').onclick=()=>dialog.close();dialog.onclose=()=>dialog.remove();
    dialog.querySelector('form').onsubmit=e=>{e.preventDefault();e.stopPropagation();const form=e.target,raw=Object.fromEntries(fields.map(([k])=>[k,form.elements[k].value.trim()]));if(!raw.t)return;const note=DMCustom.normalize(raw);const course=M.courseId(venue),visualIndex=course==='jump-basic-12'?window.DMJumpStudent?.index?.(n):course==='tower-studio-12'?window.DMTowerStudio?.index?.(n):-1;if(n.visualRef)note.visualRef=n.visualRef;else if(item&&Number.isInteger(visualIndex)&&visualIndex>=0)note.visualRef=(course==='jump-basic-12'?'jump:':'tower:')+visualIndex;remember();
      const key=item?.key||'custom-'+Date.now(),id=item?.block.id||'note-'+Date.now();
      const next={key,block:{id,title:note.t,goal:note.d,steps:[],custom:note,guide:item?.block.guide||''},review:false};
      if(item){items[index]=next;selected=index;}else{const at=items.length?selected+1:0;items.splice(at,0,next);selected=at;}
      view=freshView();message='활동 내용을 적용했어요. 내 컴퓨터에 남기려면 초안을 저장하고, 학생에게 보여 주려면 수업 내용 게시 후 학생 접근을 활성화해 주세요.';stash();dialog.close();draw();send();
    };
    dialog.showModal();dialog.querySelector('input').focus();
  }
  function editBlock(index) {
    if(!ctx.owner){message='글 수정은 바탕화면 수업관리에서 연결한 뒤 할 수 있어요.';draw();return;}
    const item=items[index];if(!item||item.block.custom)return;
    const b=item.block,dialog=document.createElement('dialog');dialog.className='custom-editor lesson-text-editor';
    const input=(name,label,value)=>'<label>'+label+'<input name="'+name+'" maxlength="400" value="'+esc(value||'')+'"></label>';
    const area=(name,label,value,rows=3)=>'<label>'+label+'<textarea name="'+name+'" rows="'+rows+'">'+esc(value||'')+'</textarea></label>';
    const lines=a=>Array.isArray(a)?a.join('\n'):'';
    dialog.innerHTML='<h2>수업 글 수정</h2><p><b>'+esc(M.courseTitle(venue)+' · '+venue.name+' · '+session.n+'차시')+'</b>의 이 활동만 수정합니다. 같은 활동을 쓰는 다른 차시는 그대로 남아요.</p><form><details open><summary>제목과 설명</summary>'+input('title','활동 제목',b.title)+area('sub','학생 화면 짧은 소개',b.sub)+area('goal','오늘의 목표',b.goal)+area('english','입력할 영어 안내',b.english)+Object.entries(levels).map(([k,label])=>area('level_'+k,label+' · 성공 문구',b.levels?.[k])).join('')+'</details><details open><summary>따라 하기 · '+(b.steps||[]).length+'단계</summary>'+(b.steps||[]).map((st,i)=>'<fieldset><legend>'+(i+1)+'단계</legend>'+input('step_title_'+i,'단계 제목',st.t)+area('step_text_'+i,'아이들에게 보여줄 문장',st.d,4)+(st.code!==undefined?area('step_code_'+i,'이 단계의 코드',st.code,5):'')+'</fieldset>').join('')+'</details><details><summary>시범 코드와 복습</summary>'+(b.codes||[]).map((c,i)=>'<fieldset><legend>코드 '+(i+1)+'</legend>'+input('code_name_'+i,'코드 제목',c.name)+input('code_where_'+i,'코드 넣는 곳',c.where)+area('code_text_'+i,'코드',c.code,8)+'</fieldset>').join('')+(b.quiz||[]).map((q,i)=>'<fieldset><legend>복습 '+(i+1)+'</legend>'+area('quiz_question_'+i,'질문',q.q)+area('quiz_options_'+i,'보기 · 한 줄에 하나',lines(q.o),4)+input('quiz_answer_'+i,'정답 번호 · 1부터',String((q.a||0)+1))+area('quiz_why_'+i,'답 설명',q.why)+'</fieldset>').join('')+'</details><details><summary>추가 미션과 도움말</summary>'+area('starter','도움받아 시작 · 한 줄에 하나',lines(b.starterSteps),5)+Object.entries(levels).map(([k,label])=>area('mission_'+k,label+' 활동 · 한 줄에 하나',lines(b.missions?.[k]),5)).join('')+'</details><p class="small">입력한 코드는 자동 실행되지 않습니다. 코드와 Roblox Studio 메뉴 이름은 게시 전에 직접 확인해 주세요.</p><div class="custom-editor-actions"><button type="button" class="btn ghost" data-cancel>취소</button><button class="btn">수정 적용</button></div></form>';
    document.body.append(dialog);dialog.querySelector('[data-cancel]').onclick=()=>dialog.close();dialog.onclose=()=>dialog.remove();
    dialog.querySelector('form').onsubmit=e=>{e.preventDefault();const f=e.target,read=name=>f.elements.namedItem(name)?.value.trim()||'',split=name=>read(name).split('\n').map(x=>x.trim()).filter(Boolean);
      const steps=(b.steps||[]).map((st,i)=>({...st,t:read('step_title_'+i)||st.t,d:read('step_text_'+i),...(st.code!==undefined?{code:read('step_code_'+i)}:{})}));
      const codes=(b.codes||[]).map((c,i)=>({...c,name:read('code_name_'+i)||c.name,where:read('code_where_'+i),code:read('code_text_'+i)}));
      const quiz=(b.quiz||[]).map((q,i)=>{const options=split('quiz_options_'+i),answer=Number(read('quiz_answer_'+i))-1;return {...q,q:read('quiz_question_'+i),o:options.length?options:q.o,a:Number.isInteger(answer)&&answer>=0&&answer<(options.length||q.o.length)?answer:q.a,why:read('quiz_why_'+i)};});
      const overrides={...(item.overrides||{}),title:read('title')||b.title,sub:read('sub'),goal:read('goal'),english:read('english'),levels:Object.fromEntries(Object.keys(levels).map(k=>[k,read('level_'+k)])),steps,codes,quiz,starterSteps:split('starter'),missions:Object.fromEntries(Object.keys(levels).map(k=>[k,split('mission_'+k)]))};
      remember();items[index]={...item,block:{...b,...overrides},overrides};selected=index;view=freshView();stash();message='이 차시의 글을 수정했어요. 초안 저장 후 이 반만 게시를 누르면 학생 화면에도 반영됩니다.';dialog.close();draw();send();
    };dialog.showModal();dialog.querySelector('[name="title"]')?.focus();
  }
  let copySequence=0;
  function rememberVenue(){ctx.selectClass?.(venue.id);try{localStorage.setItem('dm-class-selected-venue',venue.id);}catch{}}
  function copyClassDialog(){
    if(!ctx.owner){message='PC 수업관리에서 반을 복사해 주세요.';draw();return;}
    if(JSON.stringify(M.entries(items))!==originalSignature){message='현재 차시를 먼저 초안 저장한 뒤 반을 복사해 주세요.';draw();return;}
    const source=venue,expected=JSON.stringify(source),dialog=document.createElement('dialog');
    dialog.className='custom-editor';dialog.setAttribute('aria-labelledby','copy-class-title');
    dialog.innerHTML='<h2 id="copy-class-title">기관·반 만들기</h2><p>'+esc(M.courseTitle(source)+' · '+source.name)+'의 저장된 '+source.sessions.length+'차시를 독립 사본으로 만들어요. 반을 수정해도 기본안과 다른 반은 그대로예요.</p><form><label>새 반 이름<input name="className" maxlength="80" required placeholder="예: 토요일 기초반"></label><p class="small">실제 학생 이름 없이 반 이름만 적어 주세요. 다른 차시에서 편집 중인 내용은 먼저 저장해야 포함돼요. 날짜는 비우고 복사해요. 복사하면 PC에 초안이 저장되며 학생에게 보여 주려면 이 반만 게시 후 오늘 차시를 열어 주세요.</p><p role="status" data-copy-class-status></p><div class="custom-editor-actions"><button type="button" class="btn ghost" data-cancel>취소</button><button class="btn" data-submit>반 만들고 초안 저장</button></div></form>';
    document.body.append(dialog);dialog.querySelector('[data-cancel]').onclick=()=>dialog.close();dialog.onclose=()=>dialog.remove();
    const form=dialog.querySelector('form');form.onsubmit=async e=>{e.preventDefault();if(busy)return;
      busy=true;form.querySelectorAll('button,input').forEach(x=>x.disabled=true);dialog.oncancel=e=>e.preventDefault();
      try{const result=await ctx.copyClass(source.id,'class-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7),form.elements.className.value,expected);
        stash();ctx.draft=result.draft;venue=result.draft.venues.find(v=>v.id===result.id);setSession(venue.sessions[0].n);rememberVenue();
        message='새 반을 독립 사본으로 만들고 초안 저장했어요. 이 반의 활동을 수정·저장한 뒤 학생 화면에 게시해 주세요.';dialog.close();draw();send();
      }catch(err){dialog.querySelector('[data-copy-class-status]').textContent=err.message;}
      finally{busy=false;form.querySelectorAll('button,input').forEach(x=>x.disabled=false);dialog.oncancel=null;draw();}
    };dialog.showModal();form.elements.className.focus();
  }
  function copyCustom(index) {
    const source=items[index];if(!source?.block.id.startsWith('note-'))return;
    const venues=ctx.draft?.venues||ctx.curriculum.venues;
    const dialog=document.createElement('dialog');dialog.className='custom-editor';
    const title=source.block.title.slice(0,115)+' (사본)';
    dialog.innerHTML='<h2 id="custom-copy-heading">다른 차시에 복사</h2><p><b>'+esc(source.block.title)+'</b>의 설명·시범·복습·미션을 모두 복사해요. 복사본을 고쳐도 원래 활동은 바뀌지 않아요.</p><form><label>넣을 과정 / 반<select name="venue">'+venues.map(v=>'<option value="'+esc(v.id)+'"'+(v.id===venue.id?' selected':'')+'>'+esc(M.courseTitle(v)+' · '+v.name)+'</option>').join('')+'</select></label><label>넣을 차시<select name="session"></select></label><label>복사본 제목<input name="title" maxlength="120" required value="'+esc(title)+'"></label><p class="small">대상 차시의 맨 끝에 넣고 그 차시로 이동해요. 초안 저장 후 학생 화면에 게시해 주세요.</p><p role="status" class="custom-copy-status"></p><div class="custom-editor-actions"><button type="button" class="btn ghost" data-custom-cancel>취소</button><button class="btn">복사해서 넣기</button></div></form>';
    dialog.setAttribute('aria-labelledby','custom-copy-heading');document.body.append(dialog);
    const form=dialog.querySelector('form');
    const fill=()=>{const v=venues.find(v=>v.id===form.elements.venue.value);form.elements.session.innerHTML=v.sessions.map(s=>'<option value="'+s.n+'">'+s.n+'차시 · '+esc(s.title)+'</option>').join('');const next=v.sessions.find(s=>s.n>session.n)||v.sessions[0];form.elements.session.value=String(next.n);};
    fill();form.elements.venue.onchange=fill;
    dialog.querySelector('[data-custom-cancel]').onclick=()=>dialog.close();dialog.onclose=()=>dialog.remove();
    form.onsubmit=e=>{e.preventDefault();e.stopPropagation();if(busy)return;try{
      const targetVenue=venues.find(v=>v.id===form.elements.venue.value),target=targetVenue?.sessions.find(s=>s.n===Number(form.elements.session.value));
      if(!target)throw Error('넣을 차시를 골라 주세요.');if(M.locked(targetVenue))throw Error('잠긴 기본안입니다. 다른 반을 선택하세요.');
      const targetKey=targetVenue.id+':'+target.n;
      if(targetKey!==currentKey){let saved=buffers[targetKey];try{saved=saved||JSON.parse(sessionStorage.getItem('dm-class-plan:'+targetKey)||'null');}catch{}if(saved&&saved.base!==JSON.stringify(target.blocks))throw Error('대상 차시의 저장 내용이 바뀌었어요. 그 차시를 먼저 열어 편집 내용을 확인해 주세요.');}
      const duplicate=M.duplicateCustom(source,'copy-'+Date.now()+'-'+(++copySequence),form.elements.title.value.trim());
      stash();if(targetKey!==currentKey){venue=targetVenue;setSession(target.n);rememberVenue();}remember();items.push(duplicate);selected=items.length-1;view=freshView();stash();
      message='독립된 사본을 넣었어요. 원래 활동은 그대로예요. 복사본을 수정한 뒤 이 차시의 초안을 저장해 주세요.';
      dialog.close();draw();send();
    }catch(err){dialog.querySelector('.custom-copy-status').textContent=err.message;}};
    dialog.showModal();form.elements.session.focus();
  }
  function stageHTML(p) {
    if(!p) return '<p>교육과정 편집에서 활동을 넣어 주세요.</p>';
    const b=p.block,v=p.view,steps=b.steps||[],q=(b.quiz||[])[v.question];
    if(b.custom){
      const n=b.custom,head='<div class="class-stage-head">'+esc(p.session)+'</div>';
      if(v.mode==='explain'){
        const lines=String(n.d||'').split('\n').map(x=>x.trim()).filter(Boolean);
        return head+'<div class="class-kicker">오늘의 성공</div><h2>'+esc(n.t||b.title)+'</h2>'+(lines[0]?'<p class="class-lead">'+esc(lines[0])+'</p>':'')+'<h3>진행 확인</h3>'+list(lines.slice(1,5))+(lines.length>5?'<details class="teacher-note-more"><summary>자세한 설명</summary>'+list(lines.slice(5))+'</details>':'')+(n.start?'<details class="teacher-note-more"><summary>시작 준비</summary><p>'+esc(n.start)+'</p></details>':'');
      }
      if(v.mode==='demo'){
        const steps=DMCustom.steps(n);if(!steps.length)steps.push(n.demo||'실제 Studio에서 오늘 활동을 보여 주세요.');const parts=String(steps[Math.min(v.step,steps.length-1)]||'').split('|').map(x=>x.trim());
        const plain=parts.length===1;
        return head+'<div class="class-kicker">실제 Studio에서 시범 · '+(Math.min(v.step,steps.length-1)+1)+' / '+steps.length+'</div><h2>'+esc(plain?'시범 '+(Math.min(v.step,steps.length-1)+1):parts[0]||n.t)+'</h2>'+(plain?'<p class="class-lead">'+esc(parts[0])+'</p>':(parts[1]?'<p class="class-lead">'+esc(parts[1])+'</p>':'')+(parts[2]?'<div class="class-hint">확인: '+esc(parts[2])+'</div>':''))+(n.code?'<details class="teacher-note-more"><summary>필요할 때 코드 보기</summary><pre class="class-focus-code"><code>'+esc(n.code)+'</code></pre></details>':'');
      }
      if(v.mode==='review')return head+'<div class="class-kicker">복습 질문</div><h2>'+esc(n.review||'오늘 바꾼 것은 무엇인가요?')+'</h2>'+(v.reveal?'<div class="class-hint">'+esc(n.answer||'학생의 작품에서 확인해요.')+'</div>':'<p>아이들의 답을 들은 뒤 답 보여주기를 누르세요.</p>');
      return head+'<div class="class-kicker">추가 미션 · '+esc(levels[v.level])+'</div><h2>'+esc(n.t||b.title)+'</h2><p class="class-lead">'+esc(n[v.level]||'오늘 결과를 한 가지 바꾸어 비교해요.')+'</p>';
    }
    let body='';
    if(v.mode==='explain') {
      const st=steps[v.step-1];
      body='<div class="class-kicker">'+(st?'따라 하기 '+v.step+' / '+steps.length:'오늘의 성공')+'</div><h2>'+esc(st?st.t:b.title)+'</h2><p class="class-lead">'+esc(st?st.d:(b.levels?.min || b.goal))+'</p>';
      if(!st) body+='<p>'+esc(b.goal||'')+'</p>'+(b.english?'<div class="class-hint">'+esc(b.english)+'</div>':'');
      if(st?.code) body+='<pre class="class-focus-code"><code>'+esc(st.code)+'</code></pre>';
      if(st && b.coreSteps && v.step>b.coreSteps) body+='<p class="class-kicker">기본 성공 후 골라 하는 활동</p>';
    } else if(v.mode==='demo') {
      const core=b.coreSteps||steps.length;
      body='<div class="class-kicker">Studio에서 직접 시범</div><h2>'+esc(b.title)+'</h2><p class="class-lead">실제 Roblox Studio를 열어 보여 주세요.</p>'+list(steps.slice(0,core).map(s=>s.t+' — '+s.d))+(core<steps.length?'<details class="teacher-note-more"><summary>기본 성공 후 선택 시범</summary>'+list(steps.slice(core).map(s=>s.t+' — '+s.d))+'</details>':'');
      if(b.codes?.length){const code=b.codes[Math.min(v.code,b.codes.length-1)];body+='<h3>'+esc(code.name)+'</h3><p>코드 넣는 곳: '+esc(code.where)+'</p><pre class="class-focus-code"><code>'+esc(code.code)+'</code></pre>';}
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
    document.body.dataset.course=M.courseId(venue);
    document.body.dataset.teacherOwner=ctx.owner?'true':'false';
    const p=data(),b=p?.block,vs=ctx.draft?.venues||ctx.curriculum.venues;
    const courseList=M.courses(vs),matching=vs.filter(v=>M.courseId(v)===M.courseId(venue));
    const studentURL='https://digital-ieum.github.io/coding-magic-school/?student=1&class='+encodeURIComponent(venue.id)+'#home';
    const saveState=ctx.getSaveStatus?.()||{};
    const needsSave=JSON.stringify(M.entries(items))!==originalSignature||saveState.dirty||!saveState.savedAt;
    const needsPublish=ctx.owner&&ctx.draft&&M.hasChanges(ctx.draft,ctx.curriculum,venue.id);
    const liveVenue=ctx.curriculum.venues.find(v=>v.id===venue.id);
    const liveOpen=liveVenue?.sessions.find(s=>s.n===session?.n)?.open===true;
    const active=liveVenue?.sessions.find(s=>s.open===true);
    const upcoming=venue.sessions.find(s=>s.n===session?.n+1);
    const statusLabel=!ctx.owner?'보기용 강사 화면':(active?active.n+'차시 수업 중':'수업 닫힘')+(needsSave?' · 저장 필요':needsPublish?' · 이 반 게시 필요':'');
    const accessText=liveOpen?'수업 종료':session.n+'차시만 열기';
    host.innerHTML='<section class="class-console teacher-dashboard"><div class="class-heading"><div><p class="class-kicker">수업관리 · 오늘 진행</p><h1>오늘 수업</h1><p>수업을 고르고, 필요한 내용을 보여 주세요.</p></div>'+(ctx.owner?'<div style="display:flex;gap:10px"><a class="btn ghost" href="#teacher-dashboard">기관별 현황</a>'+button('수업 자료실 · 차시 구성','library','',true)+'<a class="btn ghost" href="#teacher-edit">차시 내용 편집</a></div>':'')+'</div>'+
      '<section class="teacher-choice"><div class="teacher-section-title"><span>1</span><div><h2>수업 고르기</h2><p>기본안을 수정할 계획이면 먼저 반별로 복사하세요.</p></div></div><div class="class-toolbar"><label>과정 <select data-class-select="course">'+courseList.map(c=>'<option value="'+esc(c.id)+'"'+(c.id===M.courseId(venue)?' selected':'')+'>'+esc(c.title)+'</option>').join('')+'</select></label><label>기관 / 반 <select data-class-select="venue">'+matching.map(v=>'<option value="'+esc(v.id)+'"'+(v.id===venue.id?' selected':'')+'>'+esc(v.name)+'</option>').join('')+'</select></label><label>오늘 차시 <select data-class-select="session">'+venue.sessions.map(s=>'<option value="'+s.n+'"'+(s.n===session?.n?' selected':'')+'>'+s.n+'차시 · '+esc(s.title)+'</option>').join('')+'</select></label>'+button('기관·반 만들기','copyclass')+'</div></section>'+
      '<div class="teacher-manage"><div class="teacher-publish-status" data-state="'+(liveOpen?'done':'save')+'"><b>'+statusLabel+'</b><span>'+(ctx.owner?(!liveVenue?'새 반은 먼저 이 반만 게시를 눌러 주세요.':liveOpen?'종료하면 이 반의 모든 차시가 닫혀요.':'열기를 누르면 이 반에서 선택한 차시만 열려요.'):'게시와 수정은 바탕화면 수업관리에서 진행해 주세요.')+'</span></div><div class="class-savebar">'+(ctx.owner?button('초안 저장','saveplan')+button('이 반만 게시','publishplan')+'<button type="button" class="btn class-access-toggle '+(liveOpen?'is-active':'ghost')+'" data-class="accessplan" role="switch" aria-checked="'+liveOpen+'" aria-label="'+accessText+'"><b>'+accessText+'</b></button>':'')+'<a class="btn ghost" href="'+esc(studentURL)+'" target="_blank" rel="noopener">학생 화면 확인</a>'+(ctx.owner?'<details class="teacher-draft-tools"><summary>되돌리기</summary>'+button('한 단계 되돌리기','undo')+'</details>':'')+'</div>'+(ctx.owner?'<details class="teacher-save-hint"><summary>게시 범위 안내</summary><p>초안 저장은 선생님 PC에만 남습니다. 선택한 반의 저장된 차시와 현재 활동을 게시합니다. 차시 수를 바꾸면 수업이 닫혀요. 열기와 종료는 이 반에만 적용됩니다.</p></details>':'')+'<p id="class-message" role="status">'+esc(message)+'</p></div>'+
      '<div class="class-layout"><aside class="class-queue"><h2>오늘의 순서</h2><p class="teacher-queue-help">활동을 누르면 오른쪽에 수업 노트가 나타납니다.</p><div class="class-drag-list">'+items.map((it,i)=>'<div data-plan-key="'+esc(it.key)+'" class="class-queue-row '+(i===selected?'selected':'')+'">'+button('⠿ '+(i+1)+'. '+(it.review?'복습 · ':'')+it.block.title,'select',i,i===selected)+(it.block.required===false?'<small>선택 활동</small>':'')+'<div>'+button('위로','up',i)+button('아래로','down',i)+button('오늘은 빼기','remove',i)+(it.block.id.startsWith('note-')?button('내용 수정','editcustom',i)+button('다른 차시에 복사','copycustom',i):button('글 수정','editblock',i))+'</div></div>').join('')+'<div class="class-drop-end">여기에 놓으면 맨 뒤로</div></div><details class="teacher-queue-editor"><summary>활동 순서·내용 수정</summary>'+
      '<details class="class-parked"><summary>오늘은 뺀 활동 ('+parked.length+')</summary>'+parked.map((it,i)=>'<p>'+esc(it.block.title)+button('다시 넣기','restore',i)+'</p>').join('')+'</details><label>다른 수업 활동 넣기<select data-class-select="add"><option value="">활동을 골라 넣기</option>'+Object.values(ctx.blocks).filter(x=>x.status==='done').map(x=>'<option value="'+esc(x.id)+'">'+esc(x.title)+'</option>').join('')+'</select></label><label>지난 활동 복습으로 넣기<select data-class-select="review"><option value="">복습할 활동 선택</option>'+Object.values(ctx.blocks).filter(x=>x.status==='done').map(x=>'<option value="'+esc(x.id)+'">'+esc(x.title)+'</option>').join('')+'</select></label>'+button('직접 만든 활동 넣기','newcustom')+''+button('저장된 차시 구성으로','reset')+'</details></aside><div class="class-work"><div class="teacher-section-title"><span>2</span><div><h2>수업 노트</h2><p>말할 내용과 빠뜨리면 안 되는 순서를 확인하세요.</p></div></div><div class="teacher-showbar">'+button('수업 화면 크게 보기','project')+button('학생용 별도 창','window')+'</div><details class="teacher-address"><summary>반별 학생 주소 보기</summary><label class="class-share">학생에게 안내할 주소<input readonly aria-label="선택한 반 학생 주소" value="'+esc(studentURL)+'"></label></details><div class="class-tabs" role="group" aria-label="수업 화면 종류">'+Object.entries(modes).map(([k,t])=>button(t,'mode',k,view.mode===k)).join('')+'</div>'+
      (ctx.owner&&b?button('현재 활동 글 수정',b.custom?'editcustom':'editblock',selected)+(upcoming?button('이 활동을 '+upcoming.n+'차시로 미루기','defer',selected):''):'')+controls(b)+'<section class="class-stage" aria-label="아이들에게 보여줄 내용">'+stageHTML(p)+'</section>'+privateNotes(b)+'</div></div></section>';
    host.onclick=e=>{if(suppressClick)return;handle(e);};
    host.querySelectorAll('.class-savebar button,.class-toolbar select,.class-queue button,.class-queue select,.class-queue input,.class-queue textarea,.class-private textarea,.class-private button').forEach(el=>{if(busy)el.disabled=true;});
    const undo=host.querySelector('[data-class="undo"]');if(undo)undo.disabled=busy||!history.length;
    const publish=host.querySelector('[data-class="publishplan"]');if(publish){publish.disabled=busy||!!venue.libraryOnly;if(venue.libraryOnly)publish.textContent='기본안 · 복사 후 게시';}
    const toggle=host.querySelector('[data-class="accessplan"]');
    if(toggle)toggle.disabled=busy||!liveVenue?.sessions.some(s=>s.n===session.n);
    if(M.isTemplate(venue)){
      if(publish)publish.disabled=true;
      if(toggle&&!liveOpen)toggle.disabled=true;
      host.querySelector('.teacher-publish-status span').textContent=M.locked(venue)?'기본안 잠금 · 기관별 현황에서 해제하거나 반으로 복사하세요.':'기본안 편집 중 · 복사한 반에서 게시하세요.';
    }
    if(M.locked(venue)){
      host.querySelectorAll('.class-private,.teacher-queue-editor,.class-queue-row>div,[data-class="saveplan"],[data-class="editcustom"],[data-class="editblock"],[data-class="defer"]').forEach(x=>x.remove());
    }
    const list=host.querySelector('.class-drag-list');
    list.onpointerdown=e=>{if(M.locked(venue)||busy||e.button!==0||e.target.closest('.class-queue-row>div'))return;const row=e.target.closest('[data-plan-key]');if(row)drag={key:row.dataset.planKey,x:e.clientX,y:e.clientY,moved:false};};
    list.onpointermove=e=>{if(!drag)return;if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>8){drag.moved=true;list.setPointerCapture(e.pointerId);}if(!drag.moved)return;e.preventDefault();list.querySelectorAll('.dragover').forEach(x=>x.classList.remove('dragover'));document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-plan-key],.class-drop-end')?.classList.add('dragover');};
    list.onpointerup=e=>{if(!drag)return;const d=drag;drag=null;const to=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-plan-key],.class-drop-end');if(d.moved){suppressClick=true;setTimeout(()=>suppressClick=false,0);if(to&&to.dataset.planKey!==d.key){remember();const active=items[selected];items=M.move(items,d.key,to.dataset.planKey);selected=items.indexOf(active);message='드래그로 순서를 바꿨어요. 초안을 저장하면 다음 수업에도 사용할 수 있어요.';stash();draw();send();}}list.querySelectorAll('.dragover').forEach(x=>x.classList.remove('dragover'));};
    list.onpointercancel=()=>{drag=null;list.querySelectorAll('.dragover').forEach(x=>x.classList.remove('dragover'));};
    host.onchange=e=>{
      const type=e.target.dataset.classSelect;
      if(busy)return;
      if(type==='course'){stash();venue=vs.find(v=>M.courseId(v)===e.target.value);setSession(venue.sessions[0]?.n);rememberVenue();}
      else if(type==='venue'){stash();venue=vs.find(v=>v.id===e.target.value);setSession(venue.sessions[0]?.n);rememberVenue();}
      else if(type==='session'){stash();setSession(e.target.value);}
      else if((type==='review'||type==='add') && e.target.value){remember();const block=ctx.blocks[e.target.value];const at=items.length?selected+1:0;items.splice(at,0,{key:'added-'+Date.now(),block:M.publicBlock(block),review:type==='review'});selected=at;view=freshView();if(type==='review')view.mode='review';message='활동을 넣었어요. 순서를 확인한 뒤 초안을 저장해 주세요.';stash();}
      else return;
      draw();send();
    };
    host.oninput=e=>{
      if(!e.target.matches('[data-class-guide]')||busy||!items[selected])return;
      items[selected]={...items[selected],block:{...items[selected].block,guide:e.target.value}};
      stash();message='메모를 임시 보관했어요. 다음에도 쓰려면 메모 저장을 누르세요.';
      const status=host.querySelector('#class-message');if(status)status.textContent=message;
    };
    mountMedia(host.querySelector('.class-stage'),p,(k,c)=>{view.codes[k]=c;send();});
  }
  function privateNotes(b) {
    if(!b)return '';
    if(!ctx.owner)return '';
    const guide=items[selected]?.block.guide||'';
    return '<section class="class-private"><label for="class-guide">내 수업 메모 <span>학생 화면에는 보이지 않아요</span></label><textarea id="class-guide" data-class-guide rows="5" maxlength="12000" placeholder="수업 중 기억할 점을 자유롭게 적어 두세요.">'+esc(guide)+'</textarea><div class="class-private-actions"><span>입력하면 임시 보관돼요. 다음 수업에도 쓰려면 저장하세요.</span>'+button('메모 저장','saveplan')+'</div></section>';
  }
  function controls(b) {
    if(!b)return '';
    if(b.custom){const a=DMCustom.steps(b.custom),nav=view.mode==='demo'?button('이전 단계','step',Math.max(0,view.step-1))+'<span> '+(Math.min(view.step,a.length-1)+1)+' / '+a.length+' </span>'+button('다음 단계','step',Math.min(a.length-1,view.step+1)):'';const c=view.mode==='review'&&b.custom.answer?button(view.reveal?'답 가리기':'답 보여주기','answer'):view.mode==='mission'?Object.entries(levels).map(([k,t])=>button(t,'level',k,view.level===k)).join(''):'';return '<div class="class-controls">'+nav+c+'</div>';}
    let s='';
    if(view.mode==='explain') s=button('목표','step',0,view.step===0)+(b.steps||[]).map((st,i)=>button((i+1)+'. '+st.t,'step',i+1,view.step===i+1)).join('');
    if(view.mode==='demo') s=(b.codes||[]).map((c,i)=>button(c.name,'code',i,view.code===i)).join('');
    if(view.mode==='review') s=(b.quiz||[]).map((_,i)=>button((i+1)+'번','question',i,view.question===i)).join('')+(b.quiz?.length?button(view.reveal?'정답 가리기':'정답 보여주기','answer'):'');
    if(view.mode==='mission')s=Object.entries(levels).map(([k,t])=>button(t,'level',k,view.level===k)).join('');
    return '<div class="class-controls">'+s+'</div>';
  }
  async function handle(e) {
    const target=e.target.closest('[data-class]');if(!target)return;
    const a=target.dataset.class,v=target.dataset.value;
    if(busy)return;
    if(a==='library'){
      if(JSON.stringify(M.entries(items))!==originalSignature){message='지금 활동을 먼저 초안 저장해 주세요.';draw();return;}
      ctx.openLibrary();return;
    }
    if(a==='newcustom'||a==='editcustom'){editCustom(a==='newcustom'?null:Number(v));return;}
    if(a==='editblock'){editBlock(Number(v));return;}
    if(a==='copycustom'){copyCustom(Number(v));return;}
    if(a==='copyclass'){copyClassDialog();return;}
    if(a==='defer'&&ctx.owner){
      const to=venue.sessions.find(s=>s.n===session.n+1);
      if(!to||!items[selected])return;
      const key=venue.id+':'+to.n,base=JSON.stringify(to.blocks);
      let cached=buffers[key];
      try{cached=cached||JSON.parse(sessionStorage.getItem('dm-class-plan:'+key)||'null');}catch{}
      if(cached&&cached.base===base&&JSON.stringify(cached.blocks)!==base){
        message=to.n+'차시에서 편집 중인 내용을 먼저 초안 저장해 주세요.';draw();return;
      }
      if(!confirm('「'+items[selected].block.title+'」 활동을 '+to.n+'차시 맨 앞으로 옮기고 두 차시의 초안을 저장할까요?'))return;
      busy=true;message='두 차시 저장 중…';draw();
      try{
        const result=await ctx.savePlan(venue.id,session.n,M.entries(items),originalSignature,{index:selected,blocks:to.blocks,base});
        ctx.draft=result.draft;venue=result.draft.venues.find(v=>v.id===venue.id);
        session=venue.sessions.find(s=>s.n===session.n);
        items.splice(selected,1);selected=Math.max(0,Math.min(selected,items.length-1));
        originalSignature=JSON.stringify(session.blocks);history=[];view=freshView();stash();
        buffers[key]={base:JSON.stringify(venue.sessions.find(s=>s.n===to.n).blocks),blocks:venue.sessions.find(s=>s.n===to.n).blocks,parked:cached?.parked||[]};
        try{sessionStorage.setItem('dm-class-plan:'+key,JSON.stringify(buffers[key]));}catch{}
        message=to.n+'차시 맨 앞으로 옮겨 저장했어요. 학생에게 반영하려면 이 반만 게시를 누르세요.';send();
      }catch(err){message=err.message;}finally{busy=false;draw();}return;
    }
    if(a==='saveplan'||a==='publishplan'||a==='accessplan'){
      if(!ctx.owner){stash();message='편집한 순서는 이 탭에 보관했어요. GitHub 연결·교육과정 편집에서 연결한 뒤 오늘 수업으로 돌아와 주세요.';draw();return;}
      busy=true;message=a==='saveplan'?'초안 저장 중…':a==='accessplan'?'학생 접근 상태를 변경하는 중…':'수업 내용을 게시하는 중…';draw();
      try{
        if(a==='saveplan'){
          const result=await ctx.savePlan(venue.id,session.n,M.entries(items),originalSignature);
          ctx.draft=result.draft;venue=result.draft.venues.find(v=>v.id===venue.id);session=venue.sessions.find(s=>s.n===session.n);originalSignature=JSON.stringify(session.blocks);history=[];stash();message='비공개 초안을 저장했어요. 학생 화면에는 아직 게시하지 않았어요.';
        }else{const result=await ctx.publishPlan(venue.id,session.n,a==='publishplan'?M.entries(items):null,a==='publishplan'?originalSignature:null,a==='accessplan'?'access':'content');ctx.draft=result.draft;ctx.curriculum=result.curriculum;venue=result.draft.venues.find(v=>v.id===venue.id);session=venue.sessions.find(s=>s.n===session.n);if(a==='publishplan'){originalSignature=JSON.stringify(session.blocks);history=[];stash();}message=result.message;}
      }catch(err){
        if(err.savedDraft){
          ctx.draft=err.savedDraft;venue=ctx.draft.venues.find(v=>v.id===venue.id);
          session=venue.sessions.find(s=>s.n===session.n);originalSignature=JSON.stringify(session.blocks);stash();
        }
        message=(err.savedDraft?'초안은 저장됐지만 게시하지 못했어요. ':'완료하지 못했어요. ')+err.message;
      }finally{busy=false;draw();}return;
    }
    if(a==='project'){project();return;}
    if(a==='window'){
      if(!window.BroadcastChannel){document.querySelector('#class-message').textContent='이 브라우저는 별도 창 연결을 지원하지 않아요. 이 화면 크게 보여주기를 사용해 주세요.';return;}
      if(popup && !popup.closed)popup.focus(); else popup=window.open(location.pathname+'#screen/'+room,'school-'+room);
      document.querySelector('#class-message').textContent=popup?'학생용 창을 열었어요. 보여줄 화면으로 옮겨 주세요.':'새 창이 차단됐어요. 팝업을 허용하거나 이 화면 크게 보여주기를 사용해 주세요.';send();return;
    }
    if(a==='close'){closeProjection();return;}
    if(a==='command'){command(projected?document.querySelector('#class-projector'):host,v);channel?.postMessage({type:'command',action:v});return;}
    if(a==='select'){selected=Number(v);view=freshView();}
    else if(a==='up'||a==='down'){const i=Number(v),j=i+(a==='up'?-1:1);if(j<0||j>=items.length)return;remember();const active=items[selected];[items[i],items[j]]=[items[j],items[i]];selected=items.indexOf(active);stash();}
    else if(a==='remove'){remember();const i=Number(v),active=items[selected];parked.push(items.splice(i,1)[0]);selected=Math.max(0,items.indexOf(active));if(!items.includes(active))view=freshView();message='오늘 순서에서 뺐어요. 뺀 활동에서 다시 넣을 수 있어요.';stash();}
    else if(a==='restore'){remember();items.push(parked.splice(Number(v),1)[0]);selected=items.length-1;view=freshView();stash();}
    else if(a==='undo'){const prev=history.pop();if(!prev)return;items=prev.items;parked=prev.parked;selected=prev.selected;view=freshView();message='바로 전 순서로 되돌렸어요.';stash();}
    else if(a==='reset'){remember();items=M.queue(session,ctx.blocks);parked=[];selected=0;view=freshView();message='저장된 차시 구성으로 돌아왔어요.';stash();}
    else if(a==='mode'){view.mode=v;view.step=0;view.reveal=false;}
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
      if(m?.type==='clear'){stopMedia();screenPayload=null;el.innerHTML='<main class="class-screen-wait"><h1>다음 활동을 준비하고 있어요</h1></main>';return;}
      if(m?.type!=='show'||!m.payload?.block)return;
      stopMedia();screenPayload=m.payload;document.body.dataset.course=screenPayload.courseId||"integrated-12";
      el.innerHTML='<main class="class-stage class-screen-stage">'+stageHTML(screenPayload)+'</main>';
      mountMedia(el,screenPayload);
    };
    screenChannel.postMessage({type:'ready'});
  }
  document.addEventListener('keydown',e=>{if(projected&&e.key==='Escape')closeProjection();if(projected&&e.key==='Tab'){const nodes=[...document.querySelectorAll('#class-projector button,#class-projector input,#class-projector a')].filter(n=>!n.disabled);if(e.shiftKey&&document.activeElement===nodes[0]){e.preventDefault();nodes.at(-1)?.focus();}else if(!e.shiftKey&&document.activeElement===nodes.at(-1)){e.preventDefault();nodes[0]?.focus();}}});
  window.addEventListener('hashchange',()=>{closeProjection();if(!location.hash.startsWith('#screen/')){document.body.classList.remove('class-screen');screenChannel?.close();screenChannel=null;}});
  function pendingPlan(v){
    return v.sessions.some(s=>{
      const key=v.id+':'+s.n;
      let buf=buffers[key];
      try{buf=buf||JSON.parse(sessionStorage.getItem('dm-class-plan:'+key));}catch{}
      return buf&&buf.base===JSON.stringify(s.blocks)&&JSON.stringify(buf.blocks)!==buf.base;
    });
  }
  window.DMClassroom={mount,screen,dispose,pendingPlan};
})();
