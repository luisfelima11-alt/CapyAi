// Landing em Liquid Glass "Meia-noite" (21/dez/2026).
// 1) As seções surgem ao rolar. Sem este script, ou com "reduzir movimento",
//    tudo já está visível: a classe que esconde só entra aqui.
// 2) O brilho do vidro segue o mouse/dedo (variáveis --mx/--my).
// 3) A barra do topo escurece depois que a página rola, para o texto não sumir
//    quando passa sobre a foto clara da Yara.
(function () {
  'use strict';
  var calmo = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var raiz = document.documentElement;

  if (!calmo && 'IntersectionObserver' in window) {
    raiz.classList.add('lp-anima');
    var obs = new IntersectionObserver(function (itens) {
      itens.forEach(function (item) {
        if (!item.isIntersecting) return;
        item.target.classList.add('visible');
        obs.unobserve(item.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    document.querySelectorAll('.reveal').forEach(function (el) { obs.observe(el); });
  } else {
    document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('visible'); });
  }

  if (!calmo) {
    document.addEventListener('pointermove', function (e) {
      var alvo = e.target && e.target.closest ? e.target.closest('.lp-vidro') : null;
      if (!alvo) return;
      var r = alvo.getBoundingClientRect();
      alvo.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      alvo.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    }, { passive: true });
  }

  var topo = document.querySelector('.lp-topo');
  if (topo) {
    var marcar = function () { topo.classList.toggle('lp-topo--rolado', window.scrollY > 24); };
    marcar();
    window.addEventListener('scroll', marcar, { passive: true });
  }
})();
