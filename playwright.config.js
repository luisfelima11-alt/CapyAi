const { defineConfig } = require('playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  testMatch: ['security.spec.js', 'letter-rush.spec.js', 'admin-aula-voz.spec.js', 'admin-calendario.spec.js', 'treino-passado.spec.js', 'home-feed.spec.js', 'login-tela.spec.js', 'cadastro-na-hora.spec.js', 'apresentacao.spec.js', 'paginas-ia.spec.js', 'smart-notebook.spec.js', 'turkish.spec.js', 'gramatica-slides.spec.js', 'analytics.spec.js', 'licao-de-casa.spec.js', 'homework-plus.spec.js', 'preparacao.spec.js', 'typing.spec.js', 'trilha-teste-de-nivel.spec.js', 'quadro-chat.spec.js', 'preparacao-pagina.spec.js', 'extensao.spec.js', 'xp-uma-vez.spec.js', 'trilha-dias.spec.js', 'story-time.spec.js', 'dialogo-audio.spec.js', 'ouvir-todas.spec.js', 'mic-iphone.spec.js', 'menu-csp.spec.js', 'celular.spec.js', 'sessao-expirou.spec.js', 'site-desktop.spec.js', 'jogos.spec.js', 'explorar.spec.js', 'trilha-codigo.spec.js', 'streak-vivo.spec.js', 'cursos-memoria.spec.js', 'trilha-memoria.spec.js', 'typing-to.spec.js', 'aspas-licao.spec.js', 'aspas-trilha.spec.js'],
  timeout: 30_000,
  // Na CI, a falha também vira anotação no PR (o log bruto nem sempre é acessível).
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: { baseURL: 'http://127.0.0.1:8765', trace: 'retain-on-failure' },
  webServer: {
    command: 'node scripts/dev-server.js',
    url: 'http://127.0.0.1:8765',
    reuseExistingServer: true,
    timeout: 30_000,
  },
});
