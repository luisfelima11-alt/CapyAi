/* ── avatar picker ──────────────────────────────── */
const AVATARS = CapySkins.items;
let selectedAvatar = CapySkins.defaultId;

function renderAvatars() {
  const grid = document.getElementById('avatar-row');
  grid.className = 'capy-signup-skins';
  grid.innerHTML = AVATARS.map(a => `
    <button type="button" data-capy-onclick="pickAvatar('${a.id}', this)"
            data-avatar="${a.id}" class="capy-skin-option"
            aria-label="${a.name}" aria-pressed="${a.id === selectedAvatar}">
      ${CapySkins.image(a.id, 80)}<span>${a.name}</span>
    </button>`).join('');
}

function pickAvatar(emoji, btn) {
  if (!CapySkins.valid(emoji)) return;
  selectedAvatar = emoji;
  document.querySelectorAll('#avatar-row .capy-skin-option').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
}
renderAvatars();

/* ── painéis: entrar com e-mail / criar conta (sem abas desde 7/dez) ── */
// O e-mail fica atrás do link "Continuar com e-mail"; "Criar conta grátis"
// abre o cadastro no mesmo lugar. O nome switchTab ficou porque o convite do
// limite de IA (auth-secure.js) chega com #signup.
let currentTab = 'login';

function abrirEmail() {
  const painel = document.getElementById('painel-email');
  painel.classList.remove('hidden');
  document.getElementById('btn-email').setAttribute('aria-expanded', 'true');
}

function switchTab(tab) {
  currentTab = tab === 'signup' ? 'signup' : 'login';
  abrirEmail();
  const loginForm  = document.getElementById('form-login');
  const signupForm = document.getElementById('form-signup');
  const hint       = document.getElementById('bottom-hint');
  if (currentTab === 'login') {
    loginForm.classList.remove('hidden-panel');
    signupForm.classList.add('hidden-panel');
    hint.innerHTML = 'Ainda não tem conta? <button type="button" data-capy-onclick="switchTab(\'signup\')" class="text-pink-brand font-bold hover:underline ml-1">Criar conta grátis</button>';
  } else {
    signupForm.classList.remove('hidden-panel');
    loginForm.classList.add('hidden-panel');
    hint.innerHTML = 'Já tem conta? <button type="button" data-capy-onclick="switchTab(\'login\')" class="text-pink-brand font-bold hover:underline ml-1">Entrar</button>';
  }
  clearErrors();
}

/* ── selo "Último acesso com …" (só exibição) ─────── */
const ULTIMO_LOGIN = 'capyUltimoLogin';
const LOGIN_PENDENTE = 'capyLoginPendente';
const METODOS_LOGIN = ['google', 'apple', 'email', 'link'];

function lerUltimoLogin() {
  try {
    const v = localStorage.getItem(ULTIMO_LOGIN);
    return METODOS_LOGIN.includes(v) ? v : null;
  } catch (e) { return null; }
}
function gravarUltimoLogin(metodo) {
  try { localStorage.setItem(ULTIMO_LOGIN, metodo); localStorage.removeItem(LOGIN_PENDENTE); } catch (e) { /* segue */ }
}
// Google, Apple e link por e-mail saem desta página: fica pendente, e o
// auth-secure.js confirma quando uma sessão de verdade chegar.
function marcarLoginPendente(metodo) {
  try { localStorage.setItem(LOGIN_PENDENTE, metodo); } catch (e) { /* segue */ }
}
function mostrarSeloUltimoLogin() {
  const ultimo = lerUltimoLogin();
  if (!ultimo) return;
  const alvo = ultimo === 'link' ? 'email' : ultimo;
  const selo = document.querySelector('[data-selo="' + alvo + '"]');
  if (!selo) return;
  const dono = selo.closest('a,button');
  if (dono && dono.classList.contains('hidden')) return;
  selo.classList.remove('hidden');
}

