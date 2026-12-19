/* 직접 만든 활동: 저장 형식과 강사/학생 화면 공용 렌더러. 입력 코드는 실행하지 않는다. */
(function(root){
  'use strict';
  const fields={t:120,d:6000,demo:6000,code:12000,review:3000,answer:3000,min:4000,basic:4000,chal:4000};
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function normalize(value={}){const n={t:String(value.t||'활동').slice(0,120),d:String(value.d||'').slice(0,6000)};for(const k of Object.keys(fields).slice(2))if(typeof value[k]==='string'&&value[k])n[k]=value[k].slice(0,fields[k]);return n;}
  const para=(text,fallback)=>'<p class="custom-text">'+esc(text||fallback)+'</p>';
  function render(value,mode,view={}){const n=normalize(value);let body='';
    if(mode==='explain')body=para(n.d,'설명을 준비하고 있어요.');
    else if(mode==='demo')body=para(n.demo,'선생님의 시범을 함께 살펴봐요.')+(n.code?'<div class="custom-code"><pre><code>'+esc(n.code)+'</code></pre><button type="button" class="btn ghost" data-custom-copy>시범 코드 복사</button><p class="small">코드는 Roblox Studio에 넣고 실행해요.</p></div>':'');
    else if(mode==='review')body=para(n.review,'오늘 바꾼 것과 결과를 말해 볼까요?')+(view.reveal&&n.answer?'<div class="class-hint custom-text">'+esc(n.answer)+'</div>':'');
    else{const labels={min:'도움받아 시작',basic:'혼자 해 보기',chal:'새롭게 도전'};const level=Object.hasOwn(labels,view.level)?view.level:'min';body='<h3>'+labels[level]+'</h3>'+para(n[level],'이 수준의 미션은 아직 준비하지 않았어요. 선생님과 다음 활동을 골라요.');}
    return '<h2>'+esc(n.t)+'</h2>'+body;
  }
  function student(value,index){const n=normalize(value);const section=(title,body)=>'<details class="student-extra"><summary>'+title+'</summary>'+body+'</details>';
    return '<article class="card tact custom-student"><h3>'+index+'. '+esc(n.t)+'</h3><span class="chip act">선생님 활동</span>'+section('설명',render(n,'explain'))+section('시범',render(n,'demo'))+section('복습',render(n,'review')+(n.answer?section('생각한 뒤 답 확인',para(n.answer,'')):''))+section('추가 미션',['min','basic','chal'].filter(k=>n[k]).map(k=>render(n,'mission',{level:k})).join('')||para('미션을 준비하고 있어요.',''))+'</article>';
  }
  const api={normalize,render,student,fields};root.DMCustom=api;if(typeof module!=='undefined')module.exports=api;
  if(typeof document!=='undefined')document.addEventListener('click',async e=>{const b=e.target.closest('[data-custom-copy]');if(!b)return;try{await navigator.clipboard.writeText(b.closest('.custom-code').querySelector('code').textContent);b.textContent='복사했어요';}catch{b.textContent='코드를 선택해서 복사해 주세요';}});
})(typeof window==='undefined'?globalThis:window);
