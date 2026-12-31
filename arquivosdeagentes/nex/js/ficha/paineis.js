function montarSimbolosFicha({ personagens, carregarFonteAbas }) {
  const svgNS = "http://www.w3.org/2000/svg";
  const rotulos = new Map();
  let glifos;
  let carregando;

  function prepararFonte() {
    if (document.documentElement.classList.contains("leitura-fonte")) return;
    if (!glifos) {
      if (carregando) return;
      const tarefa = carregarFonteAbas();
      if (!tarefa) return;
      carregando = tarefa.then(fonte => {
        glifos = fonte;
        prepararFonte();
      }).catch(() => {
        // Se o download falhar, manter o texto e permitir uma nova tentativa.
        carregando = null;
      });
      return;
    }
    const abas = document.querySelectorAll("#pnav > button > span, .main-tabs > button, .sub-tabs-sk > button");
    for (const aba of abas) {
      if (aba.querySelector(".arte-aba")) continue;
      const texto = aba.parentElement.getAttribute("aria-label") || aba.textContent;
      const letras = Array.from(texto.trim().toUpperCase());
      if (!letras.length || letras.some(letra => !glifos[letra])) continue;
      const espaco = aba.closest(".main-tabs") ? -31 : 0;
      const abreviar = aba.matches(".ra");
      if (abreviar) {
        const curta = desenharRotulo(Array.from("AÇÕES"), 0, false);
        curta.classList.add("abreviada");
        aba.append(curta);
      }
      aba.append(desenharRotulo(letras, espaco, abreviar));
      aba.classList.add("rotulo-aba");
    }
  }
  document.addEventListener("change", ({ target }) => {
    if (target.dataset.leitura === "fonte" && !target.checked) prepararFonte();
  });

  function desenharRotulo(letras, espaco, abreviar) {
    const chave = letras.join("") + "|" + espaco + "|" + abreviar;
    if (rotulos.has(chave)) return rotulos.get(chave).cloneNode(true);
    const svg = document.createElementNS(svgNS, "svg");
    svg.classList.add("arte-aba");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.setAttribute("preserveAspectRatio", "none");
    let largura = 0;
    for (const letra of letras) {
      const [avanco, desenho] = glifos[letra];
      if (desenho) {
        const caminho = document.createElementNS(svgNS, "path");
        caminho.setAttribute("d", desenho);
        caminho.setAttribute("transform", `translate(${largura} 1440) scale(1 -1)`);
        svg.append(caminho);
      }
      largura += letra === " " && abreviar ? 410 : avanco + espaco;
    }
    svg.setAttribute("viewBox", `0 0 ${largura} 2048`);
    svg.style.width = largura / 2048 + "em";
    rotulos.set(chave, svg);
    return svg.cloneNode(true);
  }
  function observar(area, localizarDestino) {
    let gesto;
    const passivo = { passive: true };
    function cancelar() {
      if (gesto?.frame != null) cancelAnimationFrame(gesto.frame);
      if (gesto?.moved) {
        gesto.target.classList.remove("swiping");
        gesto.target.style.removeProperty("translate");
      }
      gesto = null;
    }
    function podeDeslizar() {
      return gesto?.target.isConnected && !document.querySelector(".org-dragging,.blk-drag");
    }
    function iniciar(evento) {
      cancelar();
      if (evento.touches.length !== 1 || window.visualViewport?.scale > 1.01) return;
      const { clientX: x, clientY: y } = evento.touches[0];
      if (x < 24 || x > innerWidth - 24) return;
      const destino = localizarDestino(evento.target);
      if (destino?.target) gesto = { ...destino, x, y, start: evento.timeStamp };
    }
    function mover(evento) {
      if (!gesto) return;
      if (evento.touches.length !== 1 || !podeDeslizar()) return cancelar();
      const dx = evento.touches[0].clientX - gesto.x;
      const dy = evento.touches[0].clientY - gesto.y;
      if (!gesto.moved && Math.abs(dx) + Math.abs(dy) < 9) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.6 || (gesto.leftOnly && dx > 0)) return cancelar();
      gesto.moved = true;
      if (matchMedia("(prefers-reduced-motion: reduce)").matches || document.querySelector("#portal.still")) return;
      gesto.offset = Math.sign(dx) * Math.min(26, Math.abs(dx) * 0.25);
      gesto.frame ??= requestAnimationFrame(() => {
        gesto.frame = null;
        gesto.target.classList.add("swiping");
        gesto.target.style.translate = gesto.offset + "px";
      });
    }
    function finalizar(evento) {
      if (!gesto?.moved || evento.touches.length || !podeDeslizar()) return cancelar();
      const { x, y, start, leftOnly, commit } = gesto;
      cancelar();
      const dx = evento.changedTouches[0].clientX - x;
      const dy = evento.changedTouches[0].clientY - y;
      if (Math.abs(dx) < Math.max(50, Math.abs(dy) * 1.6)) return;
      if (evento.timeStamp - start > 850 || (leftOnly && dx > 0)) return;
      if (evento.cancelable) evento.preventDefault();
      commit(dx < 0 ? 1 : -1);
    }
    window.addEventListener("blur", cancelar);
    document.addEventListener("visibilitychange", cancelar);
    area.addEventListener("touchstart", iniciar, passivo);
    area.addEventListener("touchmove", mover, passivo);
    area.addEventListener("touchcancel", cancelar, passivo);
    area.addEventListener("touchend", finalizar);
  }
  function pentagrama(miniatura = false, agente = null) {
    const idAnel = agente ? "archiveRing" + agente.index : miniatura ? "portalRing" : "runeRing",
      centroX = 144,
      centroY = 137,
      pontos = Object.values(personagens.posicoesAtributos).map(([, x, y]) => [x, y]),
      estrela = [0, 2, 4, 1, 3, 0].map((indice, ordem) => `${ordem === 0 ? "M" : "L"}${pontos[indice][0]},${pontos[indice][1]}`).join(" "),
      contorno = pontos.map(([x, y], ordem) => `${ordem === 0 ? "M" : "L"}${x},${y}`).join(" ") + " Z",
      hexagono = ([x, y]) => {
        const externo = [
            [0, -39],
            [33.8, -19.5],
            [33.8, 19.5],
            [0, 39],
            [-33.8, 19.5],
            [-33.8, -19.5],
          ]
            .map(([dx, dy]) => `${x + dx},${y + dy}`)
            .join(" "),
          interno = [
            [0, -33],
            [28.5, -16.5],
            [28.5, 16.5],
            [0, 33],
            [-28.5, 16.5],
            [-28.5, -16.5],
          ]
            .map(([dx, dy]) => `${x + dx},${y + dy}`)
            .join(" ");
        return `<polygon points="${externo}" style="fill:var(--hex-fill,#121212);stroke:var(--hex-line,#ffffff)" stroke-width="2.6"/>
            <polygon points="${interno}" fill="none" style="stroke:var(--hex-line,#ffffff);stroke-opacity:.65" stroke-width="1.1"/>`;
      };
    return `
  <svg class="pentagram-svg" viewBox="0 0 288 274">
    <defs>
      <path id="${idAnel}" d="M 144,137 m -96,0 a 96,96 0 1,1 192,0 a 96,96 0 1,1 -192,0"/>
    </defs>
    <circle cx="${centroX}" cy="${centroY}" r="102" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="1"/>
    <circle cx="${centroX}" cy="${centroY}" r="90" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="1.3"/>
    <text font-size="7.4" fill="rgba(255,255,255,0.62)" letter-spacing="2.8" font-family="var(--f-title)">
      <textPath href="#${idAnel}">✦ ORDO ❖ REALITAS ✦ TENEBRAE ❖ SANGUIS ✦ SCIENTIA ❖ VIS ✦</textPath>
    </text>
    <path d="${contorno}" fill="none" stroke="rgba(255,255,255,0.38)" stroke-width="1.4"/>
    <path d="${estrela}" fill="none" stroke="rgba(255,255,255,0.52)" stroke-width="1.8"/>
    <circle cx="${centroX}" cy="${centroY}" r="41" fill="#ffffff"/>
    <circle cx="${centroX}" cy="${centroY}" r="36" fill="none" stroke="#121212" stroke-width="1.2" stroke-dasharray="3 2"/>
    ${miniatura ? "" : `<text x="${centroX}" y="${centroY + 4}" text-anchor="middle" fill="#101010" font-family="var(--f-title)" font-weight="800" font-size="11" letter-spacing="0.5">ATRIBUTOS</text>`}
    ${pontos.map(hexagono).join("")}
    ${
      agente
        ? Object.entries(personagens.posicoesAtributos)
            .map(
              ([sigla, [, x, y]]) => `
      <g text-anchor="middle" fill="var(--hex-line,#fff)" font-family="var(--f-title)">
        <text x="${x}" y="${y + 2}" font-size="29">${Number(agente.attr[sigla]) || 0}</text>
        <text x="${x}" y="${y + 21}" font-size="16">${sigla}</text>
      </g>`,
            )
            .join("")
        : ""
    }
  </svg>`;
  }

  return {
    prepararFonte, observar, pentagrama,
  };
}

