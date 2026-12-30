function montarRegrasFicha({ util, estado, catalogo }) {
  function versatilidade(ficha) {
    return catalogo.personagens.habilidadesClasse[ficha.classe]?.find(item => item.n === "Versatilidade");
  }
  function opcoesVersatilidade(ficha) {
    const habilidade = versatilidade(ficha);
    if (!habilidade || !(Number(ficha.nex) >= habilidade.min)) return [];
    const { personagens, trilhas, progressao } = catalogo;
    const poderes = personagens.poderesClasse[ficha.classe]
      .filter(poder => !personagens.poderesGerais.includes(poder))
      .map(([nome, desc, custo, req, multi]) => ({
        id: "poder:" + nome, nome, desc, req, multi, custos: custo ? [[custo]] : [],
      }));
    const opcoesTrilha = trilhas.porClasse[ficha.classe]
      .slice(1)
      .filter(trilha => trilha !== ficha.trilha && trilhas.habilidades[trilha]?.[0]?.[0])
      .map(trilha => {
        const [nome, desc, definidos] = trilhas.habilidades[trilha][0];
        const custos = definidos || progressao.custosTrilha[trilha]?.[0] || [];
        const usos = trilha === "Pirotécnico" ? [custos[1] || [1]] : custos;
        return {
          id: "trilha:" + trilha, trilha, nome, desc,
          custos: usos.filter(uso => !uso[2] || uso[2] <= ficha.nex),
        };
      });
    return [...poderes, ...opcoesTrilha];
  }
  function versatilidadeEscolhida(ficha) {
    const id = ficha.versatilidade?.[ficha.classe];
    return id && opcoesVersatilidade(ficha).find(opcao => opcao.id === id);
  }
  function avisar(mensagem) {
    const corpo = util.buscar("#dlg[open] .dlg-body");
    let aviso = corpo ? corpo.parentElement.querySelector(".load-warning") : util.buscar("#issueNotice");
    if (!aviso) {
      aviso = document.createElement("div");
      aviso.setAttribute("role", "alert");
      if (corpo) {
        aviso.className = "load-warning";
        corpo.before(aviso);
      } else {
        aviso.id = "issueNotice";
        document.body.append(aviso);
      }
    }
    aviso.textContent = mensagem;
    clearTimeout(aviso.expiry);
    aviso.expiry = setTimeout(() => aviso.remove(), 8000);
  }
  const poderesPorPericia = {
    Acrobacia: "Acrobático",
    Pilotagem: "Ás do Volante",
    Atletismo: "Atlético",
    Crime: "Dedos Ágeis",
    Intuição: "Detector de Mentiras",
    Medicina: "Especialista em Emergências",
    Atualidades: "Informado",
    Intimidação: "Interrogador",
    Enganação: "Mentiroso Nato",
    Investigação: "Observador",
    Adestramento: "Pai de Pet",
    Religião: "Palavras de Devoção",
    Tática: "Pensamento Tático",
    Ocultismo: "Personalidade Esotérica",
    Diplomacia: "Persuasivo",
    Ciências: "Pesquisador Científico",
    Iniciativa: "Proativo",
    Tecnologia: "Rato de Computador",
    Reflexos: "Resposta Rápida",
    Artes: "Talentoso",
    Vontade: "Teimosia Obstinada",
    Fortitude: "Tenacidade",
    Percepção: "Sentidos Aguçados",
    Sobrevivência: "Sobrevivencialista",
    Furtividade: "Sorrateiro",
  };
  function temPoder(ficha, nome) {
    return !!nome && ficha.hab.some((o) => (o.tipo === "Poder" || o.tipo === "Paranormal") && o.n === nome);
  }
  function treinamento(nome, ficha) {
    let treinoAutomatico =
        (ficha.classe === "Ocultista" && ["Ocultismo", "Vontade"].includes(nome)) ||
        (ficha.origem === "Profetizado" && (nome === "Vontade" || nome === ficha.premonitionSkill)),
      grau = Math.max(treinoAutomatico ? 1 : 0, ficha.sk[nome]?.t || 0),
      poder = temPoder(ficha, poderesPorPericia[nome]),
      bonus = grau && poder ? 2 : 0;
    return (
      nome === "Vontade" && ficha.origem === "Profetizado" && (bonus += 2),
      nome === "Diplomacia" && ficha.origem === "Diplomata" && (bonus += 2),
      nome === "Fortitude" && temPoder(ficha, "Vitalidade Reforçada") && (bonus += 2),
      nome === "Vontade" && temPoder(ficha, "Vontade Inabalável") && (bonus += 2),
      { t: Math.max(grau, poder ? 1 : 0), bonus: bonus }
    );
  }
  const periciasComCarga = new Set(["Acrobacia", "Crime", "Furtividade"]),
    numero = (valor, padrao = 0) => {
      if (valor == null || valor === "") return padrao;
      let convertido = Number(typeof valor == "string" ? valor.trim().replace(",", ".") : valor);
      return Number.isFinite(convertido) ? convertido : padrao;
    },
    espacosPositivos = (e) => Math.max(0, numero(e, 1)),
    formatarNumero = (e) => String(Math.round((numero(e) + Number.EPSILON) * 100) / 100).replace(".", ","),
    normalizar = (e) =>
      String(e || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim(),
    nomeHabilidade = (e) =>
      normalizar(
        String(e || "")
          .replace(/\s*\(Origem:[^)]*\)\s*$/, "")
          .replace(/\s+[—–-]\s+NEX\s+\d+%\s*$/i, ""),
      ),
    temHabilidade = (ficha, nome) => {
      const chave = nomeHabilidade(nome);
      if (ficha?.versatilidade && chave && nomeHabilidade(versatilidadeEscolhida(ficha)?.nome) === chave) return true;
      if (Array.isArray(ficha?.hab) && ficha.hab.some(item => nomeHabilidade(item?.n) === chave)) return true;
      const habilidades = ficha?.trackAbilities;
      return !!habilidades && typeof habilidades === "object" && Object.values(habilidades).some(item =>
        nomeHabilidade(typeof item === "string" ? item : item?.name) === chave
      );
    },
    mochilaMilitar = item => normalizar(item?.n) === "mochila militar",
    ehMochila = item => ["mochila", "mochila militar"].includes(normalizar(item?.n)),
    espacosBase = item => item?.bonusCarga == null && ehMochila(item) ? 0 : espacosPositivos(item?.esp),
    espacos = (item, ficha = estado.fichaAtual()) => {
      let base = Math.max(
        0,
        espacosBase(item) -
          Number(item?.mods?.some((t) => t === "Discreta" || t === "Discreto") || false) +
          +!!item?.mods?.includes("Blindada") +
          +!!item?.mods?.includes("Reforçada"),
      );
      return item?.n === "Revólver compacto" && ficha.arm?.find((t) => t.n === item.n) === item && treinamento("Crime", ficha).t > 0
        ? 0
        : temHabilidade(ficha, "Inventário Organizado") && Math.abs(base - 0.5) < 1e-9
          ? 0.25
          : base;
    };
  // Na ficha original a mochila militar dá um desconto fixo na carga usada.
  // Equipamentos personalizados guardam a capacidade separada dos espaços ocupados.
  function descontoMilitar(item) {
    return mochilaMilitar(item) && item.bonusCarga == null && numero(item.esp) >= 0;
  }
  function bonusCarga(item) {
    return Math.max(0, numero(item?.bonusCarga, -numero(item?.esp)));
  }
  function calcularCarga(ficha = estado.fichaAtual()) {
    let armas = Array.isArray(ficha.arm) ? ficha.arm : [],
      inventario = Array.isArray(ficha.inv) ? ficha.inv : [],
      organizado = temHabilidade(ficha, "Inventário Organizado"),
      pesoArmas = armas.reduce((total, arma) => total + espacos(arma, ficha), 0),
      pesoItens = inventario.reduce((total, item) => total + espacos(item, ficha), 0),
      forca = Math.max(0, numero(ficha.attr && ficha.attr.FOR, 0)),
      intelecto = Math.max(0, numero(ficha.attr && ficha.attr.INT, 0)),
      nex = Math.max(0, numero(ficha.nex, 0)),
      base = forca > 0 ? 5 * forca : 2,
      tecnico = ficha.classe === "Especialista" && ficha.trilha === "Técnico" && nex >= 10,
      forcaEfetiva = tecnico ? forca + intelecto : forca,
      baseTecnico = tecnico ? (forcaEfetiva > 0 ? 5 * forcaEfetiva : 2) : base,
      bonusTecnico = baseTecnico - base,
      bonusOrganizado = organizado ? intelecto : 0,
      muambeiro = ficha.classe === "Especialista" && ficha.trilha === "Muambeiro" && nex >= 10,
      bonusMuambeiro = muambeiro ? 5 : 0,
      mochilas = inventario.filter(mochilaMilitar).length,
      bonusMilitar = inventario.reduce((max, item) => mochilaMilitar(item) ? Math.max(max, bonusCarga(item)) : max, 0),
      desconto = bonusMilitar <= 2 && inventario.some(descontoMilitar) ? 2 : 0,
      bonusItens = inventario.reduce((total, item) => mochilaMilitar(item) ? total : total + bonusCarga(item), desconto ? 0 : bonusMilitar),
      ocupado = pesoArmas + pesoItens - desconto,
      capacidade = base + bonusTecnico + bonusOrganizado + bonusMuambeiro + bonusItens,
      maximo = capacidade * 2,
      sobrecarga = ocupado > capacidade + 1e-9,
      excesso = ocupado > maximo + 1e-9;
    return {
      usedArm: pesoArmas,
      usedItems: pesoItens,
      used: ocupado,
      forVal: forca,
      intVal: intelecto,
      nex: nex,
      base: base,
      isTecnico: tecnico,
      techEffectiveFor: forcaEfetiva,
      techBase: baseTecnico,
      techBonus: bonusTecnico,
      organized: organizado,
      organizedBonus: bonusOrganizado,
      isMuambeiro: muambeiro,
      muambeiroBonus: bonusMuambeiro,
      backpacks: mochilas,
      backpackDiscount: desconto,
      itemBonus: bonusItens,
      cap: capacidade,
      maximum: maximo,
      overloaded: sobrecarga,
      excessive: excesso,
    };
  }
  function itemCatalogo(grupo, indice) {
    if (grupo === "arm") {
      const arma = catalogo.equipamentos.armas[indice];
      if (!arma) return;
      const [n, cat, dano, crit, alc, tipo, esp, sk, mun, cap] = arma;
      return { n, sk, dano: dano.split("/")[0], crit, cat, alc, tipo, esp, desc: "", mun: mun || "Nenhuma", cap: cap || 0, carga: 0 };
    }
    const dados = catalogo.equipamentos.itens[grupo]?.[indice];
    if (!dados) return;
    const [n, cat, esp, desc, quantidade] = dados;
    const item = { grupo, n, cat, esp, desc: grupo === "mun" ? "" : desc };
    const usos = usosItem(n);
    if (usos != null) item.usesMax = item.usesLeft = usos;
    if (grupo === "mun") Object.assign(item, { mun: n, qm: quantidade, qmax: quantidade });
    return item;
  }
  function simularItem(ficha, grupo, item, indice = null) {
    let copia = { ...ficha, arm: [...(ficha.arm || [])], inv: [...(ficha.inv || [])] };
    return (
      (grupo !== "arm" && grupo !== "inv") || (indice == null || indice < 0 || indice >= copia[grupo].length ? copia[grupo].push(item) : (copia[grupo][indice] = item)),
      copia
    );
  }
  function validarCarga(ficha = estado.fichaAtual()) {
    let carga = calcularCarga(ficha);
    return carga.excessive
      ? (avisar(
          `Limite de carga excedido: ${formatarNumero(carga.used)}/${formatarNumero(carga.maximum)} espaços. O máximo é o dobro da capacidade (${formatarNumero(carga.cap)} × 2).`,
        ),
        false)
      : true;
  }
  function penalidadeCarga(pericia, ficha = estado.fichaAtual()) {
    return periciasComCarga.has(pericia) && calcularCarga(ficha).overloaded ? 5 : 0;
  }
  function avisoCarga(pericia, ficha) {
    return penalidadeCarga(pericia, ficha) ? '<em class="cond-tag" title="Sobrecarga: −5 neste teste">−5 carga</em>' : "";
  }
  function lerDeslocamento(valor) {
    let texto = String(valor ?? "")
        .trim()
        .replace(",", "."),
      emMetros = texto.match(/(-?\d+(?:\.\d+)?)\s*m\b/i),
      emQuadrados = texto.match(/(-?\d+(?:\.\d+)?)\s*q\b/i),
      metros = emMetros ? Number(emMetros[1]) : null,
      quadrados = emQuadrados ? Number(emQuadrados[1]) : null;
    if ((metros == null && quadrados != null && (metros = quadrados * 1.5), quadrados == null && metros != null && (quadrados = metros / 1.5), metros == null)) {
      let i = parseFloat(texto);
      Number.isFinite(i) && ((metros = i), (quadrados = i / 1.5));
    }
    return { meters: metros, squares: quadrados };
  }
  function formatarDeslocamento(metros, quadrados) {
    let partes = [];
    return (
      metros != null && Number.isFinite(metros) && partes.push(`${formatarNumero(Math.max(0, metros))}m`),
      quadrados != null && Number.isFinite(quadrados) && partes.push(`${formatarNumero(Math.max(0, quadrados))}q`),
      partes.join("/") || "—"
    );
  }
  const textoBusca = (valor) =>
    String(valor ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  const descricaoKitAntigo =
      "Ferramentas e componentes para melhorar ou amaldiçoar armas. Sem este kit não é possível aplicar melhorias.",
    kitAntigo = (item) =>
      /^kit de melhorias?$/.test(textoBusca(item?.n)) &&
      item.cat === "I" &&
      Number(item.esp) === 1 &&
      (!item.grupo || item.grupo === "ace") &&
      (!item.desc || item.desc === descricaoKitAntigo) &&
      !item.mods?.length &&
      !item.maldicoes?.length &&
      !item.notaMod &&
      !item.usesMax;
  const marcosTrilha = (ficha) => catalogo.progressao.marcosPersonalizados[ficha.trilha] || catalogo.personagens.marcosTrilha,
    custoAniquilador = () => catalogo.personagens.habilidadesTrilha.Aniquilador[1][2]?.[0]?.[0] ?? (catalogo.personagens.habilidadesTrilha.Aniquilador[1][2] ? 0 : 2),
    limitesTecnologia = { amp: 5, des: 1, let: 2, per: 1 },
    rituaisAntigos = {
      Definhar: "Drena a vitalidade do alvo, deixando-o fatigado ou, se passar na Fortitude, vulnerável.",
      "Arma Atroz":
        "A arma pulsa com veias de Sangue, recebendo +2 em testes de ataque e +1 na margem de ameaça.",
      "Armadura de Sangue": "Cobre a pele com uma carapaça de sangue endurecido, concedendo +5 na Defesa.",
      Descarnar:
        "Lacera violentamente a carne do alvo com garras invisíveis de Sangue, causando hemorragia severa.",
      "Lâmina do Medo":
        "Manifesta uma lâmina impossível do próprio Medo que rasga a existência e a sanidade do alvo.",
      "Amaldiçoar Tecnologia":
        "Imbui o equipamento com caos energético, concedendo uma modificação temporária.",
      Cinerária:
        "Invoca uma névoa paranoica que enfraquece a Membrana: rituais conjurados dentro dela têm a DT aumentada em +5.",
      Decadência:
        "Espirais de trevas envolvem sua mão e definham o alvo, causando dano de Morte (Fortitude reduz à metade).",
      Cicatrização:
        "O alvo recupera 3d8+3 PV e envelhece um ano. Na forma discente, a cura aumenta para 5d8+5 PV. Na verdadeira, aumenta para 7d8+7 PV.",
      Eletrocussão:
        "O alvo sofre 3d6 de dano de eletricidade e fica vulnerável por uma rodada. Se passar em Fortitude, sofre metade do dano e evita a condição. Objetos eletrônicos sofrem o dobro do dano.",
    };
  let indiceItens;
  function obterIndiceItens() {
    if (indiceItens) return indiceItens;
    const usosPorNome = new Map([
      ...catalogo.equipamentos.itens.exp.map(([e]) => [e, 1]),
      ...catalogo.equipamentos.itens.par.filter(([e]) => e.startsWith("Catalisador ")).map(([e]) => [e, 1]),
      ["Cicatrizante", 3],
      ...catalogo.equipamentos.itens.amal
        .filter(([e]) => e.startsWith("Selo Paranormal") || ["Frasco de Lodo", "Munição Jurada"].includes(e))
        .map(([e]) => [e, 1]),
      ["Caixa de dardos", 2],
      ["Caixa de sinalizadores", 2],
      ...[
        "Alimento energético",
        "Antibiótico",
        "Antídoto",
        "Antiemético",
        "Anti-histamínico",
        "Anti-inflamatório",
        "Antitérmico",
        "Broncodilatador",
        "Coagulante",
      ].map((e) => [e, 1]),
      ...["Spray de pimenta", "Taser", "Pistola de dardos", "Pistola sinalizadora"].map((e) => [e, 2]),
    ]);
    const descricaoPorNome = new Map(catalogo.equipamentos.itens.ope.map((e) => [e[0], e[3]]));
    indiceItens = { usosPorNome, descricaoPorNome };
    return indiceItens;
  }
  const correcoes = new Map([
      [
        "Empunhando duas armas (ao menos uma leve), pode atacar com cada uma ao usar Agredir. Sofre -20 nos testes de ataque até seu próximo turno.",
        "Empunhando duas armas (ao menos uma leve), pode atacar com cada uma ao usar Agredir. Sofre −1d20 nos testes de ataque até seu próximo turno.",
      ],
      [
        "Ao atacar, pode adotar postura defensiva: até seu próximo turno, +5 na Defesa e -20 nos testes de ataque.",
        "Ao atacar, pode adotar postura defensiva: até seu próximo turno, +5 na Defesa e −1d20 nos testes de ataque.",
      ],
      [
        "Ao facilitar uma investigação, gaste 1 PE para usar Força ou Agilidade no lugar do atributo-base. Se tiver sucesso, o próximo aliado que aproveitar seu bônus também recebe +20 no teste.",
        "Ao facilitar uma investigação, gaste 1 PE para usar Força ou Agilidade no lugar do atributo-base. Se tiver sucesso, o próximo aliado que aproveitar seu bônus também recebe +1d20 no teste.",
      ],
      [
        "Recebe +20 no primeiro teste de Diplomacia, Enganação, Intimidação ou Intuição em cada cena.",
        "Recebe +1d20 no primeiro teste de Diplomacia, Enganação, Intimidação ou Intuição em cada cena.",
      ],
      [
        "Acelera o tempo ao redor das feridas do alvo, estancando hemorragias e regenerando tecidos instantaneamente (o alvo envelhece 1 ano).",
        "O alvo recupera 3d8+3 PV e envelhece um ano. Na forma discente, a cura aumenta para 5d8+5 PV. Na verdadeira, aumenta para 7d8+7 PV.",
      ],
      [
        "Dispara uma corrente elétrica contra o alvo, causando dano de eletricidade e deixando-o vulnerável por uma rodada (Fortitude parcial). Dobro de dano em objetos eletrônicos.",
        "O alvo sofre 3d6 de dano de eletricidade e fica vulnerável por uma rodada. Se passar em Fortitude, sofre metade do dano e evita a condição. Objetos eletrônicos sofrem o dobro do dano.",
      ],
      [
        "Invade a mente do alvo com sigilos cortantes, causando dano de Conhecimento e atordoamento.",
        "Escolha entre causar 6d6 de dano de Conhecimento e atordoar o alvo por uma rodada ou estabelecer comunicação telepática entre duas pessoas voluntárias. Na primeira opção, Vontade reduz o dano à metade e evita o atordoamento.",
      ],
      [
        "Ao realizar um ataque, gaste PE para receber bônus no teste de ataque ou na rolagem de dano. Cada +5 pode ser distribuído livremente entre ataque e dano.",
        "Ao realizar um ataque, gaste PE para receber bônus no teste de ataque ou na rolagem de dano. A cada +5, escolha se aplica essa parcela ao ataque ou ao dano. Por exemplo, +10 permite somar +5 a cada um.",
      ],
      [
        "Ao fazer um teste de perícia em que não é treinado, gaste PE para receber os benefícios de ser treinado nela.",
        "Ao testar uma perícia em que não é treinado, você pode gastar 2 PE para ser considerado treinado apenas nesse teste.",
      ],
      [
        "Escolha duas perícias em que é treinado (exceto Luta e Pontaria). Ao testar uma delas, gaste PE para somar um dado ao resultado.",
        "Escolha duas perícias em que é treinado (exceto Luta e Pontaria). Ao testar uma delas, você pode gastar 2 PE para somar 1d6 ao resultado. Em NEX mais alto, pode escolher um dado maior pelo custo indicado.",
      ],
    ]);
  function atualizarCicatrizante(item) {
    const { usosPorNome, descricaoPorNome } = obterIndiceItens();
    const efeito = descricaoPorNome.get(item.n);
    const total = usosPorNome.get(item.n);
    if (item.desc === efeito && item.usesMax === total && item.usesLeft != null) return;
    const texto = String(item.desc ?? "").replace(/\s*\(?3\s*\/\s*3\)?\s*$/, "").trim();
    const antigo = texto === efeito + " Cada frasco permite uma aplicação." ||
      texto === efeito + " Cada frasco permite três aplicações.";
    if (item.grupo !== "ope" && !antigo) return;
    item.desc = antigo || !texto ? efeito : texto;
    // Converte o frasco antigo de um uso sem repor a aplicação já gasta.
    if (Number(item.usesMax) === 1) {
      const gastos = Number(item.usesLeft ?? 1) === 0 ? 1 : 0;
      item.usesMax = total;
      item.usesLeft = total - gastos;
    } else {
      item.usesMax ??= total;
      item.usesLeft ??= item.usesMax;
    }
  }
  function atualizarOrigem(ficha) {
    const { personagens, equipamentos, grimorio } = catalogo;
    const { usosPorNome, descricaoPorNome } = obterIndiceItens();
    const origem = personagens.origens[ficha.origem];
    if (origem?.pow) {
      const habilidade = ficha.hab.find(item => item.n === `${origem.pow} (Origem: ${ficha.origem})`);
      if (habilidade?.desc && habilidade.desc === personagens.descricoesOrigem[ficha.origem]) {
        if (ficha.origem === "Profetizado" && ficha.sk.Religião?.t === 1 && !ficha.premonitionSkill) {
          ficha.premonitionSkill = "Religião";
          ficha.sk.Religião.t = 0;
        }
        habilidade.desc = origem.desc;
      }
      if (origem.custo == null && habilidade && habilidade.desc === origem.desc && habilidade.pe === 0 && !habilidade.manualCost) {
        habilidade.pe = personagens.custoOrigem(ficha.origem);
      }
    }
    for (const arma of ficha.arm) {
      const padrao = equipamentos.armas.find(([nome]) => nome === arma.n);
      if (padrao) {
        const [dano, alternativo] = padrao[2].split("/");
        if (alternativo && arma.dano === padrao[2]) arma.dano = dano;
        if (typeof arma.desc === "string") {
          const descricao = padrao[10];
          if (descricao && arma.desc.startsWith(descricao)) arma.desc = arma.desc.slice(descricao.length).trimStart();
          if (alternativo) arma.desc = arma.desc.replace("Dano alternativo: " + alternativo + ".", "").trim();
        }
      }
      if (arma.n === "Motoserra") {
        arma.n = "Motosserra";
        if (ficha.favArm === "Motoserra") ficha.favArm = arma.n;
      }
      if (arma.n === "Lança-chamas" && arma.tipo === "Fogo") arma.tipo = "F";
    }
    for (const ritual of ficha.rit) {
      if (correcoes.has(ritual.desc)) ritual.desc = correcoes.get(ritual.desc);
      const antiga = rituaisAntigos[ritual.n];
      const padrao = grimorio.lista.find(item => item.n === ritual.n &&
        (item.desc === ritual.desc || (ritual.desc && antiga === ritual.desc)));
      if (!padrao) continue;
      if (antiga === ritual.desc) ritual.desc = padrao.desc;
      if (padrao.cd) ritual.cd ??= 1;
      if (padrao.cv) ritual.cv ??= 1;
    }
    for (let indice = ficha.inv.length - 1; indice >= 0; indice--) {
      if (kitAntigo(ficha.inv[indice])) ficha.inv.splice(indice, 1);
    }
    for (const item of ficha.inv) {
      if (item.n === "Cicatrizante") atualizarCicatrizante(item);
      if (item.usesMax != null || item.mun || (item.qm != null && item.qm !== "")) continue;
      const descricao = descricaoPorNome.get(item.n);
      if (!item.desc && descricao) item.desc = descricao;
      item.usesMax = usosPorNome.get(item.n) || 0;
      item.usesLeft = item.usesMax;
    }
    for (const habilidade of ficha.hab) {
      if (correcoes.has(habilidade.desc)) habilidade.desc = correcoes.get(habilidade.desc);
    }
  }
  function usosItem(nome) {
    return obterIndiceItens().usosPorNome.get(nome);
  }

  function foraDaOrdem(ficha = estado.fichaAtual()) {
    return ficha?.patente === "Nenhum";
  }

  return {
    versatilidade, opcoesVersatilidade, versatilidadeEscolhida, avisar, temPoder, treinamento,
    formatarNumero, normalizar, temHabilidade, mochilaMilitar, espacosBase, espacos, descontoMilitar,
    bonusCarga, calcularCarga, simularItem, validarCarga, penalidadeCarga, avisoCarga, lerDeslocamento,
    itemCatalogo, formatarDeslocamento, textoBusca, marcosTrilha, custoAniquilador, limitesTecnologia, atualizarOrigem, usosItem,
    foraDaOrdem,
  };
}

function montarAtributosFicha({ estado, catalogo, regras }) {
  const recursosClasse = {
    Combatente: [20, 4, 2, 2, 12, 3, 6, 3, 2],
    Especialista: [16, 3, 3, 3, 16, 4, 8, 4, 7],
    Ocultista: [12, 2, 4, 4, 20, 5, 10, 5, 5],
    Sobrevivente: [8, 2, 2, 1, 8, 2, 6, 2, 1],
    Mundano: [8, 0, 1, 0, 8, 0, 4, 0, 1],
  };
  recursosClasse["Sem classe"] = recursosClasse.Mundano;

  function nivel(ficha = estado.fichaAtual()) {
    if (ficha.classe === "Mundano" || ficha.nex <= 0) return 1;
    const grau = Math.max(1, Math.floor(ficha.nex / 5));
    if (ficha.classe === "Sobrevivente") return Math.min(5, grau);
    return ficha.nex >= 99 ? 20 : grau;
  }
  function limitePE(ficha = estado.fichaAtual()) {
    const limite = ficha.classe === "Sobrevivente" ? 1 : nivel(ficha);
    return ficha.origem === "Universitário" ? limite + 1 : limite;
  }
  function calcularRecursos(ficha = estado.fichaAtual()) {
    const base = recursosClasse[ficha.classe] || recursosClasse.Ocultista;
    const grau = nivel(ficha);
    const avancos = Math.max(0, grau - 1);
    const vigor = Number(ficha.attr.VIG) || 0;
    const presenca = Number(ficha.attr.PRE) || 0;
    const sobrevivente = ficha.classe === "Sobrevivente";
    const poderes = ficha.powers || {};
    const notas = [];
    let vida = base[0] + vigor + avancos * (base[1] + (sobrevivente ? 0 : vigor));
    let esforco = base[2] + presenca + avancos * (base[3] + (sobrevivente ? 0 : presenca));
    let sanidade = base[4] + avancos * base[5];
    let determinacao = base[6] + presenca + avancos * (base[7] + (sobrevivente ? 0 : presenca));

    if (ficha.classe === "Combatente" && ficha.trilha === "Tropa de Choque" && ficha.nex >= 10) {
      vida += grau;
      notas.push(`Tropa de Choque (Casca Grossa): +${grau} PV`);
    }
    if (sobrevivente && ficha.trilha === "Durão" && grau >= 2) {
      vida += 2 * grau;
      notas.push(`Trilha Durão: +${2 * grau} PV`);
    }
    if (sobrevivente && ficha.trilha === "Esotérico" && grau >= 2) {
      esforco += grau;
      notas.push(`Trilha Esotérico: +${grau} PE`);
    }
    switch (ficha.origem) {
      case "Mergulhador":
        vida += 5;
        notas.push("Mergulhador: +5 PV");
        break;
      case "Desgarrado":
        vida += grau;
        notas.push(`Origem Desgarrado (Calejado): +${grau} PV`);
        break;
      case "Vítima":
        sanidade += grau;
        determinacao += grau;
        notas.push(`Origem Vítima (Cicatrizes Psicológicas): +${grau} SAN/PD`);
        break;
      case "Universitário": {
        const adicional = 1 + Math.floor(avancos / 2);
        esforco += adicional;
        notas.push(`Origem Universitário (Dedicação): +${adicional} PE`);
        break;
      }
      case "Cultista Arrependido":
        sanidade -= Math.ceil(base[4] / 2);
        determinacao -= Math.ceil((base[6] + presenca) / 2);
        notas.push("Origem Cultista Arrependido: metade da SAN/PD inicial");
        break;
    }
    if (regras.temPoder(ficha, "Vitalidade Reforçada") && ficha.nex > 0) vida += grau;
    if (regras.temPoder(ficha, "Vontade Inabalável")) esforco += Math.floor(grau / 2);
    if (regras.temPoder(ficha, "Personalidade Esotérica")) esforco += 3;
    if (poderes.sangueFerro || regras.temPoder(ficha, "Sangue de Ferro")) {
      vida += 2 * grau;
      notas.push(`Sangue de Ferro: +${2 * grau} PV`);
    }
    if (poderes.potencialAprimorado || regras.temPoder(ficha, "Potencial Aprimorado")) {
      esforco += grau;
      notas.push(`Potencial Aprimorado: +${grau} PE`);
    }
    function extra(recurso, rotulo) {
      const valor = Number(ficha.bonusRes?.[recurso]) || 0;
      if (valor) notas.push(`Bônus Extra ${rotulo}: ${valor > 0 ? "+" : ""}${valor}`);
      return valor;
    }
    vida += extra("pv", "PV");
    esforco += extra("pe", "PE");
    const mental = extra("san", "SAN/PD");
    sanidade += mental;
    determinacao += mental;
    return {
      pv: Math.max(1, vida), pe: Math.max(0, esforco),
      san: Math.max(0, ficha.noSan ? determinacao : sanidade),
      pd: Math.max(0, determinacao), sanRaw: Math.max(0, sanidade), notes: notas,
    };
  }
  function atualizarRecursos(anteriores) {
    const ficha = estado.fichaAtual();
    if (!ficha.auto) return;
    const atuais = limites(ficha);
    for (const recurso of ["pv", "pe"]) {
      if (ficha.cur[recurso] != null && +ficha.cur[recurso] === anteriores[recurso]) ficha.cur[recurso] = atuais[recurso];
    }
  }
  function limites(ficha = estado.fichaAtual()) {
    if (!ficha.auto) return ficha.max;
    let recursos = calcularRecursos(ficha);
    return { pv: recursos.pv, pe: recursos.pe, san: recursos.san };
  }
  const pericia = (nome, ficha = estado.fichaAtual()) => {
      let dados = ficha.sk[nome] || {};
      return { ...regras.treinamento(nome, ficha), x: dados.x || 0, a: dados.a || catalogo.personagens.pericias.find((t) => t[0] === nome)[1] };
    },
    bonusPericia = (nome, ficha = estado.fichaAtual()) => {
      let dados = pericia(nome, ficha);
      return dados.t * 5 + dados.bonus + Number(dados.x || 0) - regras.penalidadeCarga(nome, ficha);
    };

  return {
    recursosClasse, nivel, limitePE, calcularRecursos, atualizarRecursos, limites, pericia, bonusPericia,
  };
}

function montarCondicoesFicha({ regras }) {
  function inteiro(valor, padrao) {
    return valor == null || valor === "" || !Number.isFinite(+valor) ? padrao : Math.max(0, Math.trunc(+valor));
  }
  const lista = {
      Abalado: { t: "−1d20 em testes", d: [[1, "*"]], next: "Apavorado" },
      Agarrado: {
        t: "Desprevenido, imóvel, −1d20 em ataques (só armas leves)",
        d: [[1, "atk"]],
        inc: ["Desprevenido", "Imóvel"],
      },
      Alquebrado: { t: "+1 PE no custo de habilidades e rituais", pe: 1 },
      Apavorado: { t: "−2d20 em perícias; não se aproxima da fonte do medo", d: [[2, "per"]] },
      Atordoado: { t: "Desprevenido e sem ações", inc: ["Desprevenido"] },
      Caído: {
        t: "−2d20 em Luta, deslocamento 1,5m; Defesa −5 contra corpo a corpo, +5 contra distância",
        d: [[2, "Luta"]],
        mv: "cai",
      },
      Cego: {
        t: "Desprevenido, lento, −2d20 em perícias de AGI e FOR",
        d: [
          [2, "pAGI"],
          [2, "pFOR"],
        ],
        inc: ["Desprevenido", "Lento"],
      },
      Confuso: { t: "Role 1d6 no início do turno" },
      Debilitado: {
        t: "−2d20 em AGI, FOR e VIG",
        d: [
          [2, "AGI"],
          [2, "FOR"],
          [2, "VIG"],
        ],
        next: "Inconsciente",
      },
      Desprevenido: { t: "Defesa −5, −1d20 em Reflexos", def: 5, d: [[1, "Reflexos"]] },
      "Em Chamas": { t: "1d6 de fogo no início do turno" },
      Enjoado: { t: "Só uma ação padrão ou de movimento" },
      Enredado: { t: "Lento, vulnerável, −1d20 em ataques", d: [[1, "atk"]], inc: ["Lento", "Vulnerável"] },
      Esmorecido: {
        t: "−2d20 em INT e PRE",
        d: [
          [2, "INT"],
          [2, "PRE"],
        ],
      },
      Exausto: {
        t: "Debilitado, lento e vulnerável",
        inc: ["Debilitado", "Lento", "Vulnerável"],
        next: "Inconsciente",
      },
      Fascinado: { t: "−2d20 em Percepção; só observa", d: [[2, "Percepção"]] },
      Fatigado: { t: "Fraco e vulnerável", inc: ["Fraco", "Vulnerável"], next: "Exausto" },
      Fraco: {
        t: "−1d20 em AGI, FOR e VIG",
        d: [
          [1, "AGI"],
          [1, "FOR"],
          [1, "VIG"],
        ],
        next: "Debilitado",
      },
      Frustrado: {
        t: "−1d20 em INT e PRE",
        d: [
          [1, "INT"],
          [1, "PRE"],
        ],
        next: "Esmorecido",
      },
      Imóvel: { t: "Deslocamento 0m", mv: "zero" },
      Inconsciente: { t: "Indefeso e sem ações", inc: ["Indefeso"] },
      Indefeso: { t: "Defesa −10, falha em Reflexos", def: 10, inc: ["Desprevenido"] },
      Lento: { t: "Metade do deslocamento", mv: "half" },
      Ofuscado: {
        t: "−1d20 em ataques e Percepção",
        d: [
          [1, "atk"],
          [1, "Percepção"],
        ],
      },
      Paralisado: { t: "Imóvel e indefeso", inc: ["Imóvel", "Indefeso"] },
      Pasmo: { t: "Sem ações" },
      Petrificado: { t: "Inconsciente, RD 10", inc: ["Inconsciente"] },
      Sangrando: { t: "Teste de Vigor (DT 20) no turno ou perde 1d6 PV" },
      Surdo: { t: "Não ouve; −2d20 em Iniciativa", d: [[2, "Iniciativa"]] },
      Surpreendido: { t: "Desprevenido e sem ações", inc: ["Desprevenido"] },
      Vulnerável: { t: "Defesa −2", def: 2 },
    };

  // As condições são lembretes manuais. Somente a sobrecarga altera o deslocamento.
  const penalidade = () => 0;
  const penalidadeDados = () => 0;
  const avisoDados = () => "";

  function avisoDeslocamento(ficha) {
    if (!regras.calcularCarga(ficha).overloaded) return "";
    const { meters } = regras.lerDeslocamento(ficha.desl);
    const metros = Math.max(0, meters - 3);
    const aviso = meters == null ? "−3m" : "agora " + regras.formatarDeslocamento(metros, metros / 1.5);
    return `<em class="cond-tag" title="Sobrecarga: −3m">${aviso}</em>`;
  }

  return {
    inteiro, lista, penalidade, penalidadeDados, avisoDados, avisoDeslocamento,
  };
}
