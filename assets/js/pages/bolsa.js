(() => {
  'use strict';
  const perguntas = [
    ['Cumprimentos','Como dizer “bom dia”?','Good night','Good morning','Goodbye'],
    ['No café','Qual palavra significa “água”?','Water','Milk','Bread'],
    ['Rotina','She ___ to work every day.','go','going','goes'],
    ['Viagem','No hotel, como pedir a senha do Wi-Fi?', 'Can I check out?', 'Where is my room?', 'What’s the Wi-Fi password?'],
    ['Ontem','Yesterday we ___ a movie.','watched','watch','watching'],
    ['Convites','“I can’t make it tonight.” O que a pessoa quer dizer?','Ela vai chegar cedo.','Ela não sabe cozinhar.','Ela não pode ir hoje à noite.'],
    ['Conversa','You didn’t hear the question. What do you say?', 'Could you repeat that?', 'I totally agree!', 'You’re welcome!'],
    ['Trabalho','“The meeting was put off until Friday.” What changed?', 'It was canceled.', 'It ended early.', 'It was postponed.'],
    ['Hipóteses','If I ___ more time, I would study every day.', 'have', 'had', 'will have'],
    ['Interpretação','“By the time I got to the station, the train had left.” What happened first?', 'The train left.', 'I arrived.', 'Both happened together.'],
  ];
  const $ = id => document.getElementById(id);
  const key = 'capy-bolsa-v1';
  let respostas = '', origem = '', campanha = '', usuario;
  function salvar() {
    try { localStorage.setItem(key, JSON.stringify({ respostas, origem, campanha, em: Date.now() })); }
    catch { $('aviso').textContent = 'Ative o armazenamento do navegador para manter a prova ao entrar.'; }
  }
  function evento(nome) { window.CapyAnalytics?.evento('bolsa_' + nome, { valor: origem }); }
  function mostrar(id) {
    for (const el of document.querySelectorAll('main section')) el.hidden = el.id !== id;
    $('aviso').textContent = '';
    $(id).querySelector('h2')?.focus();
    window.scrollTo(0,0);
  }
  function questao(i) {
    const [tema, frase, ...opcoes] = perguntas[i];
    $('numero').textContent = 'Questão ' + (i + 1) + ' de 10';
    $('tema').textContent = tema;
    $('pergunta').textContent = frase;
    $('anterior').hidden = !i;
    $('anterior').onclick = () => questao(i - 1);
    document.querySelector('progress').value = i + 1;
    $('opcoes').replaceChildren(...opcoes.map((opcao, j) => {
      const b = document.createElement('button');
      b.textContent = 'ABC'[j] + '   ·   ' + opcao;
      b.setAttribute('aria-pressed', String(respostas[i] === String(j)));
      b.onclick = () => {
        respostas = respostas.slice(0,i) + j + respostas.slice(i+1);
        salvar();
        if (i < 9) questao(i + 1);
        else { evento('conclusao'); continuar(); }
      };
      return b;
    }));
    mostrar('prova');
  }
  async function continuar() {
    usuario = await Auth.refreshSession();
    if (!usuario || usuario.role === 'guest') return mostrar('acesso');
    if (!usuario.emailComprovado) {
      $('endereco').textContent = 'Vamos enviar um link para ' + usuario.email + '. Abra o link para voltar ao desafio.';
      return mostrar('confirmar');
    }
    $('saudacao').textContent = 'Tudo pronto, ' + (usuario.name || 'estudante').split(' ')[0] + '!';
    mostrar('ativar');
  }
  $('conferir').onclick = continuar;
  $('enviar').onclick = async () => {
    $('enviar').disabled = true;
    try {
      const r = await fetch('/api/auth/magic-link', { method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({email:usuario.email, next:'/bolsa.html', prova:respostas, origem, campanha}) });
      $('aviso').textContent = r.ok ? 'Confira sua caixa de entrada e o spam. Se já confirmou, toque em “Já confirmei”.' :
        'Não foi possível enviar agora. Aguarde antes de tentar novamente.';
    } catch { $('aviso').textContent = 'Confira sua conexão e tente novamente.'; }
    finally { $('enviar').disabled = false; }
  };
  $('autorizado').onchange = () => {
    $('telefone').hidden = !$('autorizado').checked;
    if ($('telefone').hidden) $('whatsapp').value = '';
  };
  document.querySelector('form').onsubmit = async e => {
    e.preventDefault();
    const btn = e.currentTarget.querySelector('button');
    if (btn.disabled) return;
    const whatsapp = $('whatsapp').value.replace(/\D/g,'');
    if (whatsapp && !/^(55)?[1-9][0-9]{9,10}$/.test(whatsapp)) {
      $('aviso').textContent = 'Confira o WhatsApp com DDD ou deixe em branco.'; return;
    }
    btn.disabled = true;
    $('aviso').textContent = 'Conferindo sua prova…';
    try {
      const anterior = usuario?.id;
      usuario = await Auth.refreshSession();
      if (!usuario || anterior !== usuario.id || !usuario.emailComprovado) return await continuar();
      const r = await fetch('/api/bolsa', {method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({ respostas, origem, campanha, whatsapp, objetivo:$('objetivo').value,
          autorizado:$('autorizado').checked, particular:$('particular').checked }) });
      if ([401,403].includes(r.status)) return await continuar();
      if (r.status === 429) { $('aviso').textContent = 'Muitas tentativas. Aguarde um pouco e tente de novo.'; return; }
      const d = await r.json();
      if (!r.ok || !['ativada','utilizada','assinante'].includes(d.estado)) throw Error();
      $('nota').textContent = d.acertos + ' de 10 acertos';
      $('dica').textContent = d.acertos < 4 ? 'Comece por cumprimentos e pedidos simples. Tente pedir água em inglês hoje!' :
        d.acertos < 8 ? 'Pratique contar como foi seu dia em inglês. Comece com “Yesterday I…”' :
        'Que tal treinar uma conversa inteira em inglês? Tente combinar um passeio sem traduzir.';
      $('situacao').textContent = {ativada:'Sua bolsa Super está ativa!',utilizada:'Você já usou esta oferta.',assinante:'Seu plano atual foi mantido.'}[d.estado];
      $('validade').textContent = d.fim ? (Date.parse(d.fim)>Date.now() ? 'Super até ' : 'A bolsa terminou em ') +
        new Date(d.fim).toLocaleString('pt-BR') + '. A prova não gera cobrança nem prorroga o prazo.' :
        'A bolsa é para contas gratuitas. Sua assinatura não sofreu alterações.';
      evento(d.estado);
      try { localStorage.removeItem(key); } catch {}
      mostrar('resultado');
    } catch { $('aviso').textContent = 'Não conseguimos conferir a ativação. Suas respostas continuam aqui. Tente novamente.'; }
    finally { btn.disabled = false; }
  };
  $('iniciar').onclick = () => { evento('inicio'); questao(Math.min(respostas.length,9)); };
  $('refazer').onclick = () => { respostas = ''; questao(0); };
  const params = new URLSearchParams(location.search);
  const tag = s => /^[a-z0-9_-]{1,40}$/.test(s || '') ? s : '';
  try {
    const salvo = JSON.parse(localStorage.getItem(key));
    if (salvo && Date.now()-salvo.em < 86400000 && /^[012]{1,10}$/.test(salvo.respostas)) {
      respostas = salvo.respostas; origem = tag(salvo.origem); campanha = tag(salvo.campanha);
    }
  } catch {}
  const retorno = /^#prova=([012]{10})\.([a-z0-9_-]{0,40})\.([a-z0-9_-]{0,40})$/.exec(location.hash);
  if (retorno) {
    [, respostas, origem, campanha] = retorno;
    history.replaceState(null,'',location.pathname);
  }
  origem = tag(params.get('utm_source')) || origem || 'direto';
  campanha = tag(params.get('utm_campaign')) || campanha;
  if (respostas.length === 10) { salvar(); Auth.ready().then(continuar); }
  else if (respostas) $('iniciar').textContent = 'Continuar o desafio →';
})();
