/* 점프맵 5–12차시: 실제 Studio 촬영 + 단계별 수업 */
(function(root){
'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lessons={
5:{title:'출발과 도착을 정해요',intro:'파란 곳에서 시작해 노란 곳까지 가요.',check:'이름만 바꾼 발판은 출발점이 되지 않아요.',steps:[
['시작과 끝','넓은 두 발판을 골라요','Stop에서 길의 양 끝에 넓고 낮은 발판을 놓아요. 파랑은 출발, 노랑은 도착으로 정해요.','두 발판 모두 Anchored·CanCollide를 켜요.'],
['출발점 놓기','SpawnLocation을 출발 발판 위에','탐색기에서 SpawnLocation을 골라 Move로 파란 발판 위에 놓아요. 없으면 선생님과 추가해요.','다른 SpawnLocation도 있는지 찾아요. 출발 이름만 붙이는 것과 달라요.'],
['출발 확인','Play에서 어디에 나타났나요?','파란 출발점에 나타나는지 확인하고 노란 도착점까지 가요. 끝나면 Stop하고 저장해요.','사진 속 캐릭터도 실제 Play에서 출발점에 생성됐어요.','lesson05-play']],question:'발판 이름을 ‘출발’로 바꾸면 그곳에 태어날까요?',choices:['아니요. SpawnLocation을 확인해요','네. 이름만 바꾸면 돼요']},
6:{title:'간격 하나만 바꿔 비교해요',intro:'앞 간격이 줄면 뒤 간격은 어떻게 될까요?',check:'한 발판을 옮긴 뒤에는 앞과 뒤를 모두 건너 봐요.',steps:[
['어려운 곳 찾기','한 번 막힌 간격을 골라요','지난 작품을 Play해서 어려운 곳 한 군데를 찾아요. Stop으로 돌아와 그 발판을 골라요.','높이와 크기는 그대로 두어요.','lesson05'],
['간격 비교','가운데 발판만 조금 옮겨요','Move의 수평 화살표로 이전 발판 쪽에 조금 가까이 옮겨요. 사진 두 장의 가운데 발판을 비교해요.','앞 간격은 줄지만 뒤 간격은 늘어날 수 있어요.'],
['다시 건너기','앞과 뒤를 모두 확인해요','Play에서 바꾼 발판의 앞뒤를 건너요. 더 어려워졌다면 Stop 후 Ctrl+Z로 되돌려요.','편하게 건넌 상태를 골라 저장해요.']],question:'가운데 발판을 앞으로 옮긴 뒤 어디를 확인할까요?',choices:['앞과 뒤 간격 모두','앞 간격만']},
7:{title:'잠깐 쉴 넓은 자리를 만들어요',intro:'낮은 기둥 위 발판과 넓은 쉼터를 구분해요.',check:'기둥과 윗발판은 서로 다른 물체예요.',steps:[
['기둥과 윗발판','낮은 기둥 위에 발판을 놓아요','Stop에서 낮은 기둥과 윗발판을 각각 골라요. 옆에서 보고 너무 높지 않게 맞춰요.','기둥과 윗발판 모두 Anchored·CanCollide를 켜요.'],
['쉼터 넓히기','다음 발판을 넓은 쉼터로','Scale로 쉼터의 가로 폭만 넓혀요. 높이와 앞뒤 간격은 그대로 두어요.','캐릭터가 잠시 멈출 공간을 만들어요.'],
['쉬었다 출발','쉼터에 서서 다음 길을 봐요','Play에서 쉼터에 올라가 멈춰요. 다음 발판으로 다시 출발할 수 있는지 확인해요.','막히면 Stop → 높이나 간격 하나만 조절 → 다시 확인해요.']],question:'쉼터 폭의 효과를 비교하려면 무엇을 그대로 둘까요?',choices:['높이와 간격','아무것도 그대로 두지 않아요']},
8:{title:'올라가고 돌아오는 길을 이어요',intro:'사다리로 올라가고 낮은 계단으로 돌아와요.',check:'사다리 아래 진입과 위쪽 내리는 자리를 모두 확인해요.',steps:[
['올라갈 곳','낮은 TrussPart를 골라요','선생님이 준비한 사다리 아래로 갈 수 있게 놓아요. 사진의 흰 격자 물체가 사다리예요.','사다리가 어려우면 낮은 계단을 선택해도 돼요.'],
['위아래 연결','위쪽 쉼터와 돌아오는 길','위에 넓은 발판을 놓고 고정해요. 낮은 계단을 이어 아래로 돌아오는 길을 만들어요.','계단이 통로를 막지 않는지 옆에서도 봐요.'],
['왕복 확인','올라가기와 내려오기 모두','Play에서 아래로 접근 → 올라가기 → 쉼터에 서기 → 계단으로 돌아오기를 해요.','어려운 곳 한 군데만 Stop에서 고친 뒤 다시 확인해요.']],question:'사다리에서 확인할 곳은 어디일까요?',choices:['아래 진입과 위쪽 출구 모두','사다리 가운데만']},
9:{title:'내게 맞는 길을 선택해요',intro:'컨베이어 또는 넓은 고정 길, 둘 다 성공이에요.',check:'장치가 없어도 출발과 도착을 연결하면 성공이에요.',steps:[
['경로 선택','초록 길 또는 파란 장치','처음에는 넓고 낮은 고정 길을 이어도 좋아요. 장치를 선택했다면 준비된 컨베이어를 놓아요.','선택한 길의 Anchored·CanCollide를 확인해요.'],
['조건 하나','폭 또는 속도 하나만','고정 길은 폭을 조절해요. 컨베이어는 속성의 AssemblyLinearVelocity를 확인해요.','+X 방향 예: X=10, Y=0, Z=0. 길 방향에 따라 X·Z와 부호가 달라요.'],
['도착 확인','Play에서 이동 방향 확인','컨베이어 위에서 밀리는 방향과 내려서는 곳을 봐요. 고정 길은 끝까지 편하게 걸어 봐요.','재수강생은 속도 10과 20을 비교해요. 방향과 길 크기는 그대로!']],question:'화면만 돌리면 컨베이어의 이동 방향도 바뀔까요?',choices:['아니요. 설정한 축 방향은 그대로예요','네. 화면을 따라 바뀌어요']},
10:{title:'고정 다리 또는 깜박이는 발판',intro:'편한 다리로 건너도, 기다렸다 건너도 좋아요.',check:'처음에는 고정 다리만 완성해도 성공이에요.',steps:[
['안전한 길','기다릴 자리부터 만들어요','넓은 출발·도착 발판과 아래쪽 안전 바닥을 남겨요. 초록 고정 다리로 건너도 돼요.','보라 발판만 깜박이게 하고 나머지 발판은 그대로 두어요.'],
['장치 선택','보라 발판 안에 Script','장치를 선택했다면 보라 발판 아래 일반 Script 하나를 넣어요. 아래 전체 코드를 복사해 기존 내용을 바꿔요.','투명도와 CanCollide를 함께 바꿔야 보이지 않을 때 통과해요.'],
['두 번 관찰','먼저 보고, 그다음 건너요','Play에서 나타남·사라짐을 두 번 관찰한 뒤 건너요. 어려우면 고정 다리를 이용해요.','재수강생: 첫 wait(2)만 wait(3)으로 바꾸고 서 있을 시간을 비교해요.']],question:'투명도만 1로 바꾸면 발판을 통과할까요?',choices:['아니요. CanCollide도 확인해요','네. 안 보이면 무조건 통과해요']},
11:{title:'다음 길이 한눈에 보이게 해요',intro:'갈림길에서 다음 발판을 찾을 수 있나요?',check:'안내판과 장식이 걷는 길을 막지 않게 해요.',steps:[
['헷갈린 곳','캐릭터 눈높이로 길 찾기','Play에서 출발부터 가며 다음 발판을 모르겠는 곳 한 군데를 찾아요. Stop해요.','위에서만 잘 보이는 길도 캐릭터에게는 다를 수 있어요.'],
['안내 하나','색 또는 안내 문구 하나','다음 발판의 색 하나를 바꾸거나 준비된 안내판 문구 하나를 수정해요.','사진의 노란 표시처럼 길을 고르는 단서를 남겨요.'],
['전체 연결','출발에서 도착까지 다시','Play에서 안내를 보고 다음 길을 골라요. 끝까지 이어지는지 확인해요.','재수강생은 안내 전후를 같은 위치에서 비교하고 이유를 말해요.']],question:'안내판을 놓은 뒤 꼭 확인할 것은?',choices:['길 안내와 통행이 모두 되는지','글자 수가 많은지']},
12:{title:'내 점프맵을 완성하고 다시 열어요',intro:'짧아도 끝까지 갈 수 있는 내 작품이면 좋아요.',check:'저장과 다른 사람에게 공개하기는 별개예요.',steps:[
['완주 확인','출발부터 끝까지 가요','Play에서 실제 출발 위치부터 도착까지 가요. 막힌 곳은 간격·높이·안내 중 하나만 고쳐요.','새 장치를 더 넣기보다 완주할 수 있게 정리해요.'],
['저장 확인','Stop → 이름·위치 → 저장','실행을 멈춘 뒤 작품 이름과 저장 위치를 확인해요. 저장 완료 표시를 기다려요.','선생님과 확인하기 전에는 작업 중인 창을 닫지 않아요.'],
['다시 열기','같은 작품을 다시 찾아요','저장이 끝난 같은 작품을 다시 열어요. 오늘 바꾼 부분과 출발·도착이 남았는지 찾아요.','내가 바꾼 것 한 가지와 좋아진 점을 말하거나 가리켜요.']],question:'저장했으면 누구나 내 게임에 들어올 수 있을까요?',choices:['아니요. 공개는 별도예요','네. 저장하면 바로 공개돼요']}
};
const photo=(name,alt)=>'<figure class="studio-photo"><img src="assets/studio-photos/'+name+'.png" alt="'+esc(alt)+'"><figcaption>수업용 예제를 실제 Roblox Studio에서 촬영했어요.</figcaption></figure>';
function render(n,mode,v={},student=false,k,variant){
 const num=Math.floor(k/2)+1,q=(variant?.lessons||lessons)[num],save=k%2===1;if(!q)return null;const img=q.image||'lesson'+String(num).padStart(2,'0');
 let out='';
 const steps=save?[
 ['오늘 결과',n.t,'오늘 만든 부분을 사진과 비교하고 내 작품에서 가리켜요. 새 파일을 열지 않고 이어서 확인해요.','오늘 확인: '+q.check],
 ['저장하기','Stop 후 내 작품 저장','이름과 저장 위치를 확인한 뒤 저장해요. 저장 완료를 기다려요.','이 사이트의 체크 표시로 Studio 작품이 저장되지는 않아요.'],
 ['다시 열기','저장한 작품에서 다시 찾기','같은 작품을 다시 열어 오늘 바꾼 부분이 남았는지 확인해요.','다음 시간에도 이 작품에서 이어서 만들어요.']]:q.steps;
 if(mode==='explain')out='<div class="studio-split">'+photo(img,q.title)+'<div><span class="jump-eyebrow">'+(save?'오늘 만든 작품에서 확인':num===1?'준비된 작업에서 시작해요':(num-1)+'차시에 저장한 작품에서 이어서')+'</span><h3>'+esc(save?n.t:q.intro)+'</h3><p>'+esc(save?'내가 바꾼 곳 찾기 → Stop → 저장 → 다시 열기':q.check)+'</p><p class="jump-feedback">'+(save?'작품 이름과 저장 위치도 함께 확인해요.':'오늘은 '+steps.map(x=>esc(x[0])).join(' → '))+'</p></div></div><details class="studio-original"><summary>시작 준비와 자세한 설명</summary><p>'+esc(n.start)+'</p><p>'+esc(n.d)+'</p></details>';
 if(mode==='demo'){
 const i=Math.min(2,Math.max(0,+v.step||0)),s=steps[i];
 let visual=photo(s[4]||img,s[1]);
 if(!variant&&num===6&&!save&&i===1)visual='<div class="studio-gap-pair">'+photo('lesson05','변경 전: 가운데 발판 양쪽 간격')+photo('lesson06','변경 후: 앞 간격은 줄고 뒤 간격은 늘어난 모습')+'<span>변경 전</span><span>가운데 발판 이동 후</span></div>';
 out=(student?'<div class="studio-step-bar">'+steps.map((x,j)=>'<button data-studio-step="'+j+'" aria-pressed="'+(j===i)+'">'+(j+1)+'. '+esc(x[0])+'</button>').join('')+'</div>':'')+'<div class="studio-upper-demo"><div class="studio-upper-title"><span class="jump-eyebrow">시범 '+(i+1)+' / 3</span><h3>'+esc(s[1])+'</h3></div>'+visual+'<div class="studio-upper-instruction"><p>'+esc(s[2])+'</p><p class="jump-feedback">'+esc(s[3])+'</p></div></div>';
 if(n.words&&!save)out+='<div class="studio-word-row">'+n.words.split('\n').map(w=>'<button class="btn ghost" data-custom-word="'+esc(w)+'">'+esc(w)+' 복사</button>').join('')+'</div>';
 if(n.code&&!save)out+='<details class="studio-code"><summary>전체 시범 코드 · Studio의 Script에 붙여넣기</summary><div class="custom-code"><pre><code>'+esc(n.code)+'</code></pre><button class="btn ghost" data-custom-copy>시범 코드 복사</button></div></details>';
 }
 if(mode==='review')out='<div class="studio-review"><h3>'+esc(save?n.review:q.question)+'</h3>'+(student&&!save?'<div class="studio-step-bar">'+q.choices.map((x,i)=>'<button data-studio-feedback="'+esc(i===0?'맞아요! '+n.answer:'사진과 시범을 다시 확인해 봐요. '+q.check)+'">'+esc(x)+'</button>').join('')+'</div><p class="jump-feedback" role="status">내 생각을 고른 뒤 결과를 확인해요.</p>':student?'<details><summary>생각한 뒤 답 확인</summary><p>'+esc(n.answer)+'</p></details>':v.reveal?'<p class="jump-feedback">'+esc(n.answer)+'</p>':'')+'</div>';
 if(mode==='mission'){
 const levels={min:'처음이라면 · 함께 시작',basic:'익숙해지면 · 혼자 완성',chal:'재수강·더 도전 · 하나 비교'};
 out=student?'<div class="jump-mission-grid">'+Object.entries(levels).map(([key,label])=>'<section><h4>'+label+'</h4><p>'+esc(n[key])+'</p><label><input type="checkbox"> Studio에서 해 봤어요</label></section>').join('')+'</div><p class="jump-lab-foot">수강 횟수보다 오늘 할 수 있는 수준으로 골라요. 체크는 이 화면에만 표시돼요.</p>':'<h3>'+levels[v.level||'min']+'</h3><p>'+esc(n[v.level||'min'])+'</p>';
 }
 return '<div class="studio-lesson studio-upper'+(variant?' tower-visual':'')+'">'+out+'</div>';
}
root.DMStudioUpper={render,lessons};
})(typeof window==='undefined'?globalThis:window);
