// Uma cópia por aba para recarga e outra por conta para reabrir o navegador. Só a ficha concluída ocupa um slot.
function chaveGuia(conta) {
  return "nex.guia.v1." + (conta || "visitante");
}
function lerGuia(conta, persistente = false) {
  try {
    const armazenamento = persistente ? localStorage : sessionStorage;
    return JSON.parse(armazenamento.getItem(chaveGuia(conta)));
  } catch {
    return null;
  }
}

function montarEstadoFicha() {
  function criarEstado(padrao) {
    const inicial = Object.freeze(padrao);
    let atual = inicial;
    return {
      ler: () => atual,
      alterar(campos) {
        for (const chave of Object.keys(campos)) {
          if (!Object.hasOwn(inicial, chave)) throw new TypeError("Campo desconhecido: " + chave);
        }
        atual = Object.freeze({ ...atual, ...campos });
      },
      limpar() { atual = inicial; },
    };
  }

  const filtros = criarEstado({ only: false, q: "", fe: "", fc: 0, hq: "", hf: "all", monstPend: "" });
  const catalogo = criarEstado({
    pwQ: "", parQ: "", ppMode: "all", aprender: false, libQ: "", libC: 0,
    libE: "", catG: "all", catQ: "", catSub: "", hbQ: "",
  });
  const nuvem = criarEstado({
    nuvMsg: "", nuvErro: false, nuvPendPub: null, nuvPull: false, nuvChaveVisivel: false,
  });
  const navegacao = criarEstado({ pSec: "left", tab: "com", compactMode: false });
  let ativa = null;
  let exibida;
  let notasAbertas = new WeakSet();
  let tecnologia = Object.freeze({});

  function selecionarFicha(ficha) {
    if (ativa === ficha) return;
    ativa = ficha;
    // A navegação pertence à interface e acompanha a troca de agente.
    filtros.limpar();
    catalogo.limpar();
    nuvem.limpar();
    notasAbertas = new WeakSet();
    limparTecnologia();
  }

  function substituirPrevia(ficha) {
    // Cancelar uma prévia mantém a posição de rolagem e os filtros do agente.
    if (exibida === ativa) exibida = ficha;
    ativa = ficha;
  }

  function iniciouExibicao() {
    if (exibida === ativa) return false;
    exibida = ativa;
    return true;
  }

  function limparTecnologia() {
    tecnologia = Object.freeze({});
  }

  return {
    fichaAtual: () => ativa,
    selecionarFicha, substituirPrevia, iniciouExibicao,
    notaAberta: nota => notasAbertas.has(nota),
    abrirNota(nota) { notasAbertas.add(nota); },
    fecharNota(nota) { notasAbertas.delete(nota); },
    tecnologiaAtual: () => tecnologia,
    definirTecnologia(chave, valor) { tecnologia = Object.freeze({ ...tecnologia, [chave]: valor }); },
    limparTecnologia,
    filtros: filtros.ler, alterarFiltros: filtros.alterar,
    catalogo: catalogo.ler, alterarCatalogo: catalogo.alterar,
    nuvem: nuvem.ler, alterarNuvem: nuvem.alterar,
    navegacao: navegacao.ler, alterarNavegacao: navegacao.alterar,
  };
}

function montarTiposFicha() {
  const gruposHabilidades = ["hcls", "htr", "hpow"],
    tiposHabilidade = ["Poder", "Classe", "Trilha", "Origem", "Paranormal", "Outro"],
    tipoHabilidade = (e) => e.tipo || (/\(Origem:/.test(e.n || "") ? "Origem" : ""),
    nomeHabilidade = (e) => String(e.n || "").replace(/\s*\(Origem:[^)]*\)\s*$/, ""),
    custoHabilidade = (e) => Math.max(0, +e.pe || 0);

  return {
    gruposHabilidades, tiposHabilidade, tipoHabilidade, nomeHabilidade, custoHabilidade,
  };
}

