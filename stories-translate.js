// Histórias ilustradas: versão isolada do tradutor de palavras.
// Mantém idioma, contexto e teclado sem substituir components.js das aulas.
window.CapyTranslate = (function () {
    const CACHE_KEY    = 'capyTransCache';
    const CACHE_LIMIT  = 500;
    const TARGET_LANG  = 'Portuguese (Brazil)';
    const STYLE_ID     = 'capy-translate-styles';
    const TOOLTIP_ID   = 'capy-translate-tooltip';
    let activeWord = null;

    function escapeHtml(str) {
        return String(str == null ? '' : str).replace(/[&<>"']/g, c => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[c]));
    }

    // Tokenize text into words + non-word chunks, preserving punctuation/spacing.
    function tokenize(text) {
        try {
            return String(text || '').match(/[\p{L}\p{M}]+(?:['’-][\p{L}\p{M}]+)*|[^\p{L}\p{M}]+/gu) || [];
        } catch (e) {
            return [String(text || '')];
        }
    }

    function ensureStyles() {
        if (document.getElementById(STYLE_ID)) return;
        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = `
.capy-t-word{cursor:pointer;border-radius:5px;transition:background .12s}
.capy-t-word:hover{background:#fce7f3}
.capy-t-word.capy-t-learned{text-decoration:underline;text-decoration-color:#f9a8d4;text-decoration-style:dotted;text-underline-offset:2px}
#${TOOLTIP_ID}{display:none;font-family:'Plus Jakarta Sans',sans-serif;line-height:1.35}
`;
        document.head.appendChild(style);
    }

    function ensureTooltip() {
        let tip = document.getElementById(TOOLTIP_ID);
        if (tip) return tip;
        tip = document.createElement('div');
        tip.id = TOOLTIP_ID;
        tip.setAttribute('role', 'status');
        tip.className = 'fixed z-[999] bg-navy text-white text-xs font-bold rounded-2xl px-4 py-3 shadow-2xl max-w-[240px]';
        document.body.appendChild(tip);
        const close = () => { activeWord = null; tip.style.display = 'none'; };

        // Close on outside click / tap, or Esc — shared across every enabled element.
        document.addEventListener('click', e => {
            if (!e.target.closest('.capy-t-word') && !e.target.closest('#' + TOOLTIP_ID)) {
                close();
            }
        });
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape') close();
        });
        window.addEventListener('resize', close);
        window.addEventListener('scroll', () => {
            if (activeWord?.span?.isConnected && tip.style.display !== 'none') positionTooltip(tip, activeWord.span);
        }, { passive: true });
        return tip;
    }

    function positionTooltip(tip, span) {
        try {
            const rect = span.getBoundingClientRect();
            tip.style.display = 'block';
            const left = Math.max(8, Math.min(window.innerWidth - tip.offsetWidth - 8, rect.left));
            const above = rect.top - 8 - tip.offsetHeight;
            const top = above >= 8 ? above : Math.max(8, Math.min(rect.bottom + 8, window.innerHeight - tip.offsetHeight - 8));
            tip.style.left = left + 'px';
            tip.style.top  = top + 'px';
        } catch (e) {}
    }

    // ── Translation cache (localStorage, FIFO cap) ──────────────────────────
    function getCacheObj() {
        try { return JSON.parse(localStorage.getItem(CACHE_KEY) || '{"order":[],"map":{}}'); }
        catch (e) { return { order: [], map: {} }; }
    }
    function getCachedTranslation(word) {
        try { return getCacheObj().map[word]; } catch (e) { return undefined; }
    }
    function setCachedTranslation(word, translation) {
        try {
            const c = getCacheObj();
            if (!(word in c.map)) {
                c.order.push(word);
                if (c.order.length > CACHE_LIMIT) { const old = c.order.shift(); delete c.map[old]; }
            }
            c.map[word] = translation;
            localStorage.setItem(CACHE_KEY, JSON.stringify(c));
        } catch (e) {}
    }

    async function onWordClick(span) {
        try {
            const word    = span.dataset.word || '';
            const context = span.dataset.context || '';
            const cacheKey = span.dataset.language ? JSON.stringify([span.dataset.language, word, context]) : word;
            const request = { span };
            activeWord = request;
            const tip = ensureTooltip();
            tip.innerHTML = '<span class="opacity-70">…</span>';
            positionTooltip(tip, span);

            const cached = getCachedTranslation(cacheKey);
            if (cached) {
                tip.innerHTML = `<p class="text-sm">${escapeHtml(word)}</p><p class="text-pink-300">${escapeHtml(cached)}</p>`;
                positionTooltip(tip, span);
                span.classList.add('capy-t-learned');
                return;
            }

            try {
                if (window.Auth?.ready) await window.Auth.ready();
                if (activeWord !== request) return;
                const res = await fetch('/api/translate', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ word, targetLang: TARGET_LANG, context })
                });
                if (!res.ok) throw new Error('Translation unavailable');
                const data = await res.json();
                const raw   = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
                const clean = String(raw).replace(/```json/gi, '').replace(/```/g, '').trim();
                const obj = JSON.parse(clean);
                const translation = typeof obj.translation === 'string' ? obj.translation.trim() : '';
                if (!translation) throw new Error('Translation unavailable');
                setCachedTranslation(cacheKey, translation);
                if (activeWord !== request) return;
                tip.innerHTML = `<p class="text-sm">${escapeHtml(word)}</p><p class="text-pink-300">${escapeHtml(translation)}</p>`;
                positionTooltip(tip, span);
                span.classList.add('capy-t-learned');
            } catch (e) {
                if (activeWord !== request) return;
                tip.innerHTML = '<span>⚠️ Tradução indisponível</span>';
                positionTooltip(tip, span);
            }
        } catch (e) {
            // Word-click must never break the host page.
        }
    }

    function renderClickable(text, sourceLanguage) {
        const tokens = tokenize(text);
        const sourceNames = { en: 'English', fr: 'French', tr: 'Turkish' };
        const prefix = Object.hasOwn(sourceNames, sourceLanguage) ? sourceNames[sourceLanguage] + ': ' : '';
        let offset = 0;
        return tokens.map(tok => {
            const start = offset;
            offset += tok.length;
            try {
                if (/\p{L}/u.test(tok)) {
                    const w = tok.toLowerCase();
                    const ctx = prefix ? prefix + text.slice(Math.max(0, start - 112), offset + 112).trim() : text.slice(0, 300);
                    return `<span class="capy-t-word" data-word="${escapeHtml(w)}" data-context="${escapeHtml(ctx)}" data-language="${prefix ? escapeHtml(sourceLanguage) : ''}">${escapeHtml(tok)}</span>`;
                }
            } catch (e) {}
            return escapeHtml(tok);
        }).join('');
    }

    // Turn every word inside `target` (an Element or a CSS selector) into a
    // clickable, translatable span. Idempotent: calling twice on the same
    // element is a no-op the second time.
    function enable(target, options = {}) {
        try {
            const el = (typeof target === 'string') ? document.querySelector(target) : target;
            if (!el || !el.nodeType) return;
            if (el.dataset && el.dataset.capyTranslateEnabled === '1') return;

            ensureStyles();
            ensureTooltip();

            const text = el.textContent;
            if (!text || !text.trim()) return;
            el.innerHTML = renderClickable(text, options.sourceLanguage);
            if (el.dataset) el.dataset.capyTranslateEnabled = '1';

            const words = [...el.querySelectorAll('.capy-t-word')];
            words.forEach((span, index) => {
                span.addEventListener('click', e => { e.stopPropagation(); onWordClick(span); });
                if (!options.keyboard) return;
                span.setAttribute('role', 'button');
                span.tabIndex = index === 0 ? 0 : -1;
                span.addEventListener('keydown', e => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        span.click();
                        return;
                    }
                    const step = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : 0;
                    if (!step || !words[index + step]) return;
                    e.preventDefault();
                    activeWord = null;
                    const tip = document.getElementById(TOOLTIP_ID);
                    if (tip) tip.style.display = 'none';
                    span.tabIndex = -1;
                    words[index + step].tabIndex = 0;
                    words[index + step].focus();
                });
            });
        } catch (e) {
            // Never let the translate component break the page it's mounted on.
        }
    }

    return { enable };
})();
