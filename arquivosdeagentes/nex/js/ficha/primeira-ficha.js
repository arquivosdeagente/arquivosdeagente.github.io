function montarPrimeiraFicha({
  dialogos, util, cabecalho, modelo, personagens, progressao, atributos, regras, simbolos, imagens, equipamentos, campos, painel, movimento, trilhas,
}) {
  const { escapar: esc } = util;
  const { icone } = cabecalho;
  const classes = {
    Combatente: "Proteja o grupo na linha de frente.",
    Especialista: "Investigue e use suas perícias.",
    Ocultista: "Conjure rituais paranormais.",
    Mundano: "Comece com 0% de exposição ao paranormal.",
    Sobrevivente: "Jogue uma campanha por estágios.",
  };
  const dicas = {
    AGI: "Mira, reflexos e equilíbrio.", INT: "Raciocínio, investigação e aprendizado.",
    VIG: "Resistência física e vida.", FOR: "Combate corpo a corpo e carga.",
    PRE: "Interação social e força de vontade.",
  };
  const nomes = personagens.posicoesAtributos;
  const lista = itens => itens.map(esc).join(", ");
  return function escolher(abrir, conta, modo) {
    const ficha = modelo.fichaBase();
    const janela = util.buscar("#dlg");
    const buscar = seletor => janela.querySelector(seletor);
    const treinos = new Set();
    let etapa = 0, revisando = false, atributo = "AGI";
    const chave = chaveGuia(conta);
    let ultimaCopia;
    function limpar() {
      try { sessionStorage.removeItem(chave); } catch {}
      try {
        // Fechar uma aba antiga não deve apagar o progresso de outra.
        if (ultimaCopia && localStorage.getItem(chave) === ultimaCopia) localStorage.removeItem(chave);
      } catch {}
      ultimaCopia = null;
    }
    function salvar() {
      const copia = JSON.stringify({ ficha, etapa, revisando, atributo, treinos: [...treinos] });
      let nestaAba = false;
      try {
        sessionStorage.setItem(chave, copia);
        nestaAba = true;
      } catch {}
      try {
        localStorage.setItem(chave, copia);
        ultimaCopia = copia;
      } catch {
        const aviso = buscar(".pf-topo span");
        if (aviso && !aviso.textContent.includes(" · ")) {
          aviso.textContent += nestaAba ? " · salvo só nesta aba" : " · sem rascunho";
        }
      }
    }
    function restaurar() {
      const dados = lerGuia(conta) || lerGuia(conta, true);
      if (!dados || !Number.isInteger(dados.etapa) || dados.etapa < 1 ||
          !Object.hasOwn(nomes, dados.atributo) || !Array.isArray(dados.treinos) ||
          !window.validarFicha(dados.ficha) || typeof dados.ficha.personagem !== "string" ||
          typeof dados.ficha.jogador !== "string") return false;
      const anterior = dados.ficha;
      for (const campo of ["personagem", "jogador", "avatar", "origem", "classe", "nex", "trilha", "arm", "inv"]) {
        ficha[campo] = anterior[campo] ?? ficha[campo];
      }
      for (const sigla of Object.keys(nomes)) ficha.attr[sigla] = anterior.attr[sigla];
      if (window.nexPlayerName) ficha.jogador = window.nexPlayerName;
      for (const [nome] of personagens.pericias) if (dados.treinos.includes(nome)) treinos.add(nome);
      atributo = dados.atributo;
      revisando = dados.revisando === true;
      mostrar(Math.min(dados.etapa, passos().length));
      return true;
    }
    function inicio() {
      etapa = 0;
      limpar();
      dialogos.escolherCriacao(() => mostrar(1), () => abrir());
    }

    function identidade() {
      const campo = (chave, titulo) => `<input name="${chave}" type="text" maxlength="${chave === "personagem" ? modelo.limiteNomePersonagem : 80}"
        aria-label="${titulo}" placeholder="${titulo}" value="${esc(ficha[chave])}"
        ${chave === "jogador" && window.nexPlayerName ? "readonly" : ""}>`;
      return `<p>Dê um nome ao personagem.</p>
        <div class="id-wrap">
          <button type="button" id="pf-foto" class="avatar" aria-label="Adicionar ou trocar retrato">${foto()}</button>
          <div class="id-fields">
            ${campo("jogador", "Jogador")}
            ${campo("personagem", "Personagem")}
          </div>
        </div>`;
    }
    function foto() {
      return ficha.avatar
        ? `<img src="${esc(ficha.avatar)}" alt="">`
        : '<span class="arq-sym" aria-hidden="true"></span>';
    }
    function origens() {
      return `<p>O que você fazia antes do paranormal?</p>
        <input type="search" aria-label="Buscar origem" placeholder="Buscar origem ou perícia">
        <div class="pf-lista pf-origens"><p role="status" hidden>Nenhuma origem encontrada. Tente outro termo.</p>${personagens.nomesOrigens.map(nome => {
          const origem = personagens.origens[nome];
          return `<label class="pf-linha">
            <input type="radio" name="origem" value="${esc(nome)}" ${nome === ficha.origem ? "checked" : ""}>
            <span><b>${esc(nome)}</b><small>${lista(origem.sk) || "Combine as perícias com o mestre"}</small>
              <small class="pf-poder"><strong>${esc(origem.pow)}</strong> ${esc(origem.desc)}</small></span>
          </label>`;
        }).join("")}</div>`;
    }
    function escolherClasse() {
      return `<p>Escolha sua classe.</p>${Object.entries(classes).map(([nome, desc]) => `
        <div class="pf-classe">
          <label class="pf-linha"><input type="radio" name="classe" value="${nome}" ${ficha.classe === nome ? "checked" : ""}>
            <span><b>${nome}</b><small>${desc}</small></span>
          </label>
          <div class="pf-habilidades" aria-live="polite">${ficha.classe === nome ? detalhesClasse() : ""}</div>
        </div>`).join("")}`;
    }
    function detalhesClasse() {
      const conteudo = painel.habilidadesDaClasse(ficha);
      if (estagio() || ficha.classe === "Mundano") return conteudo;
      return `<details><summary>Habilidades da classe</summary>${conteudo}</details>`;
    }
    function revelarClasse(campo) {
      const bloco = campo.closest(".pf-classe");
      const corpo = buscar(".dlg-body");
      bloco.scrollIntoView({ block: bloco.offsetHeight > corpo.clientHeight ? "start" : "nearest" });
    }
    const estagio = () => ficha.classe === "Sobrevivente";
    const nivel = valor => estagio() ? "Estágio " + valor / 5 : "NEX " + valor + "%";
    function recursos() {
      const limites = atributos.limites(ficha);
      return `<div class="res-list" aria-live="polite">
        ${painel.recursosDaFicha(ficha).map(([chave, titulo, classe, icone]) => `
          <div class="res-row res-row-${chave}">
            <div class="res-ico" aria-hidden="true">${icone}</div>
            <div class="res-bar ${classe}" style="--fill:100%;--sat:1">
              <div class="res-mid">
                <span class="res-title">${titulo}</span>
                <b>${limites[chave]} / ${limites[chave]}</b>
              </div>
            </div>
          </div>`).join("")}
      </div>`;
    }
    function exposicao() {
      const instrucao = ficha.classe === "Mundano"
        ? "Mundano começa com NEX 0%. Para mudar, troque de classe."
        : estagio()
          ? "Escolha o estágio indicado pelo mestre no campo Progressão."
          : "Escolha o NEX indicado pelo mestre.";
      const controle = painel.campoNivel(ficha, valor => {
        ficha.nex = valor;
        if (!temEtapaTrilha()) ficha.trilha = semTrilha();
        atualizarProgresso();
        salvar();
        buscar("#pf-pe-turno").textContent = atributos.limitePE(ficha);
        buscar("#pf-resumo").innerHTML = recursos();
      });
      return `<p>${instrucao}</p>
        <div class="status-strip">
          <div><small>Defesa</small><b>${painel.defesa(ficha, 0)}</b></div>
          ${controle}
          <div><small>PE/Turno</small><b id="pf-pe-turno">${atributos.limitePE(ficha)}</b></div>
          <div><small>Desloc.</small><b>${esc(ficha.desl)}</b></div>
        </div>
        <div id="pf-resumo">${recursos()}</div>
        <div class="pf-ajuda">
          <details><summary>O que são PV, PE e SAN?</summary>
            <p>Pontos de vida (PV) indicam quanto dano você suporta. Use pontos de esforço (PE) para ativar habilidades. A sanidade (SAN) acompanha o desgaste mental.</p>
          </details>
        </div>`;
    }
    const trilhasDaClasse = () => trilhas.porClasse[ficha.classe] || [];
    // A primeira opção do catálogo de cada classe representa a ausência de trilha.
    const semTrilha = () => trilhasDaClasse()[0] || "Sem Trilha";
    const temEtapaTrilha = () => ficha.nex > 15 && trilhasDaClasse().length > 1;
    function habilidadesTrilha() {
      if (ficha.trilha === semTrilha()) return "<p>Você pode decidir depois.</p>";
      const marcos = regras.marcosTrilha(ficha);
      const ativas = (trilhas.habilidades[ficha.trilha] || []).map(([titulo, texto], i) => {
        if (!titulo || marcos[i] > ficha.nex) return "";
        return `<div class="pf-habilidade">
          <div><strong>${esc(titulo)}</strong><small>${nivel(marcos[i])}</small></div>
          <p>${esc(texto)}</p>
        </div>`;
      }).join("");
      return ativas
        ? `<div class="pf-habilidades"><details><summary>Habilidades da trilha</summary>${ativas}</details></div>`
        : recursos();
    }
    function escolherTrilha() {
      const seletor = painel.campoTrilha(ficha, nome => {
        ficha.trilha = nome;
        salvar();
        buscar("#pf-trilha").innerHTML = habilidadesTrilha();
      });
      return `<p>Escolha uma trilha de ${esc(ficha.classe)} para ${nivel(ficha.nex)}.</p>
        <div class="id-fields">${seletor}</div>
        <div id="pf-trilha" aria-live="polite">${habilidadesTrilha()}</div>`;
    }
    const pontos = () => 4 - Object.values(ficha.attr).reduce((gastos, valor) => gastos + valor - 1, 0);
    function pentagrama() {
      const atual = ficha.attr[atributo];
      const saldo = pontos();
      return `<div class="pf-estrela">
          <div aria-hidden="true">${simbolos.pentagrama(true, { index: "Guia", attr: ficha.attr })}</div>
          ${Object.entries(nomes).map(([sigla, [nome, x, y]]) => `
            <button type="button" data-atributo="${sigla}" style="left:${x / 288 * 100}%;top:${y / 274 * 100}%"
              aria-label="${nome}, ${ficha.attr[sigla]}" aria-pressed="${sigla === atributo}"></button>`).join("")}
          <span aria-live="polite"><b>${saldo}</b>${saldo === 1 ? "ponto" : "pontos"}</span>
        </div>
        <div class="pf-ajuste"><button type="button" data-soma="-1" aria-label="Diminuir ${nomes[atributo][0]}"
          ${!atual || (atual === 1 && Object.values(ficha.attr).includes(0)) ? "disabled" : ""}>−</button>
          <b aria-live="polite">${nomes[atributo][0]} · ${atual}</b>
          <button type="button" data-soma="1" aria-label="Aumentar ${nomes[atributo][0]}" ${atual >= 3 || !saldo ? "disabled" : ""}>+</button>
        </div><p>${dicas[atributo]}</p>`;
    }
    function distribuir() {
      return `<p>Ajuste o atributo com − ou +.</p>
        <div id="pf-atributos">${pentagrama()}</div>
        <details class="pf-ajuda"><summary>Como distribuir os pontos?</summary>
          <p>No NEX 5%, distribua 4 pontos, até 3 por atributo. Reduza um atributo a 0 para ganhar 1 ponto.</p>
          ${ficha.nex !== 5 || estagio() ? "<p>Para outras regras, ajuste os valores na ficha completa.</p>" : ""}
        </details>`;
    }

    function automaticas() {
      const origem = personagens.origens[ficha.origem];
      return new Set([...(origem?.sk || []), ...personagens.pericias
        .filter(([nome]) => regras.treinamento(nome, ficha).t).map(([nome]) => nome)]);
    }
    const manuais = fixas => [...treinos].filter(nome => !fixas.has(nome));
    function contagem() {
      const total = manuais(automaticas()).length;
      const base = { Combatente: 3, Especialista: 7, Ocultista: 3 }[ficha.classe];
      if (!base) return `${total} selecionadas. Confirme o total com o mestre.`;
      const limite = base + ficha.attr.INT;
      return `${total} de ${limite} escolhas iniciais${total > limite ? " · Confira o excesso com o mestre" : ""}`;
    }
    function dadosTreino(nome, treinada) {
      const t = Number(treinada);
      const previa = { ...ficha, sk: { ...ficha.sk, [nome]: { ...ficha.sk[nome], t } } };
      return { grau: movimento.grausTreinamento[t], total: atributos.bonusPericia(nome, previa) };
    }
    function linhaPericia(nome, fixa) {
      const treinada = fixa || treinos.has(nome);
      const origem = personagens.origens[ficha.origem]?.sk?.includes(nome);
      const fonte = fixa ? (origem ? "Origem" : "Classe") : "";
      const { grau, total } = dadosTreino(nome, treinada);
      const { a, x } = atributos.pericia(nome, ficha);
      const { icones, quantidade } = painel.dadosDePericia(nome, ficha);
      return `<button type="button" class="sk-row" name="pericia" value="${esc(nome)}"
        aria-pressed="${treinada}" ${fixa ? "disabled" : ""} title="${grau.name}" aria-description="${nomes[a][0]}, ${quantidade}d20. Extra: ${x}. Total: ${total}">
        <span class="sk-name"><strong>${esc(nome)}</strong>
          <span class="sk-dots">${icones}${fonte ? `<span>${fonte}</span>` : ""}</span>
        </span>
        <span class="star-btn" aria-hidden="true">${grau.svg}</span>
        <span class="sk-attr-wrap" title="${nomes[a][0]}">${a}</span>
        <span class="sk-extra">${x}</span>
        <span class="sk-tot">${total}</span>
      </button>`;
    }
    function pericias() {
      const fixas = automaticas();
      return `<p>Use a estrela para treinar (+5) ou desfazer.${ficha.classe === "Combatente" ?
        " Escolha Luta ou Pontaria, Fortitude ou Reflexos e mais " + (1 + ficha.attr.INT) + " perícias." : ""}</p>
        <b id="pf-total" role="status">${contagem()}</b>
        <div class="pf-pericias">
          ${painel.cabecalhoPericias(false, "data-filtro")}
          ${painel.tabelaPericias(`<div class="sk-scroll">
            ${personagens.pericias.map(([nome]) => linhaPericia(nome, fixas.has(nome))).join("")}
            <p role="status" hidden>Nenhuma perícia treinada. Escolha uma em “Todas as perícias”.</p>
          </div>`)}
        </div>`;
    }
    function filtrarPericias(apenas) {
      const abas = buscar(".sub-tabs-sk");
      abas.style.setProperty("--i", Number(apenas));
      for (const aba of abas.querySelectorAll("button")) {
        const ativa = (aba.dataset.filtro === "only") === apenas;
        aba.classList.toggle("on", ativa);
        aba.setAttribute("aria-pressed", ativa);
      }
      for (const linha of janela.querySelectorAll(".pf-pericias .sk-row")) {
        linha.hidden = apenas && linha.getAttribute("aria-pressed") === "false";
      }
      buscar(".sk-scroll p").hidden = !!buscar(".sk-row:not([hidden])");
    }
    function alternarTreino(linha) {
      const nome = linha.value;
      const remover = treinos.has(nome);
      if (remover) treinos.delete(nome);
      else treinos.add(nome);
      const { grau, total } = dadosTreino(nome, !remover);
      const estrela = linha.querySelector(".star-btn");
      linha.setAttribute("aria-pressed", !remover);
      linha.title = grau.name;
      const { a, x } = atributos.pericia(nome, ficha);
      const { quantidade } = painel.dadosDePericia(nome, ficha);
      linha.setAttribute("aria-description", `${nomes[a][0]}, ${quantidade}d20. Extra: ${x}. Total: ${total}`);
      estrela.innerHTML = grau.svg;
      linha.querySelector(".sk-tot").textContent = total;
      buscar("#pf-total").textContent = contagem();
      if (buscar('[data-filtro="only"].on')) {
        const visiveis = [...janela.querySelectorAll(".sk-row:enabled:not([hidden])")];
        const indice = visiveis.indexOf(linha);
        filtrarPericias(true);
        (visiveis[indice + 1] || visiveis[indice - 1] || buscar('[data-filtro="all"]')).focus();
      } else {
        movimento.animarTreinamento(nome, Number(remover), Number(!remover), estrela);
      }
    }
    const itens = () => [...ficha.arm, ...ficha.inv];
    function carga({ used, cap, excessive, overloaded } = regras.calcularCarga(ficha)) {
      return `Carga · ${used} de ${cap} espaços${excessive ? " · Remova itens para continuar" : overloaded ? " · Sobrecarga" : ""}`;
    }
    function indicadorCarga() {
      const dados = regras.calcularCarga(ficha);
      const { used, cap, excessive, overloaded } = dados;
      const largura = cap > 0 ? Math.min(100, used / cap * 100) : 0;
      return `<b>${carga(dados)}</b>
        <div class="inv-bar"><div class="${excessive ? "over" : overloaded ? "warn" : ""}" style="width:${largura}%"></div></div>`;
    }
    function equipar() {
      const sugestoes = {
        Combatente: ["arm", "Faca"],
        Especialista: ["ace", "Kit de perícia"],
        Ocultista: ["par", "Componentes ritualísticos de (elemento)"],
      };
      const destaque = sugestoes[ficha.classe];
      // Uma troca de classe não deve esconder itens que o jogador já marcou.
      const anteriores = Object.values(sugestoes).filter(([_, nome]) =>
        nome !== destaque?.[1] && itens().some(item => item.n === nome));
      const opcoes = [destaque, ...anteriores, ["ope", "Lanterna tática"], ["ope", "Corda"], ["ope", "Binóculos"], ["ope", "Cicatrizante"]];
      return `<p>Confirme as categorias com o mestre.</p>
        <div role="status" class="inv-load" id="pf-total">${indicadorCarga()}</div>
        <label class="pf-efeitos">
          <input type="checkbox" aria-label="Exibir efeitos dos itens">
          <span class="mostrar">Mostrar efeitos dos itens</span>
          <span class="ocultar">Ocultar efeitos dos itens</span>
        </label>
        ${opcoes.filter(Boolean).map(([grupo, nome]) => {
          const catalogo = grupo === "arm" ? equipamentos.armas : equipamentos.itens[grupo];
          const indice = catalogo.findIndex(([n]) => n === nome);
          const item = regras.itemCatalogo(grupo, indice);
          if (!item) return "";
          return `<label class="pf-linha pf-item">
            <input type="checkbox" name="item" data-grupo="${grupo}" value="${indice}" ${itens().some(i => i.n === nome) ? "checked" : ""}>
            <span class="pf-dados-item"><b>${esc(nome)}</b>
            <small class="pf-espaco">${item.esp} esp.</small>
            <small>Categoria ${esc(item.cat)}${nome === destaque?.[1] ? " · " + ficha.classe : ""}</small>
            <small class="pf-descricao">${esc(item.desc || "Dano " + item.dano + " em combate corpo a corpo.")}</small></span>
          </label>`;
        }).join("")}`;
    }
    function passos() {
      return [
        { titulo: "Identidade", render: identidade, resumo: () => lista([ficha.personagem, ficha.jogador].filter(Boolean)) },
        { titulo: "Origem", render: origens, resumo: () => esc(ficha.origem) },
        { titulo: "Classe", render: escolherClasse, resumo: () => esc(ficha.classe) },
        { titulo: estagio() ? "Estágio" : "NEX", render: exposicao, resumo: () => estagio() ? ficha.nex / 5 : ficha.nex + "%" },
        ...(temEtapaTrilha() ? [{
          titulo: "Trilha", render: escolherTrilha, resumo: () => ficha.trilha === semTrilha() ? "" : esc(ficha.trilha),
        }] : []),
        { titulo: "Atributos", render: distribuir, detalhe: () => pontos() ? `${pontos()} ponto${pontos() === 1 ? "" : "s"} para distribuir` : "", resumo: () => Object.entries(ficha.attr).map(([k, v]) => k + "&nbsp;" + v).join("&ensp; ") },
        { titulo: "Perícias", render: pericias, detalhe: contagem, resumo: () => {
          const fixas = automaticas();
          return lista([...fixas, ...manuais(fixas)]);
        } },
        { titulo: "Equipamentos", render: equipar, detalhe: () => carga(), resumo: () => lista(itens().map(i => i.n)) },
        { titulo: "Revisão", render: revisao },
      ];
    }
    function revisao() {
      return `<p>Toque para editar.</p>
        ${recursos()}
        <div>${passos().slice(0, -1).map(({ titulo, resumo, detalhe }, i) => {
          const valor = resumo();
          const nota = detalhe?.();
          return `<button type="button" data-editar="${i + 1}" class="pf-revisar">
            <span><b>${titulo}</b><span class="pf-valor">${valor || "Escolher depois"}</span>
            ${nota ? `<small>${esc(nota)}</small>` : ""}</span>${icone("arrow")}</button>`;
        }).join("")}</div>`;
    }

    function concluir() {
      if (ficha.personagem.length > modelo.limiteNomePersonagem) {
        mostrar(1);
        return false;
      }
      if (regras.calcularCarga(ficha).excessive) {
        mostrar(passos().length - 1);
        buscar("#pf-total").scrollIntoView({ block: "nearest" });
        return false;
      }
      abrir(destino => {
        destino.personagem = ficha.personagem.trim();
        destino.jogador = window.nexPlayerName || ficha.jogador.trim();
        destino.avatar = ficha.avatar;
        for (const chave of ["origem", "classe", "nex", "trilha"]) {
          if (destino[chave] !== ficha[chave]) campos.atualizarCampo(chave, ficha[chave]);
        }
        for (const [sigla, valor] of Object.entries(ficha.attr)) {
          if (destino.attr[sigla] !== valor) campos.atualizarCampo("attr." + sigla, valor);
        }
        for (const nome of manuais(automaticas())) {
          destino.sk[nome] = { ...atributos.pericia(nome, destino), t: 1 };
        }
        destino.arm = ficha.arm;
        destino.inv = ficha.inv;
      });
      return false;
    }
    function proximoPasso(roteiro) {
      if (!revisando) return etapa + 1;
      const atual = roteiro[etapa - 1].render;
      if ((atual === escolherClasse || atual === exposicao) && temEtapaTrilha() && ficha.trilha === semTrilha()) {
        return roteiro.findIndex(p => p.render === escolherTrilha) + 1;
      }
      return roteiro.length;
    }
    function atualizarProgresso() {
      const roteiro = passos();
      const total = roteiro.length;
      buscar(".pf-topo span").textContent = `Passo ${etapa} de ${total}`;
      const progresso = buscar("progress");
      progresso.max = total;
      progresso.parentElement.style.setProperty("--etapas", total);
      const botao = buscar('.dlg-foot [data-a="ok"]');
      botao.textContent = etapa === total ? "Criar personagem" : revisando && proximoPasso(roteiro) === total ? "Revisar" : "Continuar";
    }
    function avancar() {
      const roteiro = passos();
      if (etapa === 1 && (!ficha.personagem.trim() || ficha.personagem.length > modelo.limiteNomePersonagem)) {
        const nome = buscar('[name="personagem"]');
        nome.setCustomValidity(ficha.personagem.trim() ? `Use até ${modelo.limiteNomePersonagem} caracteres.` : "Digite o nome do personagem para continuar.");
        nome.reportValidity();
      } else if (etapa === roteiro.length) return concluir();
      else mostrar(proximoPasso(roteiro));
      return false;
    }
    function mostrar(numero) {
      const anterior = buscar(".pf-trilho progress");
      let inicio = 0;
      if (anterior && movimento.nexMotionEnabled()) {
        // Ao avançar e voltar rapidamente, continue da posição visível.
        const largura = anterior.parentElement.getBoundingClientRect().width;
        if (largura) inicio = anterior.position * anterior.getBoundingClientRect().width / largura;
      }
      const direcao = Math.sign(numero - etapa);
      etapa = numero;
      const roteiro = passos();
      const { titulo, render } = roteiro[etapa - 1];
      if (render === revisao) revisando = false;
      dialogos.abrir(titulo, `<section class="pf">
        <div class="pf-topo"><span></span><button type="button" id="pf-livre">Ficha livre</button></div>
        <div class="pf-trilho"><progress max="${roteiro.length}" value="${etapa}" aria-label="Progresso da criação"></progress></div>
        ${render()}
      </section>`, avancar, { closeLabel: "Voltar", direcao });
      atualizarProgresso();
      movimento.animarEtapa(buscar(".pf-trilho progress"), inicio);
      salvar();
      const voltar = buscar(".dlg-foot [data-a=close]");
      voltar.removeAttribute("data-a");
      voltar.onclick = () => revisando ? mostrar(passos().length) : etapa === 1 ? inicio() : mostrar(etapa - 1);
      buscar("#pf-livre").onclick = concluir;
      const painel = buscar(".pf");
      painel.oninput = preencher;
      painel.onclick = clicar;
      const cabecalho = buscar("#dialogTitle");
      cabecalho.tabIndex = -1;
      cabecalho.focus({ preventScroll: true });
      buscar(".dlg-body").scrollTop = 0;
      const selecionada = buscar("input[type=radio]:checked");
      if (render === escolherClasse && selecionada) revelarClasse(selecionada);
      else selecionada?.closest("label")?.scrollIntoView({ block: "nearest" });
    }
    function preencher({ target: campo }) {
      const { name, value, checked } = campo;
      if (campo.type === "search") {
        const termo = regras.textoBusca(value);
        for (const linha of janela.querySelectorAll(".pf-linha")) {
          linha.hidden = !regras.textoBusca(linha.textContent).includes(termo);
        }
        buscar(".pf-lista").scrollTop = 0;
        buscar("[role=status]").hidden = !!buscar(".pf-linha:not([hidden])");
      } else if (name === "personagem" || name === "jogador") {
        campo.setCustomValidity("");
        ficha[name] = value;
      } else if (name === "origem") {
        ficha.origem = value;
        campo.closest("label").scrollIntoView({ block: "nearest" });
      } else if (name === "classe") {
        ficha.classe = value;
        const niveis = progressao.niveisPermitidos(value);
        if (!niveis.includes(ficha.nex)) ficha.nex = niveis[0];
        ficha.trilha = semTrilha();
        atualizarProgresso();
        buscar(".pf-habilidades:not(:empty)")?.replaceChildren();
        campo.closest(".pf-classe").querySelector(".pf-habilidades").innerHTML = detalhesClasse();
        revelarClasse(campo);
      } else if (name === "item") {
        const grupo = campo.dataset.grupo;
        const item = regras.itemCatalogo(grupo, Number(value));
        const chave = grupo === "arm" ? "arm" : "inv";
        if (checked) ficha[chave].push(item);
        else ficha[chave] = ficha[chave].filter(i => i.n !== item.n);
        buscar("#pf-total").innerHTML = indicadorCarga();
      }
      if (name) salvar();
    }
    function clicar({ target }) {
      if (target.matches('input[name="classe"]') && target.value === ficha.classe) {
        revelarClasse(target);
        return;
      }
      const botao = target.closest("button");
      if (!botao) return;
      const { editar, soma, atributo: sigla } = botao.dataset;
      if (botao.dataset.filtro) {
        filtrarPericias(botao.dataset.filtro === "only");
        buscar(".sk-scroll").scrollTop = 0;
      } else if (botao.name === "pericia") {
        if (!botao.disabled) {
          alternarTreino(botao);
          salvar();
        }
      } else if (editar) {
        revisando = true;
        mostrar(Number(editar));
      } else if (botao.id === "pf-foto") {
        imagens.selecionar(imagem => {
          if (botao.isConnected && janela.open) {
            ficha.avatar = imagem;
            salvar();
            botao.innerHTML = foto();
          }
          return false;
        }, 384);
      } else if (sigla || soma) {
        if (sigla) atributo = sigla;
        else ficha.attr[atributo] += Number(soma);
        salvar();
        buscar("#pf-atributos").innerHTML = pentagrama();
        const ativo = buscar('[aria-pressed="true"]');
        const ajuste = buscar(`[data-soma="${soma}"]`);
        (ajuste && !ajuste.disabled ? ajuste : ativo).focus({ preventScroll: true });
      }
    }
    janela.addEventListener("close", limpar, { once: true });
    if (!restaurar()) {
      if (modo === "guia") mostrar(1);
      else inicio();
    }
  };
}
