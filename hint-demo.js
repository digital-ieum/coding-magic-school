(function(root){
 'use strict';
 const digits=[6,1,2,9],ord=['첫째','둘째','셋째','넷째'];
 function state(v={}){return {target:[0,1,2,3].includes(v.target)?v.target:0,visible:[0,1,2,3].map(i=>v.visible?.[i]===true),seen:[0,1,2,3].map(i=>v.seen?.[i]===true),seconds:v.seconds===10?10:5,answer:v.answer===true,problem:['none','label','room'].includes(v.problem)?v.problem:'none',rooms:v.rooms===4?4:1,checked:[0,1,2,3,4].map(i=>v.checked?.[i]===true)};}
 function next(value,action){const s=state(value);
  if(action==='reset')return state();
  if(/^sign[0-3]$/.test(action))return {...s,target:Number(action.slice(-1))};
  if(action==='5'||action==='10')return {...s,seconds:Number(action),visible:[false,false,false,false]};
  if(['none','label','room'].includes(action))return {...s,problem:action,visible:[false,false,false,false]};
  if(action==='touch'&&s.problem==='none'){s.visible[s.target]=true;s.seen[s.target]=true;return s;}
  if(action==='later'){s.visible[s.target]=false;return s;}
  if(action==='answer'&&s.seen.every(Boolean))return {...s,answer:!s.answer};
  if(action==='one'||action==='four')return {...s,rooms:action==='four'?4:1,checked:[false,false,false,false,false]};
  if(/^check[0-4]$/.test(action)){const i=Number(action.slice(-1));s.checked[i]=!s.checked[i];return s;}
  return s;
 }
 const btn=(t,a,active=false,disabled=false)=>'<button class="btn '+(active?'':'ghost')+'" data-class="hint" data-value="'+a+'"'+(active?' aria-pressed="true"':'')+(disabled?' disabled':'')+'>'+t+'</button>';
 function render(value,kind){const s=state(value);let html='';
  if(kind==='finish'){
   const checks=['시작 위치에서 Play했어요','내가 넣은 힌트와 번호가 맞아요','문을 열고 탈출 지점까지 갔어요','막힌 곳을 고친 뒤 다시 확인했어요','Stop 후 저장 위치를 확인했어요'];
   html='<p class="class-lead">내가 완성한 만큼 연결하고 확인해요</p><div class="hint-controls">'+btn('완성한 방 하나','one',s.rooms===1)+btn('네 방 연결 · 확장','four',s.rooms===4)+btn('처음으로','reset')+'</div><div class="hint-route"><span>시작</span> → <span>'+(s.rooms===1?'내가 완성한 방':'Step1 → Step2 → Step3 → Step4')+'</span> → <span>탈출!</span></div><p>Roblox Studio에서 확인한 항목만 눌러요. 막힌 곳이 없다면 네 번째 항목은 그대로 두어도 돼요.</p><div class="hint-checks">'+checks.map((t,i)=>'<div class="'+(s.checked[i]?'checked':'')+'"><span>'+(s.checked[i]?'✓ 확인함':'□ 확인 전')+' · '+t+'</span>'+btn(s.checked[i]?'표시 취소':'확인 표시','check'+i,s.checked[i])+'</div>').join('')+'</div><p role="status">확인 표시 '+s.checked.filter(Boolean).length+' / 5 · 고친 뒤에는 관련 항목을 다시 시험해요.</p><p class="class-caption">수업 중 확인 표시이며 자동 검사나 저장 완료 판정은 아니에요. 새로고침하거나 활동을 바꾸면 초기화돼요.</p>';
  }else{
   const visible=s.visible[s.target],problem={label:'이 예제는 SIGN을 찾아요. TextLabel의 이름을 SIGN으로 맞춰요.',room:'힌트판이 Step4 안에 있는지, 이름이 Sign'+(s.target+1)+'인지 확인해요.'}[s.problem];
   html='<div class="hint-controls">'+digits.map((_,i)=>btn('Sign'+(i+1),'sign'+i,s.target===i)).join('')+btn('5초','5',s.seconds===5)+btn('10초','10',s.seconds===10)+'</div><pre class="class-focus-code"><code>local sign = workspace.Step4.Sign'+(s.target+1)+'.SurfaceGui.SIGN</code></pre><div class="hint-signs">'+digits.map((n,i)=>'<div class="hint-sign '+(s.target===i?'selected':'')+'"><b>Sign'+(i+1)+'</b><strong>'+(s.visible[i]?ord[i]+' 숫자 '+n:'글씨 숨김')+'</strong><small>TextTransparency = '+(s.visible[i]?0:1)+'</small></div>').join('')+'</div><div class="hint-controls">'+btn('선택한 발판 밟기','touch',false,!!problem||visible)+btn(s.seconds+'초 뒤 모습','later',false,!visible)+btn('처음으로','reset')+'</div><p role="status" class="class-hint">'+(problem|| (visible?'선택한 힌트 글씨가 보여요. 시간이 지나면 다시 숨겨요.':'힌트 글씨가 숨어 있어요. 발판을 밟아 보여 주세요.'))+'</p><pre class="class-focus-code"><code>sign.TextTransparency = 0\nwait('+s.seconds+')\nsign.TextTransparency = 1</code></pre><div class="hint-controls">'+btn('이름·자리 맞음','none',s.problem==='none')+btn('글씨 이름이 TextLabel이면','label',s.problem==='label')+btn('힌트판이 다른 방에 있다면','room',s.problem==='room')+'</div><div class="hint-controls">'+btn(s.answer?'번호 가리기':'모은 힌트 순서 확인','answer',false,!s.seen.every(Boolean))+'</div><p>'+(s.answer?'첫째 6 → 둘째 1 → 셋째 2 → 넷째 9 · Code = "6129"':'작은 수 순서가 아니라 첫째·둘째·셋째·넷째 순서예요.')+'</p><p class="class-caption">한 번 닿은 상황을 설명하는 시범이에요. 실제 5초·10초를 기다리는 대신 버튼으로 다음 상태를 보여 줘요. Roblox Studio에서는 시간이 지나면 숨겨져요.</p>';
  }
  return '<div class="hint-demo">'+html+'</div>';
 }
 const api={state,next,render};if(typeof module!=='undefined')module.exports=api;root.DMHint=api;
})(typeof window==='undefined'?globalThis:window);
