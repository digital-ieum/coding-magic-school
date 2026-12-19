(function(root){
 'use strict';
 const presets=['0000','2580','8392'];
 function state(v={},seed='0000') {return {code:presets.includes(v.code)?v.code:seed,input:/^[0-9]{0,8}$/.test(v.input||'')?(v.input||''):'',open:v.open===true,result:['ready','correct','wrong','clear','closed','full'].includes(v.result)?v.result:'ready'};}
 function next(value,action,seed){const s=state(value,seed);
  if(presets.includes(action))return state({code:action});
  if(action==='reset')return state({},seed);
  if(action==='close')return {...s,open:false,input:'',result:'closed'};
  if(s.open)return s;
  if(action==='clear')return {...s,input:'',result:'clear'};
  if(action==='enter')return {...s,input:'',open:s.input===s.code,result:s.input===s.code?'correct':'wrong'};
  if(/^[0-9]$/.test(action))return s.input.length<8?{...s,input:s.input+action,result:'ready'}:{...s,result:'full'};
  return s;
 }
 function render(value,seed){const s=state(value,seed),btn=(t,a,disabled=false)=>'<button class="btn ghost" data-class="keypad" data-value="'+a+'"'+(disabled?' disabled':'')+'>'+t+'</button>';
 const message={ready:'번호를 누르고 Enter로 확인해요.',correct:'번호가 같아요. 문이 열리고 통과할 수 있어요.',wrong:'번호가 달라요. 문은 닫혀 있고 입력은 지워졌어요.',clear:'Clear로 입력을 모두 지웠어요.',closed:'3초 뒤 모습: 문이 다시 닫혀요.',full:'이 시범은 8자리까지만 입력해요. Clear 후 다시 눌러요.'}[s.result];
 return '<div class="keypad-demo"><p>첫 줄의 따옴표 안 숫자만 바꿔요. 게임용 예제 번호예요.</p><pre class="class-focus-code"><code>Code = "'+s.code+'"</code></pre><div class="keypad-controls">'+presets.map(x=>btn('번호 '+x,x)).join('')+btn('처음으로','reset')+'</div><div class="keypad-layout"><div><p>입력: <strong class="keypad-input">'+(s.input||'아직 없음')+'</strong></p><div class="keypad-grid">'+['1','2','3','4','5','6','7','8','9'].map(x=>btn(x,x,s.open)).join('')+btn('Clear','clear',s.open)+btn('0','0',s.open)+btn('Enter','enter',s.open)+'</div></div><div class="keypad-door '+(s.open?'open':'')+'"><h3>'+(s.open?'문 열림':'문 닫힘')+'</h3><p>CanCollide = '+(!s.open)+'</p><p>Transparency = '+(s.open?'0.8':'0')+'</p><p>'+(s.open?'통과할 수 있어요':'문에 막혀요')+'</p></div></div><p role="status" class="class-hint">'+message+'</p>'+btn('3초 뒤 모습 보기','close',!s.open)+'<p class="class-caption">단계별 시범이라 열린 상태를 잠깐 유지해요. 버튼으로 3초 뒤 모습을 보여 주세요. 실제 예제의 문은 wait(3) 뒤 자동으로 닫혀요. 이 숫자판은 마우스로 눌러요. 실제 작품은 Roblox Studio에서 확인해요.</p></div>';
 }
 const api={state,next,render};if(typeof module!=='undefined')module.exports=api;root.DMKeypad=api;
})(typeof window==='undefined'?globalThis:window);
