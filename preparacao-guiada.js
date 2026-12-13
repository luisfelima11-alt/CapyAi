// Prática local antes do diálogo. Somente a etapa Falar usa a transcrição da plataforma.
window.CapyGuia = function (ctx) {
  'use strict';
  const { A, R, P, esc, falar, pararFala, opcoesHtml, responder, liberar } = ctx;
  const guia = A.guia;
  const inicio = Date.now();
  let velocidade = 1;
  let geracao = 0, gravador, url, limite, player;
  R.expressoes = [];
  R.retomadas = [];

  function limpar() {
    geracao++;
    pararFala();
    clearTimeout(limite);
    if (gravador) {
      gravador.onstop = null;
      gravador.stream.getTracks().forEach(t=>t.stop());
      gravador = null;
    }
    if (player) player.pause();
    if (url) URL.revokeObjectURL(url);
    url = player = null;
  }
  window.addEventListener('pagehide', limpar);

  function treino(alvo, p) {
    const meu = geracao;
    const caixa = alvo.querySelector('.pg-voz');
    caixa.innerHTML = `
      <div class="pg-barra">
        <button type="button" data-tocar="1">▶ Ouvir</button>
        <button type="button" data-tocar="3">Ouvir e repetir 3×</button>
        <label>Ritmo <select aria-label="Velocidade da pronúncia">${[0.7,0.85,1].map(v=>`<option value="${v}" ${v===velocidade?'selected':''}>${String(v).replace('.',',')}×</option>`).join('')}</select></label>
      </div>
      <div class="pg-modelo">
        <p lang="en">${esc(p.ex)}</p>
        <button type="button" data-exemplo>▶ Ouvir frase</button>
        <button type="button" data-ocultar>Ocultar para repetir</button>
      </div>
      <p data-aviso role="status">Ouça e repita em voz alta nas pausas.</p>
      <button type="button" data-mic>Gravar e me ouvir</button>
      <small>Opcional · Só neste aparelho · Até 12 s</small>
      <audio controls hidden aria-label="Ouvir minha gravação"></audio>`;
    const aviso = caixa.querySelector('[data-aviso]');
    const mic = caixa.querySelector('[data-mic]');
    const ouvir = caixa.querySelectorAll('[data-tocar],[data-exemplo]');
    const select = caixa.querySelector('select');
    const exemplo = caixa.querySelector('.pg-modelo p');
    player = caixa.querySelector('audio');
    select.onchange = () => { velocidade = Number(select.value); };
    caixa.querySelector('[data-ocultar]').onclick = e => {
      exemplo.hidden = !exemplo.hidden;
      e.target.textContent = exemplo.hidden ? 'Mostrar a frase' : 'Ocultar para repetir';
    };
    let seq = 0;
    ouvir.forEach(b=>b.onclick = async () => {
      const vez = ++seq;
      player.pause();
      pararFala();
      const frase = b.hasAttribute('data-exemplo');
      const texto = frase ? p.ex : p.txt.replace(/…/g,'');
      const n = Number(b.dataset.tocar || 1);
      for (let i=1; i<=n; i++) {
        if (meu!==geracao || vez!==seq) return;
        aviso.textContent = 'Ouça' + (n>1?' · '+i+' de 3':'') + '…';
        let ok = false;
        try {
          if (velocidade === 1 || !window.speechSynthesis) ok = await falar(texto,'en');
          else ok = await new Promise(resolve=>{
            const u = new SpeechSynthesisUtterance(texto);
            u.lang='en-US'; u.rate=velocidade;
            u.onend=()=>resolve(true);
            u.onerror=()=>resolve(false);
            speechSynthesis.speak(u);
          });
        } catch (_) {}
        if (meu!==geracao || vez!==seq) return;
        aviso.textContent = ok ? 'Sua vez! Repita em voz alta.' : 'Áudio indisponível. Leia em voz alta e continue.';
        if (!ok) break;
        if (i<n) await new Promise(resolve=>setTimeout(resolve,Math.max(2100,texto.length*125)));
      }
    });
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      mic.hidden = true;
      caixa.querySelector('small').textContent = 'Sem microfone? Repita em voz alta e continue.';
    }
    mic.onclick = async () => {
      if (gravador) {
        if (gravador.state==='recording') gravador.stop();
        return;
      }
      mic.disabled = true;
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({audio:true});
        if (meu!==geracao) { stream.getTracks().forEach(t=>t.stop()); return; }
        seq++; pararFala(); player.pause(); player.hidden = true;
        const rec = new MediaRecorder(stream), partes = [];
        rec.ondataavailable = e => { if (e.data.size) partes.push(e.data); };
        rec.onstop = () => {
          stream.getTracks().forEach(t=>t.stop());
          if (meu!==geracao) return;
          clearTimeout(limite);
          gravador=null;
          if (url) URL.revokeObjectURL(url);
          player.src = url = URL.createObjectURL(new Blob(partes,{type:rec.mimeType}));
          player.hidden=false;
          ouvir.forEach(b=>b.disabled=false);
          mic.textContent='Gravar de novo';
          aviso.textContent='Ouça sua versão e compare com o exemplo.';
        };
        rec.start();
        gravador=rec;
        limite=setTimeout(()=>{ if (rec.state==='recording') rec.stop(); },12000);
        ouvir.forEach(b=>b.disabled=true);
        mic.textContent='■ Parar gravação';
        aviso.textContent='Gravando…';
      } catch (_) {
        stream?.getTracks().forEach(t=>t.stop());
        aviso.textContent='Não foi possível gravar. Repita em voz alta e continue.';
      } finally { mic.disabled=false; }
    };
  }

  function bloco(alvo, tipo) {
    const retorno = tipo==='retomar', expressao = tipo==='expressoes';
    const grupo = retorno ? P.embaralhar([...new Set([...R.dificeis, A.palavras[0],guia.expressoes[0]])],A.aula)
      : expressao ? guia.expressoes : A.palavras;
    let i = 0;
    function abrir() {
      limpar();
      const p = grupo[i];
      const primeira = i===0 && tipo==='palavras';
      const ultima = i===grupo.length-1;
      const ingles = expressao || guia.expressoes.includes(p);
      const solucao = retorno ? p.txt : p.a;
      const outras = (ingles?guia.expressoes:A.palavras).filter(x=>x!==p).map(x=>x.txt);
      const opts = retorno ? [p.txt,...P.embaralhar(outras,A.aula+i).slice(0,2)] : p.opts;
      document.getElementById('rodape').hidden = !ultima;
      liberar(false,'Resolva o exercício para continuar.');
      alvo.innerHTML = `
        ${primeira?`<header class="pg-capa"><div><small>Seu objetivo · 10 a 15 min</small><h2>${esc(guia.objetivo)}</h2></div><img alt="" src="${esc(guia.capa)}"></header>`:''}
        <section class="pg-ficha">
          <div class="pg-marca"><span>${retorno?'De memória':expressao?'Expressão':'Palavra'} ${i+1} de ${grupo.length}</span>
            <progress value="${i+1}" max="${grupo.length}" aria-label="Progresso do bloco"></progress></div>
          <h2 tabindex="-1" lang="${retorno?'pt-BR':'en'}">${retorno?esc(p.pt):esc(p.txt)}</h2>
          ${retorno?'':`<p class="pg-pt">${esc(p.emoji || '💬')} ${esc(p.pt)}</p><div class="pg-voz"></div>`}
          <div class="pg-desafio">
            <strong>${retorno?'Como você diria isso em inglês?':'Complete a frase em voz alta. Depois escolha.'}</strong>
            ${retorno?'':`<p lang="en">${esc(p.frase)}</p>`}
            <div class="pg-opcoes" lang="en">${opcoesHtml(opts,A.aula+tipo+i)}</div>
            <div class="pg-fb" role="status"></div>
          </div>
        </section>`;
      if (!retorno) treino(alvo,p);
      if (i) {
        alvo.querySelector('h2').focus({preventScroll:true});
        alvo.scrollIntoView({block:'start'});
      }
      const fb = alvo.querySelector('.pg-fb');
      alvo.querySelectorAll('[data-opcao]').forEach(b=>b.onclick=()=>{
        if (b.disabled) return;
        const ok = responder(alvo,b,solucao);
        if (retorno) R.retomadas.push(ok);
        else {
          if (!ok) R.dificeis.push(p);
          if (expressao) R.expressoes.push(ok);
          else if (ok) R.palavras.sabia++;
          P.anotarPalavra('en',p,ok);
        }
        const modelo = retorno ? p.ex : p.frase.replace('___',solucao);
        fb.innerHTML = `<strong>${ok?'Isso mesmo!':'Veja como fica:'}</strong>
          <p lang="en">${esc(modelo)}</p>
          <p>${esc(p.txt)} → ${esc(p.pt)}</p>
          ${!ok&&!retorno?'Você vai praticar de novo no fim.':''}`;
        if (ultima) liberar(true,'');
        else {
          const seguir = document.createElement('button');
          seguir.className='pg-avancar';
          seguir.textContent='Continuar →';
          seguir.onclick=()=>{ i++; abrir(); };
          fb.append(seguir);
          seguir.focus({preventScroll:true});
        }
        if (fb.getBoundingClientRect().bottom>innerHeight-60) fb.scrollIntoView({block:'center'});
      });
    }
    abrir();
  }

  function placar() {
    const contar = arr=>arr.filter(Boolean).length;
    const partes = [
      {rotulo:'Palavras',feito:R.palavras.sabia,total:R.palavras.total},
      ...[['Expressões',R.expressoes],['Ouvir',R.ouvir],['Reparar',R.perceber],['Repetir',R.falar],['De memória',R.retomadas]]
        .map(([rotulo,a])=>({rotulo,feito:contar(a),total:a.length}))
    ];
    const pct=Math.round(100*partes.reduce((s,x)=>s+x.feito,0)/partes.reduce((s,x)=>s+x.total,0));
    const minutos=Math.max(1,Math.round((Date.now()-inicio)/60000));
    const texto=partes.map(p=>p.rotulo+' '+p.feito+'/'+p.total).join(' · ')+' · Total '+pct+'% · '+minutos+' min';
    return {partes,pct,texto};
  }
  return {bloco,limpar,placar};
};
