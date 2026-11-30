// 킥스캔 판매 사이트 움직임 — 화면에 보일 때만 돌고, '동작 줄이기' 설정이면 끝 화면만 보여요
(function () {
  'use strict';
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var won = function (n) { return Math.round(n).toLocaleString('ko-KR'); };
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  // 숫자 0 → 값 (+ 붙이기)
  function count(el, to, ms, plus, suf) {
    if (!el) return;
    var fmt = function (v) { return (plus && to > 0 ? '+' : '') + won(v) + (suf || ''); };
    if (RM) { el.textContent = fmt(to); return; }
    var t0 = performance.now();
    (function step() { var k = Math.min(1, (performance.now() - t0) / ms), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(to * e); if (k < 1) requestAnimationFrame(step); })();
  }
  // 보이면 한 번 시작
  function onSee(el, fn, th) {
    if (!el) return;
    if (!('IntersectionObserver' in window)) return fn();
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); fn(); } }); }, { threshold: th || 0.3 });
    io.observe(el);
  }
  // 보이는 동안만 도는 반복
  function loop(el, once, gap) {
    if (!el) return;
    var vis = false, busy = false;
    var go = function () { if (busy || !vis) return; busy = true; once().then(function () { busy = false; setTimeout(go, gap || 0); }); };
    if (RM || !('IntersectionObserver' in window)) { vis = true; return go(); }
    new IntersectionObserver(function (es) { es.forEach(function (e) { vis = e.isIntersecting; if (vis) go(); }); }, { threshold: 0.25 }).observe(el);
  }

  // 1) 스크롤하면 떠오르기
  $$('[data-rv]').forEach(function (el) { el.classList.add('rv'); });
  if (RM) $$('.rv').forEach(function (el) { el.classList.add('on'); });
  else $$('.rv').forEach(function (el) { onSee(el, function () { el.classList.add('on'); }, 0.12); });

  // 2) 첫 화면 소싱 결과: 모으기 → 조회 → 줄마다 재고 확인 · 수익 세기 · 품절은 지우기
  var hero = document.getElementById('heroDemo');
  if (hero) {
    var bar = hero.querySelector('.pg i'), lab = hero.querySelector('.pg-l'), rows = $$('tbody tr', hero), foot = hero.querySelector('.foot');
    var paint = function (tr, fin) {
      var st = tr.querySelector('[data-st]'), pf = tr.querySelector('[data-pf]');
      st.innerHTML = tr.dataset.out ? '<span class="tag no">품절</span>' : tr.dataset.stock;
      if (fin) { pf.textContent = '+' + won(+tr.dataset.profit); if (tr.dataset.out) { tr.classList.add('gone'); } }
    };
    var reset = function () {
      rows.forEach(function (tr) { tr.classList.remove('on', 'gone'); tr.querySelector('[data-st]').innerHTML = '<span class="ld">확인 중</span>'; tr.querySelector('[data-pf]').textContent = '–'; });
      if (bar) { bar.style.transition = 'none'; bar.style.width = '0%'; void bar.offsetWidth; }
      if (foot) foot.classList.remove('on');
    };
    if (RM) { rows.forEach(function (tr) { tr.classList.add('on'); paint(tr, true); }); if (bar) bar.style.width = '100%'; if (lab) lab.textContent = '완료 · 수익 사이즈 3개'; if (foot) foot.classList.add('on'); }
    else loop(hero, async function () {
      reset();
      lab.textContent = '매입처 세일 모으는 중 · 0 / 53곳';
      bar.style.transition = 'width 2.2s cubic-bezier(.3,.6,.3,1)'; bar.style.width = '62%';
      for (var i = 1; i <= 53; i += 4) { lab.textContent = '매입처 세일 모으는 중 · ' + Math.min(53, i) + ' / 53곳'; await wait(150); }
      lab.textContent = 'KREAM 시세 · 매입처 재고 확인 중';
      bar.style.transition = 'width 1.4s ease'; bar.style.width = '100%';
      await wait(500);
      for (var j = 0; j < rows.length; j++) {
        var tr = rows[j]; tr.classList.add('on'); await wait(380);
        paint(tr, false);
        if (tr.dataset.out) { tr.querySelector('[data-pf]').textContent = '+' + won(+tr.dataset.profit); await wait(450); tr.classList.add('gone'); }
        else count(tr.querySelector('[data-pf]'), +tr.dataset.profit, 700, true);
        await wait(260);
      }
      lab.textContent = '완료 · 수익 사이즈 3개 (품절 1개 뺌)';
      if (foot) foot.classList.add('on');
      await wait(5200);
    }, 300);
  }

  // 3) 1 · 2 · 3 단계 차례로 밝히기
  var steps = $$('.steps > div');
  if (steps.length && !RM) { var si = 0; steps[0].classList.add('act'); setInterval(function () { steps[si].classList.remove('act'); si = (si + 1) % steps.length; steps[si].classList.add('act'); }, 2200); }

  // 4) 손익 계산: 줄마다 나타나고 남는 돈 세기
  var calc = document.getElementById('calcDemo');
  if (calc) {
    var cr = $$('.row', calc), sum = calc.querySelector('[data-sum]');
    if (RM) { cr.forEach(function (r) { r.classList.add('on'); }); sum.textContent = '+' + won(+sum.dataset.sum) + '원'; }
    else onSee(calc, async function () { for (var i = 0; i < cr.length; i++) { cr[i].classList.add('on'); await wait(330); } count(sum, +sum.dataset.sum, 900, true, '원'); }, 0.4);
  }

  // 5) 판매 자동화 기록: 한 줄씩 쌓이기
  var logEl = document.getElementById('sellLog');
  if (logEl) {
    var items = $$('li', logEl);
    if (RM) items.forEach(function (li) { li.classList.add('on'); });
    else loop(logEl, async function () {
      items.forEach(function (li) { li.classList.remove('on', 'new'); });
      await wait(400);
      for (var i = 0; i < items.length; i++) { if (i) items[i - 1].classList.remove('new'); items[i].classList.add('on', 'new'); await wait(1500); }
      items[items.length - 1].classList.remove('new');
      await wait(3200);
    }, 200);
  }

  // 6) 현장 앱: 바코드 스캔 → 삑 → 판정
  var ph = document.getElementById('phoneDemo');
  if (ph) {
    var pfs = $$('[data-pf]', ph);
    var fin = function () { pfs.forEach(function (el) { el.textContent = '+' + won(+el.dataset.pf); }); };
    if (RM) { ph.classList.add('res'); fin(); }
    else loop(ph, async function () {
      ph.classList.remove('hit', 'res'); pfs.forEach(function (el) { el.textContent = '–'; });
      ph.classList.add('scan'); await wait(2300);
      ph.classList.remove('scan'); ph.classList.add('hit'); await wait(450);
      ph.classList.add('res'); await wait(350);
      pfs.forEach(function (el, i) { setTimeout(function () { count(el, +el.dataset.pf, 700, true); }, i * 160); });
      await wait(4600);
    }, 300);
  }

  // 6-2) 소개 영상: 보이면 소리 없이 재생, 벗어나면 멈춤 ('동작 줄이기'면 손으로 재생)
  $$('video[data-auto]').forEach(function (v) {
    if (RM || !('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { v.muted = true; var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause(); }); }, { threshold: 0.35 }).observe(v);
  });

  // 7) 위 메뉴: 첫 화면(어두움)에서 내려가면 밝은 유리로
  var top = document.querySelector('.top.dk');
  if (top) { var tf = function () { top.classList.toggle('sc', window.scrollY > 24); }; window.addEventListener('scroll', tf, { passive: true }); tf(); }

  // 8) 카드 손전등 · 첫 화면 카드 기울이기 (마우스가 있는 기기만)
  if (!RM && window.matchMedia && matchMedia('(hover: hover)').matches) {
    document.addEventListener('pointermove', function (e) {
      var c = e.target && e.target.closest && e.target.closest('.card,.mini div,.plan,.st4 div'); if (!c) return;
      var r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });
    var tilt = document.querySelector('.tilt'), hx = document.querySelector('.hx');
    if (tilt && hx) {
      hx.addEventListener('pointermove', function (e) { var r = tilt.getBoundingClientRect(), x = (e.clientX - (r.left + r.width / 2)) / r.width, y = (e.clientY - (r.top + r.height / 2)) / r.height; tilt.style.setProperty('--ry', (-7 + x * 10).toFixed(2) + 'deg'); tilt.style.setProperty('--rx', (4 - y * 8).toFixed(2) + 'deg'); }, { passive: true });
      hx.addEventListener('pointerleave', function () { tilt.style.removeProperty('--ry'); tilt.style.removeProperty('--rx'); });
    }
  }

  // 9) 숫자 띠 세기
  $$('[data-cnt]').forEach(function (el) { onSee(el, function () { count(el, +el.dataset.cnt, 1300, false, el.dataset.suf || ''); }, 0.5); });

  // 10) 가격 비교 막대 · -53% 세기
  var bars = document.getElementById('bars');
  if (bars) {
    var offEl = document.querySelector('[data-off]');
    if (RM) { bars.classList.add('on'); }
    else onSee(bars, function () {
      bars.classList.add('on');
      if (!offEl) return;
      var v = +offEl.dataset.off, t0 = performance.now() + 500;
      (function st() { var k = Math.max(0, Math.min(1, (performance.now() - t0) / 1100)); offEl.textContent = '-' + Math.round(v * (1 - Math.pow(1 - k, 3))) + '%'; if (k < 1) requestAnimationFrame(st); })();
    }, 0.4);
  }
})();