function montarPainelFicha({
  regras, personagens, tipos, atributos, util, progressao, trilhas, seletores, simbolos, modelo,
  condicoes, dialogos, movimento,
}) {
  function habilidades(ficha) {
    const lista = ficha.hab.map((habilidade, indice) => ({ h: habilidade, i: indice }));
    const versatilidade = regras.versatilidade(ficha);
    if (versatilidade && ficha.nex >= versatilidade.min) {
      const escolha = regras.versatilidadeEscolhida(ficha);
      const desc = escolha
        ? [escolha.trilha, escolha.nome].filter(Boolean).join(" · ") + " — " + escolha.desc
        : versatilidade.desc;
      lista.unshift({ h: { n: versatilidade.n, tipo: "Classe", desc }, versatilidade: true, escolha });
    }
    if (ficha.origem !== "Profetizado") return lista;
    const origem = personagens.origens.Profetizado;
    const ehPremonicao = ({ h }) => tipos.tipoHabilidade(h) === "Origem" && tipos.nomeHabilidade(h) === origem.pow;
    const premonicao = lista.find(ehPremonicao);
    if (!premonicao) {
      return [{ h: { n: origem.pow, tipo: "Origem", desc: origem.desc }, premonicao: true }, ...lista];
    }
    premonicao.premonicao = true;
    return lista.filter(item => item === premonicao || !ehPremonicao(item));
  }
  function filtrarHabilidades(ficha, filtros) {
    const busca = regras.textoBusca(filtros.hq);
    return habilidades(ficha).filter(({ h: habilidade, premonicao, escolha }) => {
      const ativa = premonicao || escolha?.custos.length || tipos.custoHabilidade(habilidade);
      if (filtros.hf === "ativa" && !ativa) return false;
      if (filtros.hf === "passiva" && ativa) return false;
      if (filtros.hf === "origem" && tipos.tipoHabilidade(habilidade) !== "Origem") return false;
      if (!busca) return true;
      const texto = [habilidade.n, habilidade.desc, tipos.tipoHabilidade(habilidade)].join(" ");
      return regras.textoBusca(texto).includes(busca);
    });
  }
  function peCena(ficha) {
    return ficha.origem === "Profetizado" ? Math.min(2, Math.max(0, Number(ficha.scenePE) || 0)) : 0;
  }
  function peDisponivel(ficha) {
    const atual = ficha.cur.pe;
    return (atual === "" || atual == null ? atributos.limites(ficha).pe : Number(atual)) + peCena(ficha);
  }
  function gastarPE(custo, ficha) {
    const temporarios = peCena(ficha);
    const saldo = peDisponivel(ficha) - temporarios;
    if (temporarios) ficha.scenePE = Math.max(0, temporarios - custo);
    ficha.cur.pe = Math.max(saldo, Number(ficha.cur.pe) || 0) - Math.max(0, custo - temporarios);
  }
  function campo(chave, valor, opcoes = "") {
    return `<input data-k="${chave}" value="${util.escapar(valor)}" ${opcoes}>`;
  }
  const { avatar, iconesRecursos } = util;
  function bonusDefesa(ficha) {
    const itens = [...(Array.isArray(ficha.inv) ? ficha.inv : []), ...(Array.isArray(ficha.arm) ? ficha.arm : [])];
    let protecao = 0;
    let escudo = 0;
    for (const item of itens) {
      const nome = regras.normalizar(item?.n);
      const base = nome.startsWith("protecao leve") ? 5 : nome.startsWith("protecao pesada") ? 10 : 0;
      if (!base && !nome.startsWith("escudo")) continue;
      const reforco = item.mods?.includes("Reforçada") ? 2 : 0;
      const maldicoes = (item.maldicoes || []).filter(tipo => tipo === "Cinética" || tipo === "Letárgica");
      const adicional = reforco + maldicoes.length * 2;
      if (base) protecao = Math.max(protecao, base + adicional);
      else escudo = Math.max(escudo, 2 + adicional);
    }
    return Math.max(Number(ficha.def) || 0, protecao + escudo);
  }
  function defesa(ficha, penalidade) {
    const sobrecarga = regras.calcularCarga(ficha).overloaded ? 5 : 0;
    const origem = ficha.origem === "Policial" ? 2 : 0;
    return 10 + (Number(ficha.attr.AGI) || 0) + bonusDefesa(ficha) + origem - penalidade - sobrecarga;
  }
  function habilidadesDaClasse(ficha) {
    const esc = util.escapar;
    const habilidades = personagens.habilidadesClasse[ficha.classe] || [];
    if (!habilidades.length) {
      const texto = ficha.classe === "Sobrevivente"
        ? "A partir do estágio 2, escolha uma trilha na ficha para definir suas habilidades."
        : "O Mundano não recebe habilidades de classe. Confira o poder da sua origem.";
      return `<p>${texto}</p>`;
    }
    const atuais = habilidades.filter(h => !h.min || h.min <= ficha.nex);
    const futuras = habilidades.filter(h => h.min > ficha.nex).sort((a, b) => a.min - b.min);
    function descrever(h) {
      const faixa = h.tiers?.filter(([min]) => min <= ficha.nex).at(-1);
      const regra = h.min > ficha.nex ? "NEX " + h.min + "%" : faixa?.[1];
      return `<div class="pf-habilidade">
        <div><strong>${esc(h.n)}</strong>${regra ? `<small>${esc(regra)}</small>` : ""}</div>
        <p>${esc(h.desc)}</p>
      </div>`;
    }
    return `<h5>Habilidades em NEX ${ficha.nex}%</h5>
      ${atuais.map(descrever).join("")}
      ${futuras.length ? `<details><summary>Próximas habilidades</summary>${futuras.map(descrever).join("")}</details>` : ""}`;
  }

  function opcoesClasse() {
    return Object.keys(atributos.recursosClasse).filter(nome => nome !== "Sem classe").map(nome => {
      const iniciais = (personagens.habilidadesClasse[nome] || []).filter(h => !h.min || h.min <= 5);
      const resumo = iniciais.map(h => h.n).join(" e ") ||
        (nome === "Sobrevivente" ? "Habilidades de trilha" : "Sem habilidade de classe");
      return { val: nome, label: nome, resumo };
    });
  }

  function mostrarHabilidadesClasse(ficha, teclado) {
    const botao = util.buscar('#app [data-field="classe"] .csel-btn');
    if (!botao) return;
    const conteudo = `<div class="pf-habilidades">${habilidadesDaClasse(ficha)}</div>`;
    const previa = document.createElement("aside");
    if (!previa.showPopover) {
      dialogos.abrir(util.escapar(ficha.classe), conteudo, null);
      return;
    }
    previa.className = "previa-classe";
    previa.popover = "auto";
    previa.setAttribute("aria-label", "Habilidades de " + ficha.classe);
    previa.innerHTML = `<header><strong>${util.escapar(ficha.classe)}</strong>
      <button type="button" aria-label="Fechar habilidades">×</button></header>${conteudo}`;
    const coluna = botao.closest(".col-left");
    // O popover usa as coordenadas da janela, fora da escala da coluna.
    util.buscar("#app").append(previa);
    const fechar = previa.querySelector("button");
    fechar.onclick = () => previa.hidePopover();
    const eventos = new AbortController();
    previa.addEventListener("toggle", evento => {
      if (evento.newState !== "closed") return;
      eventos.abort();
      previa.remove();
    });
    function posicionar() {
      if (!previa.matches(":popover-open")) return;
      const campo = botao.getBoundingClientRect();
      const area = coluna.getBoundingClientRect();
      const tela = util.areaVisivel();
      if (!campo.width || campo.bottom <= area.top || campo.top >= area.bottom) return previa.hidePopover();
      const largura = Math.min(392, tela.largura - 20);
      const x = area.left + (area.width - largura) / 2;
      const abaixo = tela.fundo - campo.bottom - 16;
      const acima = campo.top - tela.topo - 16;
      const subir = abaixo < 230 && acima > abaixo;
      const altura = Math.max(0, Math.min(tela.altura - 20, subir ? acima : abaixo));
      Object.assign(previa.style, {
        width: largura + "px",
        left: Math.max(tela.esquerda + 10, Math.min(x, tela.direita - largura - 10)) + "px",
        maxHeight: altura + "px",
        top: subir ? "auto" : campo.bottom + 6 + "px",
        bottom: subir ? innerHeight - campo.top + 6 + "px" : "auto",
      });
    }
    const ajustar = () => requestAnimationFrame(posicionar);
    for (const alvo of [window, window.visualViewport]) {
      alvo?.addEventListener("resize", ajustar, { signal: eventos.signal });
    }
    coluna.addEventListener("scroll", ajustar, { signal: eventos.signal, passive: true });
    previa.showPopover();
    posicionar();
    if (teclado) fechar.focus({ preventScroll: true });
  }

  function campoNivel(ficha, onPick) {
    const label = ficha.classe === "Sobrevivente" ? "Progressão" : "NEX";
    const seletor = seletores.criar({
      key: "nex", val: ficha.nex, options: progressao.opcoesNivel(ficha.classe), variant: "csel-strip", label, onPick,
    });
    return `<div class="status-progress"><small>${label}</small>${seletor}</div>`;
  }
  function campoTrilha(ficha, onPick) {
    const options = [...(trilhas.porClasse[ficha.classe] || ["Sem Trilha"])];
    if (ficha.backupTrail?.classe === ficha.classe && !options.includes(ficha.backupTrail.n)) options.push(ficha.backupTrail.n);
    return seletores.criar({
      key: "trilha", val: options.includes(ficha.trilha) ? ficha.trilha : options[0], options,
      variant: "csel-id", label: "Trilha", placeholder: "Trilha", onPick,
    });
  }
  function recursosDaFicha(ficha) {
    return ficha.noSan
        ? [
            ["pv", "VIDA", "res-pv", iconesRecursos.pv],
            ["pe", "ESFORÇO", "res-pe", iconesRecursos.pe],
            ["san", "DETERMINAÇÃO", "res-san", iconesRecursos.san],
          ]
        : [
            ["pv", "VIDA", "res-pv", iconesRecursos.pv],
            ["san", "SANIDADE", "res-san", iconesRecursos.san],
            ["pe", "ESFORÇO", "res-pe", iconesRecursos.pe],
          ];
  }
  function tituloCondicao(vida, pontos, semSanidade) {
    if (vida) return pontos === 3 ? "MORTO (3/3)" : `MORRENDO (${pontos}/3)`;
    if (pontos === 3) return semSanidade ? "COLAPSO (3/3)" : "INSANO (3/3)";
    return `${semSanidade ? "SEM DETERMINAÇÃO" : "ENLOUQUECENDO"} (${pontos}/3)`;
  }
  function marcadores(vida, pontos) {
    const condicao = vida ? "morrendo" : "insano";
    const dica = vida ? "Pontos de Morrendo (3 = Morto)" : "Pontos de Insanidade (3 = Insano)";
    const botoes = [1, 2, 3].map(i =>
      `<button type="button" class="res-dot ${pontos >= i ? "on" : ""} ${pontos === 3 ? "dead" : ""}" data-a="conddot" data-i="${condicao}" data-l="${i}" aria-label="Ponto ${i} de ${condicao}"></button>`);
    return `<span class="res-dots" title="${dica}">${botoes.join("")}</span>`;
  }
  function linhaRecurso(ficha, limites, [chave, nome, classe, icone]) {
    const atual = ficha.cur[chave] ?? limites[chave];
    const vida = chave === "pv";
    const contador = vida ? ficha.morrendoPts : ficha.insanoPts;
    const pontos = chave === "pe" ? 0 : Math.max(0, Math.min(3, Number(contador) || 0));
    const zerado = atual <= 0 || pontos > 0;
    const mostrarPontos = zerado && chave !== "pe";
    const limite = Number(limites[chave]);
    const preenchimento = zerado || !(limite > 0) ? 100 : Math.min(100, atual / limite * 100);
    const saturacao = zerado ? 0 : preenchimento / 100;
    const temporario = chave === "pe" && peCena(ficha);
    const titulo = mostrarPontos ? tituloCondicao(vida, pontos, ficha.noSan)
      : temporario ? nome + " +" + temporario + " TEMP." : nome;
    const valor = mostrarPontos ? marcadores(vida, pontos) : `<div class="res-vals">
          ${campo("cur." + chave, atual, `type="number" inputmode="numeric" aria-label="${nome} atual"`)}
          <span>/</span>
          ${campo("max." + chave, limites[chave], `type="number" inputmode="numeric" aria-label="Limite de ${nome}" ` + (ficha.auto ? "readonly" : ""))}
        </div>`;
    return `
        <div class="res-row res-row-${chave} ${zerado ? "is-zero" : ""}"${pontos > 0 ? ` data-cond="${pontos}"` : ""}>
          <div class="res-ico">${icone}</div>
          <div class="res-bar ${classe} ${zerado ? "res-zero" : ""} " data-k="${chave}" style="--fill:${preenchimento.toFixed(1)}%;--sat:${saturacao.toFixed(2)}">
            <button class="res-step" data-a="dec" data-i="${chave}" aria-label="Diminuir ${nome}">&lsaquo;<span class="alvo-recurso" aria-hidden="true"></span></button>
            <div class="res-mid${titulo.length > 19 ? " res-longa" : ""}">
              <div class="res-title">${titulo}</div>
              ${valor}
            </div>
            <button class="res-step" data-a="inc" data-i="${chave}" aria-label="Aumentar ${nome}">&rsaquo;<span class="alvo-recurso" aria-hidden="true"></span></button>
          </div>
        </div>`;
  }
  function recursoAtual(ficha, chave) {
    const recurso = recursosDaFicha(ficha).find(([id]) => id === chave);
    return linhaRecurso(ficha, atributos.limites(ficha), recurso);
  }
  function colunaEsquerda({ ficha, navegacao }) {
    const calculados = atributos.calcularRecursos(ficha),
      limites = ficha.auto ? { pv: calculados.pv, pe: calculados.pe, san: calculados.san } : ficha.max,
      carga = regras.calcularCarga(ficha),
      descricao = ficha.auto && calculados.notes.length ? ` title="${util.escapar(calculados.notes.join(" | "))}"` : "",
      semTrilha = ficha.classe === "Mundano" || Number(ficha.nex) < 10;
    return `
  <section class="col-left ${navegacao.pSec === "left" ? "p-active" : ""}">
    <div class="id-wrap">
      <button class="avatar" data-a="avatar" ${avatar(ficha.avatar)} aria-label="Enviar ou ajustar retrato" title="Enviar ou ajustar retrato">${ficha.avatar ? "" : '<span class="arq-sym" aria-hidden="true"></span>'}</button>
      <div class="id-fields">
        ${window.nexPlayerName ? campo("jogador", window.nexPlayerName, 'readonly aria-label="Jogador"') : campo("jogador", ficha.jogador, 'placeholder="Jogador" aria-label="Jogador"')}
        ${campo("personagem", ficha.personagem, `placeholder="Personagem" aria-label="Personagem" maxlength="${modelo.limiteNomePersonagem}" title="Até ${modelo.limiteNomePersonagem} caracteres"`)}
        ${seletores.criar({ key: "origem", val: ficha.origem, options: personagens.nomesOrigens, variant: "csel-id", label: "Origem", placeholder: "Origem" })}
        <div class="id-row-split"${semTrilha ? ' style="grid-template-columns:minmax(0,1fr)"' : ""}>
          ${seletores.criar({ key: "classe", val: ficha.classe, options: opcoesClasse(), variant: "csel-id", label: "Classe", placeholder: "Classe" })}
          ${semTrilha ? "" : campoTrilha(ficha)}
        </div>
      </div>
    </div>

    <div class="attribute-space"><div class="pentagram-box">
      ${simbolos.pentagrama()}
      ${Object.entries(personagens.posicoesAtributos)
        .map(
          ([sigla, [nome, x, y]]) => `
        <div class="attr-node" style="left:${(x / 288) * 100}%;top:${(y / 274) * 100}%">
          ${campo("attr." + sigla, ficha.attr[sigla], `type="number" data-digits="${String(ficha.attr[sigla]).length}" min="${modelo.minimoAtributo}" max="${modelo.maximoAtributo}" aria-label="${nome}"`)}
          <span>${nome}${condicoes.avisoDados(sigla)}</span>
          <button data-a="attr" data-i="${sigla}" aria-label="${sigla} — Rolar ${nome}" title="Rolar ${nome}">${sigla}</button>
        </div>
      `,
        )
        .join("")}
    </div></div>

    <div class="status-cond-wrap">
      <div class="status-strip">
        <div data-a="defwin" role="button" tabindex="0" style="cursor:pointer" title="Toque para ver Defesa, Esquiva e Bloqueio${carga.overloaded ? " • Sobrecarga: −5" : ""}"><small>Defesa</small><b class="${condicoes.penalidade("def") || carga.overloaded ? "cond-hit" : ""}">${defesa(ficha, condicoes.penalidade("def"))}</b></div>
        ${campoNivel(ficha)}
        <div><small>PE/Turno</small><b>${atributos.limitePE(ficha)}</b></div>
        <div><small title="Deslocamento${carga.overloaded ? " • Sobrecarga: −3m" : ""}">Desloc.</small>${campo("desl", ficha.desl, 'aria-label="Deslocamento"')}${condicoes.avisoDeslocamento(ficha)}</div>
      </div>
    </div>

    <div class="res-list"${descricao}>
      ${recursosDaFicha(ficha).map(recurso => linhaRecurso(ficha, limites, recurso)).join("")}
    </div>
  </section>`;
  }
  const observador = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(entradas => {
    // As três colunas reservam o mesmo espaço. Em retrato só uma delas está visível.
    const lista = entradas.find(({ target }) => target.isConnected && target.offsetWidth)?.target;
    if (!lista) return;
    const larguraBarra = Math.max(0, lista.offsetWidth - lista.clientWidth);
    lista.closest(".stage").style.setProperty("--recuo-rolagem", larguraBarra + "px");
  });
  function cabecalhoPericias(apenas, filtro = "data-a") {
    return `<div class="sub-tabs sub-tabs-sk" style="--i:${apenas ? 1 : 0}"><i class="mt-ind" aria-hidden="true"></i>
      <button type="button" ${filtro}="all" aria-pressed="${!apenas}" class="${apenas ? "" : "on"}">TODAS AS PERÍCIAS</button>
      <button type="button" ${filtro}="only" aria-pressed="${apenas}" class="${apenas ? "on" : ""}">APENAS TREINADAS</button>
    </div>`;
  }
  function tabelaPericias(linhas) {
    return `<div class="sk-tabela"><div class="sk-head">
      <span>PERÍCIA</span>
      <span>TREINO</span>
      <span>ATRIBUTO</span>
      <span>EXTRA</span>
      <span>TOTAL</span>
    </div>${linhas}</div>`;
  }
  function dadosDePericia(nome, ficha) {
    const valor = dialogos.dadosPericia(nome, ficha);
    const quantidade = dialogos.quantidadeDados(valor);
    const icone = `<i class="sk-die-ico${valor > 0 ? "" : " zero"}" aria-hidden="true"></i>`;
    return { valor, quantidade, icones: icone.repeat(Math.min(quantidade, 10)) };
  }
  function linhaPericia(ficha, nome, apenasTreinadas) {
    const pericia = atributos.pericia(nome, ficha);
    if (apenasTreinadas && !pericia.t) return "";
    const { valor, quantidade, icones } = dadosDePericia(nome, ficha);
    const grau = movimento.grausTreinamento[pericia.t];
    return `
        <div class="sk-row" data-treino="${pericia.t}">
          <div class="sk-name">
            <strong>${nome}${condicoes.avisoDados(pericia.a, nome)}${regras.avisoCarga(nome, ficha)}</strong>
            <button type="button" class="sk-dots" data-a="skill" data-i="${nome}"
              aria-label="Rolar teste de ${nome}" title="Rolar teste de ${nome} · ${quantidade}d20${quantidade > 1 ? (valor > 0 ? ", maior resultado" : ", menor resultado") : ""}">${icones}</button>
          </div>
          <button class="star-btn" data-a="train" data-i="${nome}" title="${grau.name}" aria-label="${nome}: ${grau.name}">
            ${grau.svg}
          </button>
          <div class="sk-attr-wrap">
            ${seletores.criar({ key: `sk.${nome}.a`, val: pericia.a, options: Object.keys(personagens.posicoesAtributos), variant: "csel-attr", label: "Atributo de " + nome })}
          </div>
          <div class="sk-extra">${campo(`sk.${nome}.x`, pericia.x, 'type="number" aria-label="Bônus extra de ' + nome + '"')}</div>
          <div class="sk-tot">${atributos.bonusPericia(nome, ficha)}</div>
        </div>`;
  }
  function atualizarLinhaTreino(estrela, ficha, nome, apenasTreinadas) {
    const linha = estrela.closest(".sk-row");
    const nivel = atributos.pericia(nome, ficha).t;
    if (apenasTreinadas && !nivel) {
      const focada = estrela.matches(":focus-visible");
      seletores.limpar(linha);
      linha.remove();
      if (focada) util.buscar(".sub-tabs-sk .on")?.focus({ preventScroll: true });
      return;
    }
    const grau = movimento.grausTreinamento[nivel];
    linha.dataset.treino = nivel;
    estrela.title = grau.name;
    estrela.setAttribute("aria-label", nome + ": " + grau.name);
    estrela.innerHTML = grau.svg;
    linha.querySelector(".sk-tot").textContent = atributos.bonusPericia(nome, ficha);
  }
  function colunaCentral({ ficha, filtros, navegacao }) {
    const linhas = personagens.pericias.map(([nome]) => linhaPericia(ficha, nome, filtros.only)).join("");
    const dica = filtros.only
      ? '<p class="sk-vazia" role="status"><strong>Nenhuma perícia treinada</strong>Em “Todas as perícias”, selecione a estrela na coluna Treino.</p>'
      : "";
    return `
  <section class="col-mid ${navegacao.pSec === "mid" ? "p-active" : ""}">
    ${cabecalhoPericias(filtros.only)}
    ${tabelaPericias(`<div class="sk-scroll" id="sc">${linhas}${dica}</div>`)}
  </section>`;
  }

  return {
    habilidades, filtrarHabilidades, peCena, peDisponivel, gastarPE, campo, avatar, iconesRecursos,
    campoNivel, campoTrilha, recursosDaFicha, recursoAtual, atualizarLinhaTreino, cabecalhoPericias, tabelaPericias, dadosDePericia, habilidadesDaClasse, mostrarHabilidadesClasse, bonusDefesa, defesa, colunaEsquerda, observador, colunaCentral,
  };
}