function montarAtualizacaoFicha() {
  let renderizador;
  function definirRenderizacao(e) {
    if (renderizador) throw new Error("Tela já conectada");
    renderizador = e;
  }
  function renderizar(colunas) {
    renderizador(colunas);
  }

  return {
    definirRenderizacao, renderizar,
  };
}

function montarModeloFicha({ util, temas, catalogo }) {
  const limiteNomePersonagem = 20;
  const minimoAtributo = -100;
  const maximoAtributo = 100;
  const atributosIniciais = { AGI: 1, INT: 1, VIG: 1, PRE: 1, FOR: 1 };
  const bonusIniciais = { pv: 0, pe: 0, san: 0 };
  const poderesIniciais = { sangueFerro: false, potencialAprimorado: false };

  function fichaBase(comRituais = false) {
    return {
      id: util.novoId(),
      jogador: window.nexPlayerName || "",
      personagem: "",
      origem: "",
      classe: "Sem classe",
      trilha: "Sem Trilha",
      patente: "Nenhum",
      avatar: "",
      avatarSrc: "",
      avatarFit: null,
      theme: temas.padrao,
      layoutMode: "auto",
      customColors: null,
      customBars: null,
      panelAlpha: 84,
      bgStyle: "gradiente",
      bgImg: "",
      bgDim: 35,
      attr: { ...atributosIniciais },
      nex: 0,
      desl: "9m/6q",
      cur: {},
      morrendoPts: 0,
      insanoPts: 0,
      max: { pv: 9, san: 8, pe: 2 },
      bonusRes: { ...bonusIniciais },
      powers: { ...poderesIniciais },
      trackAbilities: {},
      auto: true,
      noSan: false,
      sk: {},
      rit: comRituais
        ? catalogo.grimorio.lista
            .filter((a) => +a.c == 1)
            .slice(0, 3)
            .map((a) => ({ ...a }))
        : [],
      arm: [],
      hab: [],
      inv: [],
      anot: [],
      notas: "",
      def: 0,
      dt: 0,
      ts: Date.now(),
    };
  }

  function limitarAtributos(ficha) {
    const atributos = ficha?.attr;
    if (!atributos || typeof atributos !== "object" || Array.isArray(atributos)) return ficha;
    for (const chave of Object.keys(atributosIniciais)) {
      const valor = Number(atributos[chave]);
      if (Number.isFinite(valor))
        atributos[chave] = Math.max(minimoAtributo, Math.min(maximoAtributo, Math.trunc(valor)));
    }
    return ficha;
  }

  function normalizarFicha(dados) {
    const ficha = Object.assign(fichaBase(), structuredClone(dados || {}));
    delete ficha.play;
    ficha.id ||= util.novoId();
    ficha.attr = Object.assign({}, atributosIniciais, ficha.attr);
    limitarAtributos(ficha);
    // Fichas antigas com máximos parciais usam os valores históricos para os campos ausentes.
    ficha.max = Object.assign({ pv: 13, san: 20, pe: 5 }, ficha.max);
    ficha.bonusRes = Object.assign({}, bonusIniciais, ficha.bonusRes);
    ficha.powers = Object.assign({}, poderesIniciais, ficha.powers);
    for (const campo of ["cur", "trackAbilities", "sk"]) {
      if (!ficha[campo] || typeof ficha[campo] !== "object") ficha[campo] = {};
    }
    for (const campo of ["conditions", "rit", "arm", "hab", "inv", "anot"]) {
      if (!Array.isArray(ficha[campo])) ficha[campo] = [];
    }
    if (ficha.customColors?.bg && temas.corClara(ficha.customColors.bg)) ficha.customColors = null;
    ficha.ts ||= Date.now();
    return ficha;
  }

  return {
    fichaBase, limiteNomePersonagem, minimoAtributo, maximoAtributo, limitarAtributos, normalizarFicha,
  };
}
