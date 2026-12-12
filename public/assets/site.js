// Comportamentos compartilhados: menu, barra que some ao rolar, contadores e filtros do blog.
(function () {
  var header = document.querySelector('.site-header');
  var btn = document.getElementById('menuBtn');
  var menu = document.getElementById('menu');

  // Menu em tela cheia
  function setMenu(open) {
    if (!menu || !btn) return;
    menu.hidden = !open;
    btn.textContent = open ? 'Fechar' : 'Menu';
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.classList.toggle('menu-open', open);
    if (open && header) header.classList.remove('is-hidden');
  }
  if (btn) btn.addEventListener('click', function () { setMenu(menu.hidden); });
  document.querySelectorAll('[data-close]').forEach(function (a) {
    a.addEventListener('click', function () { setMenu(false); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menu && !menu.hidden) setMenu(false);
  });

  // Barra do topo some ao rolar para baixo e volta ao rolar para cima
  var lastY = window.scrollY || 0;
  window.addEventListener('scroll', function () {
    var y = window.scrollY || 0;
    if (header && (!menu || menu.hidden)) {
      header.classList.toggle('is-hidden', y > lastY && y > 120);
    }
    lastY = y;
  }, { passive: true });

  // Números que contam a partir de zero quando aparecem na tela
  var counters = document.querySelectorAll('[data-count]');
  if (counters.length && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        var el = en.target, end = parseInt(el.getAttribute('data-count'), 10), t0 = performance.now();
        (function step(t) {
          var k = Math.min(1, (t - t0) / 1600);
          el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3)));
          if (k < 1) requestAnimationFrame(step);
        })(t0);
      });
    }, { threshold: 0.35 });
    counters.forEach(function (c) { c.textContent = '0'; io.observe(c); });
  }

  // Filtros do blog
  var chips = document.querySelectorAll('.chip[data-filter]');
  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      var f = chip.getAttribute('data-filter');
      chips.forEach(function (c) {
        var on = c === chip;
        c.classList.toggle('is-on', on);
        c.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      document.querySelectorAll('.post').forEach(function (p) {
        p.hidden = !(f === 'Todos' || p.getAttribute('data-cat') === f);
      });
    });
  });

  // Formulário da newsletter: ainda não envia para nenhum serviço
  document.querySelectorAll('.js-newsletter').forEach(function (form) {
    form.addEventListener('submit', function (e) { e.preventDefault(); });
  });
})();
