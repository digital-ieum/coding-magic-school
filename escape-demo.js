(function(root){
  'use strict';
  const digits=[3,7,4,5];
  function state(v={}) {
    return {revealed:digits.map((_,i)=>v.revealed?.[i]===true),descending:v.descending===true,answer:v.answer===true,
      setup:['ready','name','nested','anchor'].includes(v.setup)?v.setup:'ready',
      timed:v.timed===true,opacity:[0.3,0.7,1].includes(v.opacity)?v.opacity:0.7,seconds:v.seconds===10?10:5,
      phase:['closed','open','elapsed'].includes(v.phase)?v.phase:'closed'};
  }
  function next(value,action) {
    const s=state(value);
    if(action==='reset')return state();
    if(/^tile[0-3]$/.test(action)){s.revealed[Number(action.slice(-1))]=true;return s;}
    if(action==='answer')return {...s,answer:!s.answer};
    if(action==='ascending'||action==='descending')return {...s,descending:action==='descending',answer:false};
    if(['ready','name','nested','anchor'].includes(action))return {...s,setup:action,phase:'closed'};
    if(action==='stay'||action==='timed')return {...s,timed:action==='timed',phase:'closed'};
    if(['0.3','0.7','1'].includes(action))return {...s,opacity:Number(action),phase:'closed'};
    if(action==='5'||action==='10')return {...s,seconds:Number(action),phase:'closed'};
    if(action==='touch'&&s.setup==='ready')return {...s,phase:'open'};
    if(action==='later'&&s.phase==='open'&&s.timed)return {...s,phase:'elapsed'};
    return s;
  }
  const btn=(text,action,active=false,disabled=false)=>'<button class="btn '+(active?'':'ghost')+'" data-class="escape" data-value="'+action+'"'+(active?' aria-pressed="true"':'')+(disabled?' disabled':'')+'>'+text+'</button>';
  function render(value,kind) {
    const s=state(value),open=s.phase==='open';
    let html='';
    if(kind==='numbers'){
      const all=s.revealed.every(Boolean),ordered=[...digits].sort((a,b)=>s.descending?b-a:a-b).join('');
      html='<p class="class-lead">덮개를 밟으면 무엇이 달라질까요?</p><div class="escape-tiles">'+digits.map((n,i)=>'<div class="escape-tile '+(s.revealed[i]?'revealed':'')+'"><strong>'+(s.revealed[i]?n:'?')+'</strong><span>덮개 '+(i+1)+' · '+(s.revealed[i]?'안 보임':'보임')+'</span>'+btn((i+1)+'번 밟기','tile'+i,false,s.revealed[i])+'</div>').join('')+'</div><p class="class-hint">밟은 덮개: Transparency = 1 · CanCollide = true<br>안 보여도 계속 서 있을 수 있어요. 아래 숫자판은 따로 있어요.</p><div class="escape-controls">'+btn('작은 수부터','ascending',!s.descending)+btn('큰 수부터','descending',s.descending)+btn(s.answer?'답 가리기':'순서 확인','answer',false,!all)+btn('처음으로','reset')+'</div><p class="class-lead">안내판: '+(s.descending?'큰':'작은')+' 수부터 차례로</p><p role="status">'+(!all?'네 발판을 모두 밟고 숫자를 찾아요.':s.answer?'Code = "'+ordered+'" · 안내판 순서와 코드도 함께 맞춰요.':'숫자를 안내판 순서로 바꾸면 어떤 네 자리가 될까요?')+'</p>';
    }else{
      if(kind==='door')html+='<p>코드는 Workspace 바로 아래 이름이 Door인 문을 찾아요.</p><div class="escape-controls">'+[['ready','맞는 이름·자리'],['name','이름이 door라면'],['nested','Step3 안에 있다면'],['anchor','앵커가 꺼졌다면']].map(([a,t])=>btn(t,a,s.setup===a)).join('')+'</div><pre class="class-focus-code"><code>'+({ready:'Workspace\n└ Door  ⚓',name:'Workspace\n└ door  ⚓',nested:'Workspace\n└ Step3\n   └ Door  ⚓',anchor:'Workspace\n└ Door  (Anchored 꺼짐)'}[s.setup])+'</code></pre>';
      else html+='<div class="escape-controls">'+btn('계속 열리는 문','stay',!s.timed)+btn('닫히는 문 · 선택','timed',s.timed)+'</div><div class="escape-controls">'+[0.3,0.7,1].map(n=>btn('투명도 '+n,String(n),s.opacity===n)).join('')+(s.timed?[5,10].map(n=>btn(n+'초',String(n),s.seconds===n)).join(''):'')+'</div>';
      const problem={name:'Door와 door는 다른 이름이에요. 대문자 D로 고쳐요.',nested:'workspace.Door는 Step3 안의 문을 찾지 못해요. 새 문을 Workspace 바로 아래로 옮겨요.',anchor:'문이 바닥으로 떨어질 수 있어요. Anchored를 켜요.'}[s.setup];
      html+='<div class="escape-door '+(open?'open':'')+'"><div class="escape-door-drawing" style="opacity:'+(open?1-s.opacity:1)+'"></div><strong>'+(problem?'먼저 고쳐요':open?'문 열림 · 통과 가능':'문 닫힘 · 통과 불가')+'</strong><p>CanCollide = '+(!open)+' · Transparency = '+(open?s.opacity:0)+'</p></div><div class="escape-controls">'+btn('열쇠 발판 밟기','touch',false,!!problem||open)+(s.timed?btn(s.seconds+'초 뒤 모습','later',false,!open):'')+btn('처음으로','reset')+'</div><p role="status" class="class-hint">'+(problem|| (open?(s.timed?'기다린 뒤 원래 상태로 돌아가요. 다음 버튼을 눌러 확인해요.':'기본 코드는 한 번 열리면 계속 열려 있어요.') :s.phase==='elapsed'?'문이 다시 보이고 막혀요. 다시 밟으면 열려요.':'발판을 밟기 전에는 문이 보이고 막혀요.'))+'</p>';
      if(kind==='key')html+='<pre class="class-focus-code"><code>workspace.Door.CanCollide = false\nworkspace.Door.Transparency = '+s.opacity+(s.timed?'\nwait('+s.seconds+')\nworkspace.Door.Transparency = 0\nworkspace.Door.CanCollide = true':'')+'</code></pre><p>CanCollide는 통과, Transparency는 보이는 정도를 바꿔요.</p>';
    }
    return '<div class="escape-demo">'+html+'<p class="class-caption">이 화면은 한 번 닿았을 때의 변화를 보여주는 단계별 시범이에요. 시간은 버튼으로 넘겨요. 실제 작품은 Roblox Studio의 Play에서 확인해요.</p></div>';
  }
  const api={state,next,render};if(typeof module!=='undefined')module.exports=api;root.DMEscape=api;
})(typeof window==='undefined'?globalThis:window);
