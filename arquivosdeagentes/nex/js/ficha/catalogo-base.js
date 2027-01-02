function montarProgressaoFicha({ personagens }) {
  const marcosPersonalizados = {};
  const semClasseOuMundano = classe => classe === "Sem classe" || classe === "Mundano";
  const niveis = Object.freeze([5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 99]);
  const niveisEspeciais = new Map([
    ["Sem classe", Object.freeze([0, ...niveis])],
    ["Mundano", Object.freeze([0])],
    ["Sobrevivente", Object.freeze(niveis.slice(0, 5))],
  ]);
  function niveisPermitidos(classe) {
    return niveisEspeciais.get(classe) ?? niveis;
  }
  // A ficha guarda o progresso em NEX, mesmo quando a mesa usa estágios.
  function opcoesNivel(classe) {
    return niveisPermitidos(classe).map(val => ({
      val, label: classe === "Sobrevivente" ? `Estágio ${val / 5}` : val + "%",
    }));
  }
  const custosTrilha = {
    Aniquilador: [[], [], [], []],
    Arqueiro: [[], [[2], [3, "+10", 65], [4, "+15", 99]], [[2], [1, "ataque extra"]], []],
    Enxadrista: [[[2]], [[2]], [[3, "uso extra"]], [[8]]],
    Estrategista: [[[2], [3, "+2+INT", 35], [5, "+5+INT", 65]], [[2]], [[5]], [[10]]],
    Pirotécnico: [[[2]], [[2, "duplo disparo"]], [[2, "em cadeia"]], [[5]]],
    "Atirador Silencioso": [[[2]], [[4]], [[3]], [[8]]],
    "Rastreador Noturno": [[[2]], [], [[3]], []],
    "Aríete de Batalha": [[[1]], [[2]], [], [[6]]],
    Retaliador: [[], [[2]], [], [[10]]],
    "Guerreiro de Ringue": [[[1]], [[2]], [[3]], [[6]]],
    Cartomante: [[[1]], [[2]], [[5]], []],
    Receptáculo: [[[2, "", 0, 1]], [[3]], [[3]], [[10]]],
    "Comandante de Campo": [[[2]], [[1, "por aliado"]], [[2]], [[5]]],
    Guerreiro: [
      [],
      [[2]],
      [
        [1, "manobra"],
        [1, "ataque extra"],
      ],
      [],
    ],
    "Operações Especiais": [[], [[2]], [[5]], []],
    "Tropa de Choque": [[], [[1]], [[2]], []],
    "Atirador de Elite": [[], [[1]], [[2]], []],
    Infiltrador: [[[1]], [], [[3]], [[3]]],
    "Médico de Campo": [[[2], [3, "+1d10", 40], [4, "+2d10", 65], [5, "+3d10", 99]], [[2]], [], [[10]]],
    Negociador: [[[1, "por alvo"]], [[4], [8, "+2d20", 65]], [], [[5]]],
    Técnico: [
      [],
      [[1]],
      [
        [2, "cat. 0"],
        [4, "cat. I"],
        [6, "cat. II"],
        [8, "cat. III"],
        [10, "cat. IV"],
      ],
      [
        [3, "cat. I"],
        [6, "cat. II"],
        [9, "cat. III"],
        [12, "cat. IV"],
      ],
    ],
    Conduíte: [[[2]], [[4]], [], []],
    Flagelador: [[], [[2]], [], []],
    Graduado: [[], [], [], []],
    Intuitivo: [[], [], [], []],
    "Lâmina Paranormal": [[], [], [[2]], []],
    "Agente Secreto": [[], [[2, "repetir teste"]], [[2]], [[0, "", 0, 5]]],
    Caçador: [[], [], [], []],
    Monstruoso: [[], [], [], []],
    Bibliotecário: [[[2]], [[2, "aumentar bônus"]], [], []],
    Perseverante: [[[2]], [], [[5]], [[5]]],
    Muambeiro: [[], [], [], [[5]]],
    Exorcista: [[], [[2, "repetir teste"]], [[2]], []],
    Possuído: [[], [[2]], [], [[6]]],
    Parapsicólogo: [[[2]], [], [[5]], [[5]]],
  };
  function congelarCustos(valor) {
    if (!valor || typeof valor !== "object") return;
    Object.values(valor).forEach(congelarCustos);
    Object.freeze(valor);
  }
  congelarCustos(custosTrilha);

  function chaveTrilha(ficha, marco) {
    return `${ficha.classe}|${ficha.trilha}|${marco}`;
  }

  // As chaves são persistidas no catálogo da conta. Nomes repetidos entre classes usam prefixo.
  const comuns = new Set(["Aumento de Atributo", "Grau de Treinamento", "Versatilidade"]);
  function itemClasse(classe, habilidade) {
    const adicional = habilidade.n === "Engenhosidade";
    const prefixo = habilidade.min && comuns.has(habilidade.n) ? classe + ":" : "";
    return {
      chave: "classe:" + prefixo + habilidade.n,
      grupo: "Classe",
      nome: classe + " · " + habilidade.n,
      desc: habilidade.desc,
      rotulos: adicional ? ["Adicional veterano", "Adicional expert"] : habilidade.lbl || ["Uso"],
      custos: adicional ? [2, 4] : habilidade.pe || [0],
      aplicar(descricao, custos) {
        habilidade.desc = descricao;
        if (adicional) {
          habilidade.adicionais = custos;
          habilidade.tiers.forEach((grau, i) => {
            grau[1] = grau[1].replace(/^\+\d+ PE/, "+" + custos[i] + " PE");
          });
        } else if (habilidade.pe || custos[0]) {
          habilidade.pe = custos;
          habilidade.lbl ||= ["uso"];
          if (!habilidade.rituais) habilidade.tiers?.forEach((grau, i) => {
            grau[1] = grau[1].replace(/^\d+ PE/, custos[i] + " PE");
          });
        }
      },
    };
  }

  function itemTrilha(trilha, habilidade, indice) {
    const padrao = custosTrilha[trilha][indice];
    const porEfeito = trilha === "Aniquilador" && indice === 1;
    const pirotecnico = trilha === "Pirotécnico" && indice === 0;
    const usos = porEfeito ? [[2, "por efeito"]] : padrao.length ? padrao : [[0]];
    const rotulos = [];
    const custos = [];
    for (const [pe, rotulo, nex, san] of usos) {
      rotulos.push((rotulo || "Uso " + (rotulos.length + 1)) + (nex ? " · NEX " + nex + "%" : ""));
      custos.push(pe);
      if (san) {
        rotulos.push("SAN");
        custos.push(san);
      }
    }
    if (pirotecnico) {
      rotulos.push("NEX 40%");
      custos.push(1);
    }
    return {
      chave: `trilha:${trilha}:${indice}`,
      grupo: "Trilha",
      nome: `${trilha} · NEX ${personagens.marcosTrilha[indice]}% · ${habilidade[0]}`,
      desc: habilidade[1], rotulos, custos,
      aplicar(descricao, valores) {
        habilidade[1] = descricao;
        let posicao = 0;
        const novosUsos = usos.map(uso => {
          const copia = [...uso];
          copia[0] = valores[posicao++];
          if (uso[3]) copia[3] = valores[posicao++];
          return copia;
        });
        if (pirotecnico) novosUsos.push([valores[posicao], "", 40]);
        habilidade[2] = novosUsos.filter(uso => uso[0] || uso[3] || pirotecnico);
      },
    };
  }

  function listarHabilidades() {
    const itens = [];
    for (const [classe, habilidades] of Object.entries(personagens.habilidadesClasse))
      for (const habilidade of habilidades) itens.push(itemClasse(classe, habilidade));
    for (const [trilha, habilidades] of Object.entries(personagens.habilidadesTrilha))
      habilidades.forEach((habilidade, indice) => itens.push(itemTrilha(trilha, habilidade, indice)));

    for (const [nome, origem] of Object.entries(personagens.origens)) {
      itens.push({
        chave: "origem:" + nome, grupo: "Origem", nome: nome + " · " + origem.pow, desc: origem.desc,
        rotulos: ["Uso"], custos: [personagens.custoOrigem(nome)],
        aplicar(descricao, [custo]) {
          origem.desc = descricao;
          origem.custo = custo;
        },
      });
    }

    // O mesmo poder pode pertencer a várias classes. A identidade do objeto é compartilhada.
    const porPoder = new Map();
    for (const [classe, poderes] of Object.entries(personagens.poderesClasse)) {
      for (const poder of poderes) {
        if (!porPoder.has(poder)) porPoder.set(poder, new Set());
        porPoder.get(poder).add(classe);
      }
    }
    const gerais = new Set(personagens.poderesGerais);
    for (const [poder, classes] of porPoder) {
      const grupo = gerais.has(poder) ? "Geral" : [...classes].join(" / ");
      itens.push({
        chave: "poder:" + poder[0], grupo: "Poder", nome: poder[0] + " · " + grupo, desc: poder[1],
        rotulos: ["Uso"], custos: [poder[2]],
        aplicar(descricao, [custo]) {
          poder[1] = descricao;
          poder[2] = custo;
        },
      });
    }
    for (const poder of personagens.poderesParanormais) {
      itens.push({
        chave: "paranormal:" + poder[0], grupo: "Paranormal", nome: poder[0] + " · " + poder[1], desc: poder[4],
        rotulos: ["Uso"], custos: [poder[3]],
        aplicar(descricao, [custo]) {
          poder[4] = descricao;
          poder[3] = custo;
        },
      });
    }
    return itens;
  }

  function alteracaoValida(item, valor) {
    return typeof valor?.desc === "string" && valor.desc.trim().length > 0 && valor.desc.length <= 6000 &&
      Array.isArray(valor.custos) && valor.custos.length === item.custos.length &&
      valor.custos.every(custo => Number.isInteger(custo) && custo >= 0 && custo <= 999);
  }

  function aplicarCatalogo(alteracoes) {
    if (!alteracoes || !Object.keys(alteracoes).length) return;
    for (const item of listarHabilidades()) {
      const valor = alteracoes[item.chave];
      if (alteracaoValida(item, valor)) item.aplicar(valor.desc, valor.custos.slice());
    }
  }

  return {
    listarHabilidades, aplicarCatalogo, marcosPersonalizados, semClasseOuMundano, niveisPermitidos,
    opcoesNivel, custosTrilha, chaveTrilha,
  };
}

