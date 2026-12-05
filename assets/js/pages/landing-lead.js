// Formulário "Aulas particulares" da landing (05/dez/2026).
// Manda o pedido para /api/lead, que grava o lead no CRM do admin (origem 'site').
// Se o servidor falhar, o pedido não se perde: o link do WhatsApp passa a levar
// os dados já escritos, e a pessoa só toca nele (abrir sozinho depois de um
// await seria bloqueado como pop-up).
(function () {
    'use strict';
    var WHATS = '5567998667499';

    function soDigitos(v) { return String(v || '').replace(/\D/g, ''); }

    function mensagemWhats(d) {
        var linhas = ['Olá! Quero a aula grátis de inglês da Capy English.', 'Nome: ' + d.nome];
        if (d.tipo === 'empresa') linhas.push('É para a empresa' + (d.empresa ? ': ' + d.empresa : '.'));
        if (d.objetivo) linhas.push('Objetivo: ' + d.objetivo);
        return 'https://wa.me/' + WHATS + '?text=' + encodeURIComponent(linhas.join('\n'));
    }

    function iniciar() {
        var form = document.getElementById('lead-form');
        if (!form) return;
        var aviso = document.getElementById('lead-aviso');
        var whats = document.getElementById('lead-whats');
        var caixaEmpresa = document.getElementById('lead-empresa');
        var botao = form.querySelector('.lead-enviar');

        function dizer(texto, tipo) {
            aviso.textContent = texto;
            aviso.className = 'lead-aviso' + (tipo ? ' lead-aviso--' + tipo : '');
        }

        form.addEventListener('change', function (e) {
            if (e.target && e.target.name === 'tipo') caixaEmpresa.hidden = e.target.value !== 'empresa';
        });

        form.addEventListener('submit', function (e) {
            e.preventDefault();
            var f = form.elements;
            var d = {
                nome: f.nome.value.trim(),
                whatsapp: f.whatsapp.value.trim(),
                tipo: f.tipo.value === 'empresa' ? 'empresa' : 'aluno',
                empresa: f.empresa.value.trim(),
                objetivo: f.objetivo.value.trim(),
                website: f.website.value,
            };
            if (d.nome.length < 2) { dizer('Escreva seu nome.', 'erro'); f.nome.focus(); return; }
            var dig = soDigitos(d.whatsapp);
            if (dig.length < 10 || dig.length > 13) { dizer('Confira o WhatsApp: DDD e número, como (67) 99999-9999.', 'erro'); f.whatsapp.focus(); return; }

            botao.disabled = true;
            botao.textContent = 'Enviando...';
            dizer('', '');
            fetch('/api/lead', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'same-origin',
                body: JSON.stringify(d),
            }).then(function (r) {
                if (r.ok) {
                    form.classList.add('lead-form--enviado');
                    dizer('Pedido recebido, ' + d.nome.split(' ')[0] + '! O professor Luis vai te chamar no WhatsApp para marcar a aula grátis.', 'ok');
                    botao.textContent = 'Pedido enviado ✓';
                    if (window.gtag) { try { window.gtag('event', 'generate_lead', { method: 'landing_form' }); } catch (_) { /* sem analytics */ } }
                    return;
                }
                throw new Error(r.status === 429 ? 'limite' : 'falhou');
            }).catch(function (err) {
                botao.disabled = false;
                botao.textContent = 'Tentar de novo';
                whats.href = mensagemWhats(d);
                whats.classList.add('lead-whats--destaque');
                whats.textContent = 'Enviar pelo WhatsApp';
                dizer(err && err.message === 'limite'
                    ? 'Recebemos muitos pedidos daqui. Mande pelo WhatsApp, seus dados já vão escritos:'
                    : 'Não consegui enviar agora. Mande pelo WhatsApp, seus dados já vão escritos:', 'erro');
            });
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
    else iniciar();
}());
