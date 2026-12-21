// O plano é um material de trabalho; não armazena dados de aluno nem envia recados.
'use strict';
window.CapyAdminDesafio = function CapyAdminDesafio({ el, montar, copiar }) {
  const ROTA = 'desafio-30-dias';
  const CHAVE = 'capy.admin.desafio30.checklist.v1';
  const etapas = [
    { id: 'motivo', n: '01', nome: 'Por que inglês?', resumo: 'Uma meta que importa ao aluno.',
      fazer: 'Descubra o que a pessoa quer fazer na vida, no trabalho ou em uma viagem. Peça que complete: “Quero aprender inglês para ___”. Depois pergunte: “Se desse certo, o que você conseguiria fazer que hoje evita?”',
      porque: 'Uma meta concreta dá sentido às tarefas. Se o sonho é viajar, a missão de hoje pode ser pedir ajuda no aeroporto, não apenas “estudar vocabulário”.',
      itens: [['why','Registrar um sonho, uma meta de 30 dias e uma situação real de uso.'], ['baseline','Escolher uma prova de progresso: ex., gravar no Dia 1 e repetir no Dia 30.']] },
    { id: 'rotina', n: '02', nome: 'Qual horário cabe?', resumo: 'Mesmo horário, no fuso do aluno.',
      fazer: 'Pergunte como é a semana, inclusive no fim de semana. Escolha um horário no fuso do aluno, ligado a algo que já acontece: “Depois do café, às 7h30, abro a Capy”. Combine um horário de reserva se o dia apertar.',
      porque: 'Um horário ancorado em algo habitual reduz a decisão diária. Um horário de reserva impede que um imprevisto vire desistência.',
      itens: [['slot','Confirmar horário, fuso, início e horário de reserva com o aluno.'], ['alarm','Pedir que o aluno crie no próprio celular um lembrete diário: “Capy: 1 lição + missão”.']] },
    { id: 'missao', n: '03', nome: 'Qual é a missão?', resumo: 'Uma lição na Capy e uma aplicação.',
      fazer: 'Concluir uma lição na Trilha de Inglês e fazer uma missão curta. Alterne série, música, vídeo, fala, leitura, simulação e diário. No material de escuta, anote 5 palavras ou chunks conhecidos e 5 novos; use pelo menos um numa frase própria.',
      porque: 'A lição dá continuidade. Fazer algo com o inglês que acabou de reconhecer transforma escuta passiva em prática.',
      itens: [['plan','Escolher 7 missões ligadas ao motivo e aos interesses do aluno.'], ['day','Verificar o link da trilha e o material do primeiro dia no celular.']] },
    { id: 'recado', n: '04', nome: 'Como eu acompanho?', resumo: 'Um WhatsApp manual, combinado.',
      fazer: 'Combine se o aluno quer mensagens, em qual horário local e o que ele prefere responder. Todos os dias, copie a mensagem, personalize o motivo e a missão, revise e envie manualmente. Uma frase ou um “feito” basta; Story é opcional.',
      porque: 'Um recado curto reduz o atrito para começar. O aluno não precisa prestar contas publicamente para manter o hábito.',
      itens: [['optin','Confirmar que o aluno quer receber um WhatsApp por dia e em qual horário.'], ['message','Na rotina diária: conferir o dia, personalizar o recado e enviar manualmente.']] },
    { id: 'revisao', n: '05', nome: 'O que mudou?', resumo: 'Revisar a semana e ajustar sem culpa.',
      fazer: 'A cada 7 dias, peça 4–6 frases à mão sobre a semana, com dois chunks. Se perder um dia, retome no próximo horário possível. No Dia 30, compare duas amostras e confira o foguinho antes de comemorar a sequência.',
      porque: 'A evidência de algo que ficou mais fácil torna o avanço visível. Um tropeço não apaga o aprendizado nem precisa encerrar o desafio.',
      itens: [['weekly','Revisar presença, um áudio e um texto curto; ajustar missão ou horário.'], ['close','No fechamento, comparar as amostras e reconhecer o avanço do aluno.']] },
  ];
  const missoes = [
    'Veja 10 minutos de uma série que você gosta.', 'Veja um trecho de vídeo sobre a viagem dos seus sonhos.', 'Escute uma música e repita dois trechos curtos.', 'Grave 30 segundos contando onde quer chegar com o inglês.', 'Leia uma confirmação de reserva e encontre o destino, o horário e o local.', 'Faça um pitch curto ou peça uma direção em voz alta.', 'Escreva à mão 4–6 frases sobre a sua semana e use dois chunks.',
    'Veja 10 minutos de série e imite a entonação de uma fala.', 'Veja um trecho de vídeo sobre aeroporto e explique uma etapa.', 'Ouça uma música e compare o que escutou com a letra.', 'Faça os dois papéis de um diálogo no aeroporto.', 'Leia um aviso de mudança de portão e explique o que mudou.', 'Resuma um resultado de trabalho ou pergunte o horário de embarque.', 'Escreva à mão 4–6 frases sobre a semana e como seria a sua chegada.',
    'Veja 10 minutos de série e reconte a cena em duas frases.', 'Veja um trecho sobre hotel e fale duas perguntas úteis.', 'Escute uma faixa favorita e adapte um chunk à sua rotina.', 'Grave um feedback em inglês ou simule um check-in.', 'Leia um aviso de hotel e confirme duas informações em voz alta.', 'Veja como alguém faz um pedido em inglês e grave seu próprio pedido.', 'Escreva à mão 4–6 frases sobre a semana e seu primeiro dia de viagem.',
    'Veja 10 minutos de série, incluindo um minuto sem legenda; depois confira.', 'Reveja um vídeo de viagem e compare o que já entende.', 'Escolha sua música de viagem e explique o porquê em inglês.', 'Grave até um minuto apresentando seu roteiro de viagem.', 'Compare dois passeios em inglês e explique qual escolheria.', 'Simule uma entrevista ou resolva um imprevisto de viagem.', 'Escreva à mão 4–6 frases sobre o que ficou mais fácil nesta semana.',
    'Escolha cinco chunks, diga-os sem olhar e use dois numa frase.', 'Grave a missão final, compare com o primeiro áudio e confira seu foguinho.',
  ];
  const input = new Set([1, 2, 3, 8, 9, 10, 15, 16, 17, 20, 22, 23, 24]);
  let memoria = {};
  function ler() {
    try { return JSON.parse(window.localStorage.getItem(CHAVE) || '{}') || {}; } catch { return memoria; }
  }
  function guardar(valor) {
    memoria = valor;
    try { window.localStorage.setItem(CHAVE, JSON.stringify(valor)); } catch { /* Estado temporário nesta aba. */ }
  }
  function mensagem(dia) {
    const extra = input.has(dia) ? '\nAnote 5 palavras/chunks que reconheceu e 5 novos. Use um dos novos numa frase sua.' : '';
    return `Oi, [nome]! Dia ${dia}/30 na Capy. Lembra do seu objetivo: [motivo do aluno].\n\n1. Faça uma lição na Trilha de Inglês: [link da trilha]\n2. Missão: ${missoes[dia - 1]}${extra}\n\nQuando terminar, me manda “feito” ou uma frase que você usou. Se apertar, vale o horário de reserva que combinamos.`;
  }
  function tela() {
    const estado = ler();
    const checks = [];
    const progresso = el('p', { class:'d30-progress', role:'status' });
    const atualizar = () => { progresso.textContent = `${checks.filter(x => x.checked).length} de ${checks.length} itens marcados`; };
    const detalhes = etapas.map(e => {
      const itens = e.itens.map(([id, texto]) => {
        const check = el('input', { type:'checkbox', checked:estado[id] === true });
        check.addEventListener('change', () => { estado[id] = check.checked; guardar(estado); atualizar(); });
        checks.push(check);
        return el('label', {class:'d30-check'}, check, el('span', {text:texto}));
      });
      return el('article', {class:'d30-detalhe', id:`d30-${e.id}`},
        el('span', {class:'d30-num',text:e.n}), el('h3', {text:e.nome}),
        el('p', {text:e.fazer}), el('p', {class:'d30-why'}, el('strong',{text:'Por que ajuda: '}),e.porque),
        el('div', {class:'d30-checks'}, itens));
    });
    const mapa = el('section',{class:'d30-mapa', 'aria-label':'Mapa mental do desafio'},
      el('div',{class:'d30-centro'},el('span',{text:'META DO DESAFIO'}), el('strong',{text:'Praticar inglês todo dia'}),el('p',{text:'1 lição na Capy + 1 aplicação real'})),
      el('ul',{class:'d30-ramos'},etapas.map(e=>el('li',{},el('button',{type:'button',class:'d30-no',onclick:()=>{
        const alvo=document.getElementById(`d30-${e.id}`);
        if(alvo){ alvo.setAttribute('tabindex','-1'); alvo.focus({preventScroll:true}); alvo.scrollIntoView({block:'start'}); }
      }},el('span',{class:'d30-num',text:e.n}),el('strong',{text:e.nome}),el('span',{text:e.resumo}))))));
    const dia = el('select', {id:'d30-dia'}, missoes.map((_, i) => el('option', { value:String(i+1),text:`Dia ${String(i+1).padStart(2,'0')}` })));
    const roteiro = el('textarea', {class:'d30-msg', rows:'12', 'aria-label':'Mensagem editável para copiar'});
    roteiro.value = mensagem(1);
    dia.addEventListener('change', () => { roteiro.value = mensagem(Number(dia.value)); });
    const status = el('p',{class:'d30-progress',role:'status'});
    const botao = el('button',{type:'button',class:'d30-botao',text:'Copiar mensagem',onclick:async () => {
      try { if (!(await copiar(roteiro.value))) throw new Error('clipboard'); status.textContent='Mensagem copiada. Nada foi enviado.'; }
      catch { roteiro.focus(); roteiro.select(); status.textContent='Selecione e copie manualmente o texto.'; }
    }});
    atualizar();
    montar('secao-'+ROTA,el('div',{class:'d30'},
      el('header',{class:'d30-hero'},el('p',{class:'d30-kicker',text:'CAPY ENGLISH  /  ADESÃO DO ALUNO'}),el('h2',{text:'Desafio de 30 dias'}),el('p',{text:'Um plano de prática que começa pelo motivo do aluno, cabe no dia e mostra o que melhorou.'})),
      mapa,
      el('section',{class:'d30-roteiro','aria-label':'Checklist do professor'},el('div',{class:'d30-head'},el('h2',{text:'Checklist do professor'}),progresso),
        el('p',{text:'As marcações ficam neste navegador e não são vinculadas a um aluno. Desmarque os itens para planejar outro desafio.'}), el('div',{class:'d30-detalhes'},detalhes)),
      el('section',{class:'d30-whats','aria-label':'Mensagem diária'},el('p',{class:'d30-kicker',text:'ENVIO MANUAL  /  WHATSAPP'}),el('h2',{text:'Mensagem do dia'}),
        el('p',{text:'Selecione uma missão do modelo Passaporte de Inglês. Adapte o texto ao aluno, preencha os campos entre colchetes e copie. Mudar o dia troca o rascunho.'}),
        el('div',{class:'d30-actions'},el('label',{for:'d30-dia',text:'Missão'}),dia,botao),roteiro,status)));
  }
  return {titulos:{[ROTA]:'Desafio de 30 dias'},telas:{[ROTA]:tela}};
};