function montarTrilhasFicha({ personagens }) {
  const oficiais = new Set(Object.values(personagens.trilhasClasse).flat());
  const oficial = nome => oficiais.has(nome);
  const personalizada = nome => Object.hasOwn(habilidades, nome) && !oficial(nome);
  let porClasse, habilidades;

  // A resposta do catálogo pode chegar depois da criação da ficha.
  // Substituir só as trilhas oficiais preserva as criações da mesa.
  function atualizarOficiais() {
    const proximas = Object.assign(Object.create(null), habilidades);
    for (const [nome, lista] of Object.entries(personagens.habilidadesTrilha)) {
      proximas[nome] = Object.freeze(lista.map(item => Object.freeze([...item])));
    }
    habilidades = Object.freeze(proximas);
  }

  function atualizar(trilhas) {
    const classes = Object.fromEntries(
      Object.entries(personagens.trilhasClasse).map(([classe, nomes]) => [classe, [...nomes]]),
    );
    const proximas = Object.create(null);
    for (const nome of Object.keys(personagens.habilidadesTrilha)) proximas[nome] = habilidades[nome];
    for (const { classe, n: nome, hab } of trilhas) {
      if (!Object.hasOwn(classes, classe) || oficial(nome)) continue;
      if (!classes[classe].includes(nome)) classes[classe].push(nome);
      proximas[nome] = Object.freeze(personagens.marcosTrilha.map((_, indice) => {
        const item = hab?.[indice];
        return Object.freeze([String(item?.[0] || ""), String(item?.[1] || "")]);
      }));
    }
    Object.values(classes).forEach(Object.freeze);
    porClasse = Object.freeze(classes);
    habilidades = Object.freeze(proximas);
  }
  atualizarOficiais();
  atualizar([]);
  return {
    oficial, personalizada, atualizar, atualizarOficiais,
    get porClasse() { return porClasse; },
    get habilidades() { return habilidades; },
  };
}