/* ── provedores ligados no Supabase ─────────────── */
async function carregarProvedores() {
  let provedores = { google: false, apple: false };
  try {
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 4000) : null;
    const r = await fetch('/api/auth/providers', { signal: ctrl ? ctrl.signal : undefined });
    if (timer) clearTimeout(timer);
    if (r.ok) {
      const data = await r.json();
      provedores = { google: data.google === true, apple: data.apple === true };
    } else oferecerVisitante();
  } catch (e) { oferecerVisitante(); /* sem resposta: segue só com e-mail */ }

  const destino = destinoDepoisDoLogin();
  let algum = false;
  ['google', 'apple'].forEach(nome => {
    const btn = document.getElementById('btn-' + nome);
    if (!btn) return;
    if (!provedores[nome]) { btn.classList.add('hidden'); return; }
    algum = true;
    btn.href = '/api/auth/oauth/' + nome + (destino ? '?next=' + encodeURIComponent('/' + destino) : '');
    btn.classList.remove('hidden');
    btn.addEventListener('click', () => marcarLoginPendente(nome));
  });
  // Sem login social ligado, o e-mail volta a ser a entrada principal.
  if (!algum) abrirEmail();
  mostrarSeloUltimoLogin();
}

/* ── aviso na volta do Google (?reason=) ─────────── */
const AVISOS_LOGIN = {
  oauth_cancelado: 'O login com Google foi cancelado. Tente de novo ou use outra opção.',
  oauth_falhou: 'Não conseguimos concluir o login. Tente de novo.',
  oauth_indisponivel: 'Essa forma de entrar ainda não está disponível. Use o e-mail.',
  conta_em_revisao: 'Sua conta precisa de uma revisão rápida. Fale com o suporte ou com seu professor.',
  muitas_tentativas: 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.',
  session: 'Sua sessão expirou. Entre de novo.',
};
/* "Entrar como visitante" fica escondido (pedido do Luis, 16/dez/2026): ele só
   aparece quando a entrada falha (volta com erro do Google/Apple, login ou
   cadastro recusado pelo servidor, ou a página não conseguiu falar com o servidor). */
function oferecerVisitante() {
  const caixa = document.getElementById('visitante');
  if (caixa) caixa.classList.remove('hidden');
}

function mostrarAvisoDaUrl() {
  let motivo = '';
  try { motivo = new URLSearchParams(window.location.search).get('reason') || ''; } catch (e) { motivo = ''; }
  const texto = AVISOS_LOGIN[motivo];
  if (!texto) return;
  const el = document.getElementById('aviso-login');
  el.textContent = texto;
  el.classList.remove('hidden');
  if (motivo !== 'session') oferecerVisitante();
}

/* ── error helpers ──────────────────────────────── */
function clearErrors() {
  if (typeof esconderEmailEmUso === 'function') esconderEmailEmUso();
  document.querySelectorAll('[id^="err-"]').forEach(el => {
    el.textContent = '';
    el.classList.add('hidden');
  });
  document.querySelectorAll('input').forEach(i => {
    i.classList.remove('border-red-400');
    i.classList.add('border-slate-200');
  });
}

function showError(fieldId, msg) {
  const errEl = document.getElementById('err-' + fieldId);
  if (errEl) { errEl.textContent = msg; errEl.classList.remove('hidden'); }
  const inputId = fieldId.replace('login-','login-').replace('signup-','signup-');
  const inputEl = document.getElementById(inputId);
  if (inputEl) { inputEl.classList.replace('border-slate-200', 'border-red-400'); }
}

/* ── password visibility toggle ────────────────── */
function togglePw(inputId, btn) {
  const input = document.getElementById(inputId);
  const icon  = btn.querySelector('.material-symbols-outlined');
  if (input.type === 'password') {
    input.type = 'text';
    icon.textContent = 'visibility_off';
  } else {
    input.type = 'password';
    icon.textContent = 'visibility';
  }
}

