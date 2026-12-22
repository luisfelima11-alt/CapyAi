// ── Que dia é hoje PARA O ALUNO ─────────────────────────────────────────────
// O servidor já datava em São Paulo (api/index.js:2734). O cliente usava
// toISOString(), que é UTC — então das 21h à meia-noite de Brasília o navegador
// já estava em "amanhã", e o dia do aluno virava três horas cedo demais. Quem
// estudava segunda de manhã e terça à noite perdia a streak: para o código,
// terça 22h já era quarta.
//
// Declarados com `x = x || ...` de propósito: o components.js declara os mesmos
// três (há página que o carrega sem o store.js), e qualquer ordem de carga tem
// que dar o mesmo resultado.
globalThis.capyHojeBR = globalThis.capyHojeBR || function () {
    return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
};
// Âncora ao meio-dia UTC: longe de qualquer borda de dia, então somar ou
// subtrair 24h nunca cai no dia errado por causa de fuso ou horário de verão.
globalThis.capyDiaBR = globalThis.capyDiaBR || function (offset, base) {
    const ref = base || globalThis.capyHojeBR();
    const t = Date.parse(ref + 'T12:00:00Z') + (offset || 0) * 86400000;
    return Number.isNaN(t) ? '' : new Date(t).toISOString().slice(0, 10);
};
globalThis.capyDiasEntre = globalThis.capyDiasEntre || function (a, b) {
    if (!a || !b) return null;
    const ms = Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z');
    return Number.isNaN(ms) ? null : Math.round(ms / 86400000);
};

// ── Os cursos e a lista de aulas feitas que cada página usa ───────────────────
// Até 19/dez/2026 a aula de curso feita só existia nessa lista do aparelho, e o
// hub contava por ela: o aluno trocava de celular ou de tablet e via "0 de 24".
// Agora a conta guarda `cursosConcluidos` ("agro:5"), por união, e as duas
// listas se completam. O prefixo é o do arquivo: agro_aula_05.html.
var CAPY_CURSOS = window.CAPY_CURSOS || {
    agro: 'capyAgroCompleted', advanced: 'capyAdvancedCompleted', business: 'capyBizCompleted',
    diplomacy: 'capyDiplomacyCompleted', fr: 'capyFrCompleted', gpstronic: 'capyGpstronicCompleted',
    holidays: 'capyHolidaysCompleted', intermediate: 'capyIntermediateCompleted',
    interview: 'capyInterviewCompleted', med: 'capyMedCompleted', travel: 'capyTravelCompleted'
};
window.CAPY_CURSOS = CAPY_CURSOS;