function montarGrimorioFicha() {
  const circuloMaximo = nex => nex >= 75 ? 3 : nex >= 45 ? 2 : 1;
  const elementos = new Map(["Morte", "Sangue", "Conhecimento", "Medo"].map(nome => [nome.toLowerCase(), nome]));
  const normalizarElemento = nome => elementos.get(String(nome || "").trim().toLowerCase()) || "Energia";
  const { ritual, lista, bonus } = criarGrimorio(normalizarElemento);
  return { circuloMaximo, normalizarElemento, ritual, lista, bonus };
}

function montarBibliotecaFicha({ util, grimorio, cabecalho, movimento, personagens, trilhas, equipamentos }) {
  const bonusRitual = ritual => String(ritual.bon || grimorio.bonus[ritual.n] || "").trim();
  function consultar(abrir, painel) {
    const categorias = catalogo();
    const global = "Todas as categorias";
    const indice = new Map();
    function pesquisar(itens, corresponde) {
      if (!corresponde) return itens;
      const nomes = [], mencoes = [];
      for (const item of itens) {
        if (!indice.has(item)) indice.set(item, {
          nome: util.normalizarBusca(item[0]),
          texto: util.normalizarBusca(item.join(" ")),
        });
        const { nome, texto } = indice.get(item);
        if (corresponde(nome)) nomes.push(item);
        else if (corresponde(texto)) mencoes.push(item);
      }
      return nomes.concat(mencoes);
    }
    function itensDaCategoria(categoria) {
      if (categoria !== global) return categorias[categoria];
      return todas ??= Object.entries(categorias).flatMap(([grupo, itens]) =>
        itens.map(([nome, texto, detalhe]) => [nome, texto, [grupo, detalhe].filter(Boolean).join(" · ")])
      );
    }
    let todas;
    abrir("Biblioteca", `<div class="filters">
      <select aria-label="Categoria">${[...Object.keys(categorias), global]
        .map(nome => `<option>${cabecalho.escapar(nome)}</option>`).join("")}</select>
      <label>${cabecalho.icone("search")}<input type="search" placeholder="Buscar na biblioteca" aria-label="Buscar na biblioteca" aria-controls="results" enterkeyhint="search" autocomplete="off" spellcheck="false"></label>
    </div>
    <div id="resultCount" role="status"></div><div id="results"></div>`);
    painel.classList.add("library");
    const busca = painel.querySelector("input");
    const categoria = painel.querySelector("select");
    const resultados = painel.querySelector("#results");
    const contador = painel.querySelector("#resultCount");
    const exibir = util.listaFiltravel(resultados, ([nome, texto, detalhe]) => {
      const item = document.createElement("details");
      // Deixar o navegador medir linhas com maior chance de quebrar no celular.
      if (nome.length > 26 || detalhe?.length > 32) item.className = "resultado-longo";
      const resumo = document.createElement("summary");
      const titulo = document.createElement("span");
      titulo.textContent = nome;
      resumo.append(titulo);
      if (detalhe) {
        const meta = document.createElement("small");
        meta.textContent = detalhe;
        resumo.append(meta);
      }
      const descricao = document.createElement("p");
      descricao.textContent = texto;
      item.append(resumo, descricao);
      return item;
    });
    function filtrar() {
      const corresponde = util.filtroBusca(busca.value, true);
      const itens = itensDaCategoria(categoria.value);
      const lista = pesquisar(itens, corresponde);
      const quantidade = lista.length === 1 ? "1 resultado" : lista.length + " resultados";
      if (contador.textContent !== quantidade) contador.textContent = quantidade;
      exibir(lista, categoria.value !== global && corresponde
        ? '<button type="button" data-busca-global>Buscar em todas as categorias</button>'
        : "<p>Nenhum resultado. Tente outro nome ou categoria.</p>");
      resultados.scrollTop = 0;
    }
    resultados.addEventListener("click", evento => {
      if (!evento.target.closest("[data-busca-global]")) return;
      categoria.value = global;
      filtrar();
      busca.focus({ preventScroll: true });
    });
    busca.oninput = filtrar;
    categoria.onchange = () => {
      filtrar();
      movimento.nexEnterList(resultados);
    };
    filtrar();
    if (matchMedia("(pointer: fine)").matches) busca.focus({ preventScroll: true });
  }
  const catalogo = () => ({
    Origens: Object.entries(personagens.origens).map(([e, a]) => [e, a.pow + " — " + a.desc]),
    Classes: Object.entries(trilhas.porClasse).map(([e, a]) => [
      e,
      (personagens.habilidadesClasse[e] || []).map((o) => o.n + " — " + o.desc).join(`
`) || a.join(", "),
    ]),
    Trilhas: Object.entries(trilhas.porClasse).flatMap(([e, a]) =>
      a.slice(1).map((o) => [
        o,
        (trilhas.habilidades[o] || []).map((t) => t.slice(0, 2).join(" — ")).join(`
`) || e,
        e,
      ]),
    ),
    Poderes: [
      ...Array.from(new Set(Object.values(personagens.poderesClasse).flat()), ([e, a]) => [e, a]),
      ...personagens.poderesParanormais.map(([e, a, , , o]) => [e, a + " — " + o]),
    ],
    Armas: equipamentos.armas.map(([nome, categoria, dano, critico, alcance, tipo, espacos, pericia, municao, , descricao]) => [
      nome,
      ["Dano " + dano, "Crítico " + critico, equipamentos.tiposDano[tipo] || tipo, alcance === "—" ? "Corpo a corpo" : alcance,
        pericia, municao, descricao].filter(Boolean).join(" · "),
      "Cat. " + categoria + " · " + espacos + " esp.",
    ]),
    Itens: Object.values(equipamentos.itens)
      .flat()
      .map(([e, a, o, t]) => [e, t, "Cat. " + a + " · " + o + " esp."]),
    Melhorias: Object.entries({
      Armas: equipamentos.melhoriasArmas.filter(([e]) => !equipamentos.melhorias.mun.some(([a]) => a === e)),
      Proteções: equipamentos.melhorias.pro,
      Acessórios: equipamentos.melhorias.ace,
      Munições: equipamentos.melhorias.mun,
    }).flatMap(([e, a]) => a.map(([o, t]) => [o, t, e])),
    Maldições: Object.entries(equipamentos.maldicoes).flatMap(([e, a]) =>
      a.map(([o, t, r]) => [o, r, { arm: "Armas", pro: "Proteções", ace: "Acessórios" }[e] + " · " + t]),
    ),
    Rituais: grimorio.lista.map((e) => [e.n, e.c + "º círculo — " + e.desc, e.el]),
  });

  return {
    bonusRitual, consultar,
  };
}
