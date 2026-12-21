// [pista em português, frase, resposta, duas alternativas]. Atividade extra, sem XP.
(function () {
  'use strict';
  const frases = {
    agro_aula_11: [
      ["Estou conferindo a lavoura de soja.","I'm ___ the soybean field.","checking","selling","watering"],
      ["Quem está dirigindo o trator?","Who's ___ the tractor?","driving","washing","fixing"],
      ["O pessoal está preparando o solo.","The team is ___ the soil.","preparing","testing","moving"],
      ["A bateria do drone está carregando.","The drone battery is ___.","charging","missing","empty"],
      ["Estamos consertando o pivô agora.","We're fixing the pivot ___.","right now","next week","tomorrow"],
    ],
    agro_aula_12: [
      ["Ontem colhemos a soja.","We ___ the soybeans yesterday.","harvested","planted","sold"],
      ["Terminamos o trabalho à noite.","We finished the job ___.","at night","before lunch","at noon"],
      ["Quem trabalhou com você no sábado?","Who ___ with you on Saturday?","worked","traveled","had lunch"],
      ["Carregamos seis caminhões.","We ___ six trucks.","loaded","bought","washed"],
      ["Você terminou o último talhão?","Did you ___ the last field?","finish","measure","visit"],
    ],
    agro_aula_13: [
      ["Este trator é maior que o meu.","This tractor is ___ than mine.","bigger","smaller","older"],
      ["O vermelho custa menos.","The red one is ___.","cheaper","faster","stronger"],
      ["Qual deles consome menos combustível?","Which one uses ___ fuel?","less","more","the most"],
      ["A cabine nova é mais confortável.","The new cab is more ___.","comfortable","expensive","spacious"],
      ["Precisamos de mais potência nessa subida.","We need more ___ on this hill.","power","time","space"],
    ],
    agro_aula_14: [
      ["Venha ao curral, por favor.","Come to the ___, please.","corral","office","field"],
      ["Uma das vacas não está comendo.","One of the cows isn't ___.","eating","sleeping","walking"],
      ["Ela parece muito fraca.","She looks very ___.","weak","healthy","calm"],
      ["Ela está com febre?","Does she have a ___?","fever","cut","cough"],
      ["Ligue para o veterinário agora mesmo.","Call the vet ___.","right now","after lunch","tomorrow"],
    ],
    agro_aula_15: [
      ["O que vamos plantar na próxima safra?","What are we going to plant ___?","next season","next week","in July"],
      ["Vamos plantar milho no talhão B.","We're going to plant ___ in field B.","corn","soy","wheat"],
      ["Vamos começar quando a chuva chegar.","We'll start when the ___ starts.","rain","meeting","harvest"],
      ["Precisamos de sementes e adubo.","We need seeds and ___.","fertilizer","fuel","water"],
      ["Vou ligar para o fornecedor amanhã.","I'll ___ the supplier tomorrow.","call","visit","email"],
    ],
    agro_aula_20: [
      ["Você precisa usar luvas.","You must wear ___.","gloves","boots","a helmet"],
      ["Onde estão meus óculos de segurança?","Where are my ___?","safety glasses","ear protectors","work boots"],
      ["Preciso usar protetores auriculares?","Do I ___ wear ear protectors?","have to","usually","ever"],
      ["Desligue o motor primeiro.","___ the engine first.","Turn off","Check","Clean"],
      ["Fique longe da máquina.","Stay ___ the machine.","away from","next to","behind"],
    ],
    agro_aula_21: [
      ["Você já dirigiu uma colheitadeira alguma vez na vida?","Have you ___ driven a combine?","ever","recently","just"],
      ["Nunca usei um drone.","I've ___ used a drone.","never","often","already"],
      ["Até agora só dirigi tratores.","So far, I've ___ driven tractors.","only","never","often"],
      ["Já trabalhei à noite muitas vezes.","I've worked at night ___.","many times","just once","twice"],
      ["Gostaria de tentar na semana que vem?","Would you like to ___ next week?","try","teach","leave"],
    ],
    agro_aula_22: [
      ["O pulverizador está quebrado.","The sprayer is ___.","broken","ready","new"],
      ["Tem um vazamento no tanque.","The tank is ___.","leaking","full","empty"],
      ["O motor faz um barulho estranho.","The engine makes a strange ___.","noise","smell","vibration"],
      ["Tem água embaixo do tanque.","There's water ___ the tank.","under","inside","beside"],
      ["Um dos bicos está entupido.","One of the nozzles is ___.","blocked","missing","loose"],
    ],
    agro_aula_23: [
      ["Poderia falar com o setor de peças?","Could I speak to the ___ department?","parts","sales","service"],
      ["Quem está falando, por favor?","Who's ___, please?","calling","driving","waiting"],
      ["Estou ligando sobre o nosso pedido.","I'm calling ___ our order.","about","after","before"],
      ["Você tem o código da peça?","Do you have the ___?","part number","delivery date","price list"],
      ["De quantos bicos você precisa?","How many nozzles do you ___?","need","sell","make"],
    ],
    agro_aula_24: [
      ["Boas-vindas à nossa fazenda!","___ our farm!","Welcome to","Look at","Come back to"],
      ["Qual o tamanho da fazenda?","How ___ is the farm?","big","old","far"],
      ["O que vocês cultivam aqui?","What do you ___ here?","grow","buy","repair"],
      ["Plantamos soja no verão.","We plant soy ___.","in summer","in winter","in spring"],
      ["Como foi a última colheita?","How was the last ___?","harvest","meeting","trip"],
    ],
  };

  function montar(alvo, aula) {
    const lista = frases[aula];
    if (!Array.isArray(lista)) return;
    const bloco = document.createElement('details');
    bloco.className = 'mb-4 bg-white rounded-[2rem] p-5 shadow-sm';
    bloco.innerHTML = `
      <summary class="cursor-pointer py-2 list-none [&::-webkit-details-marker]:hidden"><span class="block text-[11px] font-extrabold uppercase tracking-[0.08em] text-pink-500">Aquecimento opcional</span><span class="block mt-1 text-lg font-extrabold text-navy">Complete ${lista.length} frases ›</span></summary>
      <p class="text-sm text-slate-600">Toque na opção que combina com a dica. Este treino é opcional.</p>
      <p class="mt-4 text-[11px] font-extrabold uppercase tracking-[0.08em] text-pink-500" data-contador></p>
      <p class="mt-1 font-bold" data-pista></p>
      <p class="my-3 text-xl font-black" lang="en" tabindex="-1" data-frase></p>
      <div class="grid gap-2" lang="en" data-escolhas></div>
      <p role="status" class="mt-3 font-bold" data-retorno></p>
      <button type="button" class="botao mt-3 bg-navy text-white font-black py-3 px-5 w-full" data-avancar hidden></button>`;
    alvo.prepend(bloco);
    const contador = bloco.querySelector('[data-contador]');
    const pista = bloco.querySelector('[data-pista]');
    const frase = bloco.querySelector('[data-frase]');
    const escolhas = bloco.querySelector('[data-escolhas]');
    const retorno = bloco.querySelector('[data-retorno]');
    const avancar = bloco.querySelector('[data-avancar]');
    let i = 0;
    function mostrar() {
      const [pt, modelo, certa, b, c] = lista[i];
      const ultima = i === lista.length - 1;
      contador.textContent = 'Frase ' + (i + 1) + ' de ' + lista.length;
      pista.textContent = pt;
      frase.textContent = modelo;
      retorno.textContent = '';
      avancar.hidden = true;
      escolhas.replaceChildren();
      for (const opcao of window.CapyPrep.embaralhar([certa, b, c], aula + ':frase:' + i)) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'opcao bg-slate-100 hover:bg-slate-200 px-4 py-3 font-bold w-full';
        btn.textContent = opcao;
        btn.addEventListener('click', () => {
          btn.disabled = true;
          if (opcao !== certa) {
            btn.classList.add('errada');
            retorno.textContent = 'Tente outra opção. Releia a dica em português.';
            return;
          }
          btn.classList.add('certa');
          for (const outro of escolhas.children) outro.disabled = true;
          frase.textContent = modelo.replace('___', certa);
          retorno.textContent = ultima ? 'Você completou as cinco frases! Agora ouça a conversa.' : 'Isso! Repita a frase em voz alta.';
          avancar.textContent = ultima ? 'Ir para a conversa' : 'Próxima frase';
          avancar.hidden = false;
        });
        escolhas.append(btn);
      }
    }
    avancar.addEventListener('click', () => {
      if (i === lista.length - 1) {
        bloco.open = false;
        alvo.querySelector('#tocar')?.focus();
        return;
      }
      i++;
      mostrar();
      frase.focus({ preventScroll: true });
    });
    mostrar();
  }

  window.CapyPrepFrases = { montar };
})();
