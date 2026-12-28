/**
 * badge-toast.js
 * Shows an animated toast notification whenever a badge is unlocked.
 * Include this script on any page that calls Store.unlockBadge().
 * Usage: BadgeToast.show('explorer') — or it fires automatically via
 *        the 'badgeUnlocked' CustomEvent dispatched by store.js.
 */
(function initBadgeToast() {
    if (!document.body) {
        document.addEventListener('DOMContentLoaded', initBadgeToast, { once: true });
        return;
    }
    const BADGE_META = {
        tree_warden:    { icon: 'eco',                      color: '#10b981', label: 'Tree Warden',     msg: 'You mastered the forest words! 🌿' },
        fast_tracker:   { icon: 'rocket_launch',            color: '#ec4899', label: 'Fast Tracker',    msg: 'Lightning-fast learner! 🚀' },
        explorer:       { icon: 'style',                    color: '#ec4899', label: 'Card Explorer',   msg: 'You completed a full flashcard deck! 🃏' },
        chat_master:    { icon: 'chat_bubble',              color: '#10b981', label: 'Chat Master',     msg: 'Amazing dialogue skills! 💬' },
        game_hero:      { icon: 'sports_esports',           color: '#f59e0b', label: 'Game Hero',       msg: 'Word Match champion! 🎮' },
        forest_sage:    { icon: 'auto_awesome',             color: '#a855f7', label: 'Forest Sage',     msg: 'Puzzle master of the forest! 🧩' },
        grammar_star:   { icon: 'school',                   color: '#06b6d4', label: 'Pattern Star',    msg: 'Sentence builder genius! 🏫' },
        word_wizard:    { icon: 'spellcheck',               color: '#8b5cf6', label: 'Word Wizard',     msg: 'You spelled every word right! ✏️' },
        number_wizard:  { icon: '123',                      color: '#3b82f6', label: 'Number Wizard',   msg: 'You know your numbers! 🔢' },
        story_teller:   { icon: 'menu_book',                color: '#f43f5e', label: 'Story Teller',    msg: 'Yara loved your story adventure! 📖' },
        week_warrior:   { icon: 'local_fire_department',    color: '#f97316', label: 'Guerreiro da Semana', msg: '7 dias seguidos! Incrível! 🔥' },
        body_champ:     { icon: 'directions_run',           color: '#06b6d4', label: 'Body Champ',      msg: 'You know every body part! 💪' },
        food_explorer:  { icon: 'restaurant',               color: '#f97316', label: 'Food Explorer',   msg: 'You know all the yummy words! 🍕' },
        emotion_star:   { icon: 'sentiment_very_satisfied', color: '#8b5cf6', label: 'Emotion Star',    msg: 'You can name every feeling! 😊' },
        fortnight_hero: { icon: 'whatshot',                 color: '#ef4444', label: 'Herói de 14 Dias',   msg: '14 dias seguidos! Você está pegando fogo! 🔥' },
        legend:         { icon: 'emoji_events',             color: '#f59e0b', label: 'Lenda da Capy',      msg: '30 dias seguidos! Você é lendário! 👑' },
        rank_champion:  { icon: 'workspace_premium',        color: '#fbbf24', label: 'Campeão #1',         msg: 'Você conquistou o 1º lugar no Ranking! 👑' },
        rank_podium:    { icon: 'military_tech',            color: '#a855f7', label: 'Pódio de Elite',     msg: 'Você entrou no Top 3 do Ranking! 🥇' },
        rank_top10:     { icon: 'stars',                    color: '#38bdf8', label: 'Top 10 Global',      msg: 'Você está entre os 10 melhores! 🔥' },
        xp_500:         { icon: 'bolt',                     color: '#10b981', label: 'Estrela 500 XP',     msg: '500 XP acumulados! Rumo ao topo! ⭐' },
        xp_2000:        { icon: 'diamond',                  color: '#c084fc', label: 'Mestre 2.000 XP',    msg: '2.000 XP! Domínio impressionante! 💎' },
        party_star:     { icon: 'celebration',              color: '#ec4899', label: 'Alma da Festa',        msg: 'Partida épica nos Jogos em Grupo! 🎉' },
        mimic_star:     { icon: 'theater_comedy',           color: '#f43f5e', label: 'Mestre da Mímica',     msg: 'Atuação digna de Oscar na Mímica! 🎭' },
        skin_collector: { icon: 'checkroom',                color: '#f472b6', label: 'Estilista da Yara',    msg: 'Nova Capivara equipada no guarda-roupa! 🐾' },
        stop_master:    { icon: 'casino',                   color: '#f59e0b', label: 'Mestre do STOP',       msg: 'Rodada rápida e certeira no STOP! 🎡' },
        potato_survivor:{ icon: 'local_fire_department',    color: '#ef4444', label: 'Sobrevivente da Batata', msg: 'Escapou antes da batata explodir! 🥔💥' },
        taboo_genius:   { icon: 'mic',                      color: '#38bdf8', label: 'Gênio do Sem Dizer',   msg: 'Explicou sem cair nas palavras proibidas! 🎙️' },
        spy_hunter:     { icon: 'search',                   color: '#a855f7', label: 'Caçador de Impostor',  msg: 'Investigação afiada no jogo O Impostor! 🕵️' },
        trivia_champ:   { icon: 'quiz',                     color: '#fbbf24', label: 'Campeão do Trivia',    msg: 'Show de conhecimento no Trivia Show! ⚡' },
        velha_pro:      { icon: 'grid_3x3',                 color: '#ec4899', label: 'Mestre da Velha',      msg: 'Vitória estratégica no Jogo da Velha! ❌⭕' },
        streak_3:       { icon: 'local_fire_department',    color: '#fb923c', label: 'Fogo de 3 Dias',       msg: '3 dias seguidos! O ritmo começou! 🔥' },
        streak_60:      { icon: 'whatshot',                 color: '#fbbf24', label: 'Imortal de 60 Dias',   msg: '60 dias seguidos! Disciplina lendária! 👑' },
        xp_5000:        { icon: 'diamond',                  color: '#38bdf8', label: 'Lenda 5.000 XP',       msg: '5.000 XP acumulados! Elite da Capy! 💎' },
        xp_10000:       { icon: 'workspace_premium',        color: '#fbbf24', label: 'Titã 10.000 XP',       msg: '10.000 XP! Você atingiu o topo absoluto! 👑' },
        polyglot:       { icon: 'public',                   color: '#10b981', label: 'Poliglota Capy',       msg: 'Explorou idiomas além do inglês! 🌍' },
        bookworm:       { icon: 'menu_book',                color: '#8b5cf6', label: 'Devorador de Histórias', msg: 'Leitura completa no Reading Room! 📚' },
        music_lover:    { icon: 'headphones',               color: '#f472b6', label: 'Alma Musical',         msg: 'Aprendeu inglês no ritmo do Music Lab! 🎵' },
        pronun_ace:     { icon: 'record_voice_over',        color: '#06b6d4', label: 'Voz de Ouro',          msg: 'Pronúncia brilhante no treino de fala! 🎤' },
        agro_pro:       { icon: 'agriculture',              color: '#22c55e', label: 'Mestre do Agro',       msg: 'Inglês do agronegócio na ponta da língua! 🚜' },
        early_bird:     { icon: 'wb_sunny',                 color: '#f59e0b', label: 'Explorador Dedicado',  msg: 'Treino fora de hora: foco total! 🌅' },
        santa_helper:        { icon: 'redeem',  color: '#e11d48', label: 'Ajudante do Noel',  msg: 'Entregou os presentes em inglês no Gift Rush! 🎁' },
        holiday_spirit:      { icon: 'park',    color: '#10b981', label: 'Espírito Natalino', msg: 'Concluiu o especial de Natal & Festas! 🎄' },
        trivia_world_master: { icon: 'public',  color: '#06b6d4', label: 'Mestre da Trivia',  msg: 'Dominou fatos históricos e curiosidades do mundo! 🌍' },
        course_wheel_master: { icon: 'casino',  color: '#ec4899', label: 'Mestre da Roleta',  msg: 'Girou a Roleta dos Cursos e mandou bem nos desafios! 🎡' },
    };

    // Inject keyframe styles once
    const style = document.createElement('style');
    style.textContent = `
        @keyframes badge-slide-in  { from { transform: translateX(120%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
        @keyframes badge-slide-out { from { transform: translateX(0);    opacity: 1; } to { transform: translateX(120%); opacity: 0; } }
        @keyframes badge-icon-pop  { 0%{transform:scale(0) rotate(-20deg)} 70%{transform:scale(1.2) rotate(5deg)} 100%{transform:scale(1) rotate(0)} }
        #badge-toast-container { position: fixed; bottom: 90px; right: 20px; z-index: 99999; display: flex; flex-direction: column; gap: 10px; pointer-events: none; }
        .badge-toast {
            display: flex; align-items: center; gap: 12px;
            background: linear-gradient(135deg, #001f3f, #002a54);
            border: 1.5px solid rgba(255,255,255,0.15);
            border-radius: 999px; padding: 10px 18px 10px 10px;
            box-shadow: 0 8px 32px rgba(0,0,0,0.4);
            animation: badge-slide-in 0.45s cubic-bezier(0.175, 0.885, 0.32, 1.275) both;
            pointer-events: auto; min-width: 220px; max-width: 300px;
            font-family: 'Lexend', 'Be Vietnam Pro', sans-serif;
        }
        .badge-toast.dismissing { animation: badge-slide-out 0.35s ease forwards; }
        .badge-toast-icon {
            width: 44px; height: 44px; border-radius: 50%; display: flex; align-items: center; justify-content: center;
            flex-shrink: 0; animation: badge-icon-pop 0.5s cubic-bezier(0.175,0.885,0.32,1.275) 0.15s both;
        }
        .badge-toast-icon .material-symbols-outlined { font-size: 22px; color: #fff; font-variation-settings: 'FILL' 1; }
        .badge-toast-text { display: flex; flex-direction: column; gap: 1px; overflow: hidden; }
        .badge-toast-title { font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: rgba(255,255,255,0.5); white-space: nowrap; }
        .badge-toast-name  { font-size: 14px; font-weight: 700; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .badge-toast-msg   { font-size: 11px; color: rgba(255,255,255,0.6); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .badge-toast-sparkle { font-size: 20px; margin-left: auto; flex-shrink: 0; animation: badge-icon-pop 0.5s ease 0.3s both; }
    `;
    document.head.appendChild(style);

    // Create container
    let container = document.getElementById('badge-toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'badge-toast-container';
        document.body.appendChild(container);
    }

    window.BadgeToast = {
        show(badgeId) {
            const meta = BADGE_META[badgeId] || {
                icon: 'emoji_events', color: '#f59e0b',
                label: badgeId.replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase()),
                msg: 'New badge unlocked! 🎉'
            };

            const toast = document.createElement('div');
            toast.className = 'badge-toast';
            toast.innerHTML = `
                <div style="width:46px;height:46px;border-radius:14px;overflow:hidden;flex-shrink:0;border:2px solid ${meta.color};box-shadow:0 0 14px ${meta.color}66;animation:badge-icon-pop 0.5s cubic-bezier(0.175,0.885,0.32,1.275) 0.15s both;">
                    <img src="assets/img/badges/${badgeId}.jpg?v=b1" onerror="this.onerror=null;this.src='yara-avatar.png?v=5';" alt="${meta.label}" style="width:100%;height:100%;object-fit:cover;"/>
                </div>
                <div class="badge-toast-text">
                    <span class="badge-toast-title" style="color:${meta.color};">🏅 Medalha Conquistada!</span>
                    <span class="badge-toast-name">${meta.label}</span>
                    <span class="badge-toast-msg">${meta.msg}</span>
                </div>
                <span class="badge-toast-sparkle">✨</span>
            `;

            container.appendChild(toast);

            // Auto-dismiss after 3.5 s
            setTimeout(() => {
                toast.classList.add('dismissing');
                setTimeout(() => toast.remove(), 380);
            }, 3500);

            // Click to dismiss early
            toast.addEventListener('click', () => {
                toast.classList.add('dismissing');
                setTimeout(() => toast.remove(), 380);
            });
        }
    };

    // Listen for badge unlock events
    document.addEventListener('badgeUnlocked', e => {
        BadgeToast.show(e.detail.badgeId);
    });

    // Listen for streak milestone events
    // Em português (21/dez/2026) e por textContent: o texto vem do store.js.
    document.addEventListener('streakMilestone', e => {
        const days = Number(e.detail && e.detail.days) || 0;
        const msg = String((e.detail && e.detail.msg) || '');
        const toast = document.createElement('div');
        toast.className = 'badge-toast';
        const foto = document.createElement('div');
        foto.style.cssText = 'width:44px;height:44px;border-radius:50%;overflow:hidden;flex-shrink:0;border:2px solid rgba(249,115,22,0.6);animation:badge-icon-pop 0.5s cubic-bezier(0.175,0.885,0.32,1.275) 0.15s both;';
        const img = document.createElement('img');
        img.src = 'yara-avatar.png?v=5'; img.alt = 'Yara';
        img.style.cssText = 'width:100%;height:100%;object-fit:cover;';
        foto.appendChild(img);
        const texto = document.createElement('div');
        texto.className = 'badge-toast-text';
        const linha = (classe, t, cor) => {
            const sp = document.createElement('span');
            sp.className = classe; sp.textContent = t;
            if (cor) sp.style.color = cor;
            texto.appendChild(sp);
        };
        linha('badge-toast-title', `🔥 Sequência de ${days} dias!`, '#fb923c');
        linha('badge-toast-name', `${days} dias seguidos!`, '#fb923c');
        linha('badge-toast-msg', msg.replace(/[🔥🏅🏆👑]/gu, '').trim());
        const brilho = document.createElement('span');
        brilho.className = 'badge-toast-sparkle'; brilho.textContent = '🔥';
        toast.append(foto, texto, brilho);
        container.appendChild(toast);
        setTimeout(() => { toast.classList.add('dismissing'); setTimeout(() => toast.remove(), 380); }, 4000);
        toast.addEventListener('click', () => { toast.classList.add('dismissing'); setTimeout(() => toast.remove(), 380); });
    });
})();
