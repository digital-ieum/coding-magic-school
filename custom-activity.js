/* 직접 만든 활동: 저장 형식과 강사/학생 화면 공용 렌더러. 입력 코드는 실행하지 않는다. */
(function(root){
  'use strict';
  const fields={t:120,d:6000,demo:6000,code:12000,review:3000,answer:3000,min:4000,basic:4000,chal:4000,demoSteps:12000,start:3000,words:2000};
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function normalize(value={}){const n={t:String(value.t||'활동').slice(0,120),d:String(value.d||'').slice(0,6000)};for(const k of Object.keys(fields).slice(2))if(typeof value[k]==='string'&&value[k])n[k]=value[k].slice(0,fields[k]);if(/^(jump|tower):(?:[0-9]|1[0-9]|2[0-3])$/.test(value.visualRef||''))n.visualRef=value.visualRef;return n;}
  const para=(text,fallback)=>'<p class="custom-text">'+esc(text||fallback)+'</p>';
  function steps(n){return String(n.demoSteps||n.demo||'').split('\n').map(s=>s.trim()).filter(Boolean);}
  function demoCard(n,step=0,student=false){const visual=root.DMJumpVisual?.demo(n,step,student);if(visual)return visual;const a=steps(n),i=Math.min(Math.max(0,Number(step)||0),Math.max(0,a.length-1));const parts=(a[i]||'시범을 준비하고 있어요.').split('|');
    return '<div class="custom-demo"'+(student?' data-demo="'+esc(JSON.stringify(n))+'"':'')+'><p class="chip">시범 '+(i+1)+' / '+Math.max(1,a.length)+'</p>'+(parts.length===3?['고를 것','할 일','확인'].map((label,j)=>'<h3>'+label+'</h3>'+para(parts[j].trim(),'')).join(''):para(a[i],''))+(student?'<div class="row"><button class="btn ghost" data-custom-step="'+(i-1)+'" '+(i===0?'disabled':'')+'>이전 단계</button><button class="btn" data-custom-step="'+(i+1)+'" '+(i>=a.length-1?'disabled':'')+'>다음 단계</button></div>':'')+'</div>';
  }
  function render(value,mode,view={}){const n=normalize(value);const visual=root.DMJumpVisual?.render(n,mode,view);if(visual)return visual;let body='';
    if(mode==='explain')body=(n.start?'<h3>시작 전에</h3>'+para(n.start,''):'')+para(n.d,'설명을 준비하고 있어요.');
    else if(mode==='demo')body=demoCard(n,view.step,view.student)+(n.words?'<div class="row">'+n.words.split('\n').filter(Boolean).map(w=>'<button class="btn ghost" data-custom-word="'+esc(w)+'">'+esc(w)+' 복사</button>').join('')+'</div>':'')+(n.code?'<details><summary>전체 시범 코드 · 복사해서 Studio에서 실행</summary><div class="custom-code"><pre><code>'+esc(n.code)+'</code></pre><button type="button" class="btn ghost" data-custom-copy>시범 코드 복사</button></div></details>':'');
    else if(mode==='review')body=para(n.review,'오늘 바꾼 것과 결과를 말해 볼까요?')+(view.reveal&&n.answer?'<div class="class-hint custom-text">'+esc(n.answer)+'</div>':'');
    else{const labels={min:'도움받아 시작',basic:'혼자 해 보기',chal:'새롭게 도전'};const level=Object.hasOwn(labels,view.level)?view.level:'min';body='<h3>'+labels[level]+'</h3>'+para(n[level],'이 수준의 미션은 아직 준비하지 않았어요. 선생님과 다음 활동을 골라요.');}
    return '<h2>'+esc(n.t)+'</h2>'+body;
  }
  function student(value,index){const n=normalize(value);const visual=root.DMJumpStudent?.student(n,index);if(visual)return visual;const section=(title,body)=>'<details class="student-extra"><summary>'+title+'</summary>'+body+'</details>';
    return '<article class="card tact custom-student"><h3>'+index+'. '+esc(n.t)+'</h3><span class="chip act">수업 활동</span>'+section('설명',render(n,'explain'))+section('시범',render(n,'demo',{student:true}))+section('복습',render(n,'review')+(n.answer?section('생각한 뒤 답 확인',para(n.answer,'')):''))+section('추가 미션',['min','basic','chal'].filter(k=>n[k]).map(k=>render(n,'mission',{level:k})).join('')||para('미션을 준비하고 있어요.',''))+'</article>';
  }
  const api={normalize,render,student,fields,steps,demoCard};root.DMCustom=api;if(typeof module!=='undefined')module.exports=api;
  if(typeof document!=='undefined')document.addEventListener('click',async e=>{const step=e.target.closest('[data-custom-step]');if(step){const root=step.closest('.custom-demo');root.outerHTML=demoCard(JSON.parse(root.dataset.demo),step.dataset.customStep,true);return;}const word=e.target.closest('[data-custom-word]');if(word){try{await navigator.clipboard.writeText(word.dataset.customWord);word.textContent='복사했어요';}catch{word.textContent=word.dataset.customWord+' · 선택해서 복사해 주세요';}}});
  if(typeof document!=='undefined')document.addEventListener('click',async e=>{const b=e.target.closest('[data-custom-copy]');if(!b)return;try{await navigator.clipboard.writeText(b.closest('.custom-code').querySelector('code').textContent);b.textContent='복사했어요';}catch{b.textContent='코드를 선택해서 복사해 주세요';}});
})(typeof window==='undefined'?globalThis:window);
