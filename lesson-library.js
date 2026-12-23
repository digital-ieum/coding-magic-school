const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=structuredClone;
export function openLibrary({draft,blocks,id,save}){
 if(document.getElementById('lesson-bank'))return;
 if(!document.querySelector('#bank-style'))document.head.insertAdjacentHTML('beforeend','<link id="bank-style" rel="stylesheet" href="lesson-library.css?v=board1">');
 const M=window.DMClassModel,dialog=document.createElement('dialog');
 dialog.id='lesson-bank';dialog.setAttribute('aria-label','수업 자료실과 차시 구성');
 let v,selected=0,history=[],busy=false,drag=null,dirty=false;
 const title=e=>e.note?.t||e.overrides?.title||blocks[e.id||e]?.title||e.id||e;
 const btn=(action,label,extra='')=>'<button type="button" data-action="'+action+'" '+extra+'>'+esc(label)+'</button>';
 const bank=[];
 function catalogue(){
  bank.length=0;
  for(const b of Object.values(blocks))if(b.status==='done')bank.push({entry:b.id,source:'all',label:'공통 활동',text:b.goal||b.sub});
  for(const entry of draft.activityLibrary||[])bank.push({entry,source:'archive',label:'보관 활동',text:entry.note?.d||entry.overrides?.goal});
  for(const src of draft.venues)for(const s of src.sessions)for(const e of s.blocks){
    const entry=clone(e);if(entry&&typeof entry==='object')delete entry.guide;
    bank.push({entry,source:src.id,label:src.name+' · '+s.n+'차시',text:entry.note?.d||entry.overrides?.goal||blocks[entry.id||entry]?.goal});
  }
 }
 const locked=()=>M.locked(source());
 const source=()=>draft.venues.find(x=>x.id===v.id);
 function message(t){dialog.querySelector('[role=status]').textContent=t;}
 const opt=(key,label)=>'<option value="'+esc(key)+'">'+esc(label)+'</option>';
 function load(x){v=clone(x);selected=0;history=[];dirty=false;}
 load(draft.venues.find(x=>x.id===id));catalogue();
 dialog.innerHTML=`<header><h2>수업 자료실</h2><select aria-label="구성할 과정과 반" id="bank-venue"></select>${btn('new','＋ 새 기본안')}${btn('copy','기관·반으로 복사')}<i></i>${btn('undo','되돌리기')}${btn('save','초안 저장','class="primary"')}${btn('close','닫기')}</header>
 <div class="bank-body"><aside><h3>활동 찾기</h3><input type="search" placeholder="활동 이름이나 내용 검색" aria-label="활동 검색"><select id="bank-filter" aria-label="활동 출처"></select><div id="bank-list"></div></aside>
 <section><div class="bank-top"><h3></h3>${btn('add','＋ 차시 추가')}</div><div id="bank-board"></div></section></div>
 <footer><b></b><span role="status"></span></footer>`;
 document.body.append(dialog);
 const $=q=>dialog.querySelector(q),board=$('#bank-board'),filter=$('#bank-filter'),pick=$('#bank-venue');
 function menus(){
  pick.innerHTML=draft.venues.map(x=>opt(x.id,M.courseTitle(x)+' / '+x.name)).join('')+(source()?'':opt(v.id,v.name));pick.value=v.id;
  const prev=filter.value;
  filter.innerHTML=opt('','전체 자료')+opt('all','공통 활동')+opt('archive','보관 활동')+draft.venues.map(x=>opt(x.id,x.name)).join('');
  filter.value=prev||'';library();
 }
 function library(){
  const q=$('input').value.trim().toLowerCase(),seen=new Set();
  $('#bank-list').innerHTML=bank.map(({entry,source,label,text},i)=>{
   if(filter.value&&filter.value!==source)return '';
   if(![title(entry),label,text].join(' ').toLowerCase().includes(q))return '';
   const key=JSON.stringify(entry);if(seen.has(key))return '';seen.add(key);
   return `<article draggable="true" data-bank="${i}"><div><small>${esc(label)}</small><strong>${esc(title(entry))}</strong><p>${esc(text)}</p></div>${btn('preview','미리보기')}${btn('insert','＋','aria-label="선택 차시에 추가"')}</article>`;
  }).join('')||'<p>일치하는 활동이 없어요.</p>';
 }
 function status(){
  $('footer b').textContent=dirty?'저장 전':'저장됨';
  $('[data-action=undo]').disabled=!history.length;
  $('.bank-top h3').textContent=v.name+' · '+v.sessions.length+'차시';
 }
 function draw(note='활동을 끌어 놓거나 왼쪽 ＋로 선택한 차시에 넣으세요.'){
  status();message(locked()?'기본안 잠금 · 복사 후 편집하거나 기관별 현황에서 잠금을 해제하세요.':note);
  dialog.querySelectorAll('[data-action=save],[data-action=add]').forEach(b=>b.disabled=locked());
  board.innerHTML=v.sessions.map((s,i)=>`<div class="bank-session ${selected===i?'chosen':''}" data-session="${i}">
   <div class="bank-line">${btn('select',s.n+'차시')}<input aria-label="${s.n}차시 제목" maxlength="100" value="${esc(s.title)}"><small>${s.blocks.length}개</small>${btn('delete','차시 삭제')}</div>
   ${s.blocks.map((e,j)=>`<div draggable="true" data-row="${j}"><span>⠿</span><strong>${esc(title(e))}</strong>${btn('inspect','미리보기')}${btn('remove','빼기')}</div>`).join('')}
   <div data-end>＋ ${s.blocks.length?'맨 뒤에 놓기':'활동을 여기에 놓기'}</div></div>`).join('');
  if(locked()){
    board.querySelectorAll('input, [data-action=remove], [data-action=delete]').forEach(el=>el.disabled=true);
    board.querySelectorAll('[draggable]').forEach(el=>el.draggable=false);
    board.querySelectorAll('[data-end]').forEach(el=>el.hidden=true);
  }
 }
 function remember(){history.push(clone(v));if(history.length>40)history.shift();dirty=true;}
 function place(data,i,j){
   if(locked()){message('잠긴 기본안은 기관·반으로 복사한 뒤 편집하세요.');return;}
   let item;
   if(data.bank!==undefined)item=clone(bank[data.bank].entry);
   else{
    if(data.i===i&&(data.j===j||data.j+1===j))return;
    item=v.sessions[data.i].blocks[data.j];
   }
   const key=entry=>entry.id||entry;
   if(!item.note&&v.sessions[i].blocks.some((entry,k)=>!(data.i===i&&data.j===k)&&key(entry)===key(item))){
     message('이 차시에 같은 활동이 이미 있어요. 다른 차시에 넣어 주세요.');return;
   }
   remember();
   if(data.bank===undefined){v.sessions[data.i].blocks.splice(data.j,1);if(data.i===i&&data.j<j)j--;}
   selected=i;v.sessions[i].blocks.splice(j,0,item);draw(i+1+'차시에 넣었어요.'); 
 }
 function discard(){return !dirty||confirm('저장 전인 구성을 버리고 이동할까요?');}
 function choose(i){selected=i;board.querySelectorAll('[data-session]').forEach((el,k)=>el.classList.toggle('chosen',k===i));message((i+1)+'차시 선택 · 왼쪽 ＋로 활동을 넣어 보세요.');}
 function show(i){board.children[i]?.scrollIntoView({block:'nearest'});}
 function pending(x){
   return x?.sessions.some(s=>{
     try{const buf=JSON.parse(sessionStorage.getItem('dm-class-plan:'+x.id+':'+s.n));return buf&&buf.base===JSON.stringify(s.blocks)&&JSON.stringify(buf.blocks)!==buf.base;}catch{return false;}
   });
 }
 async function commit(x){
   if(pending(source()))throw Error('오늘 수업에서 편집 중인 활동을 먼저 초안 저장해 주세요.');
   busy=true;dialog.inert=true;
   try{
    draft.activityLibrary=await save(x);
    const i=draft.venues.findIndex(y=>y.id===x.id);
    draft.venues[i<0?draft.venues.length:i]=clone(x);
    const position=selected;load(x);selected=Math.min(position,v.sessions.length-1);
    catalogue();menus();draw('PC에 저장했어요. 닫으면 이 구성이 오늘 수업에 표시됩니다.');
   }finally{busy=false;dialog.inert=false;}
 }
 function uid(){return 'class-'+crypto.randomUUID();}
 filter.onchange=library;$('input').oninput=library;
 pick.onchange=()=>{if(!discard()){pick.value=v.id;return;}load(draft.venues.find(x=>x.id===pick.value));menus();draw();board.scrollTop=0;};
 let typing=null;
 board.oninput=e=>{
   if(!e.target.matches('input'))return;
   const i=Number(e.target.closest('[data-session]').dataset.session);
   if(typing!==e.target){remember();typing=e.target;}
   v.sessions[i].title=e.target.value.trim()||('활동 주제 '+(i+1));status();
 };
 board.onfocusout=()=>{typing=null;};
 board.onchange=e=>{
   if(!e.target.matches('input'))return;
   const i=Number(e.target.closest('[data-session]').dataset.session);
   const name=e.target.value.trim()||v.sessions[i].title;e.target.value=name;
   if(name!==v.sessions[i].title){remember();v.sessions[i].title=name;status();}
 };
 dialog.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('.bank-line input'))e.target.blur();});
 dialog.oncancel=e=>{dialog.querySelector(".bank-line input:focus")?.blur();if(busy||!discard())e.preventDefault();};
 const guard=e=>{if(dirty||busy||dialog.querySelector('.bank-line input:focus')){e.preventDefault();e.returnValue='';}};
 window.addEventListener('beforeunload',guard);
 dialog.onclose=()=>{window.removeEventListener('beforeunload',guard);dialog.remove();};
 dialog.onclick=async e=>{
   const action=e.target.closest('[data-action]')?.dataset.action;
   if(busy)return;
   const card=e.target.closest('[data-session]'),i=card?Number(card.dataset.session):selected;
   if(card)choose(i);
   try{
    if(action==='preview'){DMOverview.preview(bank[+e.target.closest('article').dataset.bank].entry,blocks);return;}
    if(action==='inspect'){DMOverview.preview(v.sessions[i].blocks[+e.target.closest('[data-row]').dataset.row],blocks);return;}
    if(locked()&&['insert','remove','add','delete','save','undo'].includes(action)){message('기본안이 잠겨 있어요. 복사한 반을 선택해 주세요.');return;}
    if(action==='close'&&discard())dialog.close();
    if(action==='save')await commit(v);
    if(action==='new'){
      const name=prompt('새 기본안 이름을 입력하세요. 예) 여름방학 점프맵')?.trim();if(!name)return;
      const countText=prompt('몇 차시로 구성할까요?','6');if(countText===null)return;
      const count=Number(countText);
      if(!Number.isInteger(count)||count<1||count>100||name.length>70)throw Error('차시는 1~100 사이 정수, 이름은 70자 이내로 입력해 주세요.');
      if(draft.venues.some(x=>x.name===name+' · 기본안'))throw Error('같은 이름의 기본안이 있어요.');
      if(!discard())return;
      const key=uid();load({id:key,kind:'template',libraryOnly:true,name:name+' · 기본안',courseId:key,courseTitle:name,cards:{},sessions:Array.from({length:count},(_,i)=>({n:i+1,title:'활동 주제 '+(i+1),project:'general',blocks:[],open:false,date:null}))});
      dirty=true;menus();draw('차시 제목을 클릭해 고치고 활동을 넣어 주세요.');board.scrollTop=0;
    }
    if(action==='copy'){
      if(dirty)throw Error('초안 저장 후 복사해 주세요.');
      const name=prompt('새 기관과 반 이름을 입력하세요. 예) 어린이도서관 토요일반\n활동은 복사하고 강사 메모와 일정은 비워 둡니다.')?.trim();if(!name)return;
      const copy=M.copyClass(draft,v.id,uid(),name,JSON.stringify(v)).venues.at(-1);
      for(const s of copy.sessions)for(const entry of s.blocks)if(entry&&typeof entry==='object')delete entry.guide;
      await commit(copy);message('새 반을 저장했어요. 이 반에서 수정해도 원본은 그대로예요.');
    }
    if(action==='undo'&&history.length){v=history.pop();selected=Math.min(selected,v.sessions.length-1);dirty=JSON.stringify(v)!==JSON.stringify(source());draw();}
    if(action==='insert'){place({bank:+e.target.closest('article').dataset.bank},i,v.sessions[i].blocks.length);show(i);}
    if(action==='remove'){remember();v.sessions[i].blocks.splice(+e.target.closest('[data-row]').dataset.row,1);draw('구성에서 뺐어요. 자료실 원본은 그대로예요.');}
    if(action==='add'){remember();const n=v.sessions.length+1;v.sessions.push({n,title:'활동 주제 '+n,project:v.sessions.at(-1).project,blocks:[],open:false,date:null});selected=n-1;draw();show(selected);}
    if(action==='delete'){
      if(v.sessions.length===1)throw Error('차시 하나는 남겨 주세요.');
      if(!confirm((i+1)+'차시와 그 안의 활동을 구성에서 뺄까요?'))return;
      remember();v.sessions.splice(i,1);v.sessions.forEach((s,j)=>s.n=j+1);
      for(const c of Object.values(v.cards||{})){if(c.s===i+1)c.s=null;else if(c.s>i+1)c.s--;}
      selected=Math.min(i,v.sessions.length-1);draw();
    }
   }catch(err){message(err.message);}
 };
 function clear(){board.querySelectorAll('.drop').forEach(el=>el.classList.remove('drop'));}
 dialog.ondragstart=e=>{
   e.stopPropagation();
   const a=e.target.closest('article'),row=e.target.closest('[data-row]');
   if(!a&&!row)return;
   drag=a?{bank:+a.dataset.bank}:{i:+row.closest('[data-session]').dataset.session,j:+row.dataset.row};
   e.dataTransfer.effectAllowed=a?'copy':'move';e.dataTransfer.setData('text/plain',a?'활동 추가':'활동 이동');
 };
 dialog.ondragend=()=>{drag=null;clear();};
 function dest(e){
   const card=e.target.closest('[data-session]');if(!card||!drag)return;
   e.stopPropagation();e.preventDefault();
   const i=+card.dataset.session,row=e.target.closest('[data-row]');
   const j=e.target.closest('.bank-line')?0:row?+row.dataset.row+(e.clientY>row.getBoundingClientRect().top+row.offsetHeight/2?1:0):v.sessions[i].blocks.length;
   return {i,j,mark:card.querySelector('[data-row="'+j+'"]')||card.querySelector('[data-end]')};
 }
 board.ondragleave=e=>{if(!board.contains(e.relatedTarget))clear();};
 board.ondragover=e=>{
   if(!drag)return;
   const d=dest(e);clear();if(d)d.mark.classList.add('drop');
   const r=board.getBoundingClientRect();if(e.clientY<r.top+56)board.scrollTop-=24;else if(e.clientY>r.bottom-56)board.scrollTop+=24;
 };
 board.ondrop=e=>{const d=dest(e);if(d)place(drag,d.i,d.j);drag=null;clear();};
 menus();draw();dialog.showModal();
}

