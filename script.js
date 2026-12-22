(function () {
  // Куда отправлять заявки. Пока пусто, форма честно говорит, что не подключена.
  var SEND_URL = '';

  var root = document.querySelector('.pb');
  if (!root) return;
  var $ = function (s, r) { return (r || root).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || root).querySelectorAll(s)); };
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Меню и кнопка быстрой связи: закрываем по ссылке, клику мимо и Escape
  $$('.pb-menu, .pb-fab').forEach(function (box) {
    document.addEventListener('click', function (e) {
      if (!box.contains(e.target) || e.target.closest('a')) box.open = false;
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && box.open) { box.open = false; $('summary', box).focus(); }
    });
  });

  // Вкладки с ценами
  var tabs = $$('[role="tab"]');
  function openTab(key, focus) {
    tabs.forEach(function (t) {
      var on = t.dataset.tab === key;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      $('#pb-panel-' + t.dataset.tab).hidden = !on;
      if (on) {
        var bar = t.parentNode;
        bar.scrollLeft = t.offsetLeft - bar.offsetLeft - 20;
        if (focus) t.focus();
      }
    });
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { openTab(t.dataset.tab); });
    t.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) openTab(tabs[(i + d + tabs.length) % tabs.length].dataset.tab, true);
    });
  });

  // Расчёт за 3 шага
  var quiz = $('.pb-quiz'), back = $('.pb-back'), step = 1;
  function show(n) {
    step = n;
    $$('fieldset', quiz).forEach(function (f) { f.hidden = +f.dataset.step !== n; });
    $$('.pb-quiz__bar i').forEach(function (i, k) { i.classList.toggle('is-on', k < n); });
    back.hidden = n === 1;
    $('.pb-form__msg', quiz).textContent = '';
  }
  function pick(key) {
    $$('[data-for]', quiz).forEach(function (g) { g.hidden = g.dataset.for !== key; });
    $$('[name="detail"]', quiz).forEach(function (r) { r.checked = false; });
    show(2);
  }
  // Ловим клик мышью или пальцем: стрелки клавиатуры выбирают ответ, но дальше ведёт только Enter
  quiz.addEventListener('click', function (e) {
    var r = e.target;
    if (r.type !== 'radio' || (!e.detail && !e.pointerType)) return;
    if (r.name === 'service') pick(r.dataset.key);
    if (r.name === 'detail') show(3);
  });
  quiz.addEventListener('keydown', function (e) {
    var r = e.target;
    if (r.type !== 'radio' || r.name === 'channel' || e.key !== 'Enter') return;
    e.preventDefault();
    r.checked = true;
    if (r.name === 'service') pick(r.dataset.key); else show(3);
    var next = $('fieldset:not([hidden]) [data-for]:not([hidden]) input, fieldset:not([hidden]) [name="channel"]', quiz);
    if (next) next.focus();
  });
  back.addEventListener('click', function () { show(step - 1); });
  show(1);

  // Плавный переход по ссылкам внутри страницы
  root.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var to = document.getElementById(a.getAttribute('href').slice(1));
    if (!to) return;
    e.preventDefault();
    if (a.dataset.tab) openTab(a.dataset.tab);
    if (a.dataset.service) {
      $('[data-key="' + a.dataset.service + '"]', quiz).checked = true;
      pick(a.dataset.service);
    }
    to.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  });

  // Листание работ
  var row = $('.pb-works__row'), arrows = $$('.pb-works__nav button');
  function sync() {
    arrows[0].disabled = row.scrollLeft < 5;
    arrows[1].disabled = row.scrollLeft + row.clientWidth > row.scrollWidth - 5;
  }
  arrows.forEach(function (b) {
    b.addEventListener('click', function () {
      row.scrollBy({ left: b.dataset.dir * 400, behavior: calm ? 'auto' : 'smooth' });
    });
  });
  row.addEventListener('scroll', sync, { passive: true });
  window.addEventListener('resize', sync);
  sync();

  // Телефон
  function digits(v) {
    var d = v.replace(/\D/g, '');
    if (d[0] === '8' || d[0] === '7') d = d.slice(1);
    return d.slice(0, 10);
  }
  $$('input[type="tel"]').forEach(function (i) {
    i.addEventListener('input', function (e) {
      i.removeAttribute('aria-invalid');
      if (e.inputType && e.inputType.indexOf('delete') === 0) return;
      var d = digits(i.value);
      if (!d) return;
      i.value = '+7 (' + d.slice(0, 3) + (d.length > 2 ? ') ' : '') + d.slice(3, 6) +
        (d.length > 6 ? '-' + d.slice(6, 8) : '') + (d.length > 8 ? '-' + d.slice(8) : '');
    });
  });

  // Отправка
  $$('form').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = $('.pb-form__msg', f), tel = f.elements.phone, btn = $('[type="submit"]', f);
      if (digits(tel.value).length < 10) {
        tel.setAttribute('aria-invalid', 'true');
        tel.focus();
        msg.textContent = 'Введите номер полностью, 10 цифр после +7';
        return;
      }
      if (!f.elements.consent.checked) {
        f.elements.consent.focus();
        msg.textContent = 'Отметьте согласие, без него мы не можем принять заявку';
        return;
      }
      if (!SEND_URL) {
        msg.textContent = 'Форма пока не подключена, заявка не отправлена';
        return;
      }
      btn.disabled = true;
      fetch(SEND_URL, { method: 'POST', body: new FormData(f) }).then(function (r) {
        if (!r.ok) throw 0;
        msg.textContent = 'Заявка принята. Свяжемся с вами и назовём стоимость';
        f.reset();
      }).catch(function () {
        msg.textContent = 'Не удалось отправить. Позвоните нам или попробуйте ещё раз';
      }).then(function () { btn.disabled = false; });
    });
  });
})();
