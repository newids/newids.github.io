/* 모션그래픽 효과. 모두 한 번만 재생하고 멈추며, 끝나면 원래 마크업 상태로 돌아간다.
   동작 줄이기를 켰거나 필요한 API 가 없으면 아무 일도 하지 않는다(내용은 그대로 보인다).
   동작 문법 참고: https://github.com/Vincentwei1021/video-shotcraft (Apache-2.0) */
(function () {
  'use strict';
  var canAnimate = 'IntersectionObserver' in window && 'animate' in Element.prototype;
  if (!canAnimate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';
  var EASE_FALL = 'cubic-bezier(0.55, 0, 0.3, 1)';
  var EASE_SWIFT = 'cubic-bezier(0.6, 0, 0.15, 1)';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }
  function wait(ms) { return new Promise(function (done) { setTimeout(done, ms); }); }
  function make(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  }
  function clamp01(x) { return Math.min(1, Math.max(0, x)); }

  function onceVisible(el, threshold, run) {
    if (!el) return;
    var io = new IntersectionObserver(function (seen) {
      if (!seen.some(function (e) { return e.isIntersecting; })) return;
      io.disconnect();
      run(el);
    }, { threshold: threshold });
    io.observe(el);
  }

  /* 읽기 프로그램과 복사에는 원문을 남기고, 화면에는 글자별 사본을 보여 준다. */
  function ghost(el) {
    var text = el.textContent;
    var copy = make('span', 'm-ghost');
    copy.setAttribute('aria-hidden', 'true');
    el.replaceChildren(make('span', 'm-sr', text), copy);
    return { text: text, copy: copy, restore: function () { el.textContent = text; } };
  }

  /* glass-pill-dictation-typing: 빛이 글자에 자리를 내준다 */
  async function dictate(pill) {
    var g = ghost($('.pill__text', pill));
    var letters = Array.from(g.text).map(function (c) { return make('span', 'm-off', c); });
    var caret = make('span', 'm-caret');
    g.copy.append.apply(g.copy, [caret].concat(letters));
    pill.animate([{ scale: 1.25, filter: 'blur(4px)' }, { scale: 1, filter: 'blur(0)' }], { duration: 660, easing: EASE_OUT });
    $$('.wave i', pill).forEach(function (bar, i) {
      bar.animate([{ scale: '1 1' }, { scale: '1 1.3' }, { scale: '1 0.8' }, { scale: '1 1' }], { duration: 700, delay: i * 90, iterations: 3, easing: 'ease-in-out' });
    });
    var typing = letters.length * 66;
    $$('.pill__light, .pill__sun', pill).forEach(function (light) {
      light.animate([{ opacity: 1 }, { opacity: 0 }], { duration: typing + 200, delay: 330, easing: 'ease-in-out', fill: 'backwards' });
    });
    await wait(270);
    for (var i = 0; i < letters.length; i++) {
      letters[i].classList.remove('m-off');
      letters[i].after(caret);
      await wait(66);
    }
    await wait(250);
    g.restore();
  }

  /* vertical-word-roll-blur-cycle: 교본 → 미션 → 도구 → 색인 */
  function rollWord(em) {
    if ($('.roll__mask', em)) return; // 이미 도는 중
    var last = em.textContent;
    var words = em.dataset.roll.split(' ').concat(last);
    var STEP = 1150, TURN = 560, HOLD = 650;
    var finalWord = make('span', 'm-off', last);
    var mask = make('span', 'roll__mask');
    mask.setAttribute('aria-hidden', 'true');
    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.style.position = 'absolute';
    var rows = words.map(function (word, i) {
      var filter = document.createElementNS(NS, 'filter');
      var blur = document.createElementNS(NS, 'feGaussianBlur');
      filter.id = 'roll-blur-' + i;
      filter.append(blur); svg.append(filter);
      var row = make('span', 'roll__row', word);
      mask.append(row);
      return { el: row, blur: blur, url: 'url(#' + filter.id + ')' };
    });
    mask.append(svg);
    em.replaceChildren(finalWord, mask);

    function turn(u) {
      var quint = 1 - Math.pow(1 - u, 5);
      var back = 1 + 2.70158 * Math.pow(u - 1, 3) + 1.70158 * Math.pow(u - 1, 2);
      return 0.7 * quint + 0.3 * back;
    }
    var start = performance.now();
    function frame(now) {
      var t = now - start, p = 0;
      for (var s = 0; s < words.length - 1; s++) p += turn(clamp01((t - HOLD - s * STEP) / TURN));
      rows.forEach(function (row, i) {
        var d = Math.abs(i - p);
        var amount = d < 0.01 ? 0 : d < 1 ? 3 * d : 3 + 2 * Math.min(d - 1, 1);
        row.el.style.transform = 'translateY(' + (i - p) * 100 + '%)';
        row.el.style.opacity = d < 1 ? 1 - 0.65 * d : Math.max(0, 0.35 - 0.35 * (d - 1));
        row.el.style.color = 'color-mix(in oklch, var(--accent) ' + 100 * clamp01(1 - 2.4 * d) + '%, var(--ink-mute))';
        row.el.style.filter = amount ? row.url : 'none';
        row.blur.setAttribute('stdDeviation', '0 ' + amount.toFixed(2));
      });
      if (t < HOLD + (words.length - 2) * STEP + TURN) requestAnimationFrame(frame);
      else em.textContent = last;
    }
    requestAnimationFrame(frame);
  }

  /* integration-hub-map: 55 → 31 로 뒤집고, 분류 네 개가 함께 뜬 다음 함께 연결된다 */
  function connectHub(hub) {
    var FLIP = 1160, NODES = 500 + FLIP + 100, PIPES = NODES + 330;
    $('.hub__card', hub).animate([{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(180deg)' }],
      { duration: FLIP, delay: 500, easing: 'cubic-bezier(0.33, 1, 0.68, 1)', fill: 'backwards' });
    $('.hub__flash', hub).animate([{ opacity: 0 }, { opacity: 0.45, offset: 0.5 }, { opacity: 0 }], { duration: 140, delay: 500 + FLIP * 0.15 });
    $$('.hub__node', hub).forEach(function (node) {
      node.animate([{ opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1 }], { duration: 330, delay: NODES, easing: EASE_OUT, fill: 'backwards' });
    });
    $$('.hub__pipe', hub).forEach(function (pipe) {
      pipe.animate([{ strokeDasharray: '0 200', opacity: 0 }, { strokeDasharray: '0 200', opacity: 0.4, offset: 0.01 }, { strokeDasharray: '100 200', opacity: 0.4 }],
        { duration: 300, delay: PIPES, easing: 'ease-out', fill: 'backwards' });
    });
    function flow(delay, times) {
      $$('.hub__pulse', hub).forEach(function (pulse, i) {
        pulse.animate([{ strokeDashoffset: 14, opacity: 1 }, { strokeDashoffset: -102, opacity: 1 }], { duration: 1000, delay: delay + i * 170, iterations: times });
      });
    }
    flow(PIPES + 300, 2);
    hub.addEventListener('pointerenter', function () { flow(0, 2); });
  }

  /* typewriter-moves(error-retype): 평범한 말을 지우고 한 줄 명령을 더 빠르게 친다 */
  async function retype(code) {
    code.style.minWidth = code.offsetWidth + 'px'; // 치는 동안 상자 폭을 고정한다
    var g = ghost(code);
    var line = make('span'), caret = make('span', 'm-caret');
    g.copy.append(line, caret);
    async function type(text, ms) {
      for (var i = 1; i <= text.length; i++) { line.textContent = text.slice(0, i); await wait(ms); }
    }
    async function blink(times) {
      for (var i = 0; i < times * 2; i++) { caret.classList.toggle('m-off'); await wait(133); }
    }
    var draft = code.dataset.draft;
    await wait(900);
    await type(draft, 66);
    await blink(2);
    for (var n = draft.length - 1; n >= 0; n--) { line.textContent = draft.slice(0, n); await wait(50); }
    await type(g.text, 40);
    await blink(2);
    g.restore();
    code.style.minWidth = '';
  }

  /* word-relay-filmstrip: 단어가 바뀌는 순간에만 필름이 한 칸 움직인다 */
  async function relay(panel) {
    if (panel.dataset.busy) return;
    panel.dataset.busy = '1';
    var strip = $('.relay__strip', panel);
    var cards = $$('.relay__card', panel), verbs = $$('.relay__verb', panel);
    function focus(i) {
      panel.style.setProperty('--i', i);
      cards.forEach(function (c, k) { c.classList.toggle('is-on', k === i); });
    }
    function show(i) { verbs.forEach(function (v, k) { v.classList.toggle('is-on', k === i); }); }
    focus(0); show(0);
    for (var i = 1; i < cards.length; i++) {
      await wait(1300);
      var from = getComputedStyle(strip).transform;
      focus(i);
      var to = getComputedStyle(strip).transform;
      strip.animate([{ transform: from, filter: 'blur(0)' }, { filter: 'blur(2px)', offset: 0.45 }, { transform: to, filter: 'blur(0)' }], { duration: 600, easing: EASE_SWIFT });
      await verbs[i - 1].animate([{ transform: 'none' }, { transform: 'translateY(-110%)' }], { duration: 230, easing: 'ease-in' }).finished;
      show(i);
      $$('i', verbs[i]).forEach(function (letter, k) {
        letter.animate([{ transform: 'translateY(110%)' }, { transform: 'none' }], { duration: 420, delay: k * 50, easing: EASE_OUT, fill: 'backwards' });
      });
    }
    await wait(600);
    delete panel.dataset.busy;
  }

  /* 하이라이트: 한 장으로 겹쳐 있던 화면이 휜 벽으로 펼쳐지고, 포인터를 따라 벽이 조금 돈다 */
  function fanOut(panel) {
    var wall = $('.show__wall', panel), CENTER = 4, SWAY = 1.6, at = CENTER, goal = CENTER, running = false;
    $$('img', wall).forEach(function (img, i) {
      var far = Math.abs(i - CENTER);
      img.animate([
        { transform: 'translateZ(' + -far * 12 + 'px) rotateZ(' + (i - CENTER) * 2.5 + 'deg) scale(0.86)', filter: 'brightness(0.5)', opacity: far < 4 ? 1 : 0 },
        { transform: 'translateZ(' + -far * 12 + 'px) rotateZ(' + (i - CENTER) * 2.5 + 'deg) scale(0.86)', filter: 'brightness(1.5)', offset: 0.22 },
        { transform: getComputedStyle(img).transform }
      ], { duration: 1300, delay: far * 45, easing: EASE_SWIFT, fill: 'backwards' });
    });
    function follow() {
      at += (goal - at) * 0.09;
      if (Math.abs(goal - at) < 0.002) { at = goal; running = false; }
      wall.style.setProperty('--a', at.toFixed(4));
      if (running) requestAnimationFrame(follow);
    }
    function aim(to) { goal = to; if (!running) { running = true; requestAnimationFrame(follow); } }
    if (!matchMedia('(hover: hover)').matches) return;
    panel.addEventListener('pointermove', function (e) {
      var box = panel.getBoundingClientRect();
      aim(CENTER + ((e.clientX - box.left) / box.width - 0.5) * 2 * SWAY);
    });
    panel.addEventListener('pointerleave', function () { aim(CENTER); });
  }

  /* graze-face-tour: 기울어진 카드 위에 떠 있던 글이 차례로, 겹쳐서 내려앉는다 */
  function graze(card, order) {
    var DURATION = 1500, base = order * 260;
    card.classList.add('is-grazing');
    var camera = card.animate([
      { transform: 'perspective(1100px) rotateX(46deg) rotateY(-16deg) translateY(50px) scale(1.06)' },
      { transform: 'perspective(1100px) rotateX(0deg) rotateY(0deg) translateY(0) scale(1)' }
    ], { duration: DURATION, delay: base, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'backwards' });
    Array.from(card.children).forEach(function (part, i) {
      part.animate([
        { transform: 'translateZ(140px)', filter: 'drop-shadow(22px 46px 9px rgb(0 0 0 / 0.28))' },
        { transform: 'translateZ(0)', filter: 'drop-shadow(0 0 0 rgb(0 0 0 / 0))' }
      ], { duration: 620, delay: base + 260 + i * 90, easing: EASE_FALL, fill: 'backwards' });
    });
    camera.finished.then(function () { card.classList.remove('is-grazing'); }, function () {});
  }

  /* contact-shadow-lift: 한 번에 한 권씩 들었다 내려놓는다 */
  async function callBooks(list) {
    var books = $$('.book', list);
    for (var i = 0; i < books.length; i++) {
      books[i].classList.add('is-lifted');
      await wait(430);
      books[i].classList.remove('is-lifted');
      await wait(170);
    }
  }

  /* 목록: 줄은 제자리에 두고, 번호 → 제목 → 설명 → 태그 순으로 칸을 채운다 */
  function countUp(badge, steps, duration) {
    var text = badge.textContent, total = parseInt(text, 10);
    var g = ghost(badge);
    var windowEl = make('span', 'm-reel'), reel = make('span');
    for (var n = total - steps; n <= total; n++) reel.append(make('span', '', String(n)));
    windowEl.append(reel);
    g.copy.append(windowEl, text.replace(String(total), ''));
    reel.animate([{ transform: 'none' }, { transform: 'translateY(' + -steps + 'em)' }],
      { duration: duration, easing: EASE_OUT, fill: 'forwards' }).finished.then(g.restore, g.restore);
  }
  function prepareRow(row) {
    function cell(sel, from, to, duration, delay) {
      var a = $(sel, row).animate([from, to], { duration: duration, delay: delay, easing: EASE_OUT, fill: 'backwards' });
      a.pause();
      return a;
    }
    return [
      cell('.n', { transform: 'translateY(100%)', clipPath: 'inset(0 0 100% 0)' }, { transform: 'none', clipPath: 'inset(0 0 0 0)' }, 420, 0),
      cell('h3', { clipPath: 'inset(-10% 100% -10% 0)' }, { clipPath: 'inset(-10% 0 -10% 0)' }, 620, 60),
      cell('p', { opacity: 0 }, { opacity: 1 }, 460, 200),
      cell('.tags', { opacity: 0 }, { opacity: 1 }, 420, 320)
    ];
  }
  function fillRows(list) {
    var BEAT = 70, SHOWN = 0.35, nextAt = 0, isFirst = true, prepared = new Map();
    var badge = $('.count', list.closest('section'));
    var io = new IntersectionObserver(function (seen) {
      var ready = seen.filter(function (e) {
        // 가장자리에 걸치면 준비만 하고, 읽을 만큼 들어왔을 때 채운다
        if (e.isIntersecting && !prepared.has(e.target)) prepared.set(e.target, prepareRow(e.target));
        return e.isIntersecting && e.intersectionRatio >= SHOWN;
      });
      if (!ready.length) return;
      if (isFirst && badge) countUp(badge, ready.length, 500 + ready.length * BEAT);
      isFirst = false;
      ready.forEach(function (e) {
        io.unobserve(e.target);
        var now = performance.now();
        nextAt = Math.max(now, nextAt);
        setTimeout(function () { prepared.get(e.target).forEach(function (a) { a.play(); }); }, nextAt - now);
        nextAt += BEAT;
      });
    }, { threshold: [0, SHOWN] });
    $$('.entry', list).forEach(function (row) { io.observe(row); });
  }

  /* 마우스 오버: 배경 하나가 포인터를 따라 줄에서 줄로 미끄러진다 */
  function glide(list) {
    function moveTo(row) {
      list.style.setProperty('--top', row.offsetTop + 'px');
      list.style.setProperty('--bottom', list.clientHeight - row.offsetTop - row.offsetHeight + 'px');
    }
    list.classList.add('has-glide');
    $$('.entry', list).forEach(function (row) {
      row.addEventListener('pointerenter', function () {
        moveTo(row);
        if (list.classList.contains('is-gliding')) return;
        void getComputedStyle(list, '::before').clipPath; // 처음 들어올 때는 미끄러지지 않고 그 줄에서 나타난다
        list.classList.add('is-gliding');
      });
    });
    list.addEventListener('pointerleave', function () { list.classList.remove('is-gliding'); });
  }

  /* 마우스 오버: 카드가 포인터 쪽으로 기울고, 제목과 필름 띠는 한 번 더 재생된다 */
  function tilt(card) {
    var MAX_DEG = 5, queued = false, point = null;
    card.addEventListener('pointermove', function (e) {
      point = { x: e.clientX, y: e.clientY };
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () {
        queued = false;
        if (!point) return;
        var box = card.parentElement.getBoundingClientRect(); // 기울지 않는 목록을 기준으로 잰다
        var x = clamp01((point.x - box.left - card.offsetLeft + card.parentElement.offsetLeft) / card.offsetWidth);
        var y = clamp01((point.y - box.top - card.offsetTop + card.parentElement.offsetTop) / card.offsetHeight);
        card.style.setProperty('--ry', ((x - 0.5) * 2 * MAX_DEG).toFixed(2) + 'deg');
        card.style.setProperty('--rx', ((0.5 - y) * 2 * MAX_DEG).toFixed(2) + 'deg');
      });
    });
    card.addEventListener('pointerleave', function () {
      point = null;
      card.style.removeProperty('--rx');
      card.style.removeProperty('--ry');
    });
  }
  function initHover() {
    if (!matchMedia('(hover: hover)').matches) return;
    $$('.feat').forEach(tilt);
    $$('.entries').forEach(glide);
    var word = $('[data-roll]'), film = $('.relay');
    if (word) word.addEventListener('pointerenter', function () { rollWord(word); });
    if (film) film.addEventListener('pointerenter', function () { relay(film); });
  }

  function init() {
    onceVisible($('.pill'), 0, dictate);
    onceVisible($('[data-roll]'), 0, rollWord);
    onceVisible($('.hub'), 0.3, connectHub);
    onceVisible($('[data-draft]'), 0.8, retype);
    onceVisible($('.relay'), 0.6, relay);
    onceVisible($('.show'), 0.25, fanOut);
    $$('.feat').forEach(function (card, i) { onceVisible(card, 0.15, function () { graze(card, i % 2); }); });
    onceVisible($('.books'), 0.4, callBooks);
    $$('.entries').forEach(fillRows);
    initHover();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