const Store = {
    state: {
        xp: 0,
        streakActive: false,
        streakDays: 0,
        badges: [],
        completedActivities: {},
        completedLessons: [],
        completedMinis: [],
        customLessons: [],
        playerName: '',
        lastQuestDate: '',
        starBerries: 50, // Start with a little bonus!
        purchasedItems: [],
        planType: 'free',       // 'free' | 'plus' | 'pro'
        aiUsageToday: 0,        // resets daily
        aiUsageLimit: 3,        // 3=free, 15=plus, 50=pro
        aiCreditsExtra: 0,      // top-up credits (one-time purchase)
        // ── User profile / personalization ────────────────────────
        englishLevel: null,           // 'beginner'|'elementary'|'intermediate'|'advanced'
        goals: [],                    // ['travel','work','entertainment',...]
        interests: [],                // ['music','sports','food',...]
        dailyGoalMinutes: 10,         // 5|10|20|30
        onboardingComplete: false,
        // ── Gamification: daily quests / chests / streak freeze ────
        dailyQuests: { date: '', quests: [] },
        chestsOpened: [],
        streakFreezes: 0,
        lastFreezeUsed: '',
        // `lastQuestDate` acima diz quando o app ROTACIONOU o dia — é gravado
        // por mera visita. Os três abaixo separam o que realmente importa para
        // a streak. Sem essa separação o Streak Freeze de 80 🫐 só protegia
        // quem NÃO abrisse o app, que é o oposto do que o aluno espera.
        lastPracticeDate: '',      // último dia em que PRATICOU de verdade
        streakCoveredThrough: '',  // último dia coberto por um freeze
        streakSchema: 0,           // 1 = já migrado para datas de Brasília
        // ── Boss challenges ("Desafio da Yara") ─────────────────────
        bossesBeaten: [],
        // Os dias em que praticou (AAAA-MM-DD, até 400): o mini calendário da
        // home. Só cresce, como uma medalha (12/dez/2026).
        diasPraticados: [],
        // ── Aulas dos cursos (19/dez/2026) ───────────────────────────
        // "agro:5" = aula 5 do Agro feita. Antes só existia a lista do
        // aparelho (capyAgroCompleted...): trocar de aparelho zerava o curso.
        cursosConcluidos: [],
        // A última aula aberta de cada curso: { agro: { n: 5, em: 1734... } }
        cursoUltimaAula: {},
        // ── Trilha diária: o passo dentro de cada dia (21/dez/2026) ──────
        // { "5_2": { p: 1, em: 1734… } } — a chave é a do completedMinis.
        // Antes só existia no aparelho (capyGuidedStep_…).
        passoTrilha: {}
    },
    
    init() {
        // De quem é o estado do aparelho, antes de lê-lo (outra conta entrou?).
        try { this._donoGarantir(this._contaDoCache()); } catch (e) { /* sem armazenamento */ }
        const saved = localStorage.getItem('capyYaraState');
        // Aparelho sem estado próprio: no merge, o do servidor vale inteiro.
        this._estadoNovo = !saved;
        if (saved) {
            this.state = { ...this.state, ...JSON.parse(saved) };
        } else {
            this.state = JSON.parse(this._inicial);
            // postar:false — este estado zerado não pode chegar ao servidor
            // antes do merge (apagava XP, frutinhas e aulas de quem tem conta).
            this.save({ postar: false });
        }
        if (this._passoMigrarDoAparelho()) this.save({ postar: false });
        this.migrarStreakBR();   // backfill de lastPracticeDate, antes do reset
        this.checkDailyReset();
        if (this._diasDaSequencia()) this.save({ postar: false });
        // Antes da página do curso ler a lista do aparelho: o que a conta já
        // sabe (da última leitura do servidor) entra nela.
        if (this._cursosSincronizar().estado) this.save({ postar: false });
        this._cursoPaginaIniciar();
        // Background-sync plan from /api/me (fresh after Kiwify webhook updates it).
        // Forces immediate sync if URL has ?refresh=1 (used after Kiwify checkout return).
        const forceSync = new URLSearchParams(window.location.search).get('refresh') === '1';
        this.syncPlanFromServer({ force: forceSync });
        this.mergeFromServer();
        // Aba que ficou aberta (ou celular que voltou do bolso): lê o servidor
        // de novo antes de seguir, no máximo a cada 60 s. Sem isso ela salvava
        // o estado de dias atrás por cima do que foi feito em outro aparelho.
        try {
            document.addEventListener('visibilitychange', () => {
                if (document.visibilityState === 'visible' && Date.now() - this._ultimoMerge > 60000) this.mergeFromServer();
            });
        } catch (e) { /* sem document */ }
    },

    // ── Mescla com o servidor, sempre para cima ───────────────────────────────
    // Até agora o estado só era lido do servidor no LOGIN. Quem estudava no
    // celular e depois abria no computador começava do localStorage antigo do
    // computador — e como o save manda o estado inteiro, o aparelho atrasado
    // apagava o progresso do outro.
    //
    // Aqui nada é sobrescrito: número que só cresce entra pelo MAIOR, lista de
    // conquista entra por UNIÃO. Assim mesclar duas vezes, ou nas duas ordens,
    // dá sempre o mesmo resultado — e ninguém volta no tempo.
    //
    // Só posta depois de ler o servidor: o save() manda o estado INTEIRO, e
    // antes do merge o que está na memória pode ser um estado zerado (aparelho
    // novo) ou velho (aparelho parado há dias). Até o merge terminar, o save()
    // grava só no aparelho e marca `_postPendente`.
    _remoteReady: false,
    _postPendente: false,
    _mergeEmCurso: null,
    _ultimoMerge: 0,

    mergeFromServer() {
        if (this._mergeEmCurso) return this._mergeEmCurso;
        this._ultimoMerge = Date.now();
        this._mergeEmCurso = this._mesclarComServidor()
            .finally(() => { this._mergeEmCurso = null; });
        return this._mergeEmCurso;
    },

    // A conta logada segundo o cache de exibição (capySession). Visitante (id
    // 'guest' ou 'guest_…', papel 'guest') não tem progresso no servidor.
    _contaDoCache() {
        try {
            const s = JSON.parse(localStorage.getItem('capySession') || 'null');
            if (!s || !s.id || s.role === 'guest') return null;
            const id = String(s.id);
            return (id === 'guest' || id.startsWith('guest_')) ? null : s;
        } catch (e) { return null; }
    },

    // ── De quem é o estado deste aparelho (21/dez/2026) ──────────────────────
    // `capyYaraState` era um só por aparelho. A Bia entrava no computador da
    // Ana e herdava os dias e os passos da Ana, e o merge ainda os postava na
    // conta da Bia. Agora o aparelho guarda o dono (`capyYaraStateDono`): entra
    // outra conta, o estado do dono vai para `capyYaraState_<dono>` e o da conta
    // que entrou volta de `capyYaraState_<id>` (ou começa do zero e o merge traz
    // o servidor). Visitante não troca nada: o que ele fez fica no aparelho e
    // entra na conta que ele criar ou com que entrar. Devolve true se trocou.
    _DONO: 'capyYaraStateDono',
    _donoGarantir(conta) {
        if (!conta || !conta.id) return false;
        const id = String(conta.id);
        const dono = localStorage.getItem(this._DONO) || this._donoLegado(id);
        if (dono === id) { localStorage.setItem(this._DONO, id); return false; }
        const atual = localStorage.getItem('capyYaraState');
        if (atual) localStorage.setItem('capyYaraState_' + dono, atual);
        const daConta = localStorage.getItem('capyYaraState_' + id);
        if (daConta) localStorage.setItem('capyYaraState', daConta);
        else localStorage.removeItem('capyYaraState');
        localStorage.setItem(this._DONO, id);
        localStorage.removeItem('capyPlanSyncedAt');   // o plano é o da conta nova
        // "Último dia aberto" da trilha sem dono (de antes de 21/dez) era do
        // dono anterior: o "Continuar" da conta nova apontava para o dia dele.
        for (let i = localStorage.length - 1; i >= 0; i--) {
            const k = localStorage.key(i) || '';
            if (!k.startsWith('capyLastMini')) continue;
            let marca = null;
            try { marca = JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { marca = null; }
            if (!marca || !marca.conta) localStorage.removeItem(k);
        }
        return true;
    },
    // Aparelho de antes desta regra: o estado é de quem tem a cópia idêntica
    // (o save() grava as duas juntas). Na dúvida, de quem está logado.
    _donoLegado(id) {
        const atual = localStorage.getItem('capyYaraState');
        if (!atual || localStorage.getItem('capyYaraState_' + id) === atual) return id;
        const iguais = [];
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && k.startsWith('capyYaraState_') && k !== 'capyYaraState_' + id && localStorage.getItem(k) === atual) iguais.push(k.slice('capyYaraState_'.length));
        }
        return iguais.length === 1 ? iguais[0] : id;
    },
    // Depois de uma troca no meio da página: lê o estado da conta que entrou.
    _recarregarDoAparelho() {
        const saved = localStorage.getItem('capyYaraState');
        this._estadoNovo = !saved;
        this.state = saved ? { ...JSON.parse(this._inicial), ...JSON.parse(saved) } : JSON.parse(this._inicial);
        this._remoteReady = false;
        this.checkDailyReset();
        this.syncPlanFromServer({ force: true });
    },

    async _mesclarComServidor() {
        try {
            // A sessão VERIFICADA (e o CSRF desta aba) antes de qualquer coisa.
            if (window.Auth && typeof window.Auth.ready === 'function') {
                try { await window.Auth.ready(); } catch (e) { /* segue com o cache */ }
            }
            const conta = this._contaDoCache();
            if (!conta) return;
            // A sessão verificada pode ser de outra conta que a do cache lido no
            // init (entrou pelo link, pelo Google): troca o estado antes do merge.
            if (this._donoGarantir(conta)) this._recarregarDoAparelho();

            const r = await fetch('/api/db?type=state');
            if (!r.ok) return;
            const remoto = await r.json();
            let mudou = false;
            if (remoto && typeof remoto === 'object') {
                if (this._estadoNovo) {
                    // Nada de próprio neste aparelho: o servidor é a base, e o
                    // que já foi feito nesta página entra por cima. Campo a campo
                    // aqui postaria zerado tudo o que o merge não cobre
                    // (frutinhas, freezes, aulas criadas, metas...).
                    const local = this.state;
                    const base = { ...local, ...remoto };
                    // O plano é do /api/me, nunca de uma cópia salva.
                    for (const k of ['planType', 'planExpiresAt', 'kiwifySubscriptionId', 'aiUsageLimit']) base[k] = local[k];
                    this.state = base;
                    this._mesclar(local);
                    this.checkDailyReset();   // a cópia do servidor pode ser de ontem
                    mudou = true;
                } else {
                    mudou = this._mesclar(remoto);
                }
            }
            this._estadoNovo = false;

            // Este aparelho à frente do servidor (12/dez/2026): um aparelho
            // atrasado tinha apagado a sequência lá, e quem tinha o número certo
            // não reenviava porque, para ele, nada mudou. Posta agora, e o outro
            // aparelho já lê o certo.
            if (this._diasDaSequencia()) mudou = true;
            if (!mudou && this._aFrenteDoServidor(remoto)) mudou = true;

            // streakDays entrou por MAIOR. Sozinho, isso ressuscitaria a streak
            // de um aparelho parado há uma semana. Reavaliar contra a data
            // mesclada é o que impede: o número só sobrevive se a data justificar.
            const antes = JSON.stringify([this.state.streakDays, this.state.streakActive,
                                          this.state.streakFreezes, this.state.streakCoveredThrough]);
            this.resolverStreak();
            const depois = JSON.stringify([this.state.streakDays, this.state.streakActive,
                                           this.state.streakFreezes, this.state.streakCoveredThrough]);

            // As listas de curso do aparelho e as da conta, nos dois sentidos.
            const cursos = this._cursosSincronizar();
            if (cursos.estado) mudou = true;

            this._remoteReady = true;
            if (mudou || antes !== depois || this._postPendente) this.save();
            if (cursos.aparelho) this._cursoHubAtualizar();
        } catch (e) { /* offline ou sem sessão: segue com o que tem local */ }
    },

    // O que este aparelho tem e o servidor não: XP, sequência, dia de
    // prática ou itens de lista de conquista.
    _aFrenteDoServidor(remoto) {
        const s = this.state;
        if (!remoto || typeof remoto !== 'object') return (Number(s.xp) || 0) > 0 || (Number(s.streakDays) || 0) > 0;
        if ((Number(s.xp) || 0) > (Number(remoto.xp) || 0)) return true;
        const diaLocal = s.lastPracticeDate || '', diaRemoto = typeof remoto.lastPracticeDate === 'string' ? remoto.lastPracticeDate : '';
        if (diaLocal > diaRemoto) return true;
        if (diaLocal === diaRemoto && (Number(s.streakDays) || 0) > (Number(remoto.streakDays) || 0)) return true;
        for (const k of ['badges', 'completedLessons', 'completedMinis', 'bossesBeaten', 'chestsOpened', 'purchasedItems', 'diasPraticados', 'cursosConcluidos']) {
            const daqui = Array.isArray(s[k]) ? s[k] : [];
            const de_la = new Set(Array.isArray(remoto[k]) ? remoto[k].map(v => JSON.stringify(v)) : []);
            if (daqui.some(v => !de_la.has(JSON.stringify(v)))) return true;
        }
        // Passo da trilha mais novo neste aparelho.
        const passosLa = remoto.passoTrilha && typeof remoto.passoTrilha === 'object' ? remoto.passoTrilha : {};
        for (const [k, v] of Object.entries(this._passos())) {
            if (this._passoValido(v) && (Number(v.em) || 0) > (Number(passosLa[k]?.em) || 0)) return true;
        }
        return false;
    },

    // Acrescenta um dia (AAAA-MM-DD) à lista de dias praticados, em ordem e
    // com no máximo 400. Devolve true se entrou.
    _marcarDia(dia) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dia || ''))) return false;
        const lista = Array.isArray(this.state.diasPraticados) ? this.state.diasPraticados : [];
        if (lista.includes(dia)) return false;
        this.state.diasPraticados = [...lista, dia].sort().slice(-400);
        return true;
    },

    // Os dias da sequência atual são dias praticados de verdade: quem já
    // estudava antes da lista existir ganha esses dias nela.
    _diasDaSequencia() {
        const fim = this.state.lastPracticeDate || '';
        const n = Math.min(400, Math.max(0, Number(this.state.streakDays) || 0));
        if (!/^\d{4}-\d{2}-\d{2}$/.test(fim) || !n) return false;
        let mudou = false;
        for (let i = 0; i < n; i++) mudou = this._marcarDia(capyDiaBR(-i, fim)) || mudou;
        return mudou;
    },

    // As regras do merge, campo a campo. Devolve true se algo mudou.
    _mesclar(remoto) {
        const maior = ['xp', 'streakDays', 'starBerries'];
        const uniao = ['badges', 'completedLessons', 'completedMinis',
                       'purchasedItems', 'bossesBeaten', 'chestsOpened', 'cursosConcluidos'];
        let mudou = false;

        for (const k of maior) {
            const v = Number(remoto[k]);
            if (Number.isFinite(v) && v > (Number(this.state[k]) || 0)) {
                this.state[k] = v; mudou = true;
            }
        }
        for (const k of uniao) {
            if (!Array.isArray(remoto[k])) continue;
            const atual = Array.isArray(this.state[k]) ? this.state[k] : [];
            const juntos = [...new Set([...atual, ...remoto[k]])];
            if (juntos.length !== atual.length) { this.state[k] = juntos; mudou = true; }
        }
        // Dias praticados: união, em ordem, no máximo 400 (os mais recentes).
        if (Array.isArray(remoto.diasPraticados)) {
            for (const d of remoto.diasPraticados) mudou = this._marcarDia(d) || mudou;
        }
        // completedActivities é objeto de contadores: fica o maior de cada
        if (remoto.completedActivities && typeof remoto.completedActivities === 'object') {
            const alvo = this.state.completedActivities || (this.state.completedActivities = {});
            for (const [k, v] of Object.entries(remoto.completedActivities)) {
                if (Number(v) > (Number(alvo[k]) || 0)) { alvo[k] = v; mudou = true; }
            }
        }
        // Perfil: o servidor só preenche o que aqui está vazio.
        // aiNivel/aiEstilo: dificuldade e estilo da conversa com a Yara (28/set).
        for (const k of ['englishLevel', 'playerName', 'aiPersona', 'aiNivel', 'aiEstilo']) {
            if (!this.state[k] && remoto[k]) { this.state[k] = remoto[k]; mudou = true; }
        }
        for (const k of ['goals', 'interests']) {
            if (Array.isArray(remoto[k]) && remoto[k].length &&
                !(this.state[k] || []).length) { this.state[k] = remoto[k]; mudou = true; }
        }
        // Datas de prática entram por MAIS RECENTE. "Praticou no dia X" é
        // fato positivo, igual a badge: nunca some, e as duas ordens de
        // sincronização dão o mesmo resultado.
        const dataISO = /^\d{4}-\d{2}-\d{2}$/;
        for (const k of ['lastPracticeDate', 'streakCoveredThrough']) {
            const v = typeof remoto[k] === 'string' ? remoto[k] : '';
            if (dataISO.test(v) && v > (this.state[k] || '')) { this.state[k] = v; mudou = true; }
        }
        // Última aula aberta de cada curso: fica a mais recente.
        if (remoto.cursoUltimaAula && typeof remoto.cursoUltimaAula === 'object' && !Array.isArray(remoto.cursoUltimaAula)) {
            const alvo = (this.state.cursoUltimaAula && typeof this.state.cursoUltimaAula === 'object') ? this.state.cursoUltimaAula : (this.state.cursoUltimaAula = {});
            for (const [curso, v] of Object.entries(remoto.cursoUltimaAula)) {
                if (!CAPY_CURSOS[curso] || !v || !(Number(v.n) > 0)) continue;
                if ((Number(v.em) || 0) > (Number(alvo[curso]?.em) || 0)) { alvo[curso] = { n: Number(v.n), em: Number(v.em) || 0 }; mudou = true; }
            }
        }
        // Passo dentro do dia da trilha: o mais recente de cada dia; o dia
        // feito (nos dois aparelhos) sai da lista.
        if (this._passoMesclar(remoto.passoTrilha)) mudou = true;
        // streakFreezes fica FORA do merge de propósito: é saldo gastável,
        // e entrar por MAIOR reembolsaria o freeze a cada sincronização.

        // planType NÃO entra aqui: quem manda nele é o /api/me.
        return mudou;
    },

    // ── Zerar o progresso de propósito (progress.html, settings.html) ────────
    // Apagar a chave do localStorage não zera: o merge traz tudo de volta do
    // servidor, que só aceita baixar o progresso com `reset: true`. Devolve
    // false se o servidor não confirmou (a página avisa o aluno).
    async resetProgress() {
        if (this._mergeEmCurso) { try { await this._mergeEmCurso; } catch (e) { /* segue */ } }
        this.state = JSON.parse(this._inicial);
        this._estadoNovo = false;
        this.checkDailyReset();               // grava só no aparelho
        const conta = this._contaDoCache();
        if (!conta) return true;
        localStorage.setItem('capyYaraState_' + conta.id, JSON.stringify(this.state));
        try {
            const r = await fetch('/api/db', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ type: 'state', reset: true, payload: this.state })
            });
            if (r.ok) { this._remoteReady = true; this._postPendente = false; }
            return r.ok;
        } catch (e) { return false; }
    },

    // ── Plan helpers ───────────────────────────────────────────────────────────
    isPro()   { return this.state.planType === 'pro' || this.state.planType === 'super'; },
    isSuper() { return this.state.planType === 'super'; },
    isFree()  { return !this.isPro(); },

    // Fetch /api/me and merge plan/planExpiresAt into state.
    // Throttled: only re-fetches if last sync > 1h ago (unless force=true).
    async syncPlanFromServer({ force = false } = {}) {
        try {
            const session = JSON.parse(localStorage.getItem('capySession') || 'null');
            if (!session || !session.id || session.id === 'guest' || session.role === 'guest') return;
            const lastSync = parseInt(localStorage.getItem('capyPlanSyncedAt') || '0', 10);
            const oneHour = 60 * 60 * 1000;
            if (!force && (Date.now() - lastSync) < oneHour) return;
            const r = await fetch('/api/me?userId=' + encodeURIComponent(session.id));
            if (!r.ok) return;
            const data = await r.json();
            const before = this.state.planType;
            this.state.planType = data.plan || 'free';
            this.state.planExpiresAt = data.planExpiresAt || null;
            this.state.kiwifySubscriptionId = data.kiwifySubscriptionId || null;
            // Update AI usage limit to match new plan
            this.state.aiUsageLimit = data.plan === 'super' ? 500 : data.plan === 'pro' ? 200 : 3;
            localStorage.setItem('capyPlanSyncedAt', String(Date.now()));
            this.save();
            if (before !== this.state.planType) {
                document.dispatchEvent(new CustomEvent('planChanged', {
                    detail: { from: before, to: this.state.planType }
                }));
            }
        } catch (e) { /* offline / api down — keep cached plan */ }
    },

    // ── Migração para datas de Brasília ──────────────────────────────────────
    // Roda uma vez por aparelho, antes do primeiro checkDailyReset novo.
    //
    // Por que é seguro: o rótulo UTC antigo é sempre IGUAL ou UM DIA À FRENTE
    // do dia real em Brasília, nunca atrás. Lê-lo como data BR só pode fazer a
    // última prática parecer mais recente. A troca de fuso, sozinha, é incapaz
    // de zerar uma streak que não devia zerar.
    //
    // O risco real não era o fuso: era o `lastPracticeDate` não existir. Isto
    // aqui é backfill desse campo, deduzido do que o estado velho já sabia.
    // Não é janela de tolerância — grava uma DATA concreta, então no dia
    // seguinte a regra normal já vale inteira.
    migrarStreakBR() {
        if ((this.state.streakSchema || 0) >= 1) return;
        const hoje = capyHojeBR();
        const rotulo = this.state.lastQuestDate || '';

        if (!this.state.lastPracticeDate) {
            if (this.state.streakActive && rotulo) {
                // streakActive só fica true depois de ganhar XP no dia do rótulo.
                this.state.lastPracticeDate = rotulo;
            } else if ((this.state.streakDays || 0) > 0 && rotulo) {
                // Sobreviveu ao último reset com streak > 0: pela regra antiga
                // isso só acontecia se tivesse praticado na véspera do rótulo.
                this.state.lastPracticeDate = capyDiaBR(-1, rotulo);
            } else {
                this.state.lastPracticeDate = '';
            }
        }
        // Rótulo UTC pode estar um dia à frente do dia real. Nunca deixar uma
        // data de prática no futuro — ela travaria o próximo activateStreak.
        if (this.state.lastPracticeDate > hoje) this.state.lastPracticeDate = hoje;
        if (rotulo > hoje) this.state.lastQuestDate = hoje;

        this.state.streakSchema = 1;
        this.save({ postar: false });
    },

    checkDailyReset() {
        const hoje = capyHojeBR();

        // 1) Rotação do dia. É a única parte que depende de "abriu o app".
        if (this.state.lastQuestDate !== hoje) {
            this.state.completedActivities = {};   // clear ALL daily activities
            this.state.aiUsageToday = 0;           // reset AI counter daily
            this.state.lastFreezeUsed = '';
            this.state.lastQuestDate = hoje;
            this.generateDailyQuests(hoje);
        }

        // 2) A streak NUNCA depende de "abriu" — só de lastPracticeDate.
        this.resolverStreak();

        // postar:false de propósito: o mergeFromServer ainda não rodou. Se este
        // aparelho estiver atrasado e postar streakDays=0 agora, ele apaga no
        // servidor o que foi feito no celular antes do GET do merge chegar.
        this.save({ postar: false });
    },

    // Decide se a streak vive, morre ou é salva por um freeze.
    // Idempotente de propósito: rodar N vezes no mesmo dia dá o mesmo resultado
    // — por isso pode ser chamada de novo depois do merge, quando pode ter
    // chegado uma prática mais recente feita em outro aparelho.
    resolverStreak() {
        const hoje = capyHojeBR();
        this.trazerDatasParaHoje(hoje);
        const ancora = [this.state.lastPracticeDate || '',
                        this.state.streakCoveredThrough || ''].sort().pop();
        const gap = ancora ? capyDiasEntre(ancora, hoje) : null;   // 0 = hoje, 1 = ontem

        this.state.streakActive = (this.state.lastPracticeDate === hoje);

        if (!(this.state.streakDays > 0)) return;
        if (gap === null || gap < 0) { this.state.streakDays = 0; return; }
        if (gap <= 1) return;                       // praticou hoje ou ontem: viva

        // O freeze cobre UM dia de ausência. Aqui ele finalmente funciona para
        // quem ABRIU o app sem estudar — o caso de quase todo mundo, e
        // exatamente o que o código velho não cobria: ele exigia
        // `lastQuestDate === anteontem`, mas `lastQuestDate` era sobrescrito
        // por qualquer visita. O aluno pagava 80 🫐 por proteção inalcançável.
        if (gap === 2 && (this.state.streakFreezes || 0) > 0) {
            this.state.streakFreezes -= 1;
            this.state.lastFreezeUsed = hoje;
            this.state.streakCoveredThrough = capyDiaBR(1, ancora);
            return;                                 // streakDays intacto
        }

        this.state.streakDays = 0;
        this.state.streakCoveredThrough = '';
        this.state.lastFreezeUsed = '';
    },

    // Data de prática no FUTURO vem de relógio adiantado: o celular 10 min à
    // frente grava a prática das 23h55 como "amanhã", e o merge leva essa data
    // para os outros aparelhos (entra por MAIS RECENTE). A prática aconteceu
    // de verdade, no máximo agora, então conta como hoje. Antes o gap negativo
    // zerava a streak inteira de quem estudou.
    trazerDatasParaHoje(hoje) {
        const data = /^\d{4}-\d{2}-\d{2}$/;   // lixo não vira "praticou hoje"
        for (const k of ['lastPracticeDate', 'streakCoveredThrough']) {
            const v = this.state[k];
            if (typeof v === 'string' && data.test(v) && v > hoje) this.state[k] = hoje;
        }
    },

    // ── Daily Quests ─────────────────────────────────────────────
    QUEST_POOL: [
        { type: 'earn_xp',       target: 30, label: 'Ganhe 30 XP',                    icon: '⭐' },
        { type: 'complete_minis',target: 2,  label: 'Complete 2 mini-aulas',          icon: '📚' },
        { type: 'quiz_correct',  target: 8,  label: 'Acerte 8 questões de quiz',      icon: '❓' },
        { type: 'listen_correct',target: 6,  label: 'Acerte 6 no listening',          icon: '🔊' },
        { type: 'speak_ok',      target: 1,  label: 'Complete 1 prática de fala',     icon: '🎤' }
    ],

    generateDailyQuests(today) {
        const pool = [...this.QUEST_POOL];
        // Shuffle (Fisher-Yates)
        for (let i = pool.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [pool[i], pool[j]] = [pool[j], pool[i]];
        }
        const picked = pool.slice(0, 3).map((q, idx) => ({
            id: `${today}_${idx}`,
            type: q.type,
            target: q.target,
            label: q.label,
            icon: q.icon,
            progress: 0,
            done: false,
            claimed: false
        }));
        this.state.dailyQuests = { date: today, quests: picked };
    },

    questProgress(type, amount = 1) {
        const dq = this.state.dailyQuests;
        if (!dq || !dq.quests) return;
        let changed = false;
        dq.quests.forEach(q => {
            if (q.type !== type || q.done) return;
            q.progress = Math.min(q.target, q.progress + amount);
            changed = true;
            if (q.progress >= q.target && !q.done) {
                q.done = true;
                if (!q.claimed) {
                    q.claimed = true;
                    this.state.starBerries += 10;
                    document.dispatchEvent(new CustomEvent('questCompleted', { detail: { quest: q } }));
                }
            }
        });
        if (changed) this.save();
    },

    // ── Streak Freeze ────────────────────────────────────────────
    buyStreakFreeze() {
        const cost = 80;
        if ((this.state.streakFreezes || 0) >= 2) return false;
        if (this.spendBerries(cost)) {
            this.state.streakFreezes = (this.state.streakFreezes || 0) + 1;
            this.save();
            return true;
        }
        return false;
    },

    // ── Boss challenges ("Desafio da Yara") ─────────────────────────
    beatBoss(chapterId) {
        if (!this.state.bossesBeaten) this.state.bossesBeaten = [];
        if (!this.state.bossesBeaten.includes(chapterId)) {
            this.state.bossesBeaten.push(chapterId);
            this.addXP(50);
            this.save();
            return true;
        }
        return false;
    },

    // ── Chests ───────────────────────────────────────────────────
    isChestOpened(key) {
        return (this.state.chestsOpened || []).includes(key);
    },

    openChest(key) {
        if (!this.state.chestsOpened) this.state.chestsOpened = [];
        if (this.state.chestsOpened.includes(key)) return false;
        this.state.chestsOpened.push(key);
        this.state.starBerries += 25;
        this.save();
        return true;
    },

    // postar:false grava só localmente. Usado no reset diário e na migração,
    // que rodam ANTES do mergeFromServer — postar ali deixa um aparelho
    // atrasado sobrescrever no servidor o progresso feito em outro.
    save({ postar = true } = {}) {
        localStorage.setItem('capyYaraState', JSON.stringify(this.state));
        document.dispatchEvent(new Event('stateChanged'));
        if (!postar) return;

        try {
            const session = this._contaDoCache();
            if (!session) return;
            // O estado em memória ainda é de outra conta (a troca acontece no
            // merge): nem a cópia nem o POST podem ir para a conta logada.
            if (localStorage.getItem(this._DONO) !== String(session.id)) {
                this._postPendente = true;
                if (!this._mergeEmCurso && Date.now() - this._ultimoMerge > 15000) this.mergeFromServer();
                return;
            }
            localStorage.setItem('capyYaraState_' + session.id, JSON.stringify(this.state));
            if (!this._remoteReady) {
                // Ainda não leu o servidor: posta quando o merge terminar. Se o
                // merge falhou (rede), tenta de novo, no máximo a cada 15 s.
                this._postPendente = true;
                if (!this._mergeEmCurso && Date.now() - this._ultimoMerge > 15000) this.mergeFromServer();
                return;
            }
            this._postPendente = false;
            fetch('/api/db', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ type: 'state', userId: session.id, payload: this.state })
            }).catch(e => {});
        } catch(e) {}
    },

    addXP(amount) {
        // A aula do curso pode ter acabado de ser concluída: confere depois que
        // a função da página termina (ela grava a lista dela depois do XP).
        if (this._cursoDaPagina()) setTimeout(() => this._cursoConferirAula(), 0);
        const levelBefore = this.getLevel();
        this.state.xp += amount;
        this.state.starBerries += Math.ceil(amount / 2); // Earn berries alongside XP
        this.save();
        if (amount > 0) this.questProgress('earn_xp', amount);
        const levelAfter = this.getLevel();
        if (levelAfter > levelBefore) {
            document.dispatchEvent(new CustomEvent('levelUp', { detail: { level: levelAfter } }));
        }
        // Qualquer prática que rende XP mantém a streak viva
        // (activateStreak tem guard: só incrementa 1x por dia)
        if (amount > 0) this.activateStreak();
    },

    getLevel() {
        // Linear scaling for prototype
        return Math.floor(this.state.xp / 100) + 1;
    },

    getXPForNextLevel() {
        return this.getLevel() * 100;
    },

    // Idempotente POR DATA, não pela flag. A flag `streakActive` era zerada
    // pelo reset diário, e nada garantia que o reset tivesse rodado antes —
    // então o incremento dependia da ordem de execução da página.
    activateStreak() {
        const hoje = capyHojeBR();
        this.trazerDatasParaHoje(hoje);
        const diaNovo = this._marcarDia(hoje);
        if (this.state.lastPracticeDate === hoje) {          // já contou hoje
            if (diaNovo) this.save();
            return;
        }
        // Página aberta desde antes da meia-noite: o checkDailyReset não rodou
        // hoje, então o freeze tem que ser conferido aqui também.
        this.resolverStreak();

        const ancora = [this.state.lastPracticeDate || '',
                        this.state.streakCoveredThrough || ''].sort().pop();
        const gap = ancora ? capyDiasEntre(ancora, hoje) : null;

        // Continua a sequência se a última prática (ou o dia coberto por
        // freeze) foi ontem ou hoje; senão recomeça em 1.
        this.state.streakDays = (gap !== null && gap >= 0 && gap <= 1)
            ? (this.state.streakDays || 0) + 1
            : 1;
        this.state.lastPracticeDate = hoje;
        this.state.streakActive = true;
        this.save();
        this.checkStreakMilestone();
    },

    checkStreakMilestone() {
        const milestones = {
            3:  { xp: 20,  badge: null,           msg: '🔥 3-day streak! +20 bonus XP!' },
            7:  { xp: 50,  badge: 'week_warrior',  msg: '🏅 7-day streak! Week Warrior badge!' },
            14: { xp: 100, badge: 'fortnight_hero', msg: '🏆 14-day streak! Incredible!' },
            30: { xp: 250, badge: 'legend',         msg: '👑 30-day streak! You are a Legend!' },
        };
        const m = milestones[this.state.streakDays];
        if (m) {
            this.addXP(m.xp);
            if (m.badge) this.unlockBadge(m.badge);
            document.dispatchEvent(new CustomEvent('streakMilestone', { detail: { days: this.state.streakDays, msg: m.msg } }));
        }
    },

    unlockBadge(badgeId) {
        if (!this.state.badges.includes(badgeId)) {
            this.state.badges.push(badgeId);
            this.save();
            // Fire event so badge-toast.js can show the popup
            document.dispatchEvent(new CustomEvent('badgeUnlocked', { detail: { badgeId } }));
        }
    },

    completeActivity(activityId) {
        if (!this.state.completedActivities[activityId]) {
            this.state.completedActivities[activityId] = true;
            this.save();
        }
    },

    saveCustomLesson(lesson) {
        if (!this.state.customLessons) this.state.customLessons = [];
        const idx = this.state.customLessons.findIndex(l => l.id === lesson.id);
        if (idx >= 0) this.state.customLessons[idx] = lesson;
        else this.state.customLessons.push(lesson);
        this.save();
    },

    deleteCustomLesson(id) {
        if (!this.state.customLessons) return;
        this.state.customLessons = this.state.customLessons.filter(l => l.id !== id);
        this.save();
    },

    getNextCustomLessonId() {
        if (!this.state.customLessons || this.state.customLessons.length === 0) return 100;
        return Math.max(...this.state.customLessons.map(l => l.id)) + 1;
    },

    _lessonKey(lessonId, language = 'en') {
        return language === 'en' ? lessonId : `${language}:${lessonId}`;
    },

    _miniKey(lessonId, miniNum, language = 'en') {
        return language === 'en' ? `${lessonId}_${miniNum}` : `${language}:${lessonId}_${miniNum}`;
    },

    completeMini(lessonId, miniNum, language = 'en') {
        const wasComplete = this.isTrailLessonDone(lessonId, language);
        if (wasComplete && !this.isMiniDone(lessonId, miniNum, language)) {
            this.completeFullTrailLesson(lessonId, language);
            return true;
        }
        const key = this._miniKey(lessonId, miniNum, language);
        if (!this.state.completedMinis) this.state.completedMinis = [];
        if (!this.state.completedMinis.includes(key)) {
            this.state.completedMinis.push(key);
            this._passoPodar();      // o dia acabou: o passo dele sai da conta
            this.save();
            this.questProgress('complete_minis', 1);
        }
        const allMinisDone = [1, 2, 3, 4].every(day => this.isMiniDone(lessonId, day, language));
        if (!wasComplete && allMinisDone) {
            this.completeLesson(lessonId, language);
            if (language === 'en') this.completeLesson('j' + lessonId);
            this.activateStreak();
            // O pico de satisfação do aluno no site inteiro — e até aqui era o
            // único grande momento que ninguém escutava. Quem quiser reagir a
            // "terminou uma aula" (pedir lembrete, celebrar) escuta este evento
            // em vez de editar as 124 páginas de aula.
            document.dispatchEvent(new CustomEvent('lessonComplete', { detail: { lessonId, language } }));
        }
        return allMinisDone;
    },

    isTrailLessonDone(lessonId, language = 'en') {
        // Older records can mark the lesson done after Day 4 alone.
        const days = [1, 2, 3, 4].map(day => this.isMiniDone(lessonId, day, language));
        if (days.some(Boolean)) return days.every(Boolean);
        return this.isLessonDone(lessonId, language);
    },

    completeFullTrailLesson(lessonId, language = 'en') {
        this.state.completedMinis ||= [];
        for (const day of [1, 2, 3, 4]) {
            if (!this.isMiniDone(lessonId, day, language)) {
                this.state.completedMinis.push(this._miniKey(lessonId, day, language));
            }
        }
        this.completeLesson(lessonId, language);
        this._passoPodar();
        this.save();
    },

    isMiniDone(lessonId, miniNum, language = 'en') {
        if (!this.state.completedMinis) return false;
        const key = this._miniKey(lessonId, miniNum, language);
        return this.state.completedMinis.includes(key) ||
            (language === 'fr' && this.state.completedMinis.includes(`${lessonId}_${miniNum}`));
    },

    completeLesson(lessonId, language = 'en') {
        if (!this.state.completedLessons) this.state.completedLessons = [];
        const key = this._lessonKey(lessonId, language);
        if (!this.state.completedLessons.includes(key)) {
            this.state.completedLessons.push(key);
            this.save();
        }
    },

    isLessonDone(lessonId, language = 'en') {
        if (!this.state.completedLessons) return false;
        return this.state.completedLessons.includes(this._lessonKey(lessonId, language)) ||
            (language === 'fr' && this.state.completedLessons.includes(lessonId));
    },

    // ── O passo dentro de um dia da Trilha (21/dez/2026) ─────────────────────
    // Morava só no localStorage (capyGuidedStep_<lição>_<idioma>_m<dia>), e só
    // era gravado no "Continue": quem terminava o passo e fechava, quem abria no
    // outro aparelho (ou no app instalado do celular) recomeçava o dia. Agora
    // mora na conta, em `passoTrilha`, com a hora: no merge e no servidor fica o
    // mais recente de cada dia. O dia feito sai (o completedMinis já diz).
    _PASSOS_MAX: 60,
    _passos() {
        const v = this.state.passoTrilha;
        if (v && typeof v === 'object' && !Array.isArray(v)) return v;
        return (this.state.passoTrilha = {});
    },
    _passoValido(v) {
        return Boolean(v) && typeof v === 'object' && Number.isInteger(Number(v.p)) && Number(v.p) >= 0 && Number(v.p) <= 9;
    },
    // "5_2" / "fr:201_3" → o dia já está feito (ou a chave não é de um dia).
    _passoDiaFeito(chave) {
        const m = /^(?:([a-z]{2}):)?(\d{1,5})_([1-4])$/.exec(String(chave));
        if (!m) return true;
        const lang = m[1] || 'en', id = Number(m[2]), dia = Number(m[3]);
        return this.isMiniDone(id, dia, lang) || this.isTrailLessonDone(id, lang);
    },
    // Tira dia feito, entrada estragada e o excesso (ficam os mais recentes).
    _passoPodar() {
        const passos = this._passos();
        let mudou = false;
        for (const [k, v] of Object.entries(passos)) {
            if (!this._passoValido(v) || this._passoDiaFeito(k)) { delete passos[k]; mudou = true; }
        }
        const chaves = Object.keys(passos);
        if (chaves.length > this._PASSOS_MAX) {
            chaves.sort((a, b) => (Number(passos[b].em) || 0) - (Number(passos[a].em) || 0))
                .slice(this._PASSOS_MAX).forEach(k => { delete passos[k]; });
            mudou = true;
        }
        return mudou;
    },
    _passoMesclar(remoto) {
        if (!remoto || typeof remoto !== 'object' || Array.isArray(remoto)) return this._passoPodar();
        const passos = this._passos();
        let mudou = false;
        for (const [k, v] of Object.entries(remoto)) {
            if (!this._passoValido(v)) continue;
            const em = Number(v.em) || 0;
            if (!passos[k] || em > (Number(passos[k].em) || 0)) { passos[k] = { p: Number(v.p), em }; mudou = true; }
        }
        return this._passoPodar() || mudou;
    },
    // O passo (0 = primeiro) em que o dia parou, em qualquer aparelho.
    passoDaTrilha(lessonId, miniNum, language = 'en') {
        const k = this._miniKey(Number(lessonId), Number(miniNum), language);
        const v = this._passos()[k];
        return this._passoValido(v) && !this._passoDiaFeito(k) ? Number(v.p) : 0;
    },
    guardarPassoTrilha(lessonId, miniNum, language = 'en', passo = 0) {
        const k = this._miniKey(Number(lessonId), Number(miniNum), language);
        if (this._passoDiaFeito(k)) return false;
        this._passos()[k] = { p: Math.min(9, Math.max(0, Math.floor(Number(passo) || 0))), em: Date.now() };
        this._passoPodar();
        this.save();
        return true;
    },
    // O último dia aberto (e ainda não feito) de um idioma: { lessonId, miniNum, passo, em }.
    ultimoDiaDaTrilha(language = 'en') {
        let melhor = null;
        for (const [k, v] of Object.entries(this._passos())) {
            const m = /^(?:([a-z]{2}):)?(\d{1,5})_([1-4])$/.exec(k);
            if (!m || (m[1] || 'en') !== language || !this._passoValido(v) || this._passoDiaFeito(k)) continue;
            const em = Number(v.em) || 0;
            if (!melhor || em > melhor.em) melhor = { lessonId: Number(m[2]), miniNum: Number(m[3]), passo: Number(v.p), em };
        }
        return melhor;
    },
    // Os passos que só existiam neste aparelho entram na conta de quem é o
    // estado, uma vez por aparelho. Hora 0: qualquer passo da conta vale mais.
    _passoMigrarDoAparelho() {
        try {
            if (localStorage.getItem('capyPassoTrilhaMigrado')) return false;
            localStorage.setItem('capyPassoTrilhaMigrado', '1');
            const passos = this._passos();
            let mudou = false;
            for (let i = 0; i < localStorage.length; i++) {
                const chave = localStorage.key(i) || '';
                const m = /^capyGuidedStep_(\d{1,5})_([a-z]{2})_m([1-4])$/.exec(chave);
                if (!m || localStorage.getItem(chave.replace('capyGuidedStep_', 'capyGuidedVer_')) !== 'v2') continue;
                const p = parseInt(localStorage.getItem(chave) || '0', 10);
                const k = this._miniKey(Number(m[1]), Number(m[3]), m[2]);
                if (!(p > 0) || p > 9 || passos[k] || this._passoDiaFeito(k)) continue;
                passos[k] = { p, em: 0 };
                mudou = true;
            }
            return mudou;
        } catch (e) { return false; }
    },
    // Espera o merge que está em curso (no máximo `ms`). true = leu o servidor.
    aguardarServidor(ms = 3000) {
        const emCurso = this._mergeEmCurso;
        if (!emCurso) return Promise.resolve(this._remoteReady);
        return Promise.race([
            emCurso.then(() => this._remoteReady, () => false),
            new Promise(r => setTimeout(() => r(false), ms)),
        ]);
    },

    setPlayerName(name) {
        this.state.playerName = name.trim();
        this.save();
    },

    addBerries(amount) {
        this.state.starBerries += amount;
        this.save();
    },

    spendBerries(amount) {
        if (this.state.starBerries >= amount) {
            this.state.starBerries -= amount;
            this.save();
            return true;
        }
        return false;
    },

    unlockItem(itemId) {
        if (!this.state.purchasedItems) this.state.purchasedItems = [];
        if (!this.state.purchasedItems.includes(itemId)) {
            this.state.purchasedItems.push(itemId);
            this.save();
        }
    },

    // ── Plan & AI gating ──────────────────────────────────────
    consumeAI() {
        // Returns true if AI interaction is allowed; false if limit hit
        const limit = this.state.aiUsageLimit || 3;
        if ((this.state.aiUsageToday || 0) < limit) {
            this.state.aiUsageToday = (this.state.aiUsageToday || 0) + 1;
            this.save();
            return true;
        }
        // Fall back to top-up credits
        if ((this.state.aiCreditsExtra || 0) > 0) {
            this.state.aiCreditsExtra -= 1;
            this.save();
            return true;
        }
        return false;
    },

    getRemainingAI() {
        const base = (this.state.aiUsageLimit || 3) - (this.state.aiUsageToday || 0);
        return Math.max(0, base) + (this.state.aiCreditsExtra || 0);
    },

    // ── Aulas dos cursos ──────────────────────────────────────────────────────
    _cursoListaAparelho(curso) {
        try {
            const v = JSON.parse(localStorage.getItem(CAPY_CURSOS[curso]) || '[]');
            return Array.isArray(v) ? v.map(Number).filter(n => Number.isInteger(n) && n > 0) : [];
        } catch (e) { return []; }
    },

    // As aulas feitas de um curso, juntando a conta e o aparelho.
    cursoAulasFeitas(curso) {
        if (!CAPY_CURSOS[curso]) return [];
        const daConta = (Array.isArray(this.state.cursosConcluidos) ? this.state.cursosConcluidos : [])
            .map(String).filter(k => k.startsWith(curso + ':')).map(k => Number(k.slice(curso.length + 1)))
            .filter(n => Number.isInteger(n) && n > 0);
        return [...new Set([...daConta, ...this._cursoListaAparelho(curso)])].sort((a, b) => a - b);
    },

    // Completa as duas listas. { estado, aparelho }: quem mudou.
    _cursosSincronizar() {
        const r = { estado: false, aparelho: false };
        if (!Array.isArray(this.state.cursosConcluidos)) this.state.cursosConcluidos = [];
        for (const curso of Object.keys(CAPY_CURSOS)) {
            const todas = this.cursoAulasFeitas(curso);
            for (const n of todas) {
                const k = curso + ':' + n;
                if (!this.state.cursosConcluidos.includes(k)) { this.state.cursosConcluidos.push(k); r.estado = true; }
            }
            let bruto = [];
            try { bruto = JSON.parse(localStorage.getItem(CAPY_CURSOS[curso]) || '[]'); } catch (e) { bruto = []; }
            if (!Array.isArray(bruto)) bruto = [];
            const faltam = todas.filter(n => !bruto.map(Number).includes(n));
            if (faltam.length) {
                try { localStorage.setItem(CAPY_CURSOS[curso], JSON.stringify([...bruto, ...faltam])); r.aparelho = true; } catch (e) { /* cheio */ }
            }
        }
        return r;
    },

    cursoMarcarFeita(curso, n) {
        n = Number(n);
        if (!CAPY_CURSOS[curso] || !Number.isInteger(n) || n <= 0) return false;
        if (!Array.isArray(this.state.cursosConcluidos)) this.state.cursosConcluidos = [];
        const k = curso + ':' + n;
        const nova = !this.state.cursosConcluidos.includes(k);
        if (nova) this.state.cursosConcluidos.push(k);
        const local = this._cursoListaAparelho(curso);
        if (!local.includes(n)) { try { localStorage.setItem(CAPY_CURSOS[curso], JSON.stringify([...local, n])); } catch (e) { /* cheio */ } }
        if (nova) this.save();
        return nova;
    },

    // A aula de curso desta página: { curso, n } ou null.
    _cursoDaPagina() {
        try {
            const m = String(location.pathname || '').match(/(?:^|\/)([a-z]+)_aula_(\d{1,3})(?:\.html)?$/);
            if (!m || !CAPY_CURSOS[m[1]]) return null;
            return { curso: m[1], n: Number(m[2]) };
        } catch (e) { return null; }
    },

    // A página da aula diz que acabou? Cada molde tem o seu jeito: a lista do
    // curso (gravada no Homework), as seções contadas (TOTAL_SECTIONS) ou a
    // rota de seções (aula-molde). Os nomes são globais das páginas.
    _cursoConferirAula() {
        const a = this._cursoDaPagina();
        if (!a) return false;
        let feita = this._cursoListaAparelho(a.curso).includes(a.n);
        if (!feita) {
            try {
                // eslint-disable-next-line no-undef
                if (typeof sectionsDone !== 'undefined' && typeof TOTAL_SECTIONS !== 'undefined' && Number(TOTAL_SECTIONS) > 0 && Number(sectionsDone) >= Number(TOTAL_SECTIONS)) feita = true;
            } catch (e) { /* página sem contador */ }
        }
        if (!feita) {
            try {
                // eslint-disable-next-line no-undef
                if (typeof creditadas !== 'undefined' && typeof ROTA !== 'undefined' && creditadas instanceof Set && Array.isArray(ROTA) && ROTA.length && ROTA.every(s => creditadas.has(s.id))) feita = true;
            } catch (e) { /* página sem rota */ }
        }
        if (feita) this.cursoMarcarFeita(a.curso, a.n);
        return feita;
    },

    // Abriu uma aula de curso: guarda onde parou e confere de novo ao sair.
    _cursoPaginaIniciar() {
        const a = this._cursoDaPagina();
        if (!a) return;
        if (!this.state.cursoUltimaAula || typeof this.state.cursoUltimaAula !== 'object' || Array.isArray(this.state.cursoUltimaAula)) this.state.cursoUltimaAula = {};
        this.state.cursoUltimaAula[a.curso] = { n: a.n, em: Date.now() };
        this.save();
        try {
            window.addEventListener('pagehide', () => this._cursoConferirAula());
            document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') this._cursoConferirAula(); });
        } catch (e) { /* sem document */ }
    },

    // A aula para "continuar de onde parou": a última aberta, se ainda não
    // foi feita; senão a primeira que falta. `aulas` = [{ n, href, available }].
    cursoProximaAula(curso, aulas) {
        const lista = (Array.isArray(aulas) ? aulas : []).filter(l => l && l.available !== false && Number(l.n) > 0);
        if (!lista.length) return null;
        const feitas = new Set(this.cursoAulasFeitas(curso));
        const ultima = Number(this.state.cursoUltimaAula?.[curso]?.n) || 0;
        const aberta = lista.find(l => Number(l.n) === ultima && !feitas.has(Number(l.n)));
        if (aberta) return aberta;
        return lista.slice().sort((a, b) => a.n - b.n).find(l => !feitas.has(Number(l.n))) || null;
    },

    // No hub do curso (classes_agro.html...): o botão "Continuar de onde parou"
    // e o contador, que a página já montou com a lista do aparelho.
    _cursoHubDaPagina() {
        try {
            const m = String(location.pathname || '').match(/(?:^|\/)classes_([a-z]+)(?:\.html)?$/);
            return m && CAPY_CURSOS[m[1]] ? m[1] : null;
        } catch (e) { return null; }
    },

    _cursoHubAtualizar() {
        const curso = this._cursoHubDaPagina();
        if (!curso) return;
        // O servidor trouxe aula feita em outro aparelho: a página contou antes
        // dela. Recarrega uma vez só por visita.
        try {
            const marca = 'capyCursoRecarregou_' + curso;
            if (!sessionStorage.getItem(marca)) { sessionStorage.setItem(marca, '1'); location.reload(); }
        } catch (e) { /* sem sessionStorage */ }
    },

    cursoHubBotaoContinuar() {
        const curso = this._cursoHubDaPagina();
        if (!curso) return;
        let aulas = [];
        // eslint-disable-next-line no-undef
        try { if (typeof LESSONS !== 'undefined' && Array.isArray(LESSONS)) aulas = LESSONS; } catch (e) { aulas = []; }
        const rotulo = document.getElementById('progress-label');
        if (!aulas.length || !rotulo || document.getElementById('curso-continuar')) return;
        const feitas = this.cursoAulasFeitas(curso).filter(n => aulas.some(l => Number(l.n) === n)).length;
        const prox = this.cursoProximaAula(curso, aulas);
        if (!prox) return;
        const n2 = String(prox.n).padStart(2, '0');
        const a = document.createElement('a');
        a.id = 'curso-continuar';
        a.href = prox.href || (curso + '_aula_' + n2 + '.html');
        // Estilo direto, sem classes: o store.js entra no CSS pré-montado das
        // páginas protegidas (tailwind.security.config.js), e classe nova aqui
        // deixaria aquele CSS desatualizado.
        a.style.cssText = 'display:inline-flex;align-items:center;gap:.5rem;margin-top:.75rem;background:#fff;color:#0f172a;font-weight:900;font-size:.875rem;padding:.5rem 1rem;border-radius:9999px;box-shadow:0 1px 3px rgba(0,0,0,.2)';
        a.textContent = (feitas || this.state.cursoUltimaAula?.[curso] ? 'Continuar de onde parou: aula ' : 'Começar pela aula ') + prox.n + ' →';
        rotulo.insertAdjacentElement('afterend', a);
    },

    addCredits(amount) {
        this.state.aiCreditsExtra = (this.state.aiCreditsExtra || 0) + amount;
        this.save();
    },

    setPlan(type) {
        const limits = { free: 3, plus: 15, pro: 50 };
        this.state.planType = type;
        this.state.aiUsageLimit = limits[type] || 3;
        this.save();
    },

    isPlusPlan() {
        return this.state.planType === 'plus' || this.state.planType === 'pro';
    }
};

