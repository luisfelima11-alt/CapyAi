// Lançar aula por voz (24/dez/2026, pedido do Luis): ele fala como foi a aula e o
// formulário se preenche. Aqui moram o gravador e o caminho fala → texto → campos;
// quem confere e lança é sempre o professor (admin-aulas.js). Nada é gravado aqui.
// O admin não carrega o components.js, por isso o gravador é próprio e pequeno.
'use strict';

window.CapyAdminAulaVoz = function CapyAdminAulaVoz(f) {
  const { el, icone, postar } = f;
  const MAX_S = 120;
  const temMic = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  const sessao = tipo => { try { if (navigator.audioSession) navigator.audioSession.type = tipo; } catch (e) { /* só no iPhone */ } };

  async function gravar() {
    sessao('play-and-record');
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { sessao('auto'); throw new Error('sem_permissao'); }
    const mimeType = ['audio/webm', 'audio/mp4', 'audio/ogg'].find(t => MediaRecorder.isTypeSupported(t)) || '';
    const rec = new MediaRecorder(stream, { ...(mimeType ? { mimeType } : {}), audioBitsPerSecond: 48000 });
    const partes = [];
    rec.ondataavailable = e => { if (e.data && e.data.size) partes.push(e.data); };
    const fim = new Promise(resolve => { rec.onstop = () => { stream.getTracks().forEach(t => t.stop()); sessao('auto'); resolve(new Blob(partes, { type: rec.mimeType || 'audio/webm' })); }; });
    rec.start();
    return { parar: () => { if (rec.state !== 'inactive') rec.stop(); return fim; } };
  }
  const base64 = blob => new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1] || '');
    r.onerror = () => reject(new Error('audio'));
    r.readAsDataURL(blob);
  });

  // aoPreencher(campos) recebe a resposta do servidor; devolve a frase do que falta conferir.
  function caixa({ aoPreencher }) {
    const ouvido = el('textarea', { rows: '3', maxlength: '2500', 'aria-label': 'O que você contou da aula' });
    const usar = el('button', { type: 'button', class: 'botao botao--pequeno', text: 'Preencher de novo', onclick: () => organizar() });
    const texto = el('div', { class: 'campo voz__texto', hidden: true }, ouvido, usar);
    const estado = el('p', { class: 'nota-meta', role: 'status', text: 'Ex.: “Aula com a Ana ontem às sete da noite. Fizemos a aula 12 do Business. Foi bem no speaking, mas travou em bought e went. Precisa treinar os verbos.”' });
    const rotulo = el('span', { text: 'Falar como foi a aula' });
    const botao = el('button', { type: 'button', class: 'botao botao--principal voz__botao', 'aria-pressed': 'false', onclick: () => (gravando ? parar() : comecar()) }, icone('mic', 20), rotulo);
    let gravando = null, relogio = 0;

    const pronto = t => { botao.disabled = false; usar.disabled = false; rotulo.textContent = 'Falar de novo'; estado.textContent = t; };
    async function comecar() {
      if (!temMic()) { digitar('Este navegador não grava. Escreva como foi a aula e toque em "Preencher".'); return; }
      botao.disabled = true;
      try { gravando = await gravar(); }
      catch (e) { digitar('O microfone está bloqueado. Libere nas configurações do navegador, ou escreva como foi a aula.'); return; }
      finally { botao.disabled = false; }
      const t0 = Date.now();
      const pintar = () => {
        const s = Math.floor((Date.now() - t0) / 1000);
        rotulo.textContent = `Parar · ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
        // A tela mudou no meio da gravação: solta o microfone.
        if (!botao.isConnected) { clearInterval(relogio); gravando.parar(); gravando = null; } else if (s >= MAX_S) parar();
      };
      botao.classList.add('voz__botao--gravando');
      botao.setAttribute('aria-pressed', 'true');
      estado.textContent = 'Gravando. Diga o aluno, o dia, o curso e a aula, como ele foi e o que treinar.';
      relogio = setInterval(pintar, 500);
      pintar();
    }
    async function parar() {
      const g = gravando;
      if (!g) return;
      gravando = null;
      clearInterval(relogio);
      botao.classList.remove('voz__botao--gravando');
      botao.setAttribute('aria-pressed', 'false');
      botao.disabled = true;
      rotulo.textContent = 'Ouvindo você…';
      try {
        const audio = await g.parar();
        const r = await postar('/api/transcribe', { audioBase64: await base64(audio), mimeType: audio.type, lang: 'pt', uso: 'admin' });
        if (!r.text) { pronto('Não ouvi nada. Chegue mais perto do microfone e tente de novo.'); return; }
        ouvido.value = r.text;
        texto.hidden = false;
        await organizar();
      } catch (e) { if (e.message !== 'unauthorized') digitar('Não consegui ouvir o áudio agora. Tente de novo ou escreva como foi a aula.'); }
    }
    function digitar(msg) { texto.hidden = false; usar.textContent = 'Preencher'; pronto(msg); ouvido.focus(); }
    async function organizar() {
      if (ouvido.value.trim().length < 5) { estado.textContent = 'Conte um pouco mais da aula.'; return; }
      botao.disabled = true;
      usar.disabled = true;
      estado.textContent = 'Preenchendo a aula…';
      try { pronto(await aoPreencher(await postar('/api/admin/aulas/ditado', { texto: ouvido.value.trim() }))); usar.textContent = 'Preencher de novo'; }
      catch (e) { if (e.message !== 'unauthorized') pronto('Não consegui preencher agora. O que você falou está aí em cima; tente "Preencher de novo".'); }
    }
    return el('div', { class: 'voz' }, botao, estado, texto);
  }

  return { caixa };
};
