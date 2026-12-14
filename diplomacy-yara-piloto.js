(() => {
  'use strict';
  if (location.pathname.split('/').pop() !== 'diplomacy_aula_02.html' ||
      new URLSearchParams(location.search).get('yara') !== 'piloto') return;
  const lab = document.getElementById('diplomacy-speaking-lab');
  const tab = document.getElementById('tab-conversation');
  const cards = lab ? [...lab.querySelectorAll('div')].filter(el =>
    el.firstElementChild?.tagName === 'H4') : [];
  if (!tab || cards.length !== 3) return;

  const guides = [
    'Faça o papel do colega. Pergunte uma coisa por vez: Who did you meet with? What did you talk about? What did you agree to do? Depois de uma frase, peça um detalhe. Use Elena, exchange program e calendars só como pistas.',
    'O aluno tem um cartão privado na aula. Não tente adivinhar ou revelar o conteúdo. Faça perguntas no passado, uma de cada vez, para descobrir quem participou, o assunto, o acordo e o que ficou em aberto. Só troque de papel se o aluno pedir.',
    'Peça um resumo oral curto: quem, assunto, decisão e próximo passo. Depois faça uma pergunta de surpresa sem anunciá-la antes, por exemplo para esclarecer a data ou reagir à indisponibilidade da Elena.'
  ];
  const context = cards.map((card, i) => [
    'Você é Yara, parceira de conversação no Speaking Lab da Aula 2 de English for Diplomacy (How Did the Meeting Go?).',
    'A etapa atual é ' + (i + 1) + ' de 3: ' + card.querySelector('h4').textContent.trim(),
    'O aluno viu estas instruções: ' + card.querySelector('p').textContent.trim(),
    guides[i],
    'Faça uma pergunta curta em inglês, espere a resposta e dê no máximo uma correção útil por vez. Use português só para destravar. Não dê nota, não avalie sotaque e não diga que vê a tela. O aluno escolhe quando trocar de atividade.'
  ].join('\n'));
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = 'assets/css/liquid-glass.css?v=lg1';
  document.head.append(css);
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = 'diplomacy-yara-piloto.css?v=dy1';
  document.head.append(style);
  const el = (tag, label, className) => {
    const node = document.createElement(tag);
    node.textContent = label;
    if (className) node.className = className;
    return node;
  };
  const panel = el('div', '', 'dy-piloto lg-cartao');
  panel.setAttribute('aria-label', 'Prática guiada com a Yara');
  const title = el('strong', 'Prática guiada com a Yara');
  const note = el('p', 'Nesta prévia, a Yara acompanha a atividade escolhida. A chamada usa o microfone e os minutos da conta, sem compartilhar a tela.');
  const status = el('p', 'Carregando os controles…');
  status.setAttribute('role', 'status');
  const controls = el('div', '', 'dy-controles');
  const pause = el('button', 'Pausar', 'lg-botao lg-claro');
  const stop = el('button', 'Encerrar ligação', 'lg-botao lg-claro');
  pause.type = stop.type = 'button';
  controls.append(pause, stop);
  panel.append(title, note, controls, status);
  lab.querySelector('h3').after(panel);
  let call, ready = false, paused = false, active = 0;
  const buttons = cards.map((card, i) => {
    const button = el('button', 'Ligar com a Yara', 'dy-botao lg-botao lg-rosa');
    button.type = 'button';
    button.disabled = true;
    button.addEventListener('click', () => select(i));
    card.append(button);
    return button;
  });
  const busy = () => Boolean(call?.ligado() || call?.pendente());
  const refresh = () => {
    const on = Boolean(call?.ligado());
    pause.hidden = !on;
    stop.hidden = !busy();
    pause.textContent = paused ? 'Retomar ligação' : 'Pausar';
    buttons.forEach((button, i) => {
      button.disabled = !ready || Boolean(call?.pendente()) || (on && i === active);
      button.textContent = !on ? 'Ligar com a Yara' :
        i === active ? 'Atividade atual da ligação' : 'Continuar com a Yara nesta atividade';
    });
  };
  const where = () => 'Atividade ' + (active + 1) + ' de 3';
  const setStatus = message => { status.textContent = message; };
  function usage({uso, duracaoMs}) {
    const body = JSON.stringify({cenario:'aula:diplomacy_aula_02', uso, duracaoMs});
    try {
      if (navigator.sendBeacon?.('/api/conversa-uso', new Blob([body], {type:'application/json'}))) return;
    } catch (_) {}
    fetch('/api/conversa-uso', {method:'POST', headers:{'Content-Type':'application/json'}, body, keepalive:true}).catch(() => {});
  }
  function select(index) {
    if (!ready || tab.classList.contains('hidden') || call?.pendente()) return;
    active = index;
    if (call?.ligado()) {
      if (call.atualizarContexto(context[active], true)) {
        setStatus(where() + (paused ? ' · ligação pausada.' : ' · a Yara acompanha daqui.'));
      }
    } else {
      paused = false;
      void call.ligar({aula:'diplomacy_aula_02'});
    }
    refresh();
  }
  stop.addEventListener('click', () => call?.desligar('manual'));
  pause.addEventListener('click', () => {
    if (!call?.pausar(!paused)) return;
    paused = !paused;
    setStatus(where() + (paused ? ' · ligação pausada, microfone silenciado.' : ' · microfone ativo, pode falar.'));
    refresh();
  });
  function leave() { if (busy()) call.desligar('oculta'); }
  new MutationObserver(() => {
    if (tab.classList.contains('hidden')) leave();
  }).observe(tab, {attributes:true, attributeFilter:['class']});
  document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); });
  window.addEventListener('pagehide', leave);

  const engine = document.createElement('script');
  engine.src = 'conversa-core.js?v=vt2';
  engine.onload = () => {
    call = window.CapyChamada?.({
      contextoInicial: () => context[active],
      limitePilotoMs: 300000,
      aoEstado(state) {
        if (state === 'desconectado') paused = false;
        const messages = {
          microfone:'Pedindo permissão para o microfone…', conectando:'Chamando a Yara…',
          ouvindo:where() + ' · microfone ativo, pode falar.',
          falando:where() + ' · ouvindo você.', pensando:'A Yara está preparando uma resposta…',
          ia_falando:'A Yara está falando.', desconectado:'Ligação encerrada. O microfone está desligado.'
        };
        if (!paused && messages[state]) setStatus(messages[state]);
        refresh();
      },
      aoErro(message) { setStatus(message); refresh(); },
      aoDesligar(reason, data) {
        usage(data);
        if (reason === 'piloto') setStatus('O piloto chegou a 5 minutos. Continue a aula sem voz.');
        if (reason === 'oculta') setStatus('Ligação encerrada ao sair da prática oral.');
      }
    });
    ready = typeof call?.atualizarContexto === 'function' && typeof call?.pausar === 'function';
    setStatus(ready ? 'Microfone desligado. Selecione uma das atividades abaixo para ligar.' :
      'A voz não está disponível nesta prévia. Você pode continuar sem ligação.');
    refresh();
  };
  engine.onerror = () => setStatus('Não foi possível carregar a voz. Você pode continuar sem ligação.');
  document.head.append(engine);
  refresh();
})();
