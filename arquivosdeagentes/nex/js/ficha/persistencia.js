function montarPersistenciaFicha() {
  const chaveLocal = "ficha_op_slots_v3";
  const chaveAntiga = "ficha_op_v2";
  let banco;
  function abrirBanco() {
    if (banco) return banco;
    banco = new Promise((resolver, rejeitar) => {
      const pedido = indexedDB.open("ficha_op_db", 1);
      pedido.onupgradeneeded = () => pedido.result.createObjectStore("kv");
      pedido.onerror = () => rejeitar(pedido.error);
      pedido.onblocked = () => rejeitar(new Error("Banco local ocupado"));
      pedido.onsuccess = () => {
        const conexao = pedido.result;
        conexao.onversionchange = () => {
          conexao.close();
          banco = null;
        };
        conexao.onclose = () => { banco = null; };
        resolver(conexao);
      };
    }).catch(erro => {
      banco = null;
      throw erro;
    });
    return banco;
  }

  const intervalo = 5 * 60 * 1000;
  const ultimas = new Map();
  async function revisoesLocais(id, ficha) {
    const chave = id ? "nex:versoes:" + id : "nex:lixeira";
    const agora = Date.now();
    if (id && ficha && agora - ultimas.get(id) < intervalo) return;
    const conexao = await abrirBanco();
    return new Promise((resolver, rejeitar) => {
      const transacao = conexao.transaction("kv", "readwrite");
      const loja = transacao.objectStore("kv");
      const leitura = loja.get(chave);
      let entradas = [];
      transacao.onabort = () => rejeitar(transacao.error);
      transacao.oncomplete = () => {
        if (id && entradas.length) ultimas.set(id, entradas[0].data);
        resolver(entradas);
      };
      leitura.onsuccess = () => {
        const originais = leitura.result || [];
        entradas = id ? originais.slice(0, 10) : originais.filter(v => agora - v.data < 30 * 86400000);
        const gravar = ficha && (!id || !entradas.length || agora - entradas[0].data >= intervalo);
        if (gravar) {
          entradas.unshift({ data: agora, nome: ficha.personagem, ficha });
          if (id) entradas.splice(10);
        }
        if (gravar || entradas.length !== originais.length) loja.put(entradas, chave);
        if (!id && ficha) loja.delete("nex:versoes:" + ficha.id);
      };
    });
  }

  async function lerCopiaLocal(chave = chaveLocal) {
    const conexao = await abrirBanco();
    return new Promise((resolver, rejeitar) => {
      const pedido = conexao.transaction("kv").objectStore("kv").get(chave);
      pedido.onsuccess = () => resolver(pedido.result || null);
      pedido.onerror = () => rejeitar(pedido.error);
    });
  }
  // Reserva para rascunhos grandes quando o localStorage atinge a cota.
  async function guardarReserva(chave, json) {
    const conexao = await abrirBanco();
    return new Promise((resolver, rejeitar) => {
      const tx = conexao.transaction("kv", "readwrite");
      const dados = tx.objectStore("kv");
      tx.onabort = () => rejeitar(tx.error);
      tx.oncomplete = () => resolver();
      if (json == null) dados.delete(chave);
      else dados.put(json, chave);
    });
  }
  function copiarFicha(ficha) {
    function congelar(valor) {
      valor && typeof valor == "object" && !Object.isFrozen(valor) && (Object.freeze(valor), Object.values(valor).forEach(congelar));
    }
    let copia = structuredClone(ficha);
    if (window.nexPlayerName) copia.jogador = window.nexPlayerName;
    return (congelar(copia), copia);
  }
  function dataFicha(ficha) {
    return Number.isSafeInteger(ficha?.ts) ? ficha.ts : 0;
  }
  function registrarExclusoes(excluidas, ids) {
    if (!Array.isArray(ids)) return;
    for (const id of ids) if (typeof id === "string") excluidas.add(id);
  }
  function criarRepositorio({
    sanitizeSheet: normalizarFicha,
    createBaseSheet: fichaBase,
    limiteNomePersonagem,
    uid: novoId,
    getCurrent: fichaAtual,
    scheduleBackup: agendarBackup,
    showIssue: avisar,
  }) {
    let avisado = false,
      cache = new WeakMap(),
      ultimaGravacao = null;
    function serializar(ficha) {
      let anterior = cache.get(ficha);
      if (anterior && anterior.ts === ficha.ts) return anterior.json;
      let json = JSON.stringify(ficha);
      cache.set(ficha, { ts: ficha.ts, json });
      return json;
    }
    async function gravarCopia(json, salvoLocalmente) {
      try {
        let transacao = (await abrirBanco()).transaction("kv", "readwrite");
        ((transacao.onabort = () => {
          salvoLocalmente || avisarFalha();
        }),
          transacao.objectStore("kv").put(json, chaveLocal));
      } catch {
        salvoLocalmente || avisarFalha();
      }
    }
    function avisarFalha() {
      repositorio.falhaAoSalvar = true;
      avisado ||
        ((avisado = true),
        avisar(
          "Não foi possível salvar neste navegador (armazenamento cheio, bloqueado ou modo privado). Use Salvar & Backup para exportar a ficha.",
        ));
    }
    // Uma ficha nova só entra no arquivo e no backup após uma edição real.
    // O editor pode preencher recursos automáticos mesmo sem alterar os valores.
    let rascunho = null;
    function conteudo(ficha) {
      const { id, ts, jogador, personagem, cur, max, ...dados } = ficha;
      return JSON.stringify({
        ...dados,
        personagem: personagem.trim(),
        jogador: window.nexPlayerName ? "" : jogador.trim(),
        recursos: ["pv", "pe", "san"].map(k => [max[k], cur[k] ?? max[k]]),
      });
    }
    function inserirNova(ficha) {
      const copia = copiarFicha(ficha);
      rascunho = null;
      repositorio.slots.unshift(copia);
      repositorio.activeId = ficha.id;
      repositorio.persist({ edited: copia });
      agendarBackup(copia);
    }
    const repositorio = {
      savedVersion(ficha) {
        return ficha && ficha === fichaAtual() && ficha.id === this.activeId
          ? this.slots.find((h) => h.id === ficha.id)
          : this.slots.includes(ficha)
            ? ficha
            : void 0;
      },
      finishLoad(opcoes) {
        ((this.checked = true), this.persist(opcoes));
      },
      switchAccount(conta, arquivo) {
        let excluidas = this.deleted;
        this.deleted = new Set();
        try {
          if (!this.restore(arquivo, { allowEmpty: true })) throw new Error("Arquivo de fichas inválido");
          rascunho = null;
          this.accountScope = conta;
        } catch (erro) {
          this.deleted = excluidas;
          throw erro;
        }
      },
      atualizarJogador(nome) {
        if (!this.accountScope || !this.slots.length) return;
        this.slots = this.slots.map(ficha => Object.freeze({ ...ficha, jogador: nome }));
        this.persist();
      },
      prependSlots(fichas, indice = 0) {
        if (!fichas[indice]?.id) throw new Error("Ficha ativa inválida");
        return ((this.slots = fichas.map(copiarFicha).concat(this.slots)), (this.activeId = fichas[indice].id), fichas[indice]);
      },
      checked: false,
      accountScope: null,
      loadedAt: -1,
      slots: [],
      activeId: "",
      deleted: new Set(),
      restore(arquivo, { onlyIfNewer: somenteMaisNovo = false, allowEmpty: permitirVazio = false } = {}) {
        if (
          !Array.isArray(arquivo?.slots) ||
          (!arquivo.slots.length && (!permitirVazio || arquivo.activeId !== "")) ||
          arquivo.slots.some((b) => !b || typeof b != "object" || Array.isArray(b))
        )
          return false;
        const data = Number.isSafeInteger(arquivo.savedAt)
          ? arquivo.savedAt
          : arquivo.slots.reduce((maior, ficha) => Math.max(maior, dataFicha(ficha)), 0);
        if (somenteMaisNovo && data <= this.loadedAt) return false;
        const fichas = arquivo.slots.map(ficha => copiarFicha(normalizarFicha(ficha)));
        const ativa = fichas.find(ficha => ficha.id === arquivo.activeId) || fichas[0];
        registrarExclusoes(this.deleted, arquivo.deleted);
        cache = new WeakMap();
        ultimaGravacao = null;
        this.slots = fichas;
        this.activeId = ativa?.id || "";
        this.loadedAt = data;
        return true;
      },
      init() {
        try {
          if (this.restore(JSON.parse(localStorage.getItem(chaveLocal)))) return;
        } catch {
          try {
            const original = localStorage.getItem(chaveLocal);
            if (original) localStorage.setItem(chaveLocal + "_corrupt_backup", original);
          } catch {}
        }
        try {
          const antiga = JSON.parse(localStorage.getItem(chaveAntiga));
          if (!antiga || typeof antiga !== "object" || Array.isArray(antiga)) return;
          const ficha = normalizarFicha(antiga);
          this.slots = [copiarFicha(ficha)];
          this.activeId = ficha.id;
        } catch {}
      },
      getActive() {
        const ficha = this.slots.find(item => item.id === this.activeId) || this.slots[0];
        this.activeId = ficha?.id || "";
        return ficha ? structuredClone(ficha) : null;
      },
      mergeStored({ refreshActive: atualizarAtiva = false } = {}) {
        if (this.accountScope) return false;
        let arquivo;
        try {
          const json = localStorage.getItem(chaveLocal);
          if (!atualizarAtiva && json === ultimaGravacao) return false;
          ultimaGravacao = null;
          arquivo = JSON.parse(json);
        } catch {
          return false;
        }
        if (!Array.isArray(arquivo?.slots)) return false;
        let alterado = false;
        registrarExclusoes(this.deleted, arquivo.deleted);
        // Durante a edição, uma alteração em outra aba não substitui a ficha ativa.
        const protegida = id => !atualizarAtiva && id === this.activeId;
        for (let indice = this.slots.length - 1; indice >= 0; indice--) {
          const { id } = this.slots[indice];
          if (!this.deleted.has(id) || protegida(id)) continue;
          this.slots.splice(indice, 1);
          alterado = true;
        }
        for (const [posicao, ficha] of arquivo.slots.entries()) {
          if (!ficha || typeof ficha !== "object" || Array.isArray(ficha) ||
              typeof ficha.id !== "string" || this.deleted.has(ficha.id)) continue;
          const indice = this.slots.findIndex(atual => atual.id === ficha.id);
          if (indice >= 0 && (protegida(ficha.id) || dataFicha(ficha) <= dataFicha(this.slots[indice]))) continue;
          try {
            const copia = copiarFicha(normalizarFicha(ficha));
            if (indice < 0) this.slots.splice(posicao, 0, copia);
            else this.slots[indice] = copia;
            alterado = true;
          } catch {
            // Uma entrada inválida não impede a leitura das demais.
          }
        }
        return alterado;
      },
      persist({ mirror: espelhar = true, edited: editada = null } = {}) {
        if (!this.checked || !this.slots.length) return;
        this.mergeStored();
        if (editada) cache.delete(editada);
        else cache = new WeakMap();
        this.loadedAt = Math.max(Date.now(), this.loadedAt + 1);
        let json;
        try {
          let cabecalho = JSON.stringify({ activeId: this.activeId, deleted: [...this.deleted].slice(-200) }),
            fichas = this.slots.map(serializar).join(",");
          ((json = cabecalho.slice(0, -1) + ',"slots":[' + fichas + "]}"),
            this.accountScope || (json = '{"savedAt":' + this.loadedAt + "," + json.slice(1)));
        } catch {
          avisarFalha();
          return;
        }
        if (this.accountScope) {
          window.OP_ACCOUNT_DRAFT?.(this.accountScope, json);
          return;
        }
        let salvoLocalmente = true;
        try {
          (localStorage.setItem(chaveLocal, json), (ultimaGravacao = json));
        } catch {
          salvoLocalmente = false;
        }
        espelhar ? gravarCopia(json, salvoLocalmente) : salvoLocalmente || avisarFalha();
      },
      saveCurrent(ficha) {
        if (!this.checked || ficha !== fichaAtual()) return;
        if (rascunho && ficha.id === rascunho.id) {
          if (conteudo(ficha) === rascunho.inicial) return;
          ficha.ts = Date.now();
          inserirNova(ficha);
          return;
        }
        if (ficha.id !== this.activeId) return;
        let indice = this.slots.findIndex((P) => P.id === ficha.id);
        if (indice < 0) return;
        const anterior = this.slots[indice];
        if (!this.accountScope && !(Date.now() - ultimas.get(ficha.id) < intervalo) &&
            serializar(anterior) !== JSON.stringify(ficha)) {
          revisoesLocais(ficha.id, anterior).catch(() => console.warn("Histórico local indisponível."));
        }
        ficha.ts = Date.now();
        let copia = copiarFicha(ficha);
        ((this.slots[indice] = copia), this.persist({ edited: copia }), agendarBackup(copia));
      },
      switchTo(id) {
        let ficha = this.slots.find((A) => A.id === id);
        return ficha
          ? (this.activeId !== ficha.id && ((this.activeId = ficha.id), this.persist()), structuredClone(ficha))
          : null;
      },
      createSlot(starter = false) {
        const ficha = fichaBase(starter);
        if (starter) inserirNova(ficha);
        else rascunho = { id: ficha.id, inicial: conteudo(ficha) };
        return ficha;
      },
      descartarRascunho() {
        if (!rascunho) return false;
        const atual = fichaAtual()?.id === rascunho.id;
        rascunho = null;
        return atual;
      },
      importSlot(dados) {
        let ficha = normalizarFicha(dados);
        return (
          (ficha.id = novoId()),
          (ficha.ts = Date.now()),
          this.slots.unshift(copiarFicha(ficha)),
          (this.activeId = ficha.id),
          this.persist(),
          ficha
        );
      },
      duplicateSlot(id) {
        let original = this.slots.find((q) => q.id === id);
        if (!original) return null;
        let copia = normalizarFicha(JSON.parse(JSON.stringify(original)));
        copia.id = novoId();
        const base = (copia.personagem || "Agente").replace(/(?:\s*\(Cópia(?: \d+)?\))+$/, "").trim() || "Agente";
        const nomeCopia = (sufixo) => {
          const inicio = base.slice(0, limiteNomePersonagem - sufixo.length).replace(/[\uD800-\uDBFF]$/, "");
          return inicio.trimEnd() + sufixo;
        };
        let nome = nomeCopia(" (Cópia)");
        for (let n = 2; this.slots.some(ficha => ficha.personagem === nome); n++) nome = nomeCopia(` (Cópia ${n})`);
        copia.personagem = nome;
        copia.ts = Date.now();
        let indice = this.slots.findIndex((q) => q.id === id),
          salva = copiarFicha(copia);
        return (this.slots.splice(indice + 1, 0, salva), this.persist(), agendarBackup(salva), copia);
      },
      deleteSlot(id) {
        if (this.slots.length <= 1) return false;
        let indice = this.slots.findIndex((A) => A.id === id);
        return indice < 0
          ? false
          : (this.slots.splice(indice, 1),
            this.deleted.add(id),
            this.activeId === id && (this.activeId = this.slots[Math.max(0, indice - 1)].id),
            this.persist(),
            true);
      },
    };
    const metodos = Object.entries(repositorio).filter(([, m]) => typeof m == "function");
    return Object.freeze({
      ...Object.fromEntries(metodos.map(([m, h]) => [m, h.bind(repositorio)])),
      get checked() {
        return repositorio.checked;
      },
      get accountScope() {
        return repositorio.accountScope;
      },
      get activeId() {
        return repositorio.activeId;
      },
      get temFicha() {
        return !!rascunho || repositorio.slots.length > 0;
      },
      get slots() {
        return Object.freeze([...repositorio.slots]);
      },
      get deleted() {
        return Object.freeze([...repositorio.deleted]);
      },
    });
  }

  return {
    chaveLocal, lerCopiaLocal, guardarReserva, criarRepositorio, revisoesLocais,
  };
}

