function montarAgentesFicha({
  movimento, atributos, temas, layout, util, sessao, regras, compartilhamento, estado, exibicao, seletores,
  arquivos, dialogos, persistencia,
}) {
  function nivelAgente(ficha) {
    return ficha.classe === "Sobrevivente" ? ["Estágio", atributos.nivel(ficha)] : ["NEX", ficha.nex + "%"];
  }
  function progresso(ficha) {
    return nivelAgente(ficha).join(" ");
  }
  function classe(ficha) {
    let trilha =
      ficha.nex >= 10 && ficha.classe !== "Mundano" && !/^(Sem Trilha|Nenhuma)$/i.test(ficha.trilha) ? ficha.trilha : "";
    return [ficha.classe, trilha].filter(Boolean).join(" · ");
  }
  function recursos(ficha, { detailed: detalhado = false } = {}) {
    let limites = atributos.limites(ficha),
      paleta = temas.paletaBarras(ficha.theme, temas.paletaAtual(ficha).accent, ficha.customColors);
    return (
      '<div class="record-bars">' +
      (ficha.noSan
        ? [
            ["pv", "Vida"],
            ["pe", "Esforço"],
            ["san", "Determinação"],
          ]
        : [
            ["pv", "Vida"],
            ["san", "Sanidade"],
            ["pe", "Esforço"],
          ]
      )
        .map(([recurso, rotulo]) => {
          let maximo = Number(limites[recurso]) || 0,
            valor = Number(ficha.cur[recurso] ?? maximo) || 0,
            personalizada = ficha.customBars?.[recurso],
            cor = temas.corBarraLegivel(/^#[0-9a-f]{6}$/i.test(personalizada) ? personalizada : paleta[recurso]),
            barra = `<progress aria-label="${rotulo}" aria-valuetext="${valor} de ${maximo}" max="${Math.max(1, maximo)}" value="${maximo ? Math.max(0, valor) : 0}"></progress>`;
          if (detalhado) {
            let porcentagem = maximo > 0 ? Math.max(0, Math.min(100, (valor / maximo) * 100)) : 0;
            return `<label class="res-row${porcentagem ? "" : " is-zero"}"
        style="--meter:${util.escapar(cor)};--bar-${recurso}-2:var(--meter);--bar-${recurso}-1:${temas.ajustarCor(cor, -32)}">
        <span class="res-ico" aria-hidden="true">${util.iconesRecursos[recurso]}</span>
        ${barra}
        <span aria-hidden="true" class="meter-face res-${recurso}" style="--fill:${porcentagem}%">
          <span>${rotulo}</span><b><data value="${valor}">${valor}</data> / <data value="${maximo}">${maximo}</data></b>
        </span>
      </label>`;
          }
          return `<label style="--meter:${util.escapar(cor)}">
      <span>${rotulo}</span>
      ${barra}
      <b>${valor} / ${maximo}</b>
    </label>`;
        })
        .join("") +
      "</div>"
    );
  }
  function mostrarBoasVindas(vazio) {
    let inicio = util.buscar("#archiveStart");
    if (inicio.hidden !== vazio) return;
    ((inicio.hidden = !vazio),
      (util.buscar("#archive .archive-library").hidden = vazio),
      (util.buscar("#archive .archive-actions").hidden = vazio),
      (ferramentas.open = false));
    let botao = (acao) => util.buscar('#archive [data-a="' + acao + '"]'),
      criar = botao("criar"),
      rotulo = vazio ? "Minha biblioteca" : "Criar conteúdo";
    ((criar.querySelector("span").textContent = rotulo),
      criar.setAttribute("aria-label", vazio ? rotulo : "Criar"),
      (criar.title = vazio ? "Gerenciar criações da biblioteca" : "Criar conteúdo na ficha ativa ou na biblioteca"),
      vazio
        ? (inicio.querySelector(".first-actions").append(botao("slotnew")),
          inicio.querySelector(".first-import").append(botao("slotimp"), botao("arqimportar"), criar, botao("recuperarFichas")))
        : (util.buscar("#archive .archive-actions").prepend(botao("slotnew")),
          util.buscar("#archive .archive-dropdown").prepend(criar, botao("arqimportar"), botao("slotimp"), botao("recuperarFichas"))));
  }
  function nomeAgente(ficha) {
    return String(ficha.personagem || "").trim() || "Agente sem nome";
  }
  const portal = util.buscar("#portal");
  const grade = util.buscar("#archiveGrid");
  const contador = util.buscar("#archiveCount");
  // A restauração também chama mostrar() enquanto o portal cobre o arquivo.
  // Só instalar os filtros e os gestos quando a grade puder aparecer.
  let organizador;
  function prepararGrade() {
    organizador ??= prepararArquivo({
      movimento, seletores, fichas: sessao.repositorio, atualizar: filtrarLista,
      nivel: progresso, nome: nomeAgente, util,
    });
  }
  const estrela = '<path d="m12 3 2.8 5.8 6.4.9-4.6 4.5 1.1 6.3L12 17.6l-5.7 2.9 1.1-6.3-4.6-4.5 6.4-.9Z"/>';
  function criarCartao(ficha) {
    const nome = nomeAgente(ficha);
    const retrato = util.avatar(ficha.avatar);
    const [nivel, valor] = nivelAgente(ficha);
    const vinculo = compartilhamento.vinculo(ficha.id);
    const cartao = document.createElement("article");
    cartao.className = "agent-entry";
    cartao.dataset.id = ficha.id;
    cartao.innerHTML = `
      <div class="agent-identity">
        <span class="avatar portrait" aria-hidden="true" ${retrato}>${retrato ? "" : '<span class="arq-sym"></span>'}</span>
        <span class="agent-favorite" role="img" aria-label="Ficha favorita" hidden>
          <svg viewBox="0 0 24 24" aria-hidden="true">${estrela}</svg>
        </span>
        <div class="agent-details">
          <b>${util.escapar(nome)}</b>
          <em>${util.escapar(classe(ficha))}</em>
          ${vinculo?.somenteLeitura && !vinculo.chave ? "<small>Somente leitura · cópia local</small>" : ""}
          ${ficha.jogador ? `<small>Jogador · ${util.escapar(ficha.jogador)}</small>` : ""}
        </div>
        <span class="agent-level"><span>${util.escapar(nivel)}</span> <b>${util.escapar(valor)}</b></span>
      </div>
      <div class="agent-summary">
        ${recursos(ficha, { detailed: true })}
        <div class="agent-footer">
          <div class="agent-actions">
            <button type="button" class="agent-record" data-a="slotload" data-i="${util.escapar(ficha.id)}" aria-label="Abrir ficha de ${util.escapar(nome)}">Abrir ficha
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>
            </button>
            <button type="button" class="agent-options" data-a="agentoptions" data-i="${util.escapar(ficha.id)}" aria-label="Opções de ${util.escapar(nome)}" title="Opções" aria-haspopup="dialog">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="4"/></svg>
            </button>
          </div>
        </div>
      </div>`;
    return cartao;
  }

  function atualizarCartao(cartao, ficha) {
    const estrelaFavorita = cartao.querySelector(".agent-favorite");
    const ocultar = !organizador.favorita(ficha.id);
    if (estrelaFavorita.hidden !== ocultar) estrelaFavorita.hidden = ocultar;
    const botao = cartao.querySelector(".agent-options");
    const movel = organizador.podeMover(ficha.id);
    if (movel === botao.classList.contains("agent-grip")) return;
    botao.classList.toggle("agent-grip", movel);
    botao.title = movel ? "Opções · arraste ou use as setas para mover" : "Opções";
  }

  let exibir;
  // Alterações nos dados, na conta ou no tema invalidam os cartões.
  // Busca, filtros e ordenação trabalham sobre a mesma lista.
  function listar() {
    exibir = util.listaFiltravel(grade, criarCartao);
    filtrarLista(true);
  }
  function filtrarLista(dadosAlterados = false) {
    // O portal restaura dados e temas. Só montar cartões e retratos ao abrir Minhas Fichas.
    const visivel = portal.hidden || portal.classList.contains("sobre-arquivo");
    const quantidade = sessao.repositorio.slots.length;
    if (visivel) {
      prepararGrade();
      mostrarBoasVindas(!quantidade);
    }
    if (!visivel || !quantidade) {
      grade.replaceChildren();
      contador.textContent = visivel ? "0 fichas" : "";
      contador.removeAttribute("aria-label");
      return;
    }
    const itens = organizador.filtrar(dadosAlterados);
    const total = quantidade === 1 ? "1 ficha" : quantidade + " fichas";
    const texto = itens.length === quantidade ? total : itens.length + " de " + total;
    if (contador.textContent !== texto) {
      contador.textContent = texto;
      contador.setAttribute("aria-label", texto);
    }
    exibir(itens, '<div class="archive-empty"><strong>Nenhum agente encontrado.</strong><button type="button" data-clear>Limpar busca e filtros</button></div>', atualizarCartao);
  }
  const ferramentas = util.buscar("#archiveTools");
  document.addEventListener("click", (evento) => {
    ferramentas.open && !evento.target.closest("#archiveTools summary") && (ferramentas.open = false);
  });
  ferramentas.addEventListener("keydown", (evento) => {
    evento.key === "Escape" &&
      ferramentas.open &&
      (evento.preventDefault(), (ferramentas.open = false), ferramentas.querySelector("summary").focus());
  });
  ferramentas.addEventListener("focusout", (evento) => {
    evento.relatedTarget && !ferramentas.contains(evento.relatedTarget) && (ferramentas.open = false);
  });
  grade.addEventListener("click", (evento) => {
    let identidade = evento.target.closest(".agent-identity");
    identidade && identidade.closest(".agent-entry").querySelector(".agent-record").click();
  });
  function mostrar() {
    if (sessao.repositorio.descartarRascunho()) {
      estado.selecionarFicha(sessao.obterAtiva());
      temas.aplicar();
    }
    if (util.buscar("#archive").hidden && portal.hidden) window.dispatchEvent(new Event("agent-close"));
    estado.alterarNavegacao({ compactMode: false });
    exibicao.atualizarTelaCheia();
    seletores.fechar();
    const janela = util.buscar("#dlg");
    if (janela.open) janela.close();
    util.buscar(".stage").inert = true;
    organizador?.reiniciar();
    arquivos.sincronizar();
    // Manter a mesma tipografia até sair da lista, mesmo se a fonte chegar depois.
    grade.classList.toggle("nomes-locais", !document.fonts.check('700 18px "Special Elite"'));
    listar();
    const arquivo = util.buscar("#archive");
    arquivo.hidden = false;
    arquivo.scrollTop = 0;
    document.documentElement.classList.remove("loading-archive");
  }
  const chaveUltima = () => "nex-ultima:" + (sessao.repositorio.accountScope || "visitante");
  function ultimaFicha() {
    try {
      const id = localStorage.getItem(chaveUltima());
      return sessao.repositorio.slots.find(ficha => ficha.id === id);
    } catch { return null; }
  }
  function abrirAgente() {
    try { localStorage.setItem(chaveUltima(), estado.fichaAtual().id); } catch {}
    window.dispatchEvent(new CustomEvent("agent-open", { detail: estado.fichaAtual().id }));
    const raiz = document.documentElement;
    const arquivo = util.buscar("#archive");
    raiz.classList.add("switch-agent");
    if (!arquivo.hidden) estado.alterarNavegacao({ pSec: "left", tab: "com" });
    exibicao.renderizar();
    arquivo.hidden = true;
    layout.ajustarAltura();
    util.buscar(".stage").inert = false;
    // Aplicar o estado inicial antes de reativar as transições.
    void document.body.offsetWidth;
    raiz.classList.remove("switch-agent");
  }
  function menu(ficha) {
    let nome = nomeAgente(ficha),
      nivel = ficha.classe === "Sobrevivente" ? "Estágio " + atributos.nivel(ficha) : "NEX " + ficha.nex + "%",
      foto = util.avatar(ficha.avatar),
      icones = {
        star: estrela,
        link: '<path d="M10 13a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.5 1.5M14 11a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.5-1.5"/>',
        file: '<path d="M6 3h7l5 5v13H6zM13 3v5h5M9 13h6M9 17h6"/>',
        copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
        trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7M14 10v7"/>',
      },
      icone = (nomeIcone) => `<svg viewBox="0 0 24 24" aria-hidden="true">${icones[nomeIcone]}</svg>`,
      seta =
        '<svg class="agent-action-next" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
      botao = ({ action: acao, glyph: simbolo, label: rotulo, hint: dica, className: classe = "", id: id = "", blocked: bloqueado = false }) => `
    <button type="button" class="${classe}" data-a="${acao}"${id ? ` data-i="${util.escapar(id)}"` : ""}${bloqueado ? " disabled" : ""}>
      <span class="agent-action-icon">${icone(simbolo)}</span>
      <span class="agent-action-copy"><b>${rotulo}</b><small>${dica}</small></span>${seta}
    </button>`;
    dialogos.abrir(
      "Opções do agente",
      `
    <div class="agent-menu">
      <div class="item-card agent-menu-id">
        <span class="agent-menu-avatar" aria-hidden="true" ${foto}>${foto ? "" : '<span class="arq-sym"></span>'}</span>
        <div><strong class="agent-menu-name">${util.escapar(nome)}</strong><span class="agent-menu-meta">${util.escapar(ficha.classe)} · ${util.escapar(nivel)}</span></div>
      </div>
      <section class="agent-menu-group" aria-labelledby="agentMenuBackup">
        <h4 id="agentMenuBackup" class="dlg-section-title">Backup e compartilhamento</h4>
        <div class="criar-menu agent-menu-list">
          ${botao({ action: "arqcodigo", glyph: "link", label: "Compartilhar por código", hint: "Copiar o código e gerenciar o backup na nuvem", className: "agent-menu-featured" })}
          ${botao({ action: "historicoFicha", id: ficha.id, glyph: "file", label: "Histórico", hint: "Abrir uma versão anterior como cópia" })}
          ${botao({ action: "bak", glyph: "file", label: "Backup em JSON", hint: "Baixar ou restaurar uma cópia da ficha" })}
        </div>
      </section>
      <section class="agent-menu-group" aria-labelledby="agentMenuManage">
        <h4 id="agentMenuManage" class="dlg-section-title">Gerenciar ficha</h4>
        <div class="criar-menu agent-menu-list">
          ${botao({ action: "agentfavorite", id: ficha.id, glyph: "star", label: organizador.favorita(ficha.id) ? "Remover dos favoritos" : "Favoritar ficha", hint: "As favoritas ficam no início da lista" })}
          ${botao({ action: "slotdup", id: ficha.id, glyph: "copy", label: "Duplicar ficha", hint: "Criar uma cópia separada" })}
          ${sessao.repositorio.slots.length > 1 ? botao({ action: "slotdel", id: ficha.id, glyph: "trash", className: "agent-menu-danger", label: "Mover para a lixeira", hint: "Recuperar por até 30 dias" }) : ""}
        </div>
      </section>
    </div>`,
      null,
      { closeLabel: "Fechar" },
    );
  }
  function focar(idAgente) {
    (
      [...document.querySelectorAll("#archive [data-a=agentoptions]")].find((o) => o.dataset.i === idAgente) ||
      util.buscar("#archiveTitle")
    ).focus({ preventScroll: true });
  }
  window.addEventListener("storage", (evento) => {
    evento.key !== persistencia.chaveLocal ||
      !sessao.repositorio.checked ||
      sessao.repositorio.accountScope ||
      (util.buscar("#archive").hidden || util.buscar("#dlg").open ? sessao.repositorio.mergeStored() : arquivos.sincronizar() && listar());
  });

  return {
    progresso, classe, recursos, listar, mostrar, abrirAgente, menu, focar, ultimaFicha,
    get organizador() { return organizador; },
  };
}

function registrarNuvemFicha({
  dialogos, estado, compartilhamento, util, sessao, agentes, modelo, exibicao, regras,
}) {
  dialogos.registrar({
    arqcodigo: () => {
      (estado.alterarNuvem({ nuvMsg: compartilhamento.aviso(estado.fichaAtual().id) }),
        estado.alterarNuvem({ nuvErro: !!estado.nuvem().nuvMsg }),
        estado.alterarNuvem({ nuvPendPub: null }),
        estado.alterarNuvem({ nuvPull: false }),
        estado.alterarNuvem({ nuvChaveVisivel: false }),
        compartilhamento.painel());
    },
    nuvgerar: compartilhamento.salvar,
    nuvatualizar: compartilhamento.salvar,
    nuvhistorico: async () => {
      let ficha = estado.fichaAtual(),
        vinculo = compartilhamento.vinculo(estado.fichaAtual().id);
      if (vinculo?.chave)
        try {
          let historico = await compartilhamento.requisicao("GET", "/" + vinculo.codigo + "/versoes", null, vinculo.chave);
          if (estado.fichaAtual() !== ficha || !util.buscar("#dlg").open || !util.buscar("#cloudPanel")) return;
          dialogos.abrir(
            "Histórico de versões",
            `<p class="dlg-hint">Abra uma das últimas 50 versões como cópia local. A ficha atual será mantida.</p>
      <div class="criar-menu">${historico.versoes.map((item) => `<button type="button" data-a="nuvversao" data-i="${Number(item.versao)}"><span><b>Versão ${Number(item.versao)}</b><small>${util.escapar(new Date(item.data).toLocaleString("pt-BR"))}</small></span></button>`).join("")}</div>`,
          );
        } catch (erro) {
          estado.fichaAtual() === ficha && compartilhamento.mensagem(erro.message, true);
        }
    },
    nuvversao: async (versao) => {
      let ficha = estado.fichaAtual(),
        vinculo = compartilhamento.vinculo(estado.fichaAtual().id);
      if (vinculo?.chave)
        try {
          let dados = await compartilhamento.requisicao("GET", "/" + vinculo.codigo + "/versoes/" + versao, null, vinculo.chave);
          if (estado.fichaAtual() !== ficha || !util.buscar("#dlg").open || !util.buscar("#dlg [data-a=nuvversao]") || !sessao.verificarLimite()) return;
          (estado.selecionarFicha(sessao.repositorio.importSlot(dados.ficha)), util.buscar("#dlg").close(), agentes.abrirAgente());
        } catch (erro) {
          estado.fichaAtual() === ficha && compartilhamento.mensagem(erro.message, true);
        }
    },
    nuvcopiar: async () => {
      let vinculo = compartilhamento.vinculo(estado.fichaAtual().id);
      vinculo &&
        compartilhamento.mensagem(
          (await compartilhamento.copiar(vinculo.codigo))
            ? "Código " + vinculo.codigo + " copiado."
            : "Não foi possível copiar automaticamente. Selecione o código e copie.",
          false,
        );
    },
    nuvchavever: () => {
      (estado.alterarNuvem({ nuvChaveVisivel: !estado.nuvem().nuvChaveVisivel }), compartilhamento.painel());
    },
    nuvchavecopiar: async () => {
      let vinculo = compartilhamento.vinculo(estado.fichaAtual().id);
      !vinculo ||
        !vinculo.chave ||
        compartilhamento.mensagem(
          (await compartilhamento.copiar(vinculo.chave))
            ? "Chave do proprietário copiada."
            : "Não foi possível copiar automaticamente.",
          false,
        );
    },
    nuvcancelarpuxar: () => {
      (estado.alterarNuvem({ nuvPull: false }), compartilhamento.mensagem(""));
    },
    nuvpuxar: async () => {
      if (estado.nuvem().nuvMsg === "Salvando..." || estado.nuvem().nuvMsg === "Baixando...") return;
      let vinculo = compartilhamento.vinculo(estado.fichaAtual().id);
      if (!vinculo) return;
      if (!estado.nuvem().nuvPull)
        return (
          estado.alterarNuvem({ nuvPull: true }),
          compartilhamento.mensagem("Baixar da nuvem substitui a ficha deste aparelho. Confirme ou cancele.", false)
        );
      estado.alterarNuvem({ nuvPull: false });
      let ficha = estado.fichaAtual();
      compartilhamento.mensagem("Baixando...");
      try {
        await compartilhamento.aguardar(ficha.id);
        let dados = await compartilhamento.requisicao("GET", "/" + vinculo.codigo, null, vinculo.chave);
        if (estado.fichaAtual() !== ficha || !util.buscar("#dlg").open || !util.buscar("#cloudPanel")) return;
        let nova = modelo.normalizarFicha(dados.ficha);
        ((nova.id = estado.fichaAtual().id),
          estado.selecionarFicha(nova),
          compartilhamento.registrar(estado.fichaAtual()),
          sessao.salvar(),
          compartilhamento.salvarVinculo(estado.fichaAtual().id, { ...vinculo, versao: dados.versao, publica: dados.publica, somenteLeitura: !!dados.somenteLeitura }),
          exibicao.renderizar(),
          util.buscar("#archive").hidden || agentes.listar(),
          compartilhamento.mensagem("Ficha atualizada com a versão " + dados.versao + " da nuvem."));
      } catch (erro) {
        estado.fichaAtual() === ficha && util.buscar("#dlg").open && util.buscar("#cloudPanel") && compartilhamento.mensagem(erro.message, true);
      }
    },
    arqimportar: compartilhamento.importar,
    nuvimportar: async () => {
      let painel = util.buscar("#cloudImportPanel"),
        botao = painel?.querySelector("[data-a=nuvimportar]");
      if (!botao || botao.disabled) return;
      let campoCodigo = util.buscar("#impCodigo"),
        campoChave = util.buscar("#impChave"),
        codigo = campoCodigo.value.trim().toUpperCase(),
        chave = (util.buscar("#impPrivado").open ? campoChave.value.trim() : "") || compartilhamento.chave(codigo) || "",
        status = util.buscar("#impStatus"),
        informar = (texto, erro = false) => {
          ((status.textContent = texto), status.classList.toggle("cloud-error", erro));
        };
      if (((campoCodigo.value = codigo), campoCodigo.removeAttribute("aria-invalid"), !/^[A-Z0-9]{10}$/.test(codigo))) {
        (campoCodigo.setAttribute("aria-invalid", "true"), informar("O código tem 10 letras e números.", true), campoCodigo.focus());
        return;
      }
      ((botao.disabled = campoCodigo.disabled = campoChave.disabled = true),
        painel.setAttribute("aria-busy", "true"),
        informar("Buscando ficha…"));
      let vigente = () => util.buscar("#dlg").open && util.buscar("#cloudImportPanel") === painel;
      try {
        let dados = await compartilhamento.requisicao("GET", "/" + codigo, null, chave);
        if (!vigente() || !sessao.verificarLimite()) return;
        (estado.selecionarFicha(sessao.repositorio.importSlot(dados.ficha)),
          compartilhamento.registrar(estado.fichaAtual()),
          compartilhamento.salvarVinculo(estado.fichaAtual().id, {
            codigo: dados.codigo,
            versao: dados.versao,
            publica: dados.publica,
            somenteLeitura: !!dados.somenteLeitura,
            chave: dados.proprietario ? chave : "",
          }),
          util.buscar("#dlg").close(),
          agentes.abrirAgente());
        if (dados.somenteLeitura && !dados.proprietario)
          regras.avisar("Somente leitura. Alterações nesta cópia não mudam a ficha original.");
      } catch (erro) {
        if (!vigente()) return;
        (informar(
          erro.status === 404
            ? "Código não encontrado, ou a ficha é privada. Confira o código e a chave."
            : erro.message,
          true,
        ),
          erro.status === 404 && (util.buscar("#impPrivado").open = true));
      } finally {
        vigente() && ((botao.disabled = campoCodigo.disabled = campoChave.disabled = false), painel.removeAttribute("aria-busy"));
      }
    },
  });
}

function registrarRecuperacaoFicha({
  dialogos, sessao, util, estado, agentes, modelo, compartilhamento, persistencia, apiFicha, temas, regras,
}) {
  const arquivo = sessao.repositorio;
  async function abrir(id) {
    const conta = arquivo.accountScope;
    const origem = conta ? "da conta" : "deste navegador";
    dialogos.abrir(id ? "Histórico da ficha" : "Recuperar fichas", `
      <p class="dlg-hint">${id ? "Até 10 versões anteriores, com intervalos de pelo menos 5 minutos." : "A lixeira guarda as fichas por até 30 dias."} A restauração cria uma cópia independente.</p>
      <div class="recuperacao">
        <h4 class="dlg-section-title">${id ? "Versões" : "Lixeira"} ${origem}</h4>
        <p class="dlg-hint" role="status">Consultando…</p>
        <div class="criar-menu"></div>
      </div>`);
    const janela = util.buscar("#dlg");
    const painel = janela.querySelector(".recuperacao");
    const status = painel.querySelector("[role=status]");
    const lista = painel.querySelector(".criar-menu");
    const ativo = () => painel.isConnected && janela.open && !janela.inert && conta === arquivo.accountScope;
    function grupo(titulo) {
      const cabecalho = document.createElement("h4");
      cabecalho.className = "dlg-section-title";
      cabecalho.textContent = titulo;
      const itens = document.createElement("div");
      itens.className = "criar-menu";
      painel.append(cabecalho, itens);
      return itens;
    }
    function opcao(grupo, nome, detalhe, obter) {
      const botao = document.createElement("button");
      botao.type = "button";
      botao.innerHTML = "<span><b></b><small></small></span>";
      botao.querySelector("b").textContent = nome || "Agente sem nome";
      botao.querySelector("small").textContent = detalhe;
      botao.onclick = async () => {
        if (!ativo() || painel.hasAttribute("aria-busy") || !sessao.verificarLimite()) return;
        painel.setAttribute("aria-busy", "true");
        botao.querySelector("small").textContent = "Restaurando…";
        try {
          const dados = structuredClone(await obter());
          if (!ativo() || !sessao.verificarLimite()) return;
          // As primeiras versões omitiam as listas que ainda estavam vazias.
          for (const campo of ["rit", "arm", "hab", "inv", "anot"]) dados[campo] ??= [];
          modelo.limitarAtributos(dados);
          if (!window.validarFicha?.(dados)) throw Error();
          const nova = arquivo.importSlot(dados);
          estado.selecionarFicha(nova);
          temas.aplicar();
          agentes.mostrar();
          agentes.focar(nova.id);
        } catch {
          if (ativo()) regras.avisar("Não foi possível obter uma cópia válida. Tente novamente ou importe o backup em JSON.");
        } finally {
          painel.removeAttribute("aria-busy");
          botao.querySelector("small").textContent = detalhe;
        }
      };
      grupo.append(botao);
    }
    if (!id && conta) {
      const locais = apiFicha.fichasDoNavegador();
      if (locais.length) {
        const navegador = grupo("Fichas locais");
        for (const ficha of locais) opcao(navegador, ficha.personagem, "Copiar para esta conta", () => ficha);
      }
    }
    if (!id && !conta) {
      const nuvem = grupo("Backup por código");
      for (const backup of compartilhamento.backupsAusentes()) {
        opcao(nuvem, backup.codigo, "Recuperar cópia da nuvem", backup.obter);
      }
      const importar = document.createElement("button");
      importar.type = "button";
      importar.textContent = "Importar por código";
      importar.onclick = () => compartilhamento.importar();
      nuvem.append(importar);
    }
    try {
      const entradas = conta ? await apiFicha.lerRecuperacao(id) : await persistencia.revisoesLocais(id);
      if (!ativo()) return;
      status.hidden = entradas.length > 0;
      status.textContent = id ? "Ainda não há versões anteriores." : "Lixeira vazia.";
      for (const item of entradas) {
        const data = new Date(item.data).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
        opcao(lista, item.nome, data + " · Restaurar cópia", () => conta ? apiFicha.lerRecuperacao(id, item.id) : item.ficha);
      }
    } catch {
      status.hidden = false;
      status.textContent = "Não foi possível consultar as cópias. Tente novamente.";
    }
  }
  dialogos.registrar({ recuperarFichas: () => abrir(null), historicoFicha: id => abrir(id) });
}
