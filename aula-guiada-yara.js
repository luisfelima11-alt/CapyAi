(function () {
  'use strict';
  const etapas = [
    {
      titulo: 'Entenda a reunião', instrucao: 'Leia a frase e escolha o que aconteceu.',
      enunciado: 'I met Elena yesterday to talk about the school visit.',
      pergunta: 'Who did Clara meet?', opcoes: ['The school director.', 'Elena.', 'Andrei.'], certa: 1,
      dica: 'Procure o nome logo depois de “met”.',
      guia: 'Ajude a localizar o nome que vem depois de “met”. No primeiro erro não solte o nome; peça que a pessoa procure e tente de novo.'
    },
    {
      titulo: 'Faça uma pergunta no passado',
      instrucao: 'Escolha a palavra que completa a pergunta e depois leia a frase inteira em voz alta.',
      enunciado: 'Did you ___ a date for the visit?', pergunta: 'Which word fits after “Did you”?',
      opcoes: ['chose', 'choosing', 'choose'], certa: 2,
      dica: '“Did” já indica o passado. Procure o verbo na forma base.',
      guia: 'Pratique perguntas no passado com did e o verbo na forma base. Reconheça tentativas como “Did you chose…?”, dê a pista antes de dizer a frase pronta e peça nova tentativa.'
    },
    {
      titulo: 'Conte como foi a reunião',
      instrucao: 'Conte em inglês quem participou, o que conversaram e qual é o próximo passo.',
      enunciado: 'I met … / We talked about … / Next, I’ll …',
      pergunta: 'The meeting was about a school visit. Clara met Elena. They still need to choose a date.',
      guia: 'Peça três ideias curtas: quem participou, o assunto e o próximo passo. Depois faça uma pergunta nova sobre a data. Se houver erro, corrija só um ponto e convide a tentar de novo. Não avalie sotaque nem dê nota.'
    }
  ];
  const $ = id => document.getElementById('ag-' + id);
  const ui = Object.fromEntries(['start','pause','stop','status','atividade','fim','fim-titulo','contador','progresso','titulo','instrucao','enunciado','pergunta','opcoes','feedback','prev','next','repetir'].map(id => [id,$(id)]));
  let etapa = 0, pausada = false, finalizada = false, telefone = null;
  let tentativas = etapas.map(() => null);
  const rotulos = {
    microfone: 'Pedindo permissão para usar o microfone…',
    conectando: 'Chamando a Yara…',
    ouvindo: 'Microfone ativo · pode falar',
    falando: 'Microfone ativo · ouvindo você',
    pensando: 'Yara está preparando uma resposta…',
    ia_falando: 'Yara está falando',
    desconectado: 'Ligação encerrada. Você pode continuar sem voz.'
  };
  function contexto() {
    const e = etapas[etapa], tentativa = tentativas[etapa];
    const resposta = tentativa === null ? 'sem tentativa no botão' :
      (tentativa === e.certa ? 'escolha correta: ' : 'escolha incorreta: ') + e.opcoes[tentativa];
    return [
      'Capy English · Piloto de aula guiada. Este é o contexto mais recente; não retome atividades anteriores sem o aluno pedir.',
      'Use inglês nas perguntas e português breve se ajudar. Responda em até duas frases por vez, deixe o aluno falar e não revele a resposta na primeira tentativa. Dê uma pista e aguarde. Não diga que vê a tela; você recebe apenas o estado desta atividade. O aluno controla a navegação.',
      'Etapa ' + (etapa + 1) + ' de ' + etapas.length + ': ' + e.titulo,
      'Material: ' + e.enunciado + ' | ' + e.pergunta,
      'Estado do exercício: ' + resposta,
      'Orientação pedagógica: ' + e.guia
    ].join('\n');
  }
  function atualizarControles() {
    const ligada = telefone?.ligado() || false;
    const pendente = telefone?.pendente() || false;
    ui.start.hidden = ligada || pendente || finalizada;
    ui.pause.hidden = !ligada;
    ui.stop.hidden = !ligada && !pendente;
    ui.pause.textContent = pausada ? 'Retomar ligação' : 'Pausar';
  }
  function status(mensagem) { ui.status.textContent = mensagem; }
  function uso({uso, duracaoMs}) {
    const corpo = JSON.stringify({cenario:'aula:diplomacy_aula_02',uso,duracaoMs});
    try {
      if (navigator.sendBeacon?.('/api/conversa-uso', new Blob([corpo], {type:'application/json'}))) return;
    } catch (_) {}
    fetch('/api/conversa-uso',{method:'POST',headers:{'Content-Type':'application/json'},body:corpo,keepalive:true}).catch(() => {});
  }
  function criarTelefone() {
    return window.CapyChamada({
      contextoInicial: contexto,
      limitePilotoMs: 300000,
      aoEstado(estado) {
        if (estado === 'desconectado') pausada = false;
        if (!pausada) status(rotulos[estado] || '');
        atualizarControles();
      },
      aoErro(msg) { status(msg); atualizarControles(); },
      aoDesligar(motivo, dados) {
        uso(dados);
        if (motivo === 'piloto') status('Os 5 minutos do piloto terminaram. Você pode continuar sem a ligação.');
        if (motivo === 'oculta') status('A ligação foi encerrada ao sair da aula. Você pode retomar daqui.');
      }
    });
  }
  function atualizarResposta() {
    const e = etapas[etapa], valor = tentativas[etapa];
    [...ui.opcoes.children].forEach((el, i) => el.setAttribute('aria-pressed', String(i === valor)));
    ui.feedback.textContent = valor === null ? '' : valor === e.certa ?
      'Isso! Agora fale a resposta inteira em voz alta.' : e.dica;
  }
  function render(focar = false) {
    const e = etapas[etapa];
    ui.contador.textContent = 'Atividade ' + (etapa + 1) + ' de ' + etapas.length;
    ui.progresso.value = etapa + 1;
    ui.titulo.textContent = e.titulo;
    ui.instrucao.textContent = e.instrucao;
    ui.enunciado.textContent = e.enunciado;
    ui.pergunta.textContent = e.pergunta;
    ui.prev.disabled = etapa === 0;
    ui.next.textContent = etapa === etapas.length - 1 ? 'Finalizar prática' : 'Próxima atividade';
    ui.opcoes.replaceChildren();
    ui.opcoes.hidden = !e.opcoes;
    (e.opcoes || []).forEach((opcao, i) => {
      const b = document.createElement('button');
      b.type='button'; b.className='lg-botao lg-claro'; b.lang='en'; b.textContent=opcao;
      b.addEventListener('click', () => {
        if (tentativas[etapa] === i) return;
        tentativas[etapa] = i;
        atualizarResposta();
        telefone?.atualizarContexto(contexto(), false);
      });
      ui.opcoes.append(b);
    });
    atualizarResposta();
    if (focar) ui.titulo.focus();
  }
  function mover(delta) {
    const nova = etapa + delta;
    if (nova < 0 || nova >= etapas.length) return;
    etapa = nova; render(true);
    if (telefone?.atualizarContexto(contexto(), true) && !pausada)
      status('A Yara está na atividade ' + (etapa + 1) + '. Pode falar quando quiser.');
  }
  ui.start.addEventListener('click', () => {
    if (finalizada || telefone?.ligado() || telefone?.pendente()) return;
    if (typeof window.CapyChamada !== 'function') {status('O motor de voz não carregou. Recarregue a página.');return;}
    telefone ||= criarTelefone();
    if (typeof telefone.atualizarContexto !== 'function' || typeof telefone.pausar !== 'function') {
      status('O motor da aula guiada precisa ser atualizado. Recarregue a página para tentar.'); return;
    }
    pausada = false;
    void telefone.ligar({aula:'diplomacy_aula_02'});
    atualizarControles();
  });
  ui.pause.addEventListener('click', () => {
    const nova = !pausada;
    if (!telefone?.pausar(nova)) return;
    pausada = nova;
    status(pausada ? 'Ligação pausada · microfone silenciado' : 'Microfone ativo · pode falar');
    atualizarControles();
  });
  ui.stop.addEventListener('click', () => telefone?.desligar('manual'));
  ui.prev.addEventListener('click', () => mover(-1));
  ui.next.addEventListener('click', () => {
    if (etapa < etapas.length - 1) { mover(1); return; }
    finalizada = true;
    telefone?.desligar('manual');
    atualizarControles();
    ui.atividade.hidden = true; ui.fim.hidden = false; ui['fim-titulo'].focus();
  });
  ui.repetir.addEventListener('click', () => {
    finalizada = false; etapa = 0; tentativas = etapas.map(() => null);
    ui.fim.hidden = true; ui.atividade.hidden = false; atualizarControles(); render(true);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && (telefone?.ligado() || telefone?.pendente())) telefone.desligar('oculta');
  });
  render();
})();
