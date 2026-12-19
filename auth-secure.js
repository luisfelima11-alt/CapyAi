/**
 * Server-verified authentication facade.
 * Supabase tokens stay in HttpOnly cookies; localStorage is display-only.
 */
(function () {
  'use strict';
  const nativeFetch = window.fetch.bind(window);

  const Auth = {
    SESSION_KEY: 'capySession',
    CSRF_KEY: 'capyCsrf',
    _session: null,
    _readyPromise: null,
    // Sessão que caiu sem o aluno saber (18/dez/2026): o aparelho parecia logado
    // (o cache capySession), mas o /api/auth/session respondeu 401. A marca vive na
    // aba (sessionStorage) para o aviso voltar nas próximas páginas, que já não têm
    // o cache para comparar. Some quando uma sessão de verdade chega.
    SESSAO_EXPIROU_KEY: 'capySessaoExpirou',
    _avisouSessaoExpirou: false,
    get sessaoExpirou() {
      try { return sessionStorage.getItem(this.SESSAO_EXPIROU_KEY) === '1'; }
      catch { return false; }
    },
    _ehConta(user) {
      return Boolean(user && user.id && user.role !== 'guest' && !String(user.id).startsWith('guest'));
    },
    _limparSessaoExpirou() {
      try { sessionStorage.removeItem(this.SESSAO_EXPIROU_KEY); } catch { /* sem armazenamento: só perde a marca */ }
    },
    _marcarSessaoExpirou() {
      try { sessionStorage.setItem(this.SESSAO_EXPIROU_KEY, '1'); } catch { /* idem */ }
      if (this._avisouSessaoExpirou) return;
      this._avisouSessaoExpirou = true;
      window.dispatchEvent(new CustomEvent('capy:sessao-expirou', { detail: {} }));
    },

    _readDisplayCache() {
      try { return JSON.parse(localStorage.getItem(this.SESSION_KEY) || 'null'); }
      catch { return null; }
    },
    _saveDisplayCache(user) {
      const safe = user ? {
        id: String(user.id || ''), name: String(user.name || ''),
        email: String(user.email || ''), avatar: String(user.avatar || '🐾'),
        role: String(user.role || 'student'),
      } : null;
      if (safe && safe.role === 'guest' && window.CapySkins) {
        try { safe.avatar = CapySkins.normalize(localStorage.getItem('capyGuestSkin:' + safe.id) || safe.avatar); } catch {}
      }
      this._session = safe;
      if (safe) localStorage.setItem(this.SESSION_KEY, JSON.stringify(safe));
      else localStorage.removeItem(this.SESSION_KEY);
      window.dispatchEvent(new CustomEvent('capy:session', { detail: safe }));
    },
    _setCsrf(token) {
      if (token) sessionStorage.setItem(this.CSRF_KEY, token);
      else sessionStorage.removeItem(this.CSRF_KEY);
    },
    getCsrfToken() { return sessionStorage.getItem(this.CSRF_KEY) || ''; },

    async _request(path, options = {}) {
      const method = String(options.method || 'GET').toUpperCase();
      const headers = new Headers(options.headers || {});
      if (!headers.has('Content-Type') && options.body && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');
      if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
        const csrf = this.getCsrfToken();
        if (csrf) headers.set('X-CSRF-Token', csrf);
      }
      const response = await nativeFetch(path, { ...options, method, headers, credentials: 'same-origin' });
      let data = null;
      if ((response.headers.get('content-type') || '').includes('application/json')) {
        try { data = await response.json(); } catch { data = null; }
      }
      if (!response.ok) {
        const error = new Error(data?.message || data?.error || `Request failed (${response.status})`);
        error.status = response.status;
        error.code = data?.error || 'request_failed';
        throw error;
      }
      return data;
    },

    getSession() { return this._session || this._readDisplayCache(); },
    isLoggedIn() { return Boolean(this.getSession()); },

    async refreshSession() {
      const antes = this._readDisplayCache();
      try {
        const data = await this._request('/api/auth/session');
        // Conta que virou visitante sem o aluno escolher (o cookie de visitante
        // antigo sobreviveu à sessão da conta) é a mesma sessão caída.
        const caiu = this._ehConta(antes) && !this._ehConta(data.user);
        if (this._ehConta(data.user)) this._limparSessaoExpirou();
        this._saveDisplayCache(data.user);
        this._setCsrf(data.csrfToken);
        this._confirmarLoginPendente(data.user);
        if (caiu) this._marcarSessaoExpirou();
        return data.user;
      } catch (error) {
        if (error.status === 401) {
          this._saveDisplayCache(null);
          this._setCsrf('');
          if (this._ehConta(antes)) this._marcarSessaoExpirou();
        }
        return null;
      }
    },
    // Selo "Último acesso com …" da tela de login (só exibição): Google e link
    // por e-mail saem da página; quando a sessão de verdade chega, confirma.
    _confirmarLoginPendente(user) {
      if (!user || user.role === 'guest') return;
      try {
        const pendente = localStorage.getItem('capyLoginPendente');
        if (['google', 'apple', 'link'].includes(pendente)) localStorage.setItem('capyUltimoLogin', pendente);
        if (pendente) localStorage.removeItem('capyLoginPendente');
      } catch { /* armazenamento bloqueado: só perde o selo */ }
    },
    ready() {
      if (!this._readyPromise) this._readyPromise = this.refreshSession();
      return this._readyPromise;
    },

    async login(email, password) {
      try {
        await this.ready();
        const data = await this._request('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
        this._limparSessaoExpirou();
        this._saveDisplayCache(data.user);
        this._setCsrf(data.csrfToken);
        this._readyPromise = Promise.resolve(data.user);
        return { ok: true, user: data.user };
      } catch (error) {
        return { ok: false, field: error.code === 'invalid_credentials' ? 'email' : 'password', error: error.message };
      }
    },
    async signUp(name, email, password, avatar = '🐾') {
      try {
        await this.ready();
        const data = await this._request('/api/auth/signup', { method: 'POST', body: JSON.stringify({ name, email, password, avatar }) });
        if (data.user) {
          this._limparSessaoExpirou();
          this._saveDisplayCache(data.user);
          this._setCsrf(data.csrfToken);
          this._readyPromise = Promise.resolve(data.user);
        }
        return { ok: true, user: data.user || null, verificationRequired: Boolean(data.verificationRequired) };
      } catch (error) {
        // status e code seguem adiante: a tela de login trata 409 (e-mail já
        // tem conta) e 429 (muitas tentativas) com texto e botões próprios.
        const field = error.code === 'invalid_name' ? 'name'
          : (error.code === 'invalid_email' || error.code === 'email_em_uso') ? 'email' : 'password';
        return { ok: false, field, error: error.message, status: error.status || 0, code: error.code || '' };
      }
    },
    async requestPasswordReset(email) {
      await this._request('/api/auth/request-reset', { method: 'POST', body: JSON.stringify({ email }) });
      return true;
    },
    async setPassword(password) {
      await this._request('/api/auth/set-password', { method: 'POST', body: JSON.stringify({ password }) });
      return true;
    },
    async continueAsGuest() {
      try {
        await this.ready();
        const data = await this._request('/api/auth/guest', { method: 'POST', body: '{}' });
        this._limparSessaoExpirou();
        this._saveDisplayCache(data.user);
        this._setCsrf(data.csrfToken);
        this._readyPromise = Promise.resolve(data.user);
        return { ok: true, user: data.user };
      } catch (error) {
        return { ok: false, error: error.message };
      }
    },
    async logout() {
      try { await this._request('/api/auth/logout', { method: 'POST', body: '{}' }); } catch {}
      this._limparSessaoExpirou();
      this._saveDisplayCache(null);
      this._setCsrf('');
      window.location.href = '4_Login_Capy_Yara_Welcomes_You.html';
    },
    requireAuth() {
      if (!this.isLoggedIn()) {
        this.ready().then(user => { if (!user) window.location.href = '4_Login_Capy_Yara_Welcomes_You.html'; });
        return false;
      }
      this.ready().then(user => { if (!user) window.location.href = '4_Login_Capy_Yara_Welcomes_You.html'; });
      return true;
    },
    async fetchProfile() {
      try { return await this._request('/api/profile'); } catch { return null; }
    },
    async saveAvatar(avatar) {
      if (!window.CapySkins || !CapySkins.valid(avatar)) throw new Error('Escolha uma skin da coleção Capy.');
      const expirou = () => Object.assign(new Error('Sua sessão expirou. Entre de novo para salvar sua skin.'), { code: 'sessao_expirou', status: 401 });
      const verified = await this.ready();
      if (!verified) {
        if (this.sessaoExpirou) throw expirou();
        throw new Error('Entre na sua conta para salvar sua skin.');
      }
      const user = this.getSession();
      if (user.role === 'guest') {
        localStorage.setItem('capyGuestSkin:' + user.id, avatar);
      } else {
        let data;
        try {
          data = await this._request('/api/account/avatar', { method: 'POST', body: JSON.stringify({ avatar }) });
        } catch (error) {
          // A sessão caiu entre a abertura da página e o toque: confere e avisa.
          if (error.status === 401) {
            this._readyPromise = this.refreshSession();
            await this._readyPromise;
            if (this.sessaoExpirou) throw expirou();
          }
          throw error;
        }
        if (data.avatar !== avatar) throw new Error('Não foi possível salvar sua skin. Tente novamente.');
      }
      this._saveDisplayCache({ ...user, avatar });
      this._readyPromise = Promise.resolve(this._session);
      return this._session;
    },
    async saveProfile(_userId, profileData) {
      try {
        await this._request('/api/profile', { method: 'POST', body: JSON.stringify(profileData || {}) });
        return true;
      } catch { return false; }
    },
    async checkOnboarding() {
      const session = await this.ready();
      if (!session || session.role === 'guest') return true;
      const profile = await this.fetchProfile();
      if (!profile?.onboarding_complete) {
        window.location.href = 'onboarding.html';
        return false;
      }
      if (window.Store) {
        Store.state.englishLevel = profile.english_level || null;
        Store.state.goals = profile.goals || [];
        Store.state.interests = profile.interests || [];
        Store.state.dailyGoalMinutes = profile.daily_goal_minutes || 10;
        Store.state.onboardingComplete = true;
      }
      return true;
    },
  };

  // A visitor at the daily AI cap gets a 429 with {signup:true} (rateLimitedResponse
  // in api/index.js). Each AI page shows its own generic error, so the invitation
  // to a free account is shown here, once per page, for every AI feature.
  let signupInviteShown = false;
  function showSignupInvite(message) {
    if (signupInviteShown || !document.body) return;
    signupInviteShown = true;
    const box = document.createElement('div');
    box.id = 'capy-signup-invite';
    box.setAttribute('role', 'alert');
    box.setAttribute('translate', 'no');
    box.style.cssText = 'position:fixed;left:16px;right:16px;bottom:' + (window.innerWidth < 768 ? '96px' : '24px') + ';z-index:9999;max-width:480px;margin:0 auto;background:#001f3f;color:#fff;border-radius:1.5rem;padding:16px 20px;box-shadow:0 12px 32px rgba(0,0,0,.35);font-family:"Plus Jakarta Sans",sans-serif;font-size:14px;line-height:1.45';
    const text = document.createElement('p');
    text.style.margin = '0 0 12px';
    text.textContent = message || 'Crie sua conta grátis para continuar usando a IA hoje.';
    const cta = document.createElement('a');
    cta.href = '4_Login_Capy_Yara_Welcomes_You.html#signup';
    cta.textContent = 'Criar conta grátis';
    cta.style.cssText = 'display:inline-block;background:#ec4899;color:#fff;font-weight:800;padding:10px 20px;border-radius:9999px;text-decoration:none';
    const later = document.createElement('button');
    later.type = 'button';
    later.textContent = 'Agora não';
    later.style.cssText = 'margin-left:12px;background:none;border:0;color:rgba(255,255,255,.75);font:inherit;cursor:pointer';
    later.addEventListener('click', () => box.remove());
    box.append(text, cta, later);
    document.body.appendChild(box);
  }

  // Legacy pages use fetch directly. Inject credentials and CSRF centrally.
  window.fetch = function capySecureFetch(input, init = {}) {
    const url = typeof input === 'string' ? input : input?.url || '';
    const sameOrigin = url.startsWith('/') || !/^https?:\/\//i.test(url) || new URL(url, location.href).origin === location.origin;
    if (!sameOrigin) return nativeFetch(input, init);
    const method = String(init.method || 'GET').toUpperCase();
    const headers = new Headers(init.headers || (typeof input !== 'string' ? input.headers : undefined) || {});
    if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
      const csrf = Auth.getCsrfToken();
      if (csrf) headers.set('X-CSRF-Token', csrf);
    }
    return nativeFetch(input, { ...init, headers, credentials: 'same-origin' }).then(response => {
      if (response.status === 429) {
        response.clone().json()
          .then(data => { if (data && data.signup === true) showSignupInvite(String(data.message || '')); })
          .catch(() => {});
      }
      return response;
    });
  };

  Auth._session = Auth._readDisplayCache();
  Auth.ready();
  window.Auth = Auth;
})();
