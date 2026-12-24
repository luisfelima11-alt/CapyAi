const { defineConfig } = require('playwright/test');

const BASE_URL = 'http://127.0.0.1:8765';
// O pop-up de Natal (assets/js/seasonal/natal-popup.js) cobre a página na 1ª visita de cada sessão e
// rouba os toques dos testes. Aqui ele começa silenciado no dia ("Não mostrar hoje", mesma chave e mesmo
// fuso do script). O teste que quiser o pop-up abre a página com ?natal_popup=1.
const hojeBR = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
const semPopupDeNatal = {
  cookies: [],
  origins: [{ origin: BASE_URL, localStorage: [{ name: 'capyNatalPopupMuteDay', value: hojeBR }] }],
};

module.exports = defineConfig({
  testDir: './tests',
  testMatch: ['security.spec.js', 'admin-aula-voz.spec.js', 'admin-calendario.spec.js', 'treino-passado.spec.js', 'home-feed.spec.js', 'login-tela.spec.js', 'cadastro-na-hora.spec.js', 'apresentacao.spec.js', 'paginas-ia.spec.js', 'smart-notebook.spec.js', 'turkish.spec.js', 'gramatica-slides.spec.js', 'analytics.spec.js', 'licao-de-casa.spec.js', 'homework-plus.spec.js', 'preparacao.spec.js', 'typing.spec.js', 'trilha-teste-de-nivel.spec.js', 'quadro-chat.spec.js', 'preparacao-pagina.spec.js', 'extensao.spec.js', 'xp-uma-vez.spec.js', 'trilha-dias.spec.js', 'story-time.spec.js', 'dialogo-audio.spec.js', 'ouvir-todas.spec.js', 'mic-iphone.spec.js', 'menu-csp.spec.js', 'celular.spec.js', 'sessao-expirou.spec.js', 'site-desktop.spec.js', 'jogos.spec.js', 'explorar.spec.js', 'trilha-codigo.spec.js', 'streak-vivo.spec.js', 'cursos-memoria.spec.js', 'trilha-memoria.spec.js', 'typing-to.spec.js', 'aspas-licao.spec.js', 'aspas-trilha.spec.js'],
  timeout: 30_000,
  // Na CI, a falha também vira anotação no PR (o log bruto nem sempre é acessível).
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: { baseURL: BASE_URL, trace: 'retain-on-failure', storageState: semPopupDeNatal },
  webServer: {
    command: 'node scripts/dev-server.js',
    url: BASE_URL,
    reuseExistingServer: true,
    timeout: 30_000,
  },
});
