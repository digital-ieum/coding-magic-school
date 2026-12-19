/* 따라 하기 그림 — 단계마다 그림이 하나씩 쌓인다. 완성 모습은 처음부터 흐리게 보인다.
   window.DMBuild.mount(el, block)   block.build = {h, bg, pieces:[...], steps:[{show,hide,set,hl,say,tree}]} */
(function () {
  "use strict";
  const esc = (v) => String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const CH = '<i class="hd"></i><i class="bd"></i><i class="lg"></i>';

  function stateAt(B, k) {
    const st = {}, vis = new Set(), news = new Set();
    B.pieces.forEach((p) => { st[p.id] = Object.assign({}, p); if (p.base) vis.add(p.id); });
    let tree = null;
    for (let i = 0; i <= k && i < B.steps.length; i++) {
      const s = B.steps[i];
      (s.show || []).forEach((id) => { if (!vis.has(id) && i === k) news.add(id); vis.add(id); });
      (s.hide || []).forEach((id) => vis.delete(id));
      Object.keys(s.set || {}).forEach((id) => Object.assign(st[id], s.set[id]));
      if (s.tree) tree = s.tree;
    }
    return { st, vis, news, tree };
  }

  function pieceHTML(p, cls) {
    const t = p.t || "b";
    let style = "left:" + p.x + "%;bottom:" + p.y + "%;";
    if (p.w != null) style += "width:" + p.w + "%;";
    if (p.h != null) style += "height:" + p.h + "%;";
    if (p.c) style += "--c:" + p.c + ";";
    if (p.d != null) style += "--d:" + p.d + "px;";
    if (p.rot) style += "transform:rotate(" + p.rot + "deg);";
    if (p.op != null) style += "opacity:" + p.op + ";";
    let inner = "";
    if (t === "c") inner = CH;
    else if (t === "k") inner = "<b>" + esc(p.label) + "</b>";
    else if (t === "t" || t === "ui" || t === "f") inner = p.label ? "<span>" + esc(p.label) + "</span>" : "";
    else if (t === "spark") inner = "<i>✦</i><i>✦</i><i>✦</i>";
    else if (t === "smoke") inner = "<i></i><i></i><i></i>";
    else if (p.label) inner = "<span>" + esc(p.label) + "</span>";
    if (p.badge) inner += '<em class="bdg">' + esc(p.badge) + "</em>";
    return '<div class="pc t-' + t + (p.dash ? " dash" : "") + (p.red ? " red" : "") + (p.hole ? " hole" : "") + (p.sel ? " sel" : "") + (p.run ? " run" : "") + (p.dir < 0 ? " rev" : "") + (cls || "") + '" data-id="' + esc(p.id) + '" style="' + style + '">' + inner + "</div>";
  }

  function mount(el, b) {
    const B = b.build, N = B.steps.length;
    let k = 0;
    el.classList.add("bld");
    el.innerHTML =
      '<div class="bstage bg-' + (B.bg || "water") + '" style="height:' + (B.h || 230) + 'px"><div class="ghostl"></div><div class="live"></div></div><div class="bsay" hidden></div>' +
      '<div class="btree" hidden></div>' +
      '<div class="bctl"><button class="btn sm ghost" data-b="-1" aria-label="이전 단계">◀ 이전</button><span class="bnum"></span><button class="btn sm" data-b="1" aria-label="다음 단계">다음 ▶</button><button class="btn sm ghost" data-b="end">🏁 완성 모습</button></div>';
    const ghost = el.querySelector(".ghostl"), live = el.querySelector(".live"), say = el.querySelector(".bsay"), tree = el.querySelector(".btree"), num = el.querySelector(".bnum");
    const fin = stateAt(B, N - 1);
    ghost.innerHTML = B.pieces.filter((p) => fin.vis.has(p.id) && !/^(t|k|ui|c|spark|smoke|fire|light|ball)$/.test(p.t || "b") && !fin.st[p.id].mv).map((p) => pieceHTML(fin.st[p.id], " gh")).join("");
    let anims = [];
    function draw() {
      const S = stateAt(B, k), s = B.steps[k] || {};
      anims.forEach((a) => a.cancel()); anims = [];
      live.innerHTML = B.pieces.filter((p) => S.vis.has(p.id)).map((p) => pieceHTML(S.st[p.id], (S.news.has(p.id) ? " new" : "") + ((s.hl || []).indexOf(p.id) >= 0 ? " hl" : ""))).join("");
      // 움직임
      B.pieces.forEach((p) => {
        const q = S.st[p.id];
        if (!S.vis.has(p.id) || !q.mv) return;
        const n = live.querySelector('[data-id="' + p.id + '"]');
        if (n && n.animate && !matchMedia("(prefers-reduced-motion: reduce)").matches) anims.push(n.animate([{ left: q.x + "%", bottom: q.y + "%" }, { left: (q.mv.x != null ? q.mv.x : q.x) + "%", bottom: (q.mv.y != null ? q.mv.y : q.y) + "%" }], { duration: q.mv.ms || 2400, iterations: Infinity, direction: q.mv.once ? "normal" : "alternate", easing: "ease-in-out", fill: "forwards" }));
      });
      ghost.style.opacity = k >= N - 1 ? "0" : "1";
      if (s.say) { say.textContent = s.say; say.hidden = false; } else say.hidden = true;
      if (S.tree) { tree.hidden = false; tree.innerHTML = '<b>탐색기</b>' + S.tree.map((l) => "<div>" + esc(l) + "</div>").join(""); } else tree.hidden = true;
      num.textContent = k + 1 + " / " + N;
      el.querySelector('[data-b="-1"]').disabled = k === 0;
      el.querySelector('[data-b="1"]').disabled = k === N - 1;
      if (el._onStep) el._onStep(k);
    }
    el.addEventListener("click", (e) => {
      const a = e.target.closest("[data-b]"); if (!a) return;
      const v = a.dataset.b;
      k = v === "end" ? N - 1 : Math.max(0, Math.min(N - 1, k + +v));
      draw();
    });
    el.go = (i) => { k = Math.max(0, Math.min(N - 1, i)); draw(); };
    draw();
    return el;
  }
  window.DMBuild = { mount };
})();
