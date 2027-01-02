// Servidores do Pages podem dar datas diferentes ao mesmo arquivo.
// Use a versão dos módulos para ignorar réplicas antigas e evitar recargas em ciclo.
function acompanharPublicacoes(arquivo) {
  if (window !== window.top || !/^https?:$/.test(location.protocol)) return;
  const inicio = document.querySelector('script[src^="nex/js/inicio.js?v="]');
  if (!inicio) return;
  const atual = new URL(inicio.src).searchParams.get("v");
  const url = new URL(location.href);
  const recebida = url.searchParams.get("publicacao");
  if (recebida) {
    url.searchParams.delete("publicacao");
    history.replaceState(history.state, "", url);
  }
  // A resposta pode chegar depois de o jogador ter saído do início.
  const portal = document.querySelector("#portal");
  const noInicio = () => !portal.hidden && !portal.classList.contains("sobre-arquivo");
  let verificando = false;
  async function verificar(renovarCache = false) {
    if (verificando || !noInicio() || document.hidden || !navigator.onLine) return;
    verificando = true;
    try {
      // Revalidar a URL normal também atualiza a cópia usada na próxima abertura.
      // Nunca enviar os parâmetros de autenticação na consulta de versão.
      const consulta = new URL(renovarCache ? location.pathname : "index.html", location.href);
      if (!renovarCache) consulta.searchParams.set("verificar", Math.floor(Date.now() / 60000));
      const resposta = await fetch(consulta, {
        cache: renovarCache ? "reload" : "no-store", redirect: "error", signal: AbortSignal.timeout(10000),
      });
      if (!resposta.ok) return;
      const html = await resposta.text();
      const publicada = html.match(/src=["']nex\/js\/inicio\.js\?v=(\d+-\d+)["']/)?.[1];
      if (!publicada || publicada === recebida || publicada.localeCompare(atual, "pt-BR", { numeric: true }) <= 0) return;
      if (!noInicio() || document.hidden || !navigator.onLine || document.querySelector('dialog[open], [aria-busy="true"]') ||
          document.activeElement?.matches('input, textarea, select, [contenteditable=true]') ||
          arquivo.editandoFicha() || arquivo.envioPendente?.()) return;

      const destino = new URL(location.href);
      destino.searchParams.set("publicacao", publicada);
      location.replace(destino);
    } catch {
      // Uma interrupção da rede não deve tirar o jogador da mesa.
    } finally {
      verificando = false;
    }
  }
  const entrada = performance.getEntriesByType("navigation")[0];
  if (recebida || entrada?.transferSize === 0 || entrada?.deliveryType === "cache") {
    arquivo.ready.then(() => verificar(true));
  }
  window.addEventListener("pageshow", evento => {
    if (evento.persisted) verificar(true);
  });
  setInterval(verificar, 60000);
  document.addEventListener("visibilitychange", () => verificar());
  window.addEventListener("online", () => verificar());
}

function iniciarPortal(cabecalho, carregar) {
  const { paginaInicial, icone, atualizarHtml, botao, escapar, menu: menuLateral } = cabecalho;
  const movimentoReduzido = matchMedia("(prefers-reduced-motion: reduce)");
  let apiFicha, dialogos, liberar;
  const pronto = new Promise(resolve => { liberar = resolve; });
  const buscar = seletor => document.querySelector(seletor);
  const portal = buscar("#portal");
  const arquivo = buscar("#archive");
  portal.classList.toggle("still", document.documentElement.hasAttribute("data-sem-efeitos"));
  portal.innerHTML = paginaInicial();
  portal.querySelector('header nav [data-route="home"]').setAttribute("aria-current", "page");
  const lema = animarLema(buscar("#motto"), movimentoReduzido);
  const painel = buscar("#panel");
  function conectar(api, janelas) {
    dialogos = janelas;
    painel.addEventListener("cancel", dialogos.cancelar);
    acompanharPublicacoes(api);
    api.ready.then(() => {
      apiFicha = api;
      atualizarContinuacao();
      liberar();
    });
  }
  const chaveVisitante = "portal-guest";
  let sessao = {};
  let preferencias = {};
  let revisaoPerfil = 0;
  let contaAtiva;
  let trocasConta = 0;
  let perfilPronto = false;
  let audio;

  function preferenciasLocais() {
    try {
      return JSON.parse(localStorage.getItem(chaveVisitante)) || {};
    } catch {
      return {};
    }
  }

  // A ação é a mesma no portal e no arquivo, inclusive quando o botão muda de seção.
  function opcaoImportacao(acao, descricao) {
    const origem = arquivo.querySelector('button[data-a="' + acao + '"]');
    const titulo = escapar(origem.getAttribute("aria-label"));
    const simbolo = origem.querySelector("svg").outerHTML;
    return botao(acao, `<span class="chip">${simbolo}</span>
      <span class="txt"><b>${titulo}</b><small>${escapar(descricao)}</small></span>${icone("arrow")}`);
  }

  const rotuloSom = () => audio ? "Desativar som ambiente" : "Ativar som ambiente";
  const conteudoSom = comIcone => (comIcone ? icone(audio ? "on" : "sound") : "") + rotuloSom();
  function atualizarSom() {
    const controle = buscar("#portal .audio");
    controle.innerHTML = icone(audio ? "on" : "sound");
    controle.title = rotuloSom();
    controle.setAttribute("aria-label", controle.title);
    controle.setAttribute("aria-pressed", String(Boolean(audio)));
  }
  function alternarSom() {
    if (audio) {
      lema.ligarRuido(null);
      audio.close();
      audio = null;
    } else {
      audio = new AudioContext();
      lema.ligarRuido(audio);
      let w = audio.createGain();
      (w.gain.setValueAtTime(0, audio.currentTime),
        w.gain.linearRampToValueAtTime(0.024, audio.currentTime + 2),
        w.connect(audio.destination));
      for (let y of [55, 82.41, 110.3]) {
        let M = audio.createOscillator();
        ((M.frequency.value = y), M.connect(w), M.start());
      }
    }
    atualizarSom();
  }
  atualizarSom();
  function abrirPainel(titulo, conteudo) {
    if (titulo !== "Menu") menu.setAttribute("aria-expanded", "false");
    (dialogos?.interromperSaida(painel),
      (painel.className = titulo === "Menu" ? "side" : ""),
      (painel.scrollTop = 0),
      (painel.innerHTML = `<div class="panelHeading window-heading">
  <h2 id="panelTitle">${titulo}</h2>
  <button type="button" data-route="close" aria-label="Fechar">${icone("close")}</button>
</div>${conteudo}<p role="alert"></p>`),
      painel.open ? painel.querySelector("[data-route=close]").focus({ preventScroll: !0 }) : painel.showModal());
  }
  function identidade() {
    const meta = sessao.user?.user_metadata || {};
    const nome = String(meta.player_name || preferencias.displayName || meta.full_name || meta.name || sessao.user?.email?.split("@")[0] || "Conta").trim().slice(0, 36) || "Conta";
    const foto = preferencias.photo ?? meta.avatar_url;
    return { nome, foto: /^data:image\//.test(foto) ? foto : "" };
  }
  function obterPerfil() {
    if (!contaAtiva || !perfilPronto || sessao.blocked) return null;
    const conta = contaAtiva;
    let revisao = revisaoPerfil;
    return {
      ...identidade(),
      async salvarFoto(photo) {
        if (conta !== contaAtiva || revisao !== revisaoPerfil || sessao.blocked) throw Error();
        await salvarPreferencias({ photo });
        revisao = revisaoPerfil;
      },
    };
  }
  const continuar = document.createElement("button");
  continuar.type = "button";
  continuar.id = "retomarAgente";
  continuar.dataset.route = "retomar";
  continuar.hidden = true;
  portal.querySelector(".ctas").after(continuar);
  function atualizarContinuacao() {
    const ultima = apiFicha?.ultimaFicha();
    continuar.hidden = !ultima;
    continuar.textContent = ultima ? "Continuar · " + (ultima.personagem?.trim() || "Agente sem nome") : "";
    continuar.dataset.id = ultima?.id || "";
  }
  function renderizarPortal() {
    atualizarContinuacao();
    const { user: usuario, status } = sessao;
    const { nome, foto } = identidade();
    const conteudo = usuario
      ? `<span>${foto ? `<img src="${escapar(foto)}" alt="">` : escapar(Array.from(nome)[0])}</span><b>${escapar(nome)}</b>${icone("arrow")}`
      : icone("user") + "Entrar";
    const cadastro = !usuario && status?.settings.signup ? botao("signup", "Criar conta", "primary") : "";
    atualizarHtml(buscar("#identity"), botao("account", conteudo, usuario ? "profile" : "") + cadastro);
    const botaoArquivo = buscar("#op-account-open");
    if (botaoArquivo) {
      atualizarHtml(botaoArquivo, conteudo);
      botaoArquivo.classList.toggle("profile", !!usuario);
    }
    for (const botao of [buscar('#identity [data-route="account"]'), botaoArquivo]) {
      if (usuario) botao?.setAttribute("aria-label", "Minha conta");
      else botao?.removeAttribute("aria-label");
    }
    let nivelServico = !status || !navigator.onLine ? 0 : status.maintenance ? 4 : status.plan ? 3 : status.slow ? 2 : 1;
    ((buscar("#health").textContent = [
      "Status indisponível",
      "Operacional",
      "Instabilidade",
      "Manutenção programada",
      "Em manutenção",
    ][nivelServico]),
      buscar("#health").style.setProperty("--led", ["gray", "#6fbd87", "#dfc353", "#d78339", "#ce4343"][nivelServico]),
      (buscar(".version").textContent = status?.settings.version ? "Versão " + status.settings.version : ""));
    let tiposAviso = {
      news: "Novidade",
      fix: "Correção",
      update: "Atualização",
      maintenance: "Manutenção",
      scheduled: "Manutenção programada",
      emergency: "Urgente",
    };
    (atualizarHtml(
      buscar("#updates"),
      status
        ? (status.notices || [])
            .filter((de) => de.global)
            .map(
              (de) =>
                `<article><small>${de.pinned ? "★ Destaque · " : ""}${tiposAviso[de.kind] || "Comunicado"} · ${new Date(de.starts).toLocaleDateString("pt-BR")}</small><strong>${escapar(de.title)}</strong>${escapar(de.body)}</article>`,
            )
            .join("")
        : status === null
          ? "Comunicados indisponíveis."
          : "",
    ),
      portal.classList.toggle("still", !!preferencias.still),
      arquivo.classList.toggle("still", !!preferencias.still));
    lema.sincronizar();
  }
  function atualizarSessao({ detail }) {
    sessao = detail;
    const id = sessao.user?.id;
    lema.definirDev(Boolean(id) && sessao.status?.dev === true);
    if (id !== contaAtiva || sessao.blocked) {
      painel.close();
      if (audio) alternarSom();
      preferencias = {};
      revisaoPerfil = 0;
      perfilPronto = false;
    }
    if (id !== contaAtiva) trocasConta++;
    contaAtiva = id;
    // Uma consulta em segundo plano não deve substituir um formulário aberto.
    const podeAtualizar = !painel.open || !perfilPronto;
    if (!contaAtiva) {
      if (podeAtualizar) preferencias = preferenciasLocais();
      perfilPronto = true;
    } else if (podeAtualizar && sessao.status && !sessao.blocked) {
      const dados = sessao.status.home;
      if ((dados?.revision || 0) >= revisaoPerfil) {
        revisaoPerfil = dados?.revision || 0;
        preferencias = dados?.content || {};
        perfilPronto = true;
      }
    }
    renderizarPortal();
  }

  addEventListener("portal-state", atualizarSessao);
  addEventListener("arquivo-atualizado", atualizarContinuacao);
  addEventListener("offline", renderizarPortal);
  addEventListener("agent-open", () => {
    arquivo.inert = false;
    portal.hidden = true;
  });
  function mostrarInicio() {
    atualizarContinuacao();
    ((arquivo.inert = !0), (portal.hidden = !1), (portal.scrollTop = 0));
  }
  buscar("#goHome").onclick = () => {
    mostrarInicio();
    buscar("#portal .brand").focus({ preventScroll: true });
  };
  arquivo.inert = true;
  // A navegação do arquivo usa as mesmas ações do portal e mantém um único botão Início.
  const menuFichas = arquivo.querySelector(".archive-masthead nav");
  for (const origem of portal.querySelectorAll('header nav button:not([data-route="home"])')) {
    const atalho = origem.cloneNode(true);
    if (atalho.dataset.route === "files") {
      atalho.setAttribute("aria-current", "page");
      atalho.onclick = () => {
        buscar("#archiveTitle").focus({ preventScroll: true });
        arquivo.scrollTo({ top: 0, behavior: movimentoReduzido.matches || preferencias.still ? "instant" : "smooth" });
      };
    } else if (["books", "settings"].includes(atalho.dataset.route)) {
      atalho.onclick = () => {
        // O diálogo continua no portal, sem mudar a página atrás dele.
        portal.classList.add("sobre-arquivo");
        portal.hidden = false;
        function voltarAoArquivo() {
          if (painel.open) return;
          painel.removeEventListener("close", voltarAoArquivo);
          portal.hidden = true;
          portal.classList.remove("sobre-arquivo");
          if (!arquivo.hidden) atalho.focus({ preventScroll: true });
        }
        painel.addEventListener("close", voltarAoArquivo);
        origem.click();
        if (!painel.open) voltarAoArquivo();
      };
    } else if (!atalho.disabled) atalho.onclick = () => {
      mostrarInicio();
      origem.click();
    };
    menuFichas.append(atalho);
  }
  async function salvarPreferencias(alteracoes) {
    if (!perfilPronto) throw Error();
    if (contaAtiva) {
      const contaInicial = contaAtiva;
      const payload = { ...preferencias, ...alteracoes };
      const { data, error } = await sessao.db.rpc("op_home_save", { expected: revisaoPerfil, payload });
      if (error || contaAtiva !== contaInicial) throw Error();
      revisaoPerfil = data;
      preferencias = payload;
    } else {
      const gravar = () => {
        const atual = { ...preferenciasLocais(), ...alteracoes };
        localStorage.setItem(chaveVisitante, JSON.stringify(atual));
        return atual;
      };
      const locais = navigator.locks ? await navigator.locks.request(chaveVisitante, gravar) : gravar();
      if (contaAtiva) return;
      preferencias = locais;
    }
    renderizarPortal();
  }
  async function salvarEfeitos(campo) {
    campo.disabled = true;
    try {
      await salvarPreferencias({ still: !campo.checked });
      if (campo.isConnected) painel.close();
    } catch {
      if (!campo.isConnected) return;
      campo.checked = !preferencias.still;
      campo.disabled = false;
      const aviso = painel.querySelector("[role=alert]");
      aviso.textContent = "Não foi possível salvar. Verifique a conexão e recarregue para sincronizar.";
      aviso.scrollIntoView({ block: "nearest" });
    }
  }
  const esperaVisual = 180;
  const titulos = {
    retomar: "Abrir ficha", books: "Biblioteca", files: "Minhas Fichas", new: "Criar personagem", import: "Importar ficha",
    account: "Entrar", signup: "Criar conta", guia: "Como jogar", terms: "Termos de uso", privacy: "Política de privacidade", credits: "Créditos",
  };
  const atalhoPrevio = '<div class="prev-atalho"><i class="prev-foto"></i><i></i><i></i></div>';
  const recursosPrevios = '<div class="prev-recursos"><i></i><i></i><i></i></div>';

  // Preparar só os recursos usados na lista. O editor continua sob demanda.
  async function prepararFontesArquivo() {
    if (document.documentElement.classList.contains("leitura-fonte")) return;
    const fontes = ['700 18px "Special Elite"', '400 14px "Courier Prime"', '700 14px "Courier Prime"'];
    const pendentes = fontes.filter(fonte => !document.fonts.check(fonte));
    if (!pendentes.length) return;
    // Se a fonte ficar indisponível, manter a tipografia de reserva nesta visita.
    let limite;
    const prazo = new Promise(resolve => { limite = setTimeout(resolve, 2500); });
    await Promise.race([Promise.allSettled(pendentes.map(fonte => document.fonts.load(fonte))), prazo]);
    clearTimeout(limite);
  }

  function prepararImagensArquivo(fichas) {
    const imagens = new Set();
    for (const { avatar } of fichas) {
      if (typeof avatar === "string" && avatar.startsWith("data:image/")) imagens.add(avatar);
    }
    if (!fichas.length) imagens.add("nex/css/diagrama.svg");
    // Um retrato inválido não pode impedir a abertura das outras fichas.
    return Promise.allSettled(Array.from(imagens, async src => {
      const imagem = new Image();
      imagem.src = src;
      await imagem.decode();
    }));
  }

  function previaArquivo() {
    const titulo = '<div class="prev-titulo-arquivo"><i></i><i></i></div>';
    // A restauração pode trocar o arquivo local pelo da conta. Não antecipar o estado vazio.
    const total = !apiFicha || !apiFicha.arquivoPendente || apiFicha.arquivoPendente() ? null : apiFicha.agents().length;
    const status = total !== null && buscar("#archiveSync").textContent ? '<i class="prev-aviso"></i>' : "";
    if (total === 0) return `<div class="prev-vazio">${titulo}${status}
      <div class="prev-primeira">
        <div class="prev-criar"><i class="prev-foto"></i><i></i><i></i><i></i><i></i></div>
        <div class="prev-importar"><i></i>${atalhoPrevio.repeat(4)}</div>
      </div>
    </div>`;
    const cartao = `<div class="prev-agente">
      <div class="prev-identidade"><i class="prev-foto"></i><i></i><i></i><i></i><i></i></div>
      ${recursosPrevios}
      <div class="prev-botoes"><i></i><i></i></div>
    </div>`;
    return `<div class="prev-lista-arquivo">
      <div class="prev-capa-arquivo">${titulo}<div class="prev-botoes"><i></i><i></i></div></div>
      ${status}<div class="prev-busca"><i></i><i></i><i></i></div>
      ${total === null ? "" : `<div class="prev-grade">${cartao.repeat(Math.min(total, 6))}</div>`}
    </div>`;
  }

  function previaEditor() {
    const abas = '<i class="prev-abas"></i>';
    return `<div class="prev-colunas">
      <div class="prev-perfil">
        ${abas}
        <div class="prev-dados"><i class="prev-foto"></i><i></i><i></i><i></i><i></i></div>
        <div class="prev-atributos"><div><i class="prev-foto"></i>${"<i></i>".repeat(5)}</div></div>
        <i class="prev-defesa"></i>${recursosPrevios}
      </div>
      <div class="prev-pericias">${abas}<i></i>${'<div><i></i><i></i></div>'.repeat(16)}</div>
      <div class="prev-combate">${abas}<i></i><div><i></i><i></i><i></i></div>
        ${'<div class="prev-grupo"><i></i><i></i></div><i></i>'.repeat(2)}
      </div>
    </div>`;
  }

  function esqueleto(rota, modo) {
    const trecho = '<div class="prev-paragrafo"><i></i><i></i><i></i><i></i></div>';
    let tipo, conteudo;
    if (rota === "new" && modo === "guia") {
      tipo = "prev-fichas prev-assistente";
      conteudo = '<i></i><i></i><div class="prev-dados"><i class="prev-foto"></i><i></i><i></i></div>' +
        '<div class="prev-botoes"><i></i><i></i></div>';
    } else if (rota === "files" || rota === "new" || rota === "retomar") {
      tipo = rota === "files" ? "prev-fichas prev-arquivo" : "prev-fichas prev-editor";
      conteudo = rota === "files" ? previaArquivo() : previaEditor();
    } else if (rota === "books") {
      tipo = "prev-painel prev-livros";
      conteudo = `<div class="filters"><i></i><i></i></div><i></i>
        <div class="prev-resultados">${'<div><i></i></div>'.repeat(12)}</div>`;
    } else if (rota === "import") {
      tipo = "prev-painel prev-opcoes";
      conteudo = atalhoPrevio.repeat(2);
    } else if (rota === "account" || rota === "signup") {
      tipo = "prev-painel prev-campos";
      conteudo = '<div><i></i><i></i></div>'.repeat(rota === "signup" ? 3 : 2) + '<i></i>';
    } else {
      const guia = rota === "guia";
      tipo = "prev-painel prev-documento";
      conteudo = (guia ? '<div class="prev-grupo"><i></i><i></i></div><div class="prev-progresso"></div>' : "") +
        '<i></i>' + trecho.repeat(guia ? 2 : 3) +
        (guia ? `<div class="prev-nota">${trecho}</div><i></i>` : "");
    }
    return `<div role="status" aria-label="Carregando ${titulos[rota]}" class="prev-base ${tipo}">
      <div aria-hidden="true">${conteudo}</div>
    </div>`;
  }

  // A ficha e o arquivo compartilham a área do portal durante a espera.
  function preverFicha(rota, modo) {
    const previa = document.createElement("section");
    previa.className = "wrap previa-ficha";
    previa.dataset.destino = rota;
    previa.innerHTML = esqueleto(rota, modo);
    portal.querySelector("header").after(previa);
    portal.scrollTop = 0;
    const status = previa.querySelector("[role=status]");
    status.tabIndex = -1;
    status.focus({ preventScroll: true });
    return previa;
  }
  document.addEventListener("keydown", evento => {
    if (evento.key !== "Escape" || evento.defaultPrevented || painel.open) return;
    const previa = portal.querySelector(".previa-ficha");
    if (!previa) return;
    navegacao++;
    previa.remove();
    const acao = portal.querySelector(`.ctas [data-route="${previa.dataset.destino}"], #retomarAgente[data-route="${previa.dataset.destino}"]`);
    acao?.removeAttribute("aria-busy");
    acao?.focus();
  });

  // Só capturar uma transição quando a espera chegou a exibir uma prévia.
  function revelarConteudo(previa, vigente, abrir) {
    const trocar = () => {
      const ativo = vigente();
      previa?.remove();
      if (ativo) abrir();
    };
    if (!previa || movimentoReduzido.matches || portal.classList.contains("still") ||
        !document.startViewTransition || document.hidden) return trocar();
    return document.startViewTransition(trocar).updateCallbackDone;
  }

  // Um diálogo fechado, outro destino ou uma troca de conta cancela a navegação, não o cache.
  async function aguardar(tarefa, origem, rota, pedido) {
    const conta = contaAtiva;
    let previa;
    let ancora = origem;
    // A primeira identificação da sessão pode ocorrer durante a abertura da lista.
    const inicial = trocasConta;
    const restaurando = rota === "files" && !conta && (!apiFicha || apiFicha.arquivoPendente());
    const mesmaConta = () => trocasConta === inicial || (restaurando && trocasConta === inicial + 1);
    const vigente = () => pedido === navegacao && mesmaConta() && !portal.hidden &&
      !sessao.blocked && ancora.isConnected && painel.open === painel.contains(ancora);
    origem.setAttribute("aria-busy", "true");
    const aviso = setTimeout(() => {
      if (!vigente()) return;
      if (rota === "files" || rota === "new" || rota === "retomar") {
        painel.close();
        previa = ancora = preverFicha(rota);
        return;
      }
      abrirPainel(titulos[rota], esqueleto(rota));
      if (rota === "books") painel.classList.add("library");
      ancora = painel.querySelector(".prev-painel");
    }, esperaVisual);
    try {
      await tarefa;
      if (!vigente()) return false;
      // A remoção passa para a mesma atualização visual que abre o destino.
      const exibida = previa || (ancora !== origem ? ancora : null);
      previa = null;
      return { exibida, vigente };
    } catch (erro) {
      console.error(erro);
      if (vigente()) {
        abrirPainel(titulos[rota],
          '<p role="alert">Não foi possível carregar. Verifique sua conexão.</p>' +
          botao(origem.dataset.route, "Tentar novamente", "primary"));
      }
      return false;
    } finally {
      clearTimeout(aviso);
      previa?.remove();
      origem.removeAttribute("aria-busy");
    }
  }

  let mostrarDocumento, mostrarGuia;
  function abrirLinkDireto() {
    if (portal.hidden || mostrarDocumento) return;
    const rota = location.hash === "#privacidade" ? "privacy" : location.hash === "#termos" ? "terms" : null;
    if (rota) portal.querySelector(`footer [data-route="${rota}"]`).click();
  }
  pronto.then(abrirLinkDireto);
  addEventListener("hashchange", abrirLinkDireto);
  const menu = buscar('#portal .burger');
  menu.setAttribute('aria-haspopup', 'dialog');
  menu.setAttribute('aria-controls', 'panel');
  menu.setAttribute('aria-expanded', 'false');
  painel.addEventListener('close', () => {
    if (!painel.open || !painel.classList.contains('side')) menu.setAttribute('aria-expanded', 'false');
  });
  // O primeiro diálogo usa só o cabeçalho e os estilos básicos. A ficha
  // continua sendo montada em paralelo, sem criar um personagem ao cancelar.
  function oferecerCriacao(pedido) {
    const conta = contaAtiva;
    painel.close();
    const janela = buscar("#dlg");
    let aguardando = false;
    async function escolher(modo) {
      if (aguardando) return;
      const opcao = janela.querySelector("#primeira-" + modo);
      const aviso = janela.querySelector(".pf p");
      let previa;
      const vigente = () => pedido === navegacao && conta === contaAtiva && !sessao.blocked &&
        !portal.hidden && (previa ? !janela.open : janela.open && !janela.inert && opcao.isConnected);
      if (!vigente()) return;
      aguardando = true;
      opcao.setAttribute("aria-busy", "true");
      const timer = setTimeout(() => {
        if (!vigente()) return;
        janela.close();
        previa = preverFicha("new", modo);
      }, esperaVisual);
      try {
        await apiFicha.prepararEdicao();
      } catch {
        if (vigente()) {
          aguardando = false;
          opcao.removeAttribute("aria-busy");
          if (previa) janela.showModal();
          aviso.setAttribute("role", "alert");
          aviso.textContent = "Não foi possível carregar a ficha. Toque na opção para tentar novamente.";
        }
        return;
      } finally {
        clearTimeout(timer);
        if (!aguardando || !vigente()) previa?.remove();
      }
      if (vigente()) return revelarConteudo(previa, vigente, () => {
        if (!apiFicha.agents().length) apiFicha.newAgent(modo);
      });
    }
    dialogos.escolherCriacao(() => escolher("guia"), () => escolher("livre"));
    // A escolha repete apenas os downloads que falharam.
    apiFicha.prepararEdicao()?.catch(() => {});
  }

  // Antecipar os mesmos downloads do clique sem abrir a ficha nem trocar de tela.
  function anteciparArquivo(evento) {
    if (!evento.target.closest('[data-route="files"]') || navigator.connection?.saveData) return;
    if (evento.type === "pointerover" && (evento.pointerType !== "mouse" ||
        evento.relatedTarget?.closest?.('[data-route="files"]'))) return;
    globalThis.nexCarregarArquivo().catch(() => {});
  }
  portal.addEventListener("pointerover", anteciparArquivo);
  portal.addEventListener("pointerdown", anteciparArquivo);

  let navegacao = 0;
  portal.onclick = async evento => {
    const origem = evento.target.closest("[data-route]");
    const destino = origem?.dataset.route;
    if (!destino) return;
    const [rota, secao] = destino.split(":");
    portal.querySelector(".previa-ficha")?.remove();
    const pedido = ++navegacao;
    let espera;
    async function esperar(tarefa) {
      const resultado = await aguardar(tarefa, origem, rota, pedido);
      if (resultado?.exibida) espera = resultado;
      return !!resultado;
    }
    const revelar = abrir => espera ? revelarConteudo(espera.exibida, espera.vigente, abrir) : abrir();
    if (!apiFicha && (rota === "account" || rota === "signup")) {
      if (!await esperar(pronto)) return;
    }
    if (rota === "new") {
      if (!apiFicha) {
        // Downloads e restauração local em paralelo.
        Promise.all([globalThis.nexCarregarCatalogo(), globalThis.nexCarregarEdicao()]).catch(() => {});
        const tarefa = pronto.then(() => apiFicha.primeiraCriacao() ? undefined : apiFicha.prepararEdicao());
        if (!await esperar(tarefa)) return;
      }
      if (apiFicha.primeiraCriacao()) return revelar(() => oferecerCriacao(pedido));
    }
    if (rota === "guia" && !mostrarGuia) {
      if (!await esperar(carregar.guia())) return;
      mostrarGuia = criarGuia({ botao, icone }).mostrarGuia;
    }
    if (["privacy", "terms", "credits"].includes(rota) && !mostrarDocumento) {
      if (!await esperar(carregar.documentos())) return;
      removeEventListener("hashchange", abrirLinkDireto);
      mostrarDocumento = prepararDocumentos({ painel, portal, abrir: abrirPainel });
    }
    // Prepare antes de oferecer a importação. O clique no seletor de arquivo
    // continua síncrono e preserva a ativação exigida pelo navegador.
    if (rota === "retomar") {
      const id = origem.dataset.id;
      if (!await esperar(Promise.all([apiFicha.prepararEdicao(), apiFicha.aguardarArquivo()]))) return;
      return revelar(() => {
        painel.close();
        if (apiFicha.ultimaFicha()?.id === id) apiFicha.openAgent(id);
        else atualizarContinuacao();
      });
    }
    if (rota === "files") {
      const restauracao = pronto.then(() => apiFicha.aguardarArquivo({ atualizar: true })).then(() => {
        if (pedido !== navegacao) return;
        // A conta pode ficar pronta antes da folha de estilos e do módulo da lista.
        const previa = portal.querySelector(".prev-arquivo > [aria-hidden]");
        if (previa && !previa.querySelector(".prev-grade, .prev-vazio")) {
          previa.innerHTML = previaArquivo();
        }
        return prepararImagensArquivo(apiFicha.agents());
      });
      const tarefa = Promise.all([globalThis.nexCarregarArquivo(), prepararFontesArquivo(), restauracao]);
      if (!await esperar(tarefa)) return;
    }
    if (["new", "import", "books"].includes(rota)) {
      const livros = rota === "books";
      const preparar = () => livros ? apiFicha.prepararCatalogo() : apiFicha.prepararEdicao();
      // Antecipar os downloads se o usuário clicar durante a restauração local.
      const tarefa = apiFicha ? preparar() : Promise.all([
        pronto, globalThis.nexCarregarCatalogo(), livros ? null : globalThis.nexCarregarEdicao(),
      ]).then(preparar);
      if (tarefa && !await esperar(tarefa)) return;
    }
    return revelar(() => abrirDestino(rota, secao, evento));
  };

  function abrirDestino(rota, secao, evento) {
    if (rota === "new") {
      painel.close();
      return apiFicha.newAgent();
    }
    if (rota === "guia") {
      abrirPainel("Como jogar", mostrarGuia(secao));
      const tituloGuia = painel.querySelector(".guia h3") || painel.querySelector("#panelTitle");
      tituloGuia.tabIndex = -1;
      tituloGuia.focus({ preventScroll: true });
      return;
    }
    if (rota === "close" && dialogos && painel.matches(dialogos.seletorCatalogo)) return dialogos.fechar(painel);
    if (rota !== "audio") painel.close();
    if (["files", "slotimp", "arqimportar"].includes(rota)) {
      portal.hidden = true;
      arquivo.inert = false;
      if (rota === "slotimp") apiFicha.importFile();
      if (rota === "arqimportar") apiFicha.importCode();
      if (rota === "files") {
        apiFicha.showArchive();
        requestAnimationFrame(() => {
          if (portal.hidden && !arquivo.hidden && !navigator.connection?.saveData)
            apiFicha.prepararEdicao()?.catch(() => {});
        });
        buscar("#archiveTitle").focus({ preventScroll: true });
      }
    }
    else if (rota === "home") portal.scrollTo({ top: 0, behavior: movimentoReduzido.matches || preferencias.still ? "instant" : "smooth" });
    else if (rota === "menu") {
      menu.setAttribute("aria-expanded", "true");
      abrirPainel(
        "Menu",
        menuLateral + botao("guia", icone("guia") + "Como jogar") + botao("import", icone("import") + "Importar ficha") +
          botao("audio", conteudoSom(true), "menu-sound") +
          (!contaAtiva && sessao.status?.settings.signup ? botao("signup", icone("user") + "Criar conta") : ""),
      );
    } else if (rota === "news")
      (buscar("#bulletins").focus({ preventScroll: true }),
        buscar("#bulletins").scrollIntoView({
          block: "start",
          behavior: movimentoReduzido.matches || preferencias.still ? "instant" : "smooth",
        }));
    else if (rota === "audio") alternarSom();
    else if (rota === "import")
      abrirPainel(
        "Importar ficha",
        '<div class="choice-list">' +
          opcaoImportacao("slotimp", "Escolha um arquivo salvo.") +
          opcaoImportacao("arqimportar", "Cole o código recebido.") +
          "</div>",
      );
    else if (rota === "settings")
      abrirPainel(
        "Configurações",
        `${lema.preferencias()}${window.nexLeitura("site")}
        <fieldset class="leitura">
          <legend>Som e movimento</legend>
          <label>
            <span><strong>Efeitos visuais</strong>
              <small id="fx-status">
                <span id="fx-site">${preferencias.still ? "Ative as animações entre seções." : "As animações entre seções estão ativadas."}</span>
                <span id="fx-system">A opção de reduzir movimento do dispositivo tem prioridade sobre os efeitos do site.</span>
              </small>
            </span>
            <input type="checkbox" role="switch" id="fx" aria-label="Efeitos visuais" aria-describedby="fx-status" ${preferencias.still ? "" : "checked"}>
            <i class="sw" aria-hidden="true"></i>
          </label>
          ${botao("audio", conteudoSom(true))}
        </fieldset>`,
      );
    else if (rota === "books") apiFicha.consultarBiblioteca(abrirPainel, painel);
    else if (["privacy", "terms", "credits"].includes(rota)) mostrarDocumento(rota);
    else if (rota === "account" || rota === "signup") {
      const abrirConta = new CustomEvent("account-open", { cancelable: true, detail: { signup: rota === "signup" } });
      window.dispatchEvent(abrirConta) &&
        abrirPainel("Conta", "O serviço de contas ainda não está disponível. Tente novamente.");
    }
    rota === "audio" &&
      painel.open &&
      painel.contains(evento.target) &&
      (evento.target.closest("button").innerHTML = conteudoSom(true));
  }
  painel.onchange = ({ target }) => {
    if (target.id === "tema-tenebres" && !lema.salvar(target.checked)) {
      buscar("#tenebres-ajuda").textContent = "A alteração só vale nesta aba. O navegador bloqueou o salvamento.";
    }
    if (target.id === "fx") salvarEfeitos(target);
  };
  setTimeout(() => {
    if (sessao.status === undefined) {
      sessao.status = null;
      renderizarPortal();
    }
  }, 12_000);
  // Dar tempo à paleta local sem prender o portal a uma leitura lenta do IndexedDB.
  // As ações com dados continuam aguardando a restauração em "pronto".
  function revelarPortal() {
    document.documentElement.classList.remove("loading-archive");
  }
  try {
    if ("ficha_op_slots_v3" in localStorage || "ficha_op_v2" in localStorage) {
      const limite = setTimeout(revelarPortal, 450);
      pronto.then(() => clearTimeout(limite));
    } else revelarPortal();
  } catch {
    revelarPortal();
  }
  function preverAbertura() {
    const cabecalho = arquivo.querySelector(".archive-masthead");
    cabecalho.insertAdjacentHTML("afterend", esqueleto("retomar"));
    const previa = cabecalho.nextElementSibling;
    previa.style.setProperty("--prev-cabecalho", cabecalho.offsetHeight + "px");
    arquivo.scrollTop = 0;
    previa.tabIndex = -1;
    previa.focus({ preventScroll: true });
    return previa;
  }
  return { cabecalho, conectar, obterPerfil, preverAbertura, revelarConteudo, esperaVisual };
}