function montarSessaoFicha({
  persistencia, modelo, util, estado, regras, temas, layout, atualizacao, atributos,
}) {
  let agendarBackup = () => {};
  function definirBackup(agendar) {
    agendarBackup = agendar;
  }
  const repositorio = persistencia.criarRepositorio({
    sanitizeSheet: modelo.normalizarFicha,
    createBaseSheet: modelo.fichaBase,
    limiteNomePersonagem: modelo.limiteNomePersonagem,
    uid: util.novoId,
    getCurrent: () => estado.fichaAtual(),
    scheduleBackup: (e) => agendarBackup(e),
    showIssue: regras.avisar,
  });
  function verificarLimite(quantidade = 1) {
    return !repositorio.accountScope || repositorio.slots.length + quantidade <= (window.OP_SITE?.maximum ?? 500)
      ? true
      : (regras.avisar("Limite de fichas da conta atingido."), false);
  }
  function obterAtiva() {
    return repositorio.getActive() ?? modelo.fichaBase(false);
  }
  repositorio.init();
  estado.selecionarFicha(obterAtiva());
  let previa = null;
  function fichaOriginal() {
    return previa?.original ?? estado.fichaAtual();
  }
  function iniciarPrevia() {
    if (previa) return;
    concluirEdicao();
    let copia = structuredClone(estado.fichaAtual());
    ((previa = { original: estado.fichaAtual(), preview: copia, escala: layout.escalaPaisagem.valor }), estado.substituirPrevia(previa.preview));
  }
  function encerrarPrevia(confirmar) {
    if (!previa) return;
    let { original: original, preview: copia, escala } = previa;
    if (escala !== layout.escalaPaisagem.valor) {
      if (confirmar) layout.escalaPaisagem.salvar();
      else layout.escalaPaisagem.aplicar(escala);
    }
    ((previa = null), !(confirmar || estado.fichaAtual() !== copia) && (estado.substituirPrevia(original), temas.aplicar(), atualizacao.renderizar()));
  }
  function lerBonus() {
    if (!util.buscar("#bpv")) return;
    let anteriores = atributos.limites(),
      recursos = ["pv", "pe", "san"];
    if (
      ((estado.fichaAtual().bonusRes = Object.fromEntries(recursos.map((t) => [t, Math.trunc(+util.buscar("#b" + t).value) || 0]))), !estado.fichaAtual().auto)
    )
      return;
    let atuais = atributos.limites();
    for (let t of recursos) (estado.fichaAtual().cur[t] == null || estado.fichaAtual().cur[t] === anteriores[t]) && (estado.fichaAtual().cur[t] = atuais[t]);
  }
  function salvar() {
    previa || (cancelarEdicao(), repositorio.saveCurrent(estado.fichaAtual()));
  }
  let edicaoPendente = null;
  function cancelarEdicao() {
    clearTimeout(edicaoPendente?.timer);
    edicaoPendente = null;
  }
  function concluirEdicao() {
    const pendente = edicaoPendente;
    cancelarEdicao();
    if (!pendente || pendente.ficha !== estado.fichaAtual() || !repositorio.checked) return;
    pendente.aplicar();
    repositorio.saveCurrent(pendente.ficha);
  }
  function vincularCampos(campos) {
    document.addEventListener("input", ({ target }) => {
      const chave = target.dataset.k;
      if (!chave || !target.closest("#app")) return;
      if (chave === "personagem") campos.atualizarTitulo(target.value);
      if (previa) return;
      if (edicaoPendente && edicaoPendente.chave !== chave) concluirEdicao();
      cancelarEdicao();
      const valor = target.value;
      if (target.validity?.badInput || (target.type === "number" && !valor)) return;
      edicaoPendente = {
        chave,
        ficha: estado.fichaAtual(),
        aplicar: () => campos.atualizarCampo(chave, valor),
        timer: setTimeout(concluirEdicao, 300),
      };
    });
  }

  return {
    definirBackup, vincularCampos, repositorio, verificarLimite, obterAtiva, get previa() { return previa; },
    fichaOriginal, iniciarPrevia, encerrarPrevia, lerBonus, salvar,
    get edicaoPendente() { return edicaoPendente; }, cancelarEdicao, concluirEdicao,
  };
}