/* ── password strength ──────────────────────────── */
function updateStrength() {
  const pw = document.getElementById('signup-password').value;
  let score = 0;
  if (pw.length >= 12) score++;
  if (pw.length >= 16) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score++;

  const colors = ['bg-red-400','bg-orange-400','bg-emerald-300','bg-green-brand'];
  const labels = ['Muito curta','Fraca','Razoável','Forte'];
  for (let i = 1; i <= 4; i++) {
    const seg = document.getElementById('s' + i);
    seg.className = 'strength-seg flex-1 ' + (i <= score ? colors[score - 1] : 'bg-slate-200');
  }
  document.getElementById('strength-label').textContent = pw.length ? labels[score - 1] || '' : '';
}

/* ── para onde voltar depois de entrar ──────────── */
// O admin manda para cá com ?next=admin.html — ou deixa o recado no
// sessionStorage quando precisa sair de outra conta antes, porque o
// Auth.logout() sempre chega aqui sem `next`. Antes este arquivo ignorava o
// `next`: quem entrava pelo admin caía na home, e quem já estava logado era
// jogado para a home sem poder trocar de conta.
// Lista FECHADA: aceitar qualquer `next` da URL viraria redirecionamento aberto.
const DESTINOS_DEPOIS_DO_LOGIN = ['admin.html', 'extensao.html', 'classes_diplomacy.html'];

function destinoDepoisDoLogin() {
  let pedido = '';
  try {
    pedido = new URLSearchParams(window.location.search).get('next')
      || sessionStorage.getItem('capyDepoisDoLogin') || '';
  } catch (e) { pedido = ''; }
  pedido = String(pedido).trim().replace(/^\/+/, '');
  return DESTINOS_DEPOIS_DO_LOGIN.includes(pedido) ? pedido : null;
}

function irParaDestino(destino) {
  try { sessionStorage.removeItem('capyDepoisDoLogin'); } catch (e) { /* segue */ }
  window.location.href = destino;
}

/* ── success splash ─────────────────────────────── */
function showSuccess(name, isNew = false) {
  const overlay = document.getElementById('success-overlay');
  document.getElementById('success-title').textContent = isNew
    ? `Boas-vindas, ${name}! 🎉`
    : `Que bom te ver, ${name}! 🌿`;
  overlay.classList.remove('hidden');

  // For new accounts always go to onboarding; for existing check profile
  if (isNew) {
    const sub = document.getElementById('success-sub');
    sub.textContent = 'Vamos personalizar seu inglês…';
    avisarOfertaSuper(sub).finally(() => {
      setTimeout(() => { window.location.href = 'onboarding.html'; }, 1800);
    });
  } else {
    document.getElementById('success-sub').textContent = 'Levando você para a floresta…';
    setTimeout(async () => {
      const session = Auth.getSession();
      if (session && session.role !== 'guest' && session.id !== 'guest') {
        const destino = destinoDepoisDoLogin();
        if (destino) { irParaDestino(destino); return; }
        const profile = await Auth.fetchProfile(session.id);
        if (!profile || !profile.onboarding_complete) {
          window.location.href = 'onboarding.html';
          return;
        }
      }
      window.location.href = '6_Home_Forest_Expedition.html';
    }, 1800);
  }
}

/* ── oferta de janeiro: avisa quem ganhou o Super de 8 semanas ── */
// O servidor grava o plano ao criar a conta; aqui só lemos o /api/me e, se a
// conta nova está no Super com data de fim, mostramos até quando vale.
async function avisarOfertaSuper(sub) {
  try {
    const r = await fetch('/api/me', { credentials: 'same-origin' });
    if (!r.ok) return;
    const me = await r.json();
    if (me.plan !== 'super' || !me.planExpiresAt) return;
    const ate = new Date(me.planExpiresAt);
    if (!(ate > new Date()) || ate.getFullYear() > 2030) return;
    const dia = ate.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'America/Sao_Paulo' });
    sub.textContent = '🎁 Você ganhou 8 semanas do Super, até ' + dia + '!';
  } catch (e) { /* sem rede: segue sem o aviso */ }
}

/* ── o aviso da oferta some da tela depois da data ── */
document.querySelectorAll('[data-oferta-ate]').forEach(el => {
  if (Date.now() >= Date.parse(el.dataset.ofertaAte)) el.remove();
});

