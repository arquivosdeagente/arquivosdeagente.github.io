// Ponto de entrada. As fábricas recebem somente os módulos que utilizam.
// A ordem abaixo cria as dependências antes de registrar ações e abrir o arquivo.
(() => {
  const { cabecalho, conectar, obterPerfil, acesso, carregarFonteAbas, preverAbertura, revelarConteudo, esperaVisual } = globalThis.nexPortal;
  delete globalThis.nexPortal;
  const util = montarUtilFicha();
  const movimento = montarMovimentoFicha({ util });
  // O portal precisa dos resumos e da conta antes dos catálogos da edição.
  const catalogo = {};
  let carregandoCatalogo;
  function prepararCatalogo() {
    if (catalogo.biblioteca) return;
    if (!carregandoCatalogo) {
      carregandoCatalogo = globalThis.nexCarregarCatalogo().then(dados => {
        const personagens = montarPersonagensFicha();
        const progressao = montarProgressaoFicha({ personagens });
        progressao.aplicarCatalogo(dados);
        // As trilhas copiam descrições e custos já atualizados.
        const trilhas = montarTrilhasFicha({ personagens });
        const equipamentos = montarEquipamentosFicha();
        const grimorio = montarGrimorioFicha();
        const biblioteca = montarBibliotecaFicha({
          util, grimorio, cabecalho, movimento, personagens, trilhas, equipamentos,
        });
        Object.assign(catalogo, { personagens, progressao, trilhas, equipamentos, grimorio, biblioteca });
      }).finally(() => { carregandoCatalogo = null; });
    }
    return carregandoCatalogo;
  }

  // Estado e regras da ficha ativa
  const estado = montarEstadoFicha();
  const tipos = montarTiposFicha();
  const seletores = montarSeletoresFicha({ util });
  const regras = montarRegrasFicha({ util, estado, catalogo });
  const atualizacao = montarAtualizacaoFicha();
  const persistencia = montarPersistenciaFicha();
  const fundos = montarFundosFicha({ estado, util });
  const layout = montarLayoutFicha({ estado, util, seletores, fundos });
  const temas = montarTemasFicha({ estado, layout, fundos });
  const modelo = montarModeloFicha({ util, temas, catalogo });
  const atributos = montarAtributosFicha({ estado, catalogo, regras });
  const sessao = montarSessaoFicha({
    persistencia, modelo, util, estado, regras, temas, layout, atualizacao, atributos,
  });
  const condicoes = montarCondicoesFicha({ regras });

  // Interações, painéis e renderização
  const dialogos = montarDialogosFicha({ atributos, condicoes, movimento, seletores, util, cabecalho });
  // Arquivo, sincronização e conteúdo personalizado
  const compartilhamento = montarCompartilhamentoFicha({ sessao, catalogo, estado, util, seletores, dialogos });
  const arquivos = montarArquivosFicha({ sessao, compartilhamento, regras, estado, temas });
  // O arquivo também é restaurado no portal, antes de existir uma ficha na tela.
  let exibicao;
  const agentes = montarAgentesFicha({
    movimento, atributos, temas, layout, util, sessao, regras, compartilhamento, estado, seletores,
    exibicao: {
      atualizarTelaCheia: () => exibicao?.atualizarTelaCheia(),
      renderizar: () => exibicao.renderizar(),
    },
    arquivos, dialogos, persistencia,
  });
  const janela = util.buscar("#dlg");
  const arquivo = util.buscar("#archive");
  const ciclo = montarCicloFicha({ sessao, util, compartilhamento, persistencia, estado, temas, agentes });

  sessao.definirBackup(compartilhamento.agendarBackup);

  let carregamento;
  let edicaoPronta = false;
  function prepararEdicao() {
    if (edicaoPronta) return;
    if (!carregamento) {
      carregamento = Promise.all([globalThis.nexCarregarEdicao(), prepararCatalogo()]).then(montarEdicao, erro => {
        carregamento = null;
        throw erro;
      });
    }
    return carregamento;
  }

  // Cliques antes da chegada do editor compartilham o download já iniciado.
  let pedidoArquivo = 0;
  arquivo.addEventListener("click", async evento => {
    const botao = evento.target.closest("[data-a]");
    if (!botao || edicaoPronta) return;
    evento.preventDefault();
    evento.stopPropagation();
    const pedido = ++pedidoArquivo;
    const conta = sessao.repositorio.accountScope;
    const aviso = util.buscar("#archiveNotice");
    const posicao = arquivo.scrollTop;
    const vigente = () => pedido === pedidoArquivo && !arquivo.hidden && !arquivo.inert &&
      botao.isConnected && conta === sessao.repositorio.accountScope && !document.querySelector("dialog[open]");
    let previa;
    function cancelar(evento) {
      if (evento.key !== "Escape" || !previa?.isConnected) return;
      pedidoArquivo++;
      previa.remove();
      arquivo.scrollTop = posicao;
      botao.focus({ preventScroll: true });
      botao.removeAttribute("aria-busy");
    }
    botao.setAttribute("aria-busy", "true");
    const timer = setTimeout(() => {
      if (!vigente() || botao.dataset.a !== "slotload") return;
      previa = preverAbertura();
      document.addEventListener("keydown", cancelar);
    }, esperaVisual);
    try {
      await prepararEdicao();
      clearTimeout(timer);
      if (!vigente()) return;
      aviso.textContent = "";
      await revelarConteudo(previa, vigente, () => botao.click());
    } catch {
      if (vigente()) {
        previa?.remove();
        arquivo.scrollTop = posicao;
        aviso.textContent = "Não foi possível abrir. Toque de novo para tentar.";
        botao.focus({ preventScroll: true });
      }
    } finally {
      clearTimeout(timer);
      document.removeEventListener("keydown", cancelar);
      previa?.remove();
      botao.removeAttribute("aria-busy");
    }
  });
  util.buscar("#goHome").addEventListener("click", () => {
    pedidoArquivo++;
    arquivo.querySelector(".prev-editor")?.remove();
  });

  function montarEdicao() {
    const { personagens, progressao, trilhas, equipamentos, grimorio, biblioteca } = catalogo;
    const campos = montarCamposFicha({
      util, regras, atributos, modelo, progressao, estado, personagens, grimorio, trilhas,
    });
    sessao.vincularCampos(campos);
    const simbolos = montarSimbolosFicha({ personagens, carregarFonteAbas });
    const painel = montarPainelFicha({
      regras, personagens, tipos, atributos, util, progressao, trilhas, seletores, simbolos, modelo,
      condicoes, dialogos, movimento,
    });
    const rolagens = montarRolagensFicha({
      movimento, dialogos, util, regras, equipamentos, estado, atributos, personagens, seletores, sessao,
      atualizacao,
    });
    const cartoes = montarCartoesFicha({ estado, util, sessao, atualizacao, dialogos });
    const arrasteDireto = registrarArrasteFicha({ estado, util, movimento, sessao, atualizacao, tipos });
    const editor = montarEditorFicha({
      rolagens, util, regras, personagens, equipamentos, tipos, seletores, estado, grimorio, dialogos,
      cartoes,
    });
    const poderes = montarPoderesFicha({
      util, dialogos, estado, sessao, atualizacao, regras, grimorio, personagens, condicoes, painel, cartoes,
      biblioteca, atributos, tipos, seletores, trilhas, progressao, editor, cabecalho,
    });
    const ilustracoes = montarIlustracoesFicha({ regras });
    const oficina = montarOficinaFicha({
      regras, equipamentos, rolagens, util, ilustracoes, cartoes, estado, dialogos,
    });
    const inventario = montarInventarioFicha({
      regras, util, rolagens, ilustracoes, oficina, equipamentos, poderes, editor, painel, condicoes,
      atributos, seletores, personagens,
    });
    exibicao = montarExibicaoFicha({
      inventario, poderes, estado, movimento, util, painel, seletores, temas, layout, simbolos, sessao, cartoes, arrasteDireto,
      campos, regras,
    });
    const imagens = montarImagensFicha({ dialogos, estado, util, sessao, exibicao, regras });
    registrarCoresFicha({ temas, estado, seletores, util, sessao, dialogos });
    const catalogos = montarCatalogosFicha({
      util, cartoes, ilustracoes, inventario, dialogos, movimento, equipamentos, regras, estado, poderes,
      rolagens, tipos, personagens, atributos, grimorio, biblioteca,
    });

    const criacao = montarCriacaoFicha({
      trilhas, util, regras, editor, equipamentos, personagens, rolagens, catalogos, estado, sessao,
      seletores, dialogos, grimorio, movimento, exibicao, agentes, arquivos, campos,
    });
    registrarPesquisaFicha({ estado, poderes, cartoes, catalogos, criacao, util });

    janela.addEventListener("cancel", dialogos.cancelar);
    janela.addEventListener("cancel", () => sessao.encerrarPrevia(false));
    janela.addEventListener("close", () => {
      if (!janela.open) sessao.encerrarPrevia(false);
      if (!arquivo.hidden && !janela.open && arquivos.sincronizar()) agentes.listar();
    });
    dialogos.registrar({
      close() {
        sessao.encerrarPrevia(false);
        seletores.fechar();
        dialogos.fechar(janela);
      },
      ok() {
        seletores.fechar();
        const confirmar = dialogos.confirmar;
        if (confirmar && confirmar() === false) return;
        janela.close();
        sessao.salvar();
        exibicao.renderizar();
        if (!arquivo.hidden) agentes.listar();
      },
      psec: exibicao.mudarSecao,
    });
    // Ações da interface
    registrarNuvemFicha({
      dialogos, estado, compartilhamento, util, sessao, agentes, modelo, exibicao, regras,
    });
    const primeiraFicha = montarPrimeiraFicha({
      dialogos, util, cabecalho, modelo, personagens, progressao, atributos, regras, simbolos, imagens, equipamentos, campos, painel, movimento, trilhas,
    });
    registrarRecuperacaoFicha({
      dialogos, sessao, util, estado, agentes, modelo, compartilhamento, persistencia, apiFicha, temas, regras,
    });
    registrarNavegacaoFicha({
      primeiraFicha, persistencia, apiFicha,
      dialogos, util, ciclo, agentes, sessao, estado, temas, campos, modelo, regras, exibicao,
    });
    registrarCadastroFicha({
      dialogos, sessao, criacao, util, regras, estado, exibicao, layout, rolagens, progressao, personagens,
      atributos, seletores, campos, imagens, painel,
    });
    registrarAparenciaFicha({
      dialogos, estado, sessao, temas, util, atributos, exibicao, imagens, painel, condicoes, regras,
      movimento,
    });
    registrarCombateFicha({
      dialogos, condicoes, estado, util, sessao, exibicao, rolagens, personagens, atributos, movimento,
      painel,
    });
    registrarHabilidadesFicha({
      dialogos, estado, exibicao, sessao, tipos, painel, util, editor, inventario, oficina, catalogos,
      atributos, personagens, grimorio, rolagens, regras,
    });
    registrarMunicaoFicha({
      dialogos, estado, sessao, exibicao, painel, regras, grimorio, rolagens, movimento, atributos,
      personagens, condicoes,
    });
    registrarConsultasFicha({
      dialogos, estado, catalogos, util, movimento, equipamentos, regras, sessao, exibicao, rolagens,
    });
    registrarConfiguracoesFicha({
      dialogos, util, movimento, sessao, temas, layout, fundos, estado, atributos, exibicao, modelo,
    });
    registrarEventosFicha({
      dialogos, estado, sessao, util, modelo, regras, arquivos, exibicao, movimento, seletores,
      ciclo, campos, temas,
    });

    // Integração com o portal e a conta
    atualizacao.definirRenderizacao(exibicao.renderizar);
    cartoes.ativarControles();
    edicaoPronta = true;
  }

  const { repositorio } = sessao;
  function retomarGuia() {
    if (performance.getEntriesByType("navigation")[0]?.type !== "reload" ||
        repositorio.slots.length || document.querySelector("dialog[open]")) return;
    if (lerGuia(repositorio.accountScope)) util.buscar('#portal .ctas [data-route="new"]').click();
  }
  const apiFicha = {
    ready: ciclo.restaurar(),
    prepararEdicao,
    prepararCatalogo,
    consultarBiblioteca: (abrir, painel) => catalogo.biblioteca.consultar(abrir, painel),
    showArchive: agentes.mostrar,
    ultimaFicha() {
      if (apiFicha.arquivoPendente?.() || acesso.precisaSessao() && !repositorio.accountScope) return;
      return agentes.ultimaFicha();
    },
    agents: () => repositorio.slots,
    atualizarJogador(nome) {
      sessao.concluirEdicao();
      repositorio.atualizarJogador(nome);
      estado.fichaAtual().jogador = nome;
      const campo = util.buscar('#app [data-k="jogador"]');
      if (campo) {
        campo.value = nome;
        campo.readOnly = true;
      }
      if (!arquivo.hidden) agentes.listar();
    },
    resourceSummary: agentes.recursos,
    classSummary: agentes.classe,
    limits: atributos.limites,
    progressLabel: agentes.progresso,
    openAgent: id => dialogos.executar("slotload", id),
    primeiraCriacao: () => !edicaoPronta && !repositorio.slots.length &&
      !lerGuia(repositorio.accountScope) && !lerGuia(repositorio.accountScope, true),
    newAgent: modo => dialogos.executar("slotnew", "blank", modo),
    importFile: () => dialogos.executar("slotimp"),
    importCode: compartilhamento.importar,
    flush: ciclo.salvar,
    lerReserva: persistencia.lerCopiaLocal,
    guardarReserva: persistencia.guardarReserva,
    atualizarLista(conta, dados) {
      if (conta !== repositorio.accountScope || arquivo.hidden || apiFicha.editandoFicha()) return false;
      repositorio.switchAccount(conta, dados);
      estado.selecionarFicha(sessao.obterAtiva());
      temas.aplicar();
      agentes.listar();
      window.dispatchEvent(new Event("arquivo-atualizado"));
      return true;
    },
    editandoFicha: () => !repositorio.checked || !!sessao.edicaoPendente || !!sessao.previa || repositorio.falhaAoSalvar,
    fresh() {
      return { activeId: "", slots: [] };
    },
    switchTo(conta, dados) {
      sessao.encerrarPrevia(false);
      ciclo.salvar();
      sessao.cancelarEdicao();
      repositorio.switchAccount(conta, dados);
      estado.selecionarFicha(sessao.obterAtiva());
      temas.aplicar();
      agentes.mostrar();
      if (conta) retomarGuia();
    },
    snapshot() {
      sessao.concluirEdicao();
      return structuredClone({
        activeId: repositorio.activeId, slots: repositorio.slots, deleted: [...repositorio.deleted],
      });
    },
    copyFrom(dados) {
      sessao.encerrarPrevia(false);
      const copias = dados.slots.map(ficha => ({
        ...modelo.normalizarFicha(ficha), id: util.novoId(), ts: Date.now(),
      }));
      if (!copias.length) return 0;
      estado.selecionarFicha(repositorio.prependSlots(copias));
      temas.aplicar();
      repositorio.persist();
      agentes.mostrar();
      return copias.length;
    },
    blockSheetDialog() {
      seletores.fechar();
      if (janela.open) janela.close();
    },
  };
  conectar(apiFicha, dialogos);
  apiFicha.ready.then(retomarGuia);
  iniciarConta({ apiFicha, iconeConta: cabecalho.icone, obterPerfil, acesso });
})();