function montarCicloFicha({ sessao, util, compartilhamento, persistencia, estado, temas, agentes }) {
  function salvar() {
    sessao.repositorio.checked && (sessao.concluirEdicao(), util.buscar("#archive").hidden && compartilhamento.agendarBackup(sessao.fichaOriginal(), 0));
  }
  document.addEventListener("visibilitychange", () => {
    document.visibilityState === "hidden" && salvar();
  });
  document.addEventListener("freeze", salvar);
  window.addEventListener("pagehide", salvar);
  window.addEventListener("blur", salvar);
  async function restaurar() {
    let espelhar = false;
    try {
      let dados = JSON.parse(await persistencia.lerCopiaLocal());
      (sessao.repositorio.restore(dados, { onlyIfNewer: true }) && estado.selecionarFicha(sessao.obterAtiva()), (espelhar = true));
    } catch (a) {
      console.warn("Não foi possível ler a cópia local de segurança.", a);
    }
    (navigator.storage?.persist?.().catch(() => {}), sessao.repositorio.finishLoad({ mirror: espelhar }), temas.aplicar(), agentes.mostrar());
  }

  return {
    salvar, restaurar,
  };
}

function montarArquivosFicha({ sessao, compartilhamento, regras, estado, temas }) {
  async function exportar(dados, nome) {
    const salvas = sessao.repositorio.slots;
    if (sessao.repositorio.savedVersion(dados)) {
      compartilhamento.agendarBackup(dados, 0);
      dados = compartilhamento.exportar(dados);
    } else if (Array.isArray(dados.slots) && dados.slots.length === salvas.length &&
               salvas.every((ficha, indice) => dados.slots[indice] === ficha)) {
      salvas.forEach((ficha, indice) => compartilhamento.agendarBackup(ficha, indice * 500));
      dados = { ...dados, slots: salvas.map(compartilhamento.exportar) };
    }
    const downloads = window.claude?.use ? await window.claude.use("downloads") : null;
    if (downloads) {
      try {
        await downloads.save({ filename: nome, data: JSON.stringify(dados, null, 2) });
      } catch (erro) {
        if (erro.code !== "declined") regras.avisar("Não foi possível exportar o arquivo.");
      }
      return;
    }
    const arquivo = new Blob([JSON.stringify(dados, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(arquivo);
    const link = document.createElement("a");
    link.href = url;
    link.download = nome;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function nomeArquivo(nome) {
    return (
      String(nome || "agente")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_|_$/g, "") || "agente"
    );
  }
  function sincronizar() {
    return sessao.repositorio.mergeStored({ refreshActive: true }) ? (estado.selecionarFicha(sessao.obterAtiva()), temas.aplicar(), true) : false;
  }

  return {
    exportar, nomeArquivo, sincronizar,
  };
}