/* ── login handler ──────────────────────────────── */
async function handleLogin() {
  clearErrors();
  const email    = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;

  if (!email)    { showError('login-email',    'Digite seu e-mail.');    return; }
  if (!password) { showError('login-password', 'Digite sua senha.'); return; }

  const result = await Auth.login(email, password);
  if (!result.ok) {
    showError('login-' + result.field, result.error);
    oferecerVisitante();
    return;
  }
  gravarUltimoLogin('email');

  // O progresso NÃO é copiado do servidor por cima do aparelho (21/dez/2026):
  // isso apagava os dias feitos aqui que ainda não tinham subido (sessão que
  // caiu, rede). Na próxima página o store.js troca o estado se a conta é
  // outra (capyYaraStateDono) e junta o do aparelho com o do servidor.
  try {
    const resSet = await fetch('/api/db?type=settings');
    if (resSet.ok) {
      const dbSet = await resSet.json();
      if (dbSet) localStorage.setItem('capySettings', JSON.stringify(dbSet));
    }
  } catch(e) {}

  showSuccess(result.user.name, false);
}

/* ── signup handler ─────────────────────────────── */
async function handleSignup() {
  clearErrors();
  const name     = document.getElementById('signup-name').value.trim();
  const email    = document.getElementById('signup-email').value.trim();
  const password = document.getElementById('signup-password').value;
  const confirm  = document.getElementById('signup-confirm').value;

  if (!name)    { showError('signup-name',    'Digite como quer ser chamado.');    return; }
  if (!email)   { showError('signup-email',   'Digite seu e-mail.');   return; }
  if (!password){ showError('signup-password','Crie uma senha.'); return; }
  if (password.length < 12) { showError('signup-password', 'Use pelo menos 12 caracteres.'); return; }
  if (password !== confirm) {
    showError('signup-confirm', 'As senhas não são iguais.');
    return;
  }

  const result = await Auth.signUp(name, email, password, selectedAvatar);
  if (!result.ok) {
    if (result.status === 409 || result.code === 'email_em_uso') { mostrarEmailEmUso(email); return; }
    if (result.status === 429) {
      showError('signup-general', 'Muitas tentativas. Espere um minuto e tente de novo.');
      oferecerVisitante();
      return;
    }
    showError('signup-' + result.field, result.error);
    oferecerVisitante();
    return;
  }

  // Desde 11/dez o cadastro entra na hora (201 com user). Este caminho só
  // sobra se o servidor um dia voltar a pedir confirmação antes de entrar.
  if (result.verificationRequired || !result.user) {
    showError('signup-general', 'Conta criada. Entre com seu e-mail e senha para continuar.');
    return;
  }

  gravarUltimoLogin('email');
  // Conta nova: o analytics.js da próxima página conta o cadastro (pixel da Meta),
  // só se a pessoa aceitou os cookies. Vai só a hora, nenhum dado pessoal.
  try { localStorage.setItem('capyContaNova', String(Date.now())); } catch (e) {}
  // Só o nome vai para a conta nova. O estado do aparelho não é trocado por
  // {playerName} (21/dez/2026): isso apagava o que o visitante tinha feito. O
  // store.js da próxima página adota esse estado na conta e o envia.
  try {
    await fetch('/api/db', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'state', payload: { playerName: name } })
    });
  } catch(e) {}

  showSuccess(result.user.name, true);
}

/* ── e-mail que já tem conta (409 email_em_uso) ──── */
// Dois caminhos: entrar com a senha (o formulário de login abre com o e-mail
// preenchido) ou receber o link de acesso (o mesmo fluxo do "Esqueci a senha").
function mostrarEmailEmUso(email) {
  const caixa = document.getElementById('email-em-uso');
  if (!caixa) { showError('signup-email', 'Esse e-mail já tem conta.'); return; }
  caixa.dataset.email = email;
  caixa.classList.remove('hidden');
  const input = document.getElementById('signup-email');
  if (input) input.classList.replace('border-slate-200', 'border-red-400');
}
function esconderEmailEmUso() {
  const caixa = document.getElementById('email-em-uso');
  if (caixa) caixa.classList.add('hidden');
}
function entrarComEmailEmUso(depois) {
  const caixa = document.getElementById('email-em-uso');
  const email = (caixa && caixa.dataset.email) || document.getElementById('signup-email').value.trim();
  switchTab('login');
  document.getElementById('login-email').value = email;
  if (depois) depois();
  else document.getElementById('login-password').focus();
}
(function ligarEmailEmUso() {
  const entrar = document.getElementById('em-uso-entrar');
  const link = document.getElementById('em-uso-link');
  if (entrar) entrar.addEventListener('click', () => entrarComEmailEmUso());
  if (link) link.addEventListener('click', () => entrarComEmailEmUso(forgotPassword));
})();

