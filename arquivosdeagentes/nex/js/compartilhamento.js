function montarCompartilhamentoFicha({ sessao, catalogo, estado, util, seletores, dialogos }) {
  const { repositorio } = sessao;
  const { fichaAtual, nuvem, alterarNuvem } = estado;
  const { buscar, escapar } = util;
  const { criar: criarSeletor } = seletores;
  const { abrir } = dialogos;
  const rotulos = { priv: "Privada", leitura: "Somente leitura", colaborar: "Leitura e edição" };
  const acesso = (info) => !info?.publica ? "priv" : info.somenteLeitura ? "leitura" : "colaborar";
  const leitor = (info) => !info?.chave && acesso(info) === "leitura";
  const avisoLeitura = "Somente leitura. Suas alterações ficam na cópia local. Duplique a ficha para criar um backup próprio.";
  const endereco = String(window.OP_API_BASE || "").replace(/\/$/, ""),
    disponivel =
      !!window.validarFicha &&
      (endereco
        ? /^https:\/\/[^/?#]+(?:\/functions\/v1\/fichas)?$/.test(endereco)
        : location.protocol !== "file:" &&
          !location.hostname.endsWith(".github.io") &&
          typeof window.OP_API_BASE == "string"),
    chaveLocal = "ficha_op_nuvem_v2:" + (endereco || location.origin),
    lerVinculos = () => {
      try {
        const salvos = JSON.parse(localStorage.getItem(chaveLocal));
        return salvos && typeof salvos === "object" ? salvos : {};
      } catch {
        return {};
      }
    },
    vinculos = new Map(Object.entries(lerVinculos())),
    temporizadores = new Map(),
    envios = new Map(),
    erros = new Map(),
    conteudosSalvos = new Map();
  function vinculo(id) {
    let dados = vinculos.get(id);
    return dados?.codigo ? dados : null;
  }
  function salvarVinculo(id, dados) {
    vinculos.set(id, dados);
    let salvos = lerVinculos();
    if (!(salvos[id]?.codigo === dados.codigo && salvos[id]?.versao > dados.versao)) {
      salvos[id] = dados;
      try {
        localStorage.setItem(chaveLocal, JSON.stringify(salvos));
      } catch {
        throw new Error("Não há espaço para guardar a chave. Copie a chave e o código antes de sair.");
      }
    }
  }
  function gerarChave() {
    return btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))))
      .replaceAll("+", "-")
      .replaceAll("/", "_")
      .replace(/=+$/, "");
  }
  async function requisicao(metodo, caminho, corpo, chaveProprietario) {
    if (!disponivel)
      throw new Error(
        "O servidor de códigos ainda não está configurado. O salvamento local e a exportação JSON continuam disponíveis.",
      );
    const cabecalhos = { "Content-Type": "application/json" };
    chaveProprietario && (cabecalhos["X-Chave-Proprietario"] = chaveProprietario);
    let resposta;
    try {
      resposta = await fetch(endereco + "/api/fichas" + caminho, {
        method: metodo,
        cache: "no-store",
        credentials: "omit",
        redirect: "error",
        signal: AbortSignal.timeout(3e4),
        headers: cabecalhos,
        body: corpo ? JSON.stringify(corpo) : void 0,
      });
    } catch {
      throw Object.assign(
        new Error("Servidor de códigos indisponível. Abra a ficha pelo endereço do site (servidor ligado)."),
        { rede: true },
      );
    }
    let dados = {};
    try {
      dados = await resposta.json();
    } catch {}
    if (!resposta.ok)
      throw Object.assign(new Error(dados.erro || "Falha na requisição (" + resposta.status + ")."), {
        status: resposta.status,
        dados: dados,
      });
    if (metodo === "GET" && !caminho.endsWith("/versoes") && !window.validarFicha(dados.ficha))
      throw new Error("O backup é inválido. Nenhuma ficha foi substituída.");
    if (!caminho.includes("/versoes") && (!/^[A-Z0-9]{10}$/.test(dados.codigo) || !Number.isSafeInteger(dados.versao)))
      throw new Error("Resposta inválida do servidor de fichas.");
    return dados;
  }
  async function copiar(texto) {
    try {
      return (await navigator.clipboard.writeText(texto), true);
    } catch {}
    let campo = document.createElement("textarea");
    try {
      return (
        (campo.value = texto),
        (campo.style.cssText = "position:fixed;opacity:0;top:0"),
        (document.querySelector("dialog[open]") || document.body).appendChild(campo),
        campo.select(),
        document.execCommand("copy")
      );
    } catch {
      return false;
    } finally {
      campo.remove();
    }
  }
  function agendarBackup(ficha, atraso = 1200) {
    if (leitor(vinculo(ficha.id)) || window.OP_SITE?.backups === false || repositorio.accountScope || !disponivel || !repositorio.checked) return;
    const versao = repositorio.savedVersion(ficha);
    versao &&
      (clearTimeout(temporizadores.get(ficha.id)),
      temporizadores.set(
        ficha.id,
        setTimeout(() => enviarBackup(versao).catch(() => {}), atraso),
      ));
  }
  function exportar(ficha) {
    if (ficha.backupTrail?.n === ficha.trilha && ficha.backupTrail?.classe === ficha.classe) return ficha;
    const { backupTrail, ...copia } = ficha;
    const { trilhas } = catalogo;
    if (trilhas?.personalizada(ficha.trilha)) {
      copia.backupTrail = { classe: ficha.classe, n: ficha.trilha, hab: trilhas.habilidades[ficha.trilha] };
    }
    return copia;
  }
  function conteudo(ficha) {
    let { ts: data, ...dados } = ficha;
    return JSON.stringify(dados);
  }
  function enviarBackup(ficha, manual = false, permissao = null) {
    let id = ficha.id;
    (clearTimeout(temporizadores.get(id)), temporizadores.delete(id));
    let enviar = async () => {
        if (!repositorio.savedVersion(ficha)) return;
        if (!disponivel) throw new Error("Servidor de códigos não configurado. Seus dados continuam no dispositivo.");
        let copia = exportar(ficha);
        if (!window.validarFicha(copia))
          throw new Error("Ficha inválida para backup. Confira os campos ou exporte o JSON.");
        let json = conteudo(copia);
        if (!manual && conteudosSalvos.get(id) === json && !erros.has(id)) return;
        let dados = vinculos.get(id);
        if (!dados) {
          if (lerVinculos()[id])
            throw new Error(
              "Este agente foi vinculado em outra aba. Reabra a ficha para consultar o código.",
            );
          ((dados = { chave: gerarChave() }), salvarVinculo(id, dados));
        }
        let corpo = { ficha: copia };
        if (leitor(dados)) throw new Error(avisoLeitura);
        if (dados.codigo) corpo.versaoBase = dados.versao;
        if (dados.chave && permissao !== null) {
          if (permissao === "priv") corpo.publica = false;
          else corpo.acesso = permissao;
        }
        let resposta;
        try {
          resposta = await requisicao(dados.codigo ? "PUT" : "POST", dados.codigo ? "/" + dados.codigo : "", corpo, dados.chave);
        } catch (erro) {
          if (!dados.chave && erro.status === 403 && erro.dados?.somenteLeitura)
            salvarVinculo(id, { ...dados, somenteLeitura: true });
          throw (
            !dados.codigo &&
              erro.status === 409 &&
              erro.dados?.codigo &&
              salvarVinculo(id, { ...dados, codigo: erro.dados.codigo, versao: erro.dados.versao, publica: erro.dados.publica, somenteLeitura: !!erro.dados.somenteLeitura }),
            erro
          );
        }
        return (
          salvarVinculo(id, { codigo: resposta.codigo, versao: resposta.versao, publica: resposta.publica, somenteLeitura: !!resposta.somenteLeitura, chave: dados.chave }),
          conteudosSalvos.set(id, json),
          erros.delete(id),
          !manual && fichaAtual().id === id && buscar("#dlg").open && buscar("#cloudPanel") && nuvem().nuvPendPub === null && painel(),
          resposta
        );
      },
      tarefa = (envios.get(id) || Promise.resolve())
        .catch(() => {})
        .then(enviar)
        .catch((erro) => {
          let motivo =
            erro.status === 409
              ? "Outra pessoa atualizou a ficha. Sua edição ficou local. Duplique o agente para preservar as duas versões antes de baixar a da nuvem."
              : erro.message;
          throw (
            erros.set(id, motivo),
            fichaAtual().id === id && !manual && buscar("#dlg").open && buscar("#cloudPanel") && mensagem(motivo, true),
            new Error(motivo)
          );
        })
        .finally(() => {
          envios.get(id) === tarefa && envios.delete(id);
        });
    return (envios.set(id, tarefa), tarefa);
  }
  async function salvar() {
    let ficha = fichaAtual(),
      anterior = vinculo(ficha.id);
    if (!(nuvem().nuvMsg === "Salvando..." || nuvem().nuvMsg === "Baixando...")) {
      mensagem("Salvando...");
      try {
        const pedido = nuvem().nuvPendPub;
        let resposta = await enviarBackup(ficha, true, pedido);
        if (resposta && pedido && acesso(resposta) !== pedido)
          throw new Error("O servidor não confirmou o acesso solicitado. Não compartilhe o código.");
        if (!resposta || fichaAtual() !== ficha || !buscar("#dlg").open || !buscar("#cloudPanel")) return;
        (alterarNuvem({ nuvPendPub: null }),
          alterarNuvem({ nuvChaveVisivel: false }),
          mensagem(
            anterior
              ? "Backup salvo. " + rotulos[acesso(resposta)] + " · Versão " + resposta.versao + "."
              : "Backup criado. Guarde a chave do proprietário em Mais opções.",
          ));
      } catch (erro) {
        fichaAtual() === ficha && buscar("#dlg").open && buscar("#cloudPanel") && mensagem(erro.message, true);
      }
    }
  }
  window.addEventListener("online", () => repositorio.slots.filter((e) => erros.has(e.id)).forEach((e) => agendarBackup(e, 0)));
  function painel(foco) {
    let dados = vinculo(fichaAtual().id),
      proprietario = !!dados?.chave,
      anterior = buscar("#dlg[open] #cloudPanel"),
      expandido = !!anterior?.querySelector("#cloudOptions")?.open,
      ativo = anterior?.contains(document.activeElement) ? document.activeElement : null,
      acao = foco || ativo?.dataset.a,
      ocupado = nuvem().nuvMsg === "Salvando..." || nuvem().nuvMsg === "Baixando...",
      desativado = ocupado ? " disabled" : "",
      botao = (codigo, texto, destaque = false) =>
        `<button type="button" class="slot-action-card${destaque ? " accent" : ""}" data-a="${codigo}"${desativado}>${texto}</button>`,
      status = `<p class="dlg-hint cloud-status${nuvem().nuvErro ? " cloud-error" : ""}" role="status">${escapar(nuvem().nuvMsg)}</p>`,
      permissao = nuvem().nuvPendPub ?? acesso(dados),
      opcoes = proprietario
        ? `<section class="cloud-option">
    <div class="dlg-section-title">Acesso à ficha</div>
    ${
      ocupado
        ? `<p class="dlg-hint">${rotulos[permissao]}</p>`
        : criarSeletor({
            key: null,
            val: permissao,
            variant: "csel-box",
            options: Object.entries(rotulos).map(([val, label]) => ({ val, label })),
            onPick: (valor) => {
              (alterarNuvem({ nuvPendPub: valor === acesso(dados) ? null : valor }), painel("csel"));
            },
          })
    }
    <p class="dlg-hint">${permissao === "leitura" ? "Quem tem o código pode baixar uma cópia. Só você altera o original." : permissao === "colaborar" ? "Qualquer pessoa com o código pode ver e editar o original." : "Só quem tem a chave do proprietário pode abrir."}</p>
    ${nuvem().nuvPendPub !== null ? botao("nuvatualizar", "Aplicar privacidade", true) : ""}
  </section>`
        : "",
      secaoChave = proprietario
        ? `<section class="cloud-option">
    <div class="dlg-section-title">Chave do proprietário</div>
    <p class="dlg-hint">Guarde para recuperar a ficha em outro aparelho. Não compartilhe esta chave.</p>
    ${nuvem().nuvChaveVisivel ? `<code class="cloud-key-value">${escapar(dados.chave)}</code>` : ""}
    <div class="cloud-buttons">
      ${botao("nuvchavever", nuvem().nuvChaveVisivel ? "Ocultar chave" : "Mostrar chave")}
      ${botao("nuvchavecopiar", "Copiar chave")}
    </div>
  </section>`
        : "";
    abrir(
      "Compartilhar por código",
      `
    <div id="cloudPanel" class="cloud-ui" aria-busy="${ocupado}">
      ${status}
      ${leitor(dados) ? `<p class="dlg-hint">${avisoLeitura}</p>` : ""}
      ${
        disponivel
          ? dados
            ? `<div class="item-card cloud-code-card">
              <span class="cloud-code-meta">${rotulos[acesso(dados)]} · Versão ${dados.versao}</span>
              <strong class="cloud-code-value" aria-label="Código da ficha">${escapar(dados.codigo)}</strong>
              ${botao("nuvcopiar", "Copiar código", true)}
            </div>
            <details id="cloudOptions" class="item-card cloud-secondary"${expandido ? " open" : ""}>
              <summary>Mais opções</summary>
              <div class="cloud-options">
                ${opcoes}${secaoChave}
                <section class="cloud-option">
                  <div class="dlg-section-title">Backup</div>
                  <div class="cloud-buttons">
                    ${!leitor(dados) && nuvem().nuvPendPub === null ? botao("nuvatualizar", "Salvar agora") : ""}
                    ${botao("nuvpuxar", nuvem().nuvPull ? "Confirmar substituição" : "Baixar da nuvem")}
                    ${nuvem().nuvPull ? botao("nuvcancelarpuxar", "Cancelar substituição") : ""}
                    ${proprietario ? botao("nuvhistorico", "Histórico") : ""}
                  </div>
                </section>
              </div>
            </details>`
            : `<p class="dlg-hint">Gere um código para salvar esta ficha na nuvem. Ela começa privada.</p>${botao("nuvgerar", "Gerar código", true)}`
          : `<p class="dlg-hint">Backup em nuvem indisponível nesta versão. Sua ficha continua salva no navegador.</p>${botao("bak", "Backup em JSON", true)}`
      }
    </div>`,
      null,
      { closeLabel: "Fechar" },
    );
    let elemento = buscar("#cloudPanel");
    (acao
      ? elemento.querySelector(`[data-a="${acao}"]:not(:disabled)`)?.focus({ preventScroll: true })
      : ativo?.tagName === "SUMMARY" && elemento.querySelector("summary")?.focus({ preventScroll: true }),
      elemento.querySelector("#cloudOptions")?.addEventListener("toggle", (evento) => {
        evento.currentTarget.open ||
          (alterarNuvem({ nuvChaveVisivel: false }), alterarNuvem({ nuvPull: false }), alterarNuvem({ nuvPendPub: null }), ocupado || painel());
      }));
  }
  function importar() {
    if (!disponivel) {
      abrir(
        "Importar por código",
        `<p class="dlg-hint">O backup por código precisa de um servidor configurado. Você pode importar uma ficha ou um arquivo com vários agentes em JSON neste dispositivo.</p>
      <button class="slot-action-card" data-a="slotimp">Importar JSON</button>`,
        null,
        { size: "sm" },
      );
      return;
    }
    abrir(
      "Importar por código",
      `
    <div id="cloudImportPanel" class="cloud-ui">
      <p id="impStatus" class="dlg-hint cloud-status" role="status"></p>
      <p class="dlg-hint">Use o código de 10 letras e números. Em “Somente leitura”, suas alterações ficam na cópia local.</p>
      <label>Código
        <input id="impCodigo" maxlength="10" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Ex.: OP7K2M9X4B" aria-describedby="impStatus">
      </label>
      <details class="item-card cloud-secondary" id="impPrivado">
        <summary>Tenho a chave do proprietário</summary>
        <div class="cloud-options">
          <label>Chave do proprietário
            <input type="password" id="impChave" autocomplete="off" spellcheck="false" maxlength="43">
          </label>
          <p class="dlg-hint">Obrigatória para abrir uma ficha privada.</p>
        </div>
      </details>
      <button type="button" class="slot-action-card accent" data-a="nuvimportar">Importar ficha</button>
    </div>`,
      null,
      { closeLabel: "Fechar" },
    );
    let formulario = buscar("#cloudImportPanel");
    (formulario.addEventListener("keydown", (evento) => {
      evento.key === "Enter" &&
        evento.target.matches("input") &&
        (evento.preventDefault(), formulario.querySelector("[data-a=nuvimportar]").click());
    }),
      buscar("#impCodigo").focus({ preventScroll: true }));
  }
  function mensagem(texto, erro) {
    (alterarNuvem({ nuvMsg: texto }), alterarNuvem({ nuvErro: !!erro }), painel());
  }
  function aviso(id) {
    return erros.get(id) || "";
  }
  async function aguardar(id) {
    (clearTimeout(temporizadores.get(id)), temporizadores.delete(id), await envios.get(id)?.catch(() => {}));
  }
  function registrar(ficha) {
    (conteudosSalvos.set(ficha.id, conteudo(ficha)), erros.delete(ficha.id));
  }
  function chave(codigo) {
    return [...vinculos.values()].find((a) => a.codigo === codigo && a.chave)?.chave;
  }
  return {
    backupsAusentes() {
      if (repositorio.accountScope || !disponivel) return [];
      const presentes = new Set(repositorio.slots.map(ficha => ficha.id));
      const codigos = new Set(repositorio.slots.map(ficha => vinculo(ficha.id)?.codigo));
      const ausentes = [];
      for (const [id, dados] of Object.entries(lerVinculos())) {
        if (presentes.has(id) || !dados?.chave || !/^[A-Z0-9]{10}$/.test(dados.codigo) || codigos.has(dados.codigo)) continue;
        codigos.add(dados.codigo);
        ausentes.push({
          codigo: dados.codigo,
          obter: async () => (await requisicao("GET", "/" + dados.codigo, null, dados.chave)).ficha,
        });
      }
      return ausentes;
    },
    vinculo, salvarVinculo, requisicao, copiar, agendarBackup, exportar, salvar, painel, importar,
    mensagem, aviso, aguardar, registrar, chave,
  };
}
