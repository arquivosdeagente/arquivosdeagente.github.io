// As rotas compartilham o SDK, sem abrir uma sessão da ficha na recuperação.
(() => {
  const panelId =
    new URLSearchParams(location.hash.slice(1)).get("type") === "recovery"
      ? "recuperar"
      : new URLSearchParams(location.search).get("painel");

  // A inicialização e os módulos precisam usar a mesma versão em caches do Pages.
  const versao = new URL(document.currentScript.src).search;
  const caminho = nome => "nex/js/" + nome + ".js" + versao;
  function criarScript(src) {
    const script = document.createElement("script");
    script.src = src;
    return script;
  }
  function carregar(nome) {
    const script = criarScript(caminho(nome));
    script.async = false;
    document.body.append(script);
  }

  const modulos = new Map();
  function carregarUmaVez(chave, iniciar) {
    if (!modulos.has(chave)) {
      const tarefa = new Promise(iniciar).catch(erro => {
        modulos.delete(chave);
        throw erro;
      });
      modulos.set(chave, tarefa);
    }
    return modulos.get(chave);
  }

  function carregarSDK() {
    return carregarUmaVez("supabase", (resolve, reject) => {
      const script = document.createElement("script");
      script.src = "vendor/supabase.min.js";
      function falhou() {
        script.remove();
        reject(new Error("Não foi possível carregar o serviço de contas. Verifique a conexão e tente novamente."));
      }
      script.onload = () => window.supabase?.createClient ? resolve(window.supabase) : falhou();
      script.onerror = falhou;
      document.head.append(script);
    });
  }

  if (panelId === "dev" || panelId === "recuperar") {
    const dev = panelId === "dev";
    if (dev) {
      const robots = document.createElement("meta");
      robots.name = "robots";
      robots.content = "noindex,nofollow";
      document.head.append(robots);
    }
    const painel = document.getElementById("painel-" + panelId);
    document.documentElement.removeAttribute("class");
    document.documentElement.style.removeProperty("--txt");
    document.title = dev ? "Central DEV • Arquivos de Agentes" : "Redefinir senha • Arquivos de Agentes";
    document.querySelector('meta[name="viewport"]').content = "width=device-width,initial-scale=1";
    document.querySelectorAll("link[data-ficha]").forEach((link) => link.remove());
    // Preservar as folhas comuns antes de substituir o corpo pelo painel.
    document.head.append(...document.querySelectorAll("body > link[rel=stylesheet]"));
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "nex/css/paineis.css" + versao;
    document.body.hidden = true;
    css.onload = css.onerror = () => {
      document.body.hidden = false;
    };
    document.head.append(css);
    document.body.replaceChildren(painel.content);
    carregarSDK().then(() => carregar(dev ? "central" : "recuperar")).catch(erro => {
      const aviso = document.querySelector(dev ? "#gate p" : "[role=status]");
      aviso.textContent = erro.message;
      const repetir = document.createElement("button");
      repetir.textContent = "Tentar novamente";
      repetir.onclick = () => location.reload();
      aviso.after(repetir);
    });
    return;
  }

  /* Espelha #portal.still em body.nex-still: evita body:has(), que recalculava o estilo da pagina inteira a cada mudanca. */
  (() => {
    const portal = document.getElementById("portal");
    if (!portal) return;
    const sync = () => document.body.classList.toggle("nex-still", portal.classList.contains("still"));
    new MutationObserver(sync).observe(portal, { attributes: true, attributeFilter: ["class"] });
    sync();
  })();

  // Fábricas usadas no portal, antes da abertura do editor.
  const iniciais = [
    "conta/interface", "conta/sincronizacao", "conta", "compartilhamento",
  ];
  const modulosFicha = [
    "movimento", "estado", "regras", "persistencia",
    "fundos", "layout", "temas", "agentes",
  ];
  const modulosCatalogo = ["personagens", "rituais", "ficha/catalogo-base", "ficha/equipamentos"];
  // Cada script de edição só declara fábricas. A montagem aguarda todas as dependências.
  const modulosEdicao = [
    "editor", "primeira-ficha", "paineis", "exibicao", "rolagens", "cartoes", "arraste",
    "poderes", "oficina", "ilustracoes", "catalogos", "criacao", "imagens",
    "seletor-cores", "configuracoes", "acoes-ficha", "acoes-jogo", "eventos",
  ];

  // Somente consultas públicas usam fetch. O SDK gerencia as sessões e os pedidos autenticados.
  const configuracao = {
    url: "https://odwnsrppcdyedcbivdcy.supabase.co",
    key: "sb_publishable_Y6LVGArmBTjGNyx7fVTjeQ_hM6K4Sng",
    storageKey: "op-account-auth-v1",
  };
  async function consultarPublico(nome, signal) {
    const resposta = await fetch(configuracao.url + "/rest/v1/rpc/" + nome, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: configuracao.key },
      body: "{}",
      signal,
    });
    if (!resposta.ok) throw new Error("Falha ao consultar o site.");
    return resposta.json();
  }
  function precisaSessao() {
    const parametros = new URLSearchParams(location.search);
    const fragmento = new URLSearchParams(location.hash.slice(1));
    if (location.hash === "#conta" || parametros.has("code") || fragmento.has("access_token") ||
        fragmento.has("error") || parametros.has("error")) return true;
    try { return configuracao.storageKey in localStorage; } catch { return true; }
  }
  // Antecipar a restauração sem bloquear os demais módulos nem criar dois clientes.
  if (precisaSessao()) carregarSDK().catch(() => {});

  const android = /Android/i.test(navigator.userAgent);
  function carregarFonteAbas() {
    if (!android || document.documentElement?.classList.contains("leitura-fonte")) return;
    return baixar("ficha/fonte-android").then(() => fonteAbasAndroid());
  }

  function baixar(nome, src = caminho(nome)) {
    return carregarUmaVez(nome, (resolve, reject) => {
      const script = criarScript(src);
      script.onload = () => resolve();
      script.onerror = () => {
        script.remove();
        reject(new Error("Erro ao carregar " + nome));
      };
      document.head.append(script);
    });
  }

  // Ativar os links no lugar preserva a ordem da cascata, inclusive em redes lentas.
  function carregarEstilo(link) {
    return carregarUmaVez(link, (resolve, reject) => {
      link.onload = () => resolve();
      link.onerror = () => {
        link.disabled = true;
        reject(new Error("Erro ao carregar " + link.href));
      };
      link.disabled = false;
    });
  }

  // As fábricas são independentes. Em caso de falha, só baixar de novo o que faltou.
  globalThis.nexCarregarArquivo = () => {
    const estilos = [...document.querySelectorAll("link[data-edicao]")].filter(link =>
      /\/(arquivo|ficha|jogo|icones-ficha)\.css/.test(link.href));
    return Promise.all([baixar("arquivo"), ...estilos.map(carregarEstilo)]);
  };

  globalThis.nexCarregarEdicao = () => {
    const estilos = document.querySelectorAll("link[data-edicao]");
    // Os rótulos continuam legíveis com o texto nativo se o desenho não estiver disponível.
    if (android && !document.documentElement?.classList.contains("leitura-fonte")) {
      baixar("ficha/fonte-android").catch(() => {});
    }
    return Promise.all([baixar("arquivo"), ...modulosEdicao.map(nome => baixar("ficha/" + nome)), ...Array.from(estilos, carregarEstilo)]);
  };

  const cache = "nex.catalogo.v1";
  async function consultarAlteracoes() {
    const controle = new AbortController();
    const limite = setTimeout(() => controle.abort(), 2500);
    try {
      const { itens } = await consultarPublico("nex_catalogo", controle.signal);
      if (!itens || typeof itens !== "object" || Array.isArray(itens)) throw Error("Catálogo inválido");
      try {
        localStorage.setItem(cache, JSON.stringify(itens));
      } catch {}
      return itens;
    } catch {
      try {
        return JSON.parse(localStorage.getItem(cache));
      } catch {
        return null;
      }
    } finally {
      clearTimeout(limite);
    }
  }

  // A biblioteca e a ficha compartilham os dados, inclusive em cliques simultâneos.
  // O prazo da consulta remota começa apenas quando os dados são solicitados.
  let alteracoes;
  globalThis.nexCarregarCatalogo = () => {
    alteracoes ??= consultarAlteracoes();
    return Promise.all([alteracoes, ...modulosCatalogo.map(nome => baixar(nome))]).then(([dados]) => dados);
  };
  // Os módulos só declaram fábricas. A entrada só pode executar quando todos chegarem.
  const dependencias = [...iniciais, ...modulosFicha.map(nome => "ficha/" + nome)];
  async function carregarInicial(nome) {
    try {
      await baixar(nome);
    } catch {
      // Evitar reutilizar uma pré-carga que falhou, sem repetir os outros downloads.
      const src = new URL(caminho(nome), document.baseURI);
      src.searchParams.set("repetir", "1");
      await baixar(nome, src.href);
    }
  }

  async function abrir() {
    const pendentes = document.querySelectorAll("script[data-falha-inicial]");
    if (pendentes.length) {
      await Promise.all(Array.from(pendentes, script => baixar(script.src, script.src)));
    }
    if (!globalThis.nexPortal) {
      globalThis.nexPortal = {
        ...iniciarPortal(montarCabecalhoFicha(), {
          guia: () => baixar("guia"),
          documentos: () => baixar("documentos"),
        }),
        carregarFonteAbas,
        acesso: {
          carregarSDK, configuracao, precisaSessao,
          consultarStatusPublico: () => consultarPublico("op_account_status"),
        },
      };
    }
    await Promise.all(dependencias.map(carregarInicial));
    await carregarInicial("ficha");
  }

  function tentarAbrir() {
    abrir().catch(erro => {
      console.warn(erro);
      document.querySelector("#panel[open] .prev-painel")?.closest("dialog").close();
      const aviso = document.getElementById("falha-inicio");
      aviso.hidden = false;
      aviso.querySelector("button").onclick = () => {
        aviso.hidden = true;
        tentarAbrir();
      };
    });
  }
  tentarAbrir();
})();
