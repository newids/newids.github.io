/* 찾기: 미션 거르기, 평가 질문 검색, 썸네일 미리 보기, 세 가지 자료의 작은 시연 */
(function () {
  'use strict';
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
  function $$(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /* ---------- 미션 거르기: 남은 카드는 새 자리로 미끄러진다 ---------- */
  var tools = document.querySelector('.tools'), cards = $$('.card'), state = { kind: '', topic: '' };
  tools.hidden = false;
  function press(group, value) { $$('[data-' + group + ']', tools).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset[group] === value)); }); }
  function apply(next) {
    state = Object.assign({}, state, next);
    press('kind', state.kind); press('topic', state.topic);
    var was = new Map(cards.filter(function (c) { return !c.hidden; }).map(function (c) { return [c, c.getBoundingClientRect()]; }));
    var shown = cards.filter(function (c) {
      c.hidden = Boolean(state.kind && !c.dataset.kinds.split(' ').includes(state.kind)) || Boolean(state.topic && c.dataset.topic !== state.topic);
      face(c, state.kind || 'guide');
      $$('.card__links li', c).forEach(function (li) { li.hidden = Boolean(state.kind && li.firstChild.dataset.kind !== state.kind); });
      return !c.hidden;
    });
    tools.querySelector('.tools__n').textContent = shown.length ? '미션 ' + shown.length + '개' : '조건에 맞는 미션이 없습니다';
    if (calm) return;
    shown.forEach(function (c, i) {
      var a = was.get(c), b = c.getBoundingClientRect();
      var from = a ? { transform: 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px)' } : { opacity: 0, transform: 'scale(0.94)' };
      c.animate([from, { opacity: 1, transform: 'none' }], { duration: 420, delay: a ? 0 : i * 25, easing: EASE, fill: 'backwards' });
    });
  }
  function face(card, kind) { $$('.card__scr img', card).forEach(function (img) { img.hidden = img.dataset.kind !== kind; }); card.dataset.face = kind; }
  tools.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (b) apply('kind' in b.dataset ? { kind: b.dataset.kind } : { topic: b.dataset.topic });
  });
  /* ../ 첫 화면에서 종류를 골라 들어온다: ?kind=eval#find */
  var asked = new URLSearchParams(location.search).get('kind');
  if (['guide', 'demo', 'eval'].includes(asked)) apply({ kind: asked });
  $$('[data-go]').forEach(function (b) {
    b.addEventListener('click', function () {
      apply({ kind: b.dataset.go, topic: '' });
      document.getElementById('find').scrollIntoView();
    });
  });

  /* ---------- 썸네일: 자료 이름을 가리키면 그 장면으로 바뀌고, 머물면 소리 없이 재생된다 ---------- */
  var canHover = matchMedia('(hover: hover)').matches, saving = navigator.connection && navigator.connection.saveData;
  cards.forEach(function (card) {
    var scr = card.querySelector('.card__scr'), timer = 0;
    card.dataset.face = 'guide';
    function stop() { clearTimeout(timer); $$('video', scr).forEach(function (v) { v.pause(); v.removeAttribute('src'); v.load(); v.remove(); }); }
    function preview() {
      stop();
      var a = card.querySelector('.kind[data-kind="' + card.dataset.face + '"]');
      if (calm || saving || !a.dataset.film || a.hasAttribute('data-pending')) return;
      timer = setTimeout(function () {
        var v = Object.assign(document.createElement('video'), { muted: true, playsInline: true, loop: true, src: a.dataset.film + '#t=' + Math.round(a.dataset.len * 0.3) });
        v.addEventListener('playing', function () { v.classList.add('is-on'); });
        scr.append(v);
        v.play().catch(function () {});
      }, 450);
    }
    scr.addEventListener('click', function () { card.querySelector('.kind[data-kind="' + card.dataset.face + '"]').click(); });
    if (!canHover) return;
    scr.addEventListener('pointerenter', preview);
    card.addEventListener('pointerleave', function () { stop(); face(card, state.kind || 'guide'); });
    $$('.kind', card).forEach(function (a) { a.addEventListener('pointerenter', function () { stop(); face(card, a.dataset.kind); }); });
    document.addEventListener('visibilitychange', stop);
  });

  /* ---------- 평가 질문 검색 ---------- */
  var search = document.querySelector('.search'), input = search.querySelector('input'), status = search.querySelector('[role="status"]');
  var hits = document.querySelector('.hits'), shelf = document.querySelector('.shelf');
  var all = $$('.q', shelf).map(function (a) {
    var id = a.dataset.open.split('/')[0].toUpperCase(), name = a.querySelector('.q__name').textContent, text = a.querySelector('.q__txt').textContent;
    return { a: a, id: id, ask: a.querySelector('.q__id').textContent, name: name, text: text, hay: squash(id + ' ' + name + ' ' + text) };
  });
  search.hidden = false;
  function squash(s) { return s.toLowerCase().replace(/\s+/g, ''); }
  function marked(text, words) {
    var span = document.createElement('span');
    var safe = words.map(function (w) { return Array.from(w).map(function (c) { return c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('\\s*'); });
    text.split(new RegExp('(' + safe.join('|') + ')', 'i')).forEach(function (part, i) {
      if (i % 2) span.append(Object.assign(document.createElement('mark'), { textContent: part }));
      else if (part) span.append(part);
    });
    return span;
  }
  function find() {
    var words = input.value.trim().split(/\s+/).filter(Boolean).map(squash);
    shelf.hidden = words.length > 0;
    hits.hidden = !words.length;
    if (!words.length) { status.textContent = ''; hits.replaceChildren(); return; }
    var found = all.filter(function (q) { return words.every(function (w) { return q.hay.includes(w); }); });
    status.textContent = found.length ? '질문 ' + found.length + '개를 찾았습니다' : '맞는 질문이 없습니다. 더 짧은 낱말로 찾아보세요.';
    hits.hidden = !found.length;
    hits.replaceChildren.apply(hits, found.map(function (q) {
      var li = document.createElement('li'), a = q.a.cloneNode(true);
      a.querySelector('.q__id').textContent = q.id + ' ' + q.ask;
      ['name', 'text'].forEach(function (k) {
        var span = marked(q[k], words);
        span.className = k === 'name' ? 'q__name' : 'q__txt';
        a.querySelector('.' + span.className).replaceWith(span);
      });
      li.append(a);
      return li;
    }));
  }
  input.addEventListener('input', find);
  search.querySelector('.search__chips').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    input.value = b.textContent;
    find();
  });

  /* ---------- 세 가지 자료의 작은 시연. 보일 때 한 번, 포인터를 올리면 다시 ---------- */
  if (calm || !('IntersectionObserver' in window)) return;
  function film(el) { // word-relay-filmstrip: 필름이 한 칸씩 넘어간다
    var reel = el.querySelector('.demo__reel'), h = reel.firstElementChild.offsetHeight + 16;
    reel.animate([{ transform: 'translateY(' + -2 * h + 'px)' }, { transform: 'translateY(' + -2 * h + 'px)', offset: 0.2, easing: 'cubic-bezier(0.6,0,0.15,1)' }, { transform: 'translateY(' + -h + 'px)', offset: 0.42 }, { transform: 'translateY(' + -h + 'px)', offset: 0.68, easing: 'cubic-bezier(0.6,0,0.15,1)' }, { transform: 'none' }], { duration: 2800 });
    return el.querySelector('.demo__cap').animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 1100, delay: 2300, easing: 'steps(18)', fill: 'backwards' }).finished;
  }
  function steps(el) { // typewriter-moves: 명령을 치면 결과와 점이 함께 나아간다
    var lines = $$('code > span', el), keys = $$('.demo__keys span', el), dots = $$('.demo__dots i', el);
    lines.forEach(function (line, i) {
      var cmd = line.querySelector('i'), at = i * 620;
      if (cmd) cmd.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 520, delay: at + 100, easing: 'steps(12)', fill: 'backwards' });
      else line.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, delay: at, fill: 'backwards' });
      dots[i].animate([{ transform: 'scaleX(0)', transformOrigin: '0 50%' }, { transform: 'none', transformOrigin: '0 50%' }], { duration: 520, delay: at, easing: EASE, fill: 'backwards' });
    });
    keys[0].animate([{ opacity: 1, textDecorationColor: 'transparent' }, { opacity: 0.35 }], { duration: 400, delay: 900, fill: 'backwards' });
    return keys[2].animate([{ opacity: 0, transform: 'translateY(-60%)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: 720, easing: EASE, fill: 'backwards' }).finished.then(function () { return wait(1500); });
  }
  function flip(el) { // element-body-moves: 질문 카드가 뒤집혀 답이 된다
    return el.querySelector('.demo__card').animate([{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(0deg)', offset: 0.6, easing: 'cubic-bezier(0.33,1,0.68,1)' }, { transform: 'rotateY(180deg)' }], { duration: 2600 }).finished;
  }
  [['.demo--film', film], ['.demo--step', steps], ['.demo--flip', flip]].forEach(function (pair) {
    var el = document.querySelector(pair[0]), busy = false;
    function run() { if (busy) return; busy = true; pair[1](el).then(function () { busy = false; }, function () { busy = false; }); }
    var io = new IntersectionObserver(function (seen) { if (seen.some(function (s) { return s.isIntersecting; })) { io.disconnect(); run(); } }, { threshold: 0.6 });
    io.observe(el);
    if (pair[1] !== flip) el.addEventListener('pointerenter', run);
  });
})();