/* ── guest handler ──────────────────────────────── */
async function handleGuest() {
  const result = await Auth.continueAsGuest();
  if (!result.ok) {
    const aviso = document.getElementById('aviso-login');
    aviso.textContent = result.error || 'Não foi possível iniciar a visita.';
    aviso.classList.remove('hidden');
    return;
  }
  showSuccess('Explorer', false);
}

/* ── forgot password → magic link via email ────────────────────── */
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>'"]/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
  })[char]);
}

async function forgotPassword() {
  const email = document.getElementById('login-email').value.trim();
  if (!email) {
    showError('login-email', 'Digite seu e-mail acima e toque de novo para receber o link.');
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showError('login-email', 'E-mail inválido.');
    return;
  }

  // Build the modal once
  let modal = document.getElementById('magic-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'magic-modal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:100;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(0,0,0,.6);backdrop-filter:blur(4px);font-family:Plus Jakarta Sans,sans-serif';
    document.body.appendChild(modal);
  }
  modal.innerHTML = `
    <div style="background:#fff;border-radius:24px;max-width:420px;width:100%;padding:32px;text-align:center;box-shadow:0 16px 60px rgba(0,0,0,.25);position:relative">
      <div style="font-size:48px;margin-bottom:12px">🐾</div>
      <h2 style="font-weight:900;font-size:20px;color:#001f3f;margin:0 0 8px">Enviando o link de acesso…</h2>
      <p style="color:#64748b;font-size:14px;line-height:1.5;margin:0 0 20px">Para <strong>${escapeHtml(email)}</strong></p>
      <div style="width:40px;height:40px;border:4px solid #fde68a;border-top-color:#FF9F1C;border-radius:50%;animation:spin .8s linear infinite;margin:0 auto"></div>
      <link rel="stylesheet" href="assets/css/pages/4_login_capy_yara_welcomes_you-2.css">
    </div>`;

  try {
    const r = await fetch('/api/auth/magic-link', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const data = await r.json();

    if (r.status === 429) {
      modal.innerHTML = renderMagicModal('⏳', 'Muitas tentativas', 'Aguarde algumas horas e tente de novo. (Limite anti-spam.)');
      return;
    }
    if (!r.ok) {
      // Só sobra erro de pedido (e-mail inválido, muitas tentativas): desde
      // 26/set o servidor não responde 503 por falha de entrega, porque isso
      // revelaria quais e-mails têm cadastro. O texto de sucesso cobre o caso.
      modal.innerHTML = renderMagicModal('⚠️', 'Não conseguimos enviar',
        data.message || data.details || 'Tente novamente em alguns minutos.');
      return;
    }

    // Dev mode (no Resend key set yet): show the link directly
    if (false && data.devLink) {
      modal.innerHTML = `
        <div style="background:#fff;border-radius:24px;max-width:520px;width:100%;padding:32px;text-align:center;box-shadow:0 16px 60px rgba(0,0,0,.25)">
          <button data-capy-onclick="document.getElementById('magic-modal').remove()" style="position:absolute;top:14px;right:14px;width:32px;height:32px;border-radius:50%;background:#f1f5f9;border:none;font-weight:900;cursor:pointer">×</button>
          <div style="font-size:48px;margin-bottom:12px">⚙️</div>
          <h2 style="font-weight:900;font-size:18px;color:#001f3f;margin:0 0 8px">Modo dev — sem e-mail configurado</h2>
          <p style="color:#94a3b8;font-size:12px;line-height:1.5;margin:0 0 16px">${data.warning || ''}</p>
          <p style="color:#475569;font-size:13px;margin:0 0 16px">Clique no link abaixo pra entrar:</p>
          <a href="${data.devLink}" style="display:block;background:#FF9F1C;color:#fff;font-weight:900;padding:14px;border-radius:14px;text-decoration:none;word-break:break-all;font-size:13px">${data.devLink}</a>
        </div>`;
      return;
    }

    // Normal: success
    // O servidor responde igual com ou sem conta (26/set): o texto é que diz a
    // verdade para todo mundo, inclusive o que fazer quando o link não chega.
    marcarLoginPendente('link');
    modal.innerHTML = renderMagicModal('✉️', 'Confira seu e-mail', `Se ${email} tiver cadastro, o link de acesso chega em até 1 minuto. Use o link uma única vez, no mesmo navegador.\n\nNão chegou? Veja o spam. Ainda nada? Fale com seu professor: ele libera seu acesso na hora.\n\nAinda não tem conta? Toque em Criar conta grátis.`);
  } catch (e) {
    modal.innerHTML = renderMagicModal('⚠️', 'Falha de rede', 'Verifique sua conexão e tente novamente.');
  }

  function renderMagicModal(emoji, title, msg) {
    return `
      <div style="background:#fff;border-radius:24px;max-width:420px;width:100%;padding:32px;text-align:center;box-shadow:0 16px 60px rgba(0,0,0,.25);position:relative">
        <button data-capy-onclick="document.getElementById('magic-modal').remove()" style="position:absolute;top:14px;right:14px;width:32px;height:32px;border-radius:50%;background:#f1f5f9;border:none;font-weight:900;cursor:pointer">×</button>
        <div style="font-size:56px;margin-bottom:12px">${escapeHtml(emoji)}</div>
        <h2 style="font-weight:900;font-size:20px;color:#001f3f;margin:0 0 10px">${escapeHtml(title)}</h2>
        <p style="color:#64748b;font-size:14px;line-height:1.6;margin:0;white-space:pre-line;overflow-wrap:anywhere">${escapeHtml(msg)}</p>
      </div>`;
  }
}

/* ── particles ──────────────────────────────────── */
function spawnParticles() {
  const container = document.getElementById('particles');
  if (!container) return;
  for (let i = 0; i < 22; i++) {
    const p = document.createElement('div');
    const size = Math.random() * 8 + 3;
    p.className = 'particle';
    p.style.cssText = `
      width:${size}px; height:${size}px;
      left:${Math.random() * 100}%;
      top:${Math.random() * 100}%;
      --dur:${3 + Math.random() * 5}s;
      --delay:${Math.random() * 4}s;
      opacity:${0.05 + Math.random() * 0.15};
    `;
    container.appendChild(p);
  }
}
spawnParticles();

/* ── início ─────────────────────────────────────── */
mostrarAvisoDaUrl();
carregarProvedores();
// "Criar conta grátis" links (the AI-limit invitation in auth-secure.js) open signup.
if (location.hash === '#signup') switchTab('signup');
else if (location.hash === '#email') abrirEmail();

/* ── keyboard enter support ─────────────────────── */
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  if (document.getElementById('painel-email').classList.contains('hidden')) return;
  if (e.target && e.target.closest && e.target.closest('a,button')) return;
  if (currentTab === 'login')  handleLogin();
  else                         handleSignup();
});

/* ── redirect if already logged in ─────────────── */
// The display cache is not proof of a valid session. Guests must also be able
// to stay here and sign into their registered account.
Auth.ready().then(session => {
  if (session && session.role !== 'guest' && session.id !== 'guest') {
    // Já logado e vindo do admin: volta para lá. Se a conta não for de admin,
    // o portão do admin mostra quem está logado e oferece trocar de conta.
    const destino = destinoDepoisDoLogin();
    if (destino) irParaDestino(destino);
    else window.location.href = '6_Home_Forest_Expedition.html';
  }
}).catch(() => { /* Keep the login form available during a network outage. */ });
