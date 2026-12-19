/* 6차시: 실제 접촉 횟수와 구분한, 코드 한 번 실행의 체력 계산 모형. */
(function (root) {
  'use strict';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const health = n => Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 100;
  function state(value = {}) {
    return {damage: value.damage === 2 ? 2 : 5, left:health(value.left), right:health(value.right),
      leftBefore: value.leftBefore == null ? null : health(value.leftBefore),
      rightBefore:value.rightBefore == null ? null : health(value.rightBefore)};
  }
  function next(value, action) {
    const s = state(value);
    if (action === 'reset') return state({damage:s.damage});
    if (action === 'two' || action === 'five') return state({damage:action === 'two' ? 2 : 5});
    if (action === 'left' && s.left > 0) { s.leftBefore=s.left;s.left=0; }
    if (action === 'right' && s.right > 0) { s.rightBefore=s.right;s.right=Math.max(0,s.right-s.damage); }
    return s;
  }
  const code = line => ['local function touchPart(hit)','    local humanoid = hit.Parent:FindFirstChild("Humanoid")','    if humanoid then','        '+line,'    end','end','script.Parent.Touched:Connect(touchPart)'].join('\n');
  function codeHTML(source) {
    return '<div class="health-code" role="region" aria-label="전체 코드 · 4번째 줄 비교">'+source.split('\n').map((line,i)=>'<div class="health-line '+(i===3?'health-focus':'')+'"><span aria-hidden="true">'+(i+1)+'</span><code>'+esc(line)+'</code></div>').join('')+'</div>';
  }
  const btn=(label,action,active=false)=>'<button class="btn ghost" data-class="compare" data-value="'+action+'"'+(active?' aria-pressed="true"':'')+'>'+label+'</button>';
  function render(value, interactive=false) {
    const s=state(value);
    const pane=(side,title,line,calc)=>'<section class="health-pane"><h3>'+title+'</h3>'+codeHTML(code(line))+'<div class="health-result" aria-live="polite"><span>'+calc+'</span><strong>현재 체력 '+s[side]+'</strong><progress max="100" value="'+s[side]+'" aria-label="'+title+' 현재 체력"></progress></div>'+(interactive?'<button class="btn" data-class="compare" data-value="'+side+'"'+(s[side]===0?' disabled':'')+'>'+title+' · 코드 한 번 실행</button>':'')+(s[side]===0?'<p>체력 0 · 실제 게임에서는 새 캐릭터로 다시 시작해요.</p>':'')+'</section>';
    return '<div class="health-compare"><p class="class-hint">앞 3줄과 끝 3줄은 같아요. 강조한 <b>4번째 줄</b>만 달라요.</p>'+(interactive?'<div class="class-controls">'+btn('5 빼기','five',s.damage===5)+btn('2 빼기','two',s.damage===2)+btn('체력 100으로 다시 비교','reset')+'</div>':'')+'<div class="health-grid">'+
      pane('left','0으로 정하기','humanoid.Health = 0',s.leftBefore==null?'먼저 결과를 예상해요':s.leftBefore+' → 0')+
      pane('right','현재 체력에서 빼기','humanoid.Health = humanoid.Health - '+s.damage,s.rightBefore==null?'먼저 결과를 예상해요':s.rightBefore+' − '+s.damage+' = '+s.right)+
      '</div><p class="class-caption">이 비교는 버튼 한 번에 코드 한 번만 계산해요. 실제 Roblox에서는 한 번 밟아도 여러 번 실행될 수 있어요. 체력이 저절로 채워지는 코드는 들어 있지 않아요. 줄 번호는 복사하지 않아요.</p></div>';
  }
  const api={state,next,code,render};
  if(typeof module!=='undefined') module.exports=api;
  root.DMHealthCompare=api;
})(typeof window==='undefined'?globalThis:window);