// `const Store` no topo de um script clássico cria um binding LEXICAL global:
// a variável existe, mas NÃO aparece em `window`. 36 páginas — a trilha diária,
// os 21 jogos, o alphabet, o grammar_lab — guardam as chamadas com
// `if (window.Store) Store.addXP(...)`, e essa condição era SEMPRE falsa.
// Resultado: o aluno terminava a lição, via "+50 XP" na tela (que é só o rótulo
// passado para a animação) e não ganhava XP nenhum.
//
// Medido em 09/set/2026, em produção: `typeof Store === 'object'` mas
// `typeof window.Store === 'undefined'`. Com esta linha, o mesmo teste credita
// 8 XP onde antes creditava 0.
//
// Não trocar os 36 arquivos para usar `Store` direto: são ~90 pontos de chamada,
// e uma página esquecida volta a falhar em silêncio. A exposição aqui conserta
// todos de uma vez e mantém os dois nomes válidos.
window.Store = Store;

// O estado de quem nunca usou o app, para começar do zero sem herdar a memória.
Store._inicial = JSON.stringify(Store.state);

// Hub de curso: o botão de continuar entra depois que a página montou a lista.
try {
    const _cursoBotao = () => Store.cursoHubBotaoContinuar();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _cursoBotao);
    else setTimeout(_cursoBotao, 0);
} catch (e) { /* sem document */ }

// Immediately initialize
Store.init();
