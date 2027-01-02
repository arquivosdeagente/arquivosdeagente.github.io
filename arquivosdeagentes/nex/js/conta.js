async function iniciarConta({ apiFicha, iconeConta, obterPerfil, acesso }) {
  const { editorPerfil, painelManutencao, montarAvisos } = montarInterfaceConta(iconeConta);
  const { enviarArquivoConta, guardarConfirmacao, lerArquivoConta, consultarVersao, copiasDivergentes, iguais } = montarSincronizacaoConta(apiFicha);

  const { configuracao, carregarSDK, precisaSessao, consultarStatusPublico } = acesso;
  await apiFicha.ready;
  let cliente;
  let iniciando;
  let confirmarSessao;
  const sessaoInicial = new Promise(resolve => { confirmarSessao = resolve; });

  // O diálogo abre imediatamente. A restauração, o login e o cadastro usam a mesma instância.
  function obterCliente() {
    if (!iniciando) {
      iniciando = carregarSDK().then(sdk => {
        const instancia = sdk.createClient(configuracao.url, configuracao.key, {
          auth: { flowType: "pkce", storageKey: configuracao.storageKey },
        });
        instancia.auth.onAuthStateChange((evento, sessao) => {
          if (!["INITIAL_SESSION", "SIGNED_OUT", "SIGNED_IN", "USER_UPDATED"].includes(evento)) return;
          // A sessão inicial pode chegar depois do primeiro clique em Minhas Fichas.
          if (!sessao) confirmarSessao();
          // O visitante já recebeu o estado público antes de abrir o formulário.
          if (evento === "INITIAL_SESSION" && !sessao && pedidoStatus && !usuarioAtual) return;
          setTimeout(() => {
            const tarefa = enfileirarSessao(sessao);
            confirmarSessao();
            tarefa.catch(erro => informar(mensagemErro(erro)));
          }, 0);
        });
        cliente = instancia;
        return instancia;
      }).catch(erro => {
        iniciando = null;
        throw erro;
      });
    }
    return iniciando;
  }

  const botaoConta = elemento("button", "Entrar");
  botaoConta.id = "op-account-open";
  botaoConta.type = "button";
  const janelaConta = elemento("dialog");
  janelaConta.id = "op-account-dialog";
  janelaConta.setAttribute("aria-labelledby", "op-account-title");
  const bloqueio = elemento("div");
  bloqueio.id = "op-maintenance";
  bloqueio.hidden = true;
  const exibirAvisos = montarAvisos();
  const acoesManutencao = elemento("div");
  acoesManutencao.className = "op-actions";
  const statusManutencao = elemento("small");
  statusManutencao.setAttribute("role", "status");
  const avisoManutencao = elemento("div");
  bloqueio.append(avisoManutencao, acoesManutencao, statusManutencao);
  document.querySelector("#archive .archive-tools-top").append(botaoConta);
  document.body.append(bloqueio, janelaConta);

  // Sessão e versão do arquivo confirmado pelo servidor.
  let usuarioAtual = null;
  let contaAtiva = null;
  let geracaoSessao = 0;
  let filaSessoes = Promise.resolve();
  let arquivoLocal;
  let arquivoConfirmado = null;
  let versaoArquivo = 0;
  let rascunho = null;
  let emConflito = false;
  let envioEmCurso = null;
  let envioDemorado = false;
  let falhaDeEnvio = false;
  let timerEnvio;
  let ultimaLeitura = 0;
  let consultaEmCurso;
  let falhaLocal = false;

  // Acesso, manutenção programada e mensagens da conta.
  let administrador = false;
  let emManutencao = false;
  let acessoManutencao = false;
  let manutencao = null;
  let opcoesSite = {};
  let mensagemConta = "";
  let ultimaMensagem = "";
  let timerSalvar, timerReconsulta;

  function enfileirarSessao(sessao) {
    const tarefa = filaSessoes.then(() => aplicarSessao(sessao));
    filaSessoes = tarefa.catch(() => {});
    return tarefa;
  }
  function elemento(tag, texto) {
    return Object.assign(document.createElement(tag), { textContent: texto || "" });
  }
  function botaoAcao(rotulo, acao) {
    const botao = elemento("button", rotulo);
    botao.type = "button";
    botao.addEventListener("click", async () => {
      botao.disabled = true;
      try {
        await acao();
      } catch (erro) {
        informar(mensagemErro(erro));
      } finally {
        botao.disabled = false;
      }
    });
    return botao;
  }
  function mensagemErro(erro) {
    if (erro?.status === 429) return "Limite de envios atingido. Aguarde antes de tentar novamente.";
    switch (erro?.code) {
      case "P0001": return erro.message;
      case "22023": return "O arquivo está maior do que o limite da conta. Exporte o JSON para guardar uma cópia.";
      case "42501": return "Acesso indisponível. Confira a conta e o estado de manutenção.";
      case "invalid_credentials": return "E-mail ou senha incorretos.";
      case "email_not_confirmed": return "Confira o e-mail e confirme a conta antes de entrar.";
      case "over_email_send_rate_limit": return "Limite de envios atingido. Aguarde antes de tentar novamente.";
      case "weak_password": return "O servidor recusou esta senha. " + senhaNova.ajuda;
      case "email_address_invalid": return "Confira o endereço de e-mail.";
      case "signup_disabled": return "Cadastros temporariamente indisponíveis.";
      case "email_address_not_authorized": return "O envio de e-mails ainda não está configurado no site.";
      default: return "Não foi possível concluir. Verifique a conexão e tente novamente.";
    }
  }
  function informar(texto) {
    mensagemConta = texto;
    let aviso = janelaConta.querySelector("[role=status]");
    if (aviso) {
      aviso.textContent = texto;
      if (texto && janelaConta.open && janelaConta.querySelector(".op-fichas[open]"))
        aviso.scrollIntoView({ block: "nearest", behavior: "instant" });
    }
  }
  async function consultarConta(operacao, parametros) {
    if (operacao === "status" && !cliente) return consultarStatusPublico();
    const db = cliente || await obterCliente();
    const { data, error } = await db.rpc("op_account_" + operacao, parametros);
    if (error) throw error;
    return data;
  }
  function atualizarSincronia() {
    const indicador = document.getElementById("archiveSync");
    if (!indicador) return;
    const texto = !contaAtiva ? ""
      : falhaLocal ? "Sem espaço para o rascunho. Exporte uma cópia antes de sair."
      : emConflito ? "Há duas versões. Abra Minha conta para recuperar o rascunho."
      : navigator.onLine === false ? "Conta · Sem conexão"
      : rascunho && falhaDeEnvio ? "Envio pendente. Tentaremos novamente."
      : rascunho && envioDemorado ? "Salvando na conta…" : "";
    if (indicador.textContent !== texto) indicador.textContent = texto;
  }
  window.addEventListener("offline", atualizarSincronia);
  window.addEventListener("online", atualizarSincronia);
  atualizarSincronia();

  apiFicha.fichasDoNavegador = () => contaAtiva ? arquivoLocal?.slots || [] : [];
  apiFicha.lerRecuperacao = async (id, versao = null) => {
    const conta = contaAtiva;
    const sessao = geracaoSessao;
    if (!conta || usuarioAtual?.id !== conta) throw Error();
    const dados = id
      ? await consultarConta("history", { sheet_id: id, revision_id: versao })
      : await consultarConta("trash", { recovery_id: versao });
    if (conta !== contaAtiva || sessao !== geracaoSessao) throw Error();
    return dados;
  };
  apiFicha.confirmarArquivo = async conta => {
    if (!conta || conta !== contaAtiva || usuarioAtual?.id !== conta || navigator.onLine === false) return false;
    await enviarRascunho();
    return conta === contaAtiva && !apiFicha.envioPendente() && opcoesSite.backups !== false;
  };

  function sincronizarAcesso() {
    atualizarSincronia();
    const bloquear = emManutencao && !acessoManutencao;
    if (bloquear) {
      if (bloqueio.hidden) {
        apiFicha.flush();
        apiFicha.blockSheetDialog();
      }
      const aviso = rascunho
        ? "Há alterações não sincronizadas. Exporte o rascunho em Minha conta."
        : contaAtiva
          ? "Não há alterações da conta aguardando envio neste dispositivo."
          : "As fichas locais dependem do armazenamento deste navegador. A sincronização da conta não foi verificada.";
      const identificador = JSON.stringify([manutencao, aviso]);
      if (identificador !== ultimaMensagem) {
        avisoManutencao.replaceChildren(painelManutencao(manutencao || {}, aviso));
        ultimaMensagem = identificador;
      }
    }
    bloqueio.hidden = !bloquear;
    botaoConta.hidden = bloquear;
    for (const area of document.querySelectorAll("#portal, #archive, .stage")) {
      if (bloquear) {
        area.dataset.opWasInert ??= String(area.inert);
        area.inert = true;
      } else if (area.hasAttribute("data-op-was-inert")) {
        area.inert = area.dataset.opWasInert === "true";
        delete area.dataset.opWasInert;
      }
    }
    window.dispatchEvent(new CustomEvent("portal-state", {
      detail: { user: usuarioAtual, scope: contaAtiva, blocked: bloquear, status: statusSite, db: cliente },
    }));
  }
  let pedidoStatus = 0,
    statusSite,
    ultimaConsulta = 0;
  function voltarAoArquivoLocal() {
    if (!contaAtiva) return;
    contaAtiva = null;
    envioDemorado = false;
    falhaDeEnvio = falhaLocal = false;
    ultimaLeitura = 0;
    consultaEmCurso = null;
    rascunho = null;
    emConflito = false;
    versaoArquivo = 0;
    window.nexPlayerName = "";
    apiFicha.switchTo(null, arquivoLocal);
    arquivoLocal = null;
  }

  function agendarManutencao() {
    clearTimeout(timerSalvar);
    clearTimeout(timerReconsulta);
    const limite = emManutencao ? manutencao?.ends : manutencao?.starts;
    const intervalo = Date.parse(limite) - Date.now();
    if (!(intervalo > 0 && intervalo <= 90000)) return;
    if (!emManutencao) {
      timerSalvar = setTimeout(() => {
        apiFicha.flush();
        enviarRascunho();
      }, Math.max(0, intervalo - 3500));
    }
    timerReconsulta = setTimeout(() => revalidarSessao().catch(() => {}), intervalo + 250);
  }

  async function consultarStatus() {
    ultimaConsulta = Date.now();
    const pedido = ++pedidoStatus;
    const inicio = performance.now();
    let resultado;
    try {
      resultado = await consultarConta("status");
    } catch (erro) {
      if (pedido === pedidoStatus) {
        statusSite = null;
        sincronizarAcesso();
      }
      throw erro;
    }
    if (pedido !== pedidoStatus) return;
    if (resultado.blocked && usuarioAtual) {
      apiFicha.flush();
      guardarConfirmacao(null);
      voltarAoArquivoLocal();
      arquivoConfirmado = null;
      usuarioAtual = null;
      geracaoSessao++;
      await cliente.auth.signOut({ scope: "local" });
      informar("Sessão encerrada. Entre novamente.");
      if (janelaConta.open) renderizarConta();
      if (pedido !== pedidoStatus) return;
    }
    const mudouAcesso =
      emManutencao !== resultado.maintenance ||
      administrador !== resultado.admin ||
      acessoManutencao !== (resultado.bypass ?? resultado.admin) ||
      opcoesSite.signup !== resultado.settings?.signup ||
      opcoesSite.reports !== resultado.settings?.reports;
    statusSite = { ...resultado, slow: performance.now() - inicio > 3500 };
    administrador = !!resultado.admin;
    emManutencao = !!resultado.maintenance;
    acessoManutencao = resultado.bypass ?? administrador;
    opcoesSite = resultado.settings || {};
    window.OP_SITE = opcoesSite;
    manutencao = resultado.plan;
    agendarManutencao();
    sincronizarAcesso();

    const avisos = [...(resultado.notices || [])];
    if (usuarioAtual && opcoesSite.welcome) {
      avisos.push({ id: "welcome-" + opcoesSite.version, title: "Boas-vindas", body: opcoesSite.welcome, mode: "toast" });
    }
    exibirAvisos(bloqueio.hidden ? avisos : [], usuarioAtual?.id || "guest");
    acoesManutencao.lastChild.textContent = usuarioAtual ? "Minha conta" : "Acesso administrativo";
    const revisandoCadastro = modoConta === "signup" && !janelaConta.querySelector("button[type=submit]:disabled");
    if (janelaConta.open && mudouAcesso && (usuarioAtual || revisandoCadastro)) renderizarConta();
  }
  function registrarEvento(event_name) {
    consultarConta("event", { event_name }).catch(() => {});
  }

  const chaveRascunho = conta => "op-account-draft-v1:" + conta;
  function interpretarRascunho(json) {
    if (!json) return null;
    try {
      const salvo = JSON.parse(json);
      return Number.isInteger(salvo?.version) && Array.isArray(salvo.data?.slots) && salvo.data.slots.length &&
        salvo.data.slots.every(f => typeof f?.id === "string") ? salvo : null;
    } catch { return null; }
  }
  function rascunhoLocal(conta) {
    try { return localStorage.getItem(chaveRascunho(conta)); } catch { return null; }
  }
  async function lerRascunho(conta) {
    const reserva = interpretarRascunho(await apiFicha.lerReserva(chaveRascunho(conta)).catch(() => null));
    const local = interpretarRascunho(rascunhoLocal(conta));
    return !local || reserva?.salvoEm > (local.salvoEm || 0) ? reserva : local;
  }
  function salvarRascunho(conta, dados) {
    const chave = chaveRascunho(conta);
    falhaLocal = false;
    if (!dados) {
      try { localStorage.removeItem(chave); } catch {}
      apiFicha.guardarReserva(chave, null).catch(() => {});
      return;
    }
    // Não duplicar imagens no armazenamento normal. A reserva só é usada se a gravação falhar.
    const json = dados.dataJSON ?? JSON.stringify(dados.data);
    const registro = '{"version":' + dados.version + ',"salvoEm":' + Date.now() + ',"data":' + json + "}";
    try {
      localStorage.setItem(chave, registro);
    } catch {
      apiFicha.guardarReserva(chave, registro).catch(() => {
        if (conta !== contaAtiva || dados !== rascunho) return;
        falhaLocal = true;
        atualizarSincronia();
        informar("Sem espaço neste navegador. Exporte o JSON antes de fechar.");
      });
    }
  }
  window.OP_ACCOUNT_DRAFT = (conta, dataJSON) => {
    if (conta !== contaAtiva || !usuarioAtual || usuarioAtual.id !== conta) return;
    // Uma nova edição não resolve um conflito anterior, mesmo após recarregar.
    rascunho = { version: rascunho?.version ?? versaoArquivo, dataJSON };
    salvarRascunho(conta, rascunho);
    atualizarSincronia();
    clearTimeout(timerEnvio);
    if (!emConflito) timerEnvio = setTimeout(enviarRascunho, 900);
  };

  async function confirmarRascunho(idUsuario, pendente, geracaoInicial) {
    try {
      const documento = pendente.dataJSON ? JSON.parse(pendente.dataJSON) : pendente.data;
      let resposta = await enviarArquivoConta(consultarConta, versaoArquivo, arquivoConfirmado, documento);
      if (geracaoInicial !== geracaoSessao) return;
      if (resposta?.conflict) {
        // A confirmação pode ter se perdido ao trocar de rede, mesmo com o envio gravado.
        const atual = await consultarConta("read").catch(() => null);
        if (geracaoInicial !== geracaoSessao) return;
        if (atual?.version > versaoArquivo && iguais(atual.document, documento)) resposta = atual;
      }
      if (resposta?.conflict) {
        emConflito = true;
        registrarEvento("conflict");
        informar("Outro dispositivo salvou antes. Escolha como recuperar seu rascunho em Fichas e sincronização.");
        if (janelaConta.open) renderizarConta();
        return;
      }
      if (!Number.isInteger(resposta?.version)) throw new Error("invalid save response");
      falhaDeEnvio = false;
      ultimaLeitura = Date.now();
      arquivoConfirmado = documento;
      if (versaoArquivo !== resposta.version) guardarConfirmacao(idUsuario, resposta.version, documento);
      versaoArquivo = resposta.version;
      // Uma alteração feita durante a requisição ainda precisa ser enviada.
      if (rascunho === pendente) rascunho = null;
      if (rascunho) rascunho.version = versaoArquivo;
      salvarRascunho(idUsuario, rascunho);
      informar(rascunho ? "Salvando…" : "");
    } catch (erro) {
      if (geracaoInicial !== geracaoSessao) return;
      falhaDeEnvio = true;
      registrarEvento("sync_error");
      informar(mensagemErro(erro) + " Suas alterações ainda não foram enviadas.");
    }
  }

  async function enviarRascunho() {
    clearTimeout(timerEnvio);
    if (envioEmCurso) {
      await envioEmCurso;
      if (rascunho && !emConflito) return enviarRascunho();
      return;
    }
    if (!usuarioAtual || !rascunho || emConflito || !contaAtiva || (emManutencao && !acessoManutencao)) return;
    if (navigator.onLine === false) return informar("Offline. Envio pendente até a reconexão.");
    envioEmCurso = confirmarRascunho(usuarioAtual.id, rascunho, geracaoSessao);
    // Não deslocar a grade durante o intervalo de edição ou em envios rápidos.
    const sessao = geracaoSessao;
    const avisoDeEnvio = setTimeout(() => {
      if (sessao !== geracaoSessao) return;
      envioDemorado = true;
      atualizarSincronia();
    }, 500);
    try {
      await envioEmCurso;
    } finally {
      clearTimeout(avisoDeEnvio);
      envioDemorado = false;
      envioEmCurso = null;
      atualizarSincronia();
    }
  }

  // Só atualizar a lista se a mesma conta continuar em repouso até o fim da leitura.
  apiFicha.envioPendente = () => !!(rascunho || emConflito || envioEmCurso);
  function disponivel(conta, sessao) {
    return conta && contaAtiva === conta && usuarioAtual?.id === conta && geracaoSessao === sessao &&
      !document.hidden && navigator.onLine !== false && (!emManutencao || acessoManutencao) &&
      !document.querySelector("#archive").hidden && !apiFicha.editandoFicha() &&
      !document.querySelector("dialog[open]:not(#op-account-dialog), .agent-entry.moving, #archive [aria-busy=true], .org-dragging");
  }
  apiFicha.atualizarConta = async conta => {
    const sessao = geracaoSessao;
    if (rascunho || envioEmCurso) await enviarRascunho();
    const versao = versaoArquivo;
    const livre = () => disponivel(conta, sessao) && !apiFicha.envioPendente() &&
      versaoArquivo === versao && !rascunhoLocal(conta);
    if (!livre()) return false;
    if (consultaEmCurso) return consultaEmCurso;
    const consultar = async () => {
      const atual = await consultarVersao(consultarConta, conta, versao);
      if (!livre()) return false;
      if (!Number.isInteger(atual?.version) || atual.version < versao) throw Error();
      if (atual.version > versao) {
        if (atual.unchanged || !atual.document) throw Error();
        if (!apiFicha.atualizarLista(conta, atual.document)) return false;
        arquivoConfirmado = structuredClone(atual.document);
        versaoArquivo = atual.version;
        guardarConfirmacao(conta, versaoArquivo, arquivoConfirmado);
      }
      ultimaLeitura = Date.now();
      return true;
    };
    const tarefa = consultaEmCurso = consultar();
    try { return await tarefa; }
    finally { if (tarefa === consultaEmCurso) consultaEmCurso = null; }
  };
  function sincronizarLista(intervalo = 0) {
    if (!disponivel(contaAtiva, geracaoSessao) || Date.now() - ultimaLeitura < intervalo ||
        janelaConta.open || emConflito) return;
    return apiFicha.atualizarConta(contaAtiva).catch(() => {}); // Repetir na próxima verificação.
  }
  async function recuperarConflito(manterCopias) {
    const conta = contaAtiva, sessao = geracaoSessao;
    const pendente = rascunho;
    if (!emConflito || !pendente || !disponivel(conta, sessao)) return informar("Volte à lista de fichas com conexão para recuperar o rascunho.");
    const arquivo = await consultarConta("read");
    if (pendente !== rascunho || !emConflito || !janelaConta.open || !disponivel(conta, sessao)) return;
    if (!Number.isInteger(arquivo?.version) || arquivo.version < versaoArquivo || !Array.isArray(arquivo.document?.slots)) throw Error();
    const local = apiFicha.snapshot();
    const extras = manterCopias ? copiasDivergentes(local, arquivo.document) : [];
    if (extras.length && arquivo.document.slots.length + extras.length > (opcoesSite.maximum ?? 500))
      return informar("As cópias ultrapassariam o limite de fichas. Exporte seu rascunho em JSON.");
    const aviso = !manterCopias ? "Baixar seu rascunho em JSON e abrir a versão que já está na conta?"
      : extras.length ? "Manter as fichas da conta e criar " + extras.length + " cópia(s) das fichas locais diferentes? Exclusões locais não serão aplicadas."
      : "As fichas locais já estão na conta. Carregar a lista da conta sem aplicar exclusões locais?";
    if (!confirm(aviso)) return;
    if (!manterCopias) exportarArquivo(local, "rascunho-da-conta.json");
    if (!apiFicha.atualizarLista(conta, arquivo.document)) return;
    arquivoConfirmado = structuredClone(arquivo.document);
    versaoArquivo = arquivo.version;
    guardarConfirmacao(conta, versaoArquivo, arquivoConfirmado);
    emConflito = falhaDeEnvio = false;
    rascunho = null;
    if (extras.length) apiFicha.copyFrom({ slots: extras });
    else salvarRascunho(conta, null);
    atualizarSincronia();
    renderizarConta();
    if (!extras.length) return informar("Versão da conta carregada.");
    await enviarRascunho();
    if (conta === contaAtiva && !apiFicha.envioPendente()) informar("Cópias recuperadas e sincronizadas.");
  }

  function exportarArquivo(dados, nome = "fichas-da-conta.json") {
    let url = URL.createObjectURL(new Blob([JSON.stringify(dados, null, 2)], { type: "application/json" }));
    (Object.assign(document.createElement("a"), { href: url, download: nome }).click(),
      setTimeout(() => URL.revokeObjectURL(url), 1e3));
  }
  function atualizarUsuario(usuario) {
    if (!usuario || usuario.id !== contaAtiva) return;
    usuarioAtual = usuario;
    const nome = String(usuario.user_metadata?.player_name || "").trim().slice(0, 36);
    if (nome && nome !== window.nexPlayerName) {
      window.nexPlayerName = nome;
      apiFicha.atualizarJogador(nome);
    }
    sincronizarAcesso();
  }
  async function salvarNome(nome) {
    const sessao = geracaoSessao;
    const { data, error } = await cliente.auth.updateUser({ data: { player_name: nome, full_name: nome } });
    if (error || sessao !== geracaoSessao || data.user?.id !== contaAtiva) throw Error();
    atualizarUsuario(data.user);
  }
  async function aplicarSessao(sessao) {
    const novoUsuario = sessao?.user ?? null;
    const mudouUsuario = novoUsuario?.id !== usuarioAtual?.id;
    if (!novoUsuario || (usuarioAtual && mudouUsuario)) guardarConfirmacao(null);
    if (!mudouUsuario && (!novoUsuario || contaAtiva === novoUsuario.id)) {
      if (novoUsuario && novoUsuario !== usuarioAtual) atualizarUsuario(novoUsuario);
      await consultarStatus();
      return;
    }

    const geracaoInicial = ++geracaoSessao;
    clearTimeout(timerEnvio);
    apiFicha.flush();
    voltarAoArquivoLocal();
    arquivoConfirmado = null;
    usuarioAtual = novoUsuario;
    statusSite = undefined;
    administrador = false;
    mensagemConta = "";
    sincronizarAcesso();
    if (janelaConta.open) renderizarConta();
    await consultarStatus();
    if (geracaoInicial !== geracaoSessao) return;

    if (usuarioAtual && (!emManutencao || acessoManutencao)) {
      const [arquivo, salvo] = await Promise.all([
        lerArquivoConta(consultarConta, usuarioAtual.id), lerRascunho(usuarioAtual.id),
      ]);
      if (geracaoInicial !== geracaoSessao) return;
      apiFicha.flush();
      arquivoLocal = apiFicha.snapshot();
      arquivoConfirmado = arquivo.document ? structuredClone(arquivo.document) : null;
      versaoArquivo = arquivo.version;
      if (!arquivo.owner) guardarConfirmacao(usuarioAtual.id, versaoArquivo, arquivoConfirmado);

      ultimaLeitura = Date.now();
      rascunho = salvo;
      // O aparelho pode ter fechado entre a gravação remota e o recebimento da confirmação.
      if (rascunho && iguais(rascunho.data, arquivo.document)) {
        rascunho = null;
        salvarRascunho(usuarioAtual.id, null);
      }
      emConflito = !!rascunho && rascunho.version !== versaoArquivo;
      contaAtiva = usuarioAtual.id;
      window.nexPlayerName = String(usuarioAtual.user_metadata?.player_name || "").trim().slice(0, 36);
      apiFicha.switchTo(contaAtiva, rascunho?.data || arquivo.document || apiFicha.fresh());
      if (emConflito) {
        registrarEvento("conflict");
        informar("Há duas versões. Você pode manter as duas ou exportar o rascunho.");
      } else {
        informar("");
        if (rascunho) enviarRascunho();
      }
    }
    sincronizarAcesso();
    if (janelaConta.open) renderizarConta();
  }
  let modoConta = "login",
    urlPublica = "https://arquivosdeagente.github.io/arquivosdeagentes/",
    arquivoEmDisco = location.protocol === "file:",
    urlAtual = arquivoEmDisco ? urlPublica : location.origin + location.pathname,
    clienteRecuperacao;
  async function solicitarRecuperacao(email) {
    const sdk = await carregarSDK();
    clienteRecuperacao ??= sdk.createClient(configuracao.url, configuracao.key, {
      auth: {
        flowType: "implicit",
        storageKey: "op-recovery-request",
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
    let destino = arquivoEmDisco || urlAtual === urlPublica ? urlPublica + "recuperar.html" : new URL("?painel=recuperar", location.href).href,
      { error: erro } = await clienteRecuperacao.auth.resetPasswordForEmail(email, { redirectTo: destino });
    if (erro) throw erro;
  }
  function painelSeguranca(acaoConta) {
    const seguranca = elemento("details");
    seguranca.className = "op-fichas op-seguranca";
    seguranca.append(acaoConta(elemento("summary", "Acesso e segurança"), "lock", "op-resumo"));
    const retorno = elemento("p");
    retorno.setAttribute("aria-live", "polite");
    const email = usuarioAtual.email;
    const sessao = geracaoSessao;
    const ativo = () => sessao === geracaoSessao && janelaConta.open && seguranca.isConnected;
    async function executar(mensagem, tarefa, sucesso) {
      const botoes = seguranca.querySelectorAll(":scope > button");
      botoes.forEach(botao => botao.disabled = true);
      retorno.textContent = mensagem;
      try {
        await tarefa();
        if (ativo()) retorno.textContent = sucesso;
      } catch (erro) {
        if (ativo()) retorno.textContent = mensagemErro(erro);
      } finally {
        botoes.forEach(botao => botao.disabled = false);
        if (ativo() && seguranca.open) retorno.scrollIntoView({ block: "nearest" });
      }
    }
    if (email) {
      const endereco = elemento("span", "E-mail oculto");
      let visivel = false;
      const exibir = botaoAcao("Mostrar", () => mostrarEmail(!visivel));
      function mostrarEmail(mostrar) {
        visivel = mostrar;
        endereco.textContent = mostrar ? email : "E-mail oculto";
        exibir.textContent = mostrar ? "Ocultar" : "Mostrar";
        exibir.setAttribute("aria-label", exibir.textContent + " e-mail");
      }
      mostrarEmail(false);
      const linha = elemento("div");
      linha.className = "op-email";
      linha.append(endereco, exibir);
      seguranca.append(linha);
      seguranca.ontoggle = () => {
        if (!seguranca.open) mostrarEmail(false);
      };
      seguranca.append(botaoAcao("Redefinir senha por e-mail", async () => {
        if (!ativo() || usuarioAtual.email !== email) return;
        await executar("Enviando link…", () => solicitarRecuperacao(email),
          "Confira seu e-mail e a pasta de spam para encontrar o link de redefinição.");
      }));
    }
    seguranca.append(botaoAcao("Sair dos outros dispositivos", async () => {
      if (!ativo() || !confirm("Encerrar as outras sessões? Você continuará conectado neste navegador. Alterações não sincronizadas em outros dispositivos podem ser perdidas.")) return;
      await executar("Encerrando outras sessões…", async () => {
        const { error } = await cliente.auth.signOut({ scope: "others" });
        if (error) throw error;
      }, "As outras sessões vão expirar. Você continua conectado aqui.");
    }), retorno);
    return seguranca;
  }
  function renderizarConta() {
    let emailAnterior = janelaConta.open ? janelaConta.querySelector("input[type=email]")?.value : "";
    usuarioAtual && (modoConta = "login");
    let cadastro = modoConta === "signup",
      recuperacao = modoConta === "recovery";
    janelaConta.querySelector(".op-perfil")?.liberarFoto();
    janelaConta.replaceChildren();
    let fecharConta = botaoAcao("", () => janelaConta.close());
    ((fecharConta.innerHTML = iconeConta("close")), fecharConta.setAttribute("aria-label", "Fechar"), (fecharConta.className = "op-close"));
    let titulo = elemento("h2", usuarioAtual ? "Minha conta" : recuperacao ? "Recuperar senha" : cadastro ? "Criar conta" : "Entrar na conta");
    titulo.id = "op-account-title";
    janelaConta.classList.toggle("auth-view", !usuarioAtual);
    let cabecalho = elemento("div");
    ((cabecalho.className = "window-heading"), cabecalho.append(titulo, fecharConta), janelaConta.append(cabecalho));
    let conteudo = elemento("section"),
      retorno = elemento("p", mensagemConta);
    if ((retorno.setAttribute("role", "status"), janelaConta.append(conteudo, retorno), !usuarioAtual)) {
      let adicionarLink = function (rotulo, modo) {
          links.append(
            botaoAcao(rotulo, () => {
              formulario.querySelector("button[type=submit]:disabled") ||
                ((modoConta = modo),
                (mensagemConta = ""),
                renderizarConta(),
                janelaConta
                  .querySelector("input[autocomplete=nickname], input[type=email], .op-auth-links button")
                  ?.focus());
            }),
          );
        },
        formulario = elemento("form"),
        campoEmail = Object.assign(elemento("input"), {
          type: "email",
          required: true,
          autocomplete: "email",
          maxLength: 254,
        });
      campoEmail.placeholder = "seu@email.com";
      campoEmail.value = emailAnterior || "";
      let rotuloEmail = elemento("label", "E-mail");
      rotuloEmail.append(campoEmail);
      let links = elemento("div");
      if (
        ((links.className = "op-auth-links"),
        cadastro || recuperacao
          ? adicionarLink(recuperacao ? "Voltar para entrar" : "Entrar", "login")
          : (adicionarLink("Esqueceu sua senha?", "recovery"), adicionarLink("Cadastre-se", "signup")),
        recuperacao)
      ) {
        let enviarLink = elemento("button", "Enviar link de recuperação");
        ((enviarLink.type = "submit"),
          formulario.append(
            elemento("p", "Informe o e-mail da sua conta para receber o link de redefinição de senha."),
            rotuloEmail,
            enviarLink,
            links,
          ),
          formulario.addEventListener("submit", async (evento) => {
            if ((evento.preventDefault(), !enviarLink.disabled)) {
              ((enviarLink.disabled = true), (campoEmail.readOnly = true), informar("Solicitando link…"));
              try {
                (await solicitarRecuperacao(campoEmail.value.trim()),
                  janelaConta.open &&
                    formulario.isConnected &&
                    informar(
                      "Se houver uma conta com esse e-mail, você receberá um link para redefinir a senha.",
                    ));
              } catch (erro) {
                janelaConta.open && formulario.isConnected && informar(mensagemErro(erro));
              } finally {
                ((enviarLink.disabled = false), (campoEmail.readOnly = false));
              }
            }
          }),
          conteudo.append(formulario));
        return;
      }
      if (cadastro && (emManutencao || opcoesSite.signup === false)) {
        conteudo.append(elemento("p", "Novos cadastros estão temporariamente indisponíveis."), links);
        return;
      }
      let senha = Object.assign(elemento("input"), {
          type: "password",
          required: true,
          autocomplete: cadastro ? "new-password" : "current-password",
          minLength: cadastro ? 8 : 1,
          maxLength: 128,
        }),
        campoSenha = elemento("div");
      ((campoSenha.className = "op-password"), (senha.id = "op-password"));
      senha.placeholder = cadastro ? "8 ou mais caracteres" : "Sua senha";
      let rotuloSenha = elemento("label", "Senha");
      rotuloSenha.htmlFor = senha.id;
      let alternarSenha = elemento("button");
      ((alternarSenha.type = "button"), alternarSenha.setAttribute("aria-controls", senha.id));
      let mostrarSenha = (visivel) => {
        ((senha.type = visivel ? "text" : "password"),
          (alternarSenha.textContent = visivel ? "Ocultar" : "Mostrar"),
          alternarSenha.setAttribute("aria-label", alternarSenha.textContent + " senha"));
      };
      (mostrarSenha(false), alternarSenha.addEventListener("click", () => mostrarSenha(senha.type === "password")), campoSenha.append(rotuloSenha, senha, alternarSenha));
      let enviar = elemento("button", cadastro ? "Criar conta" : "Entrar");
      if (cadastro) {
        senhaNova.configurar(senha);
        let ajuda = elemento("small", senhaNova.ajuda + " Enviaremos a confirmação por e-mail.");
        ((ajuda.id = "op-password-help"), senha.setAttribute("aria-describedby", ajuda.id), campoSenha.append(ajuda));
      }
      const playerField = elemento("label", "Nome do jogador"),
        playerInput = Object.assign(elemento("input"), {
          required: true,
          maxLength: 36,
          autocomplete: "nickname",
          placeholder: "Seu nome ou apelido",
          pattern: ".*[^ ]+.*",
        });
      if (cadastro) {
        playerField.append(playerInput);
        formulario.append(playerField);
      }
      if (!cadastro) {
        let forgot = links.firstElementChild;
        forgot.className = "forgot";
        campoSenha.append(forgot);
      }
      links.prepend(document.createTextNode(cadastro ? "Já tem uma conta? " : "Ainda não tem conta? "));
      ((enviar.type = "submit"),
        formulario.append(rotuloEmail, campoSenha, enviar, links),
        formulario.addEventListener("submit", async (evento) => {
          if ((evento.preventDefault(), enviar.disabled)) return;
          const playerName = playerInput.value.trim();
          if (cadastro && !playerName) return informar("Informe o nome do jogador.");
          if (cadastro && !senhaNova.validar(senha)) return senha.reportValidity();
          ((enviar.disabled = true), (campoEmail.readOnly = true), mostrarSenha(false));
          const email = campoEmail.value.trim();
          const credenciais = { email, password: senha.value };
          informar(cadastro ? "Solicitando cadastro…" : "Entrando…");
          try {
            const db = await obterCliente();
            if (!janelaConta.open || !formulario.isConnected) return;
            if (cadastro) {
              if (!opcoesSite.signup) {
                if ((await consultarStatus(), !janelaConta.open || !formulario.isConnected || modoConta !== "signup")) return;
                if (!opcoesSite.signup || emManutencao) {
                  informar("Não foi possível iniciar o cadastro. Tente novamente mais tarde.");
                  return;
                }
              }
              const { data: dados, error: erro } = await db.auth.signUp({
                ...credenciais,
                options: {
                  emailRedirectTo: urlAtual,
                  data: { player_name: playerName, full_name: playerName },
                },
              });
              if (erro) throw erro;
              if (dados.session) return await enfileirarSessao(dados.session);
              if (!janelaConta.open || !formulario.isConnected) return;
              (informar(
                "Se o endereço puder ser cadastrado, você receberá um link para confirmar. Confira também o spam. Depois, volte para entrar.",
              ),
                playerField.remove(),
                campoSenha.remove(),
                enviar.remove());
              let reenviar = botaoAcao("Reenviar confirmação", async () => {
                let { error: falha } = await cliente.auth.resend({
                  type: "signup",
                  email: email,
                  options: { emailRedirectTo: urlAtual },
                });
                if (falha) throw falha;
                formulario.isConnected && informar("Se a confirmação estiver pendente, confira seu e-mail.");
              });
              formulario.insertBefore(reenviar, links);
            } else {
              const { error: erro, data: dados } = await db.auth.signInWithPassword(credenciais);
              if (erro) throw erro;
              await enfileirarSessao(dados.session);
            }
          } catch (erro) {
            informar(mensagemErro(erro));
          } finally {
            ((senha.value = ""), (credenciais.password = ""), (campoEmail.readOnly = !enviar.isConnected), (enviar.disabled = false));
          }
        }),
        conteudo.append(formulario));
      return;
    }
    function acaoConta(elemento, icone, classe) {
      elemento.className = classe;
      elemento.insertAdjacentHTML("afterbegin", iconeConta(icone));
      if (icone !== "logout") elemento.insertAdjacentHTML("beforeend", iconeConta("arrow"));
      return elemento;
    }
    const perfil = contaAtiva && obterPerfil();
    if (perfil) {
      const editar = botaoAcao("", () => {
        const editor = editorPerfil(perfil, salvarNome);
        for (const grupo of conteudo.querySelectorAll("details[open]")) grupo.open = false;
        const voltar = botaoAcao("Voltar", () => {
          if (editor.getAttribute("aria-busy") === "true") return;
          if (editor.querySelector("button[type=submit]:enabled") && !confirm("Descartar as alterações do perfil?")) return;
          editor.liberarFoto();
          area.remove();
          conteudo.hidden = false;
          titulo.textContent = "Minha conta";
          atualizarResumo();
          editar.focus();
        });
        voltar.className = "op-voltar";
        conteudo.hidden = true;
        titulo.textContent = "Editar perfil";
        informar("");
        const area = elemento("section");
        area.className = "op-edicao";
        area.append(editor, voltar);
        conteudo.after(area);
        janelaConta.scrollTop = 0;
        editor.querySelector(".op-avatar").focus({ preventScroll: true });
      });
      editar.className = "op-identidade";
      const retrato = elemento("span");
      retrato.className = "op-retrato";
      const nome = elemento("strong");
      const dados = elemento("span");
      dados.append(nome, elemento("small", "Editar perfil"));
      editar.append(retrato, dados);
      editar.insertAdjacentHTML("beforeend", iconeConta("arrow"));
      function atualizarResumo() {
        nome.textContent = perfil.nome;
        retrato.textContent = Array.from(perfil.nome)[0]?.toUpperCase() || "";
        if (perfil.foto) {
          const foto = new Image();
          foto.alt = "";
          foto.src = perfil.foto;
          retrato.replaceChildren(foto);
        }
      }
      atualizarResumo();
      conteudo.append(editar);
    }
    else if (!emManutencao && statusSite === null) conteudo.append(elemento("p", "Não foi possível carregar o perfil."));
    const fichas = elemento("details");
    fichas.className = "op-fichas";
    fichas.append(acaoConta(elemento("summary", "Fichas e sincronização"), "files", "op-resumo"));
    fichas.ontoggle = () => {
      if (fichas.open && janelaConta.open) fichas.scrollIntoView({ block: "nearest", behavior: "instant" });
    };
    if (contaAtiva) {
      const dica = elemento("p", emConflito
        ? "Outro dispositivo salvou uma versão diferente. Mantenha as duas ou exporte seu rascunho."
        : "Salvamento automático ativo. Use a mesma conta no site e no aplicativo para sincronizar suas fichas.");
      dica.style.cssText = "margin:var(--sp-2) var(--sp-2) var(--sp-3);font:var(--font-hint);color:var(--muted)";
      fichas.append(dica);
      fichas.open = emConflito || (emManutencao && !acessoManutencao && !!rascunho);
      conteudo.append(fichas);
    }
    const seguranca = painelSeguranca(acaoConta);
    fichas.name = seguranca.name = "op-opcoes";
    conteudo.append(seguranca);
    (administrador &&
        emManutencao &&
        (acessoManutencao
          ? conteudo.append(
              botaoAcao("Reabrir site", async () => {
                if (!confirm("Encerrar a manutenção e liberar o acesso para todos?")) return;
                let { data: resultado, error: erro } = await cliente.rpc("op_dev", { op: "reopen", p: {} });
                if (erro || !resultado?.ok)
                  return informar(
                    resultado?.error ||
                      "Não foi possível reabrir. Confira a permissão de manutenção e o segundo fator na Central DEV.",
                  );
                (await revalidarSessao(),
                  informar(
                    emManutencao
                      ? "A manutenção continua ativa. Verifique a Central DEV."
                      : "Site reaberto para todos.",
                  ));
              }),
            )
          : conteudo.append(elemento("p", "Para reabrir o site, entre na Central DEV e confirme o segundo fator."))),
      administrador &&
        conteudo.append(
          acaoConta(botaoAcao("Central DEV", async () => {
            if ((apiFicha.flush(), await enviarRascunho(), rascunho)) return informar("Resolva a sincronização antes de sair.");
            try {
              let estilo = getComputedStyle(document.documentElement);
              sessionStorage.setItem(
                "op-palette",
                JSON.stringify(["--accent", "--accent-hi"].map((variavel) => estilo.getPropertyValue(variavel).trim())),
              );
            } catch {}
            location.assign(emManutencao ? "?painel=dev#plan" : "?painel=dev");
          }), "settings", "op-central"),
        ),
      opcoesSite.reports &&
        !emManutencao &&
        (contaAtiva ? fichas : conteudo).append(
          botaoAcao("Denunciar ficha pública", async () => {
            let codigo = prompt("Código público da ficha")?.trim().toUpperCase();
            if (!codigo) return;
            let descricao = prompt("Descreva o problema (5 a 1000 caracteres)")?.trim();
            if (descricao) {
              if (!/^[A-Z0-9]{10}$/.test(codigo) || descricao.length < 5 || descricao.length > 1e3)
                return informar("Confira o código e a descrição.");
              try {
                (await consultarConta("event", { event_name: "report", details: { code: codigo, reason: descricao } }),
                  informar("Denúncia enviada para análise."));
              } catch {
                informar("Confira se a ficha é pública e se já existe uma denúncia sua em aberto.");
              }
            }
          }),
        ),
      contaAtiva &&
        fichas.append(
          botaoAcao("Uso da conta e sincronização", () => {
            let tamanho = (new Blob([JSON.stringify(apiFicha.snapshot())]).size / 1e6).toLocaleString("pt-BR", {
              maximumFractionDigits: 3,
            });
            informar(
              "Arquivo local ≈ " +
                tamanho +
                " MB (limite de envio de 6 MB) • Versão " +
                versaoArquivo +
                " • " +
                (emConflito ? "Conflito" : rascunho ? "Envio pendente" : "Sem envios pendentes") +
                " • " +
                (navigator.onLine ? "Conectado" : "Offline"),
            );
          }),
        ),
      contaAtiva && emManutencao && !acessoManutencao
        ? rascunho && fichas.append(botaoAcao("Exportar rascunho", () => exportarArquivo(apiFicha.snapshot(), "rascunho-da-conta.json")))
        : contaAtiva &&
          (arquivoLocal?.slots.length &&
            fichas.append(
              botaoAcao("Copiar fichas deste navegador para a conta", () => {
                if (arquivoLocal) {
                  if (opcoesSite.maximum && arquivoLocal.slots.length + apiFicha.snapshot().slots.length > opcoesSite.maximum)
                    return informar("A cópia excederia o limite de fichas da conta.");
                  if (confirm("Copiar as fichas locais para a conta sem apagar os originais?")) {
                    let quantidade = apiFicha.copyFrom(arquivoLocal);
                    informar(quantidade + " ficha(s) copiada(s).");
                  }
                }
              }),
            ),
          !emConflito && fichas.append(
            botaoAcao("Sincronizar agora", async () => {
              if (!navigator.onLine) return informar("Sem conexão. Tentaremos novamente quando a internet voltar.");
              apiFicha.flush();
              informar("Sincronizando…");
              const conta = contaAtiva;
              const ok = await apiFicha.atualizarConta(conta);
              if (conta === contaAtiva && !apiFicha.envioPendente())
                informar(ok ? "Fichas sincronizadas com a conta." : "Volte à lista de fichas e tente novamente.");
            }),
          ),
          apiFicha.agents().length && fichas.append(botaoAcao("Exportar fichas da conta", () => exportarArquivo(apiFicha.snapshot()))),
          emConflito &&
            fichas.append(
              botaoAcao("Manter as duas versões", () => recuperarConflito(true)),
              botaoAcao("Exportar rascunho e carregar versão da conta", () => recuperarConflito(false)),
            )),
      emManutencao && !acessoManutencao && conteudo.append(elemento("p", "O site está em manutenção.")),
      conteudo.append(
        acaoConta(botaoAcao("Sair da conta", async () => {
          if ((apiFicha.flush(), await enviarRascunho(), rascunho))
            return informar(
              "Ainda há alterações não enviadas. Exporte o JSON e resolva a sincronização antes de sair.",
            );
          let { error: erro } = await cliente.auth.signOut({ scope: "local" });
          if (erro) throw erro;
          (await enfileirarSessao(null), informar("Você saiu da conta."));
        }), "logout", "op-sair"),
      ));
  }
  function abrirConta() {
    renderizarConta();
    if (!janelaConta.open) janelaConta.showModal();
    janelaConta.scrollTop = 0;
    obterCliente().catch(erro => {
      if (janelaConta.open) informar(mensagemErro(erro));
    });
  }
  janelaConta.addEventListener("close", () => {
    if (!janelaConta.open) janelaConta.querySelector(".op-perfil")?.liberarFoto();
    const senha = janelaConta.querySelector("#op-password");
    if (senha) senha.value = "";
    modoConta = "login";
    if (!usuarioAtual) mensagemConta = "";
  });
  window.addEventListener("account-open", evento => {
    evento.preventDefault();
    modoConta = evento.detail?.signup === true ? "signup" : "login";
    abrirConta();
    if (evento.detail?.editar) janelaConta.querySelector(".op-identidade")?.click();
  });
  botaoConta.addEventListener("click", abrirConta);
  acoesManutencao.append(
    botaoAcao("Verificar disponibilidade", async () => {
      statusManutencao.textContent = "Verificando…";
      try {
        await revalidarSessao();
        statusManutencao.textContent = "Última verificação • " + new Date().toLocaleTimeString("pt-BR");
      } catch {
        statusManutencao.textContent = "Falha na conexão. Tente novamente.";
      }
    }),
    botaoAcao("Acesso administrativo", abrirConta),
  );

  function restaurarConta() {
    return obterCliente().catch(() => consultarStatus());
  }
  // Só a listagem depende da restauração remota. O portal continua utilizável.
  async function concluirRestauracao() {
    await obterCliente();
    await sessaoInicial;
    await filaSessoes;
    if (usuarioAtual && !contaAtiva && (!emManutencao || acessoManutencao)) {
      await revalidarSessao();
      if (usuarioAtual && !contaAtiva) throw Error("Arquivo da conta indisponível.");
    }
  }
  apiFicha.arquivoPendente = () => !contaAtiva && (!!usuarioAtual || precisaSessao());
  apiFicha.aguardarArquivo = async ({ atualizar = false } = {}) => {
    const restaurar = apiFicha.arquivoPendente();
    if (!restaurar && (!atualizar || !contaAtiva)) return;
    let limite;
    const prazo = new Promise((_, rejeitar) => {
      limite = setTimeout(() => rejeitar(Error("Tempo esgotado ao recuperar as fichas.")), 15000);
    });
    try {
      await Promise.race([restaurar ? concluirRestauracao() : sincronizarLista(3000), prazo]);
    } finally {
      clearTimeout(limite);
    }
  };
  if (precisaSessao()) restaurarConta().catch(() => {});
  else {
    guardarConfirmacao(null);
    consultarStatus().catch(() => {});
  }
  if (location.hash === "#conta") abrirConta();
  // Outra aba pode entrar enquanto o visitante continua no portal sem SDK.
  window.addEventListener("storage", evento => {
    if (!cliente && evento.key === configuracao.storageKey && evento.newValue) restaurarConta().catch(() => {});
  });

  async function revalidarSessao() {
    if (!cliente && precisaSessao()) return restaurarConta();
    await consultarStatus();
    if (contaAtiva && !emManutencao && rascunho && !emConflito) await enviarRascunho();
    if (usuarioAtual && !contaAtiva && (!emManutencao || acessoManutencao)) {
      const { data } = await cliente.auth.getSession();
      if (data.session) await enfileirarSessao(data.session);
    }
  }
  function verificarAtualizacao() {
    if (document.hidden || !navigator.onLine) return;
    let intervalo = emManutencao || rascunho ? 3e4 : 12e4;
    Date.now() - ultimaConsulta >= intervalo && revalidarSessao().catch(() => {});
  }
  setInterval(() => {
    verificarAtualizacao();
    sincronizarLista(30000);
  }, 15000);
  addEventListener("online", () => revalidarSessao().then(() => sincronizarLista()).catch(() => {}));
  addEventListener("focus", () => sincronizarLista(1500));
  addEventListener("pageshow", evento => { if (evento.persisted) sincronizarLista(); });
  addEventListener("agent-close", () => queueMicrotask(() => sincronizarLista(3000)));
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") {
      if (contaAtiva) {
        apiFicha.flush();
        enviarRascunho();
      }
      return;
    }
    if (Date.now() - ultimaConsulta >= 30000) {
      revalidarSessao().then(() => sincronizarLista()).catch(() => {});
    } else if (rascunho && !emManutencao) enviarRascunho();
    else sincronizarLista();
  });
}
