function montarOficinaFicha({
  regras, equipamentos, rolagens, util, ilustracoes, cartoes, estado, dialogos,
}) {
  function Z1(e, a) {
    return e === "ace" &&
      !/^(utensilio|vestimenta)/.test(regras.normalizar(a.n)) &&
      !/^(utensílio|vestimenta)/i.test(a.desc || "")
      ? []
      : equipamentos.maldicoes[e] || [];
  }
  function Y1(e, a) {
    if (a === "arm" || e.n === "Soqueira") return "arm";
    if (/^Balas (curtas|longas)$/i.test(e.n)) return "mun";
    if (/^(protecao (leve|pesada)|escudo)/.test(regras.normalizar(e.n))) return "pro";
    if (e.grupo === "ace" || equipamentos.itens.ace.some(([o]) => o === e.n) || /^(vestimenta|utensilio)/.test(regras.normalizar(e.n)))
      return "ace";
  }
  function resumoMelhorias(e, a, o, renderInfo = (mods) => mods) {
    let t = Y1(e, a);
    if (!t) return renderInfo("");
    let r = Z1(t, e).length ? "Melhorias e maldições" : "Melhorias";
    let mods = [...rolagens.modificacoes(e), ...(e.maldicoes || [])]
      .map((i) => `<span class="inv-chip mod-chip">${util.escapar(i)}</span>`)
      .join("");
    return (
      renderInfo(mods) +
      `<button type="button" class="mod-action" data-a="melhorias" data-l="${a}" data-i="${o}"
      aria-haspopup="dialog" title="${r}" aria-label="${r} · ${util.escapar(e.n)}">
      <svg aria-hidden="true" viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
        <path d="M2 6h3m4 0h9M2 14h9m4 0h3"/><circle cx="7" cy="6" r="2"/><circle cx="13" cy="14" r="2"/>
      </svg><span>Melhorias</span></button>`
    );
  } // Referências ao mesmo acervo vetorial usado por gearIcon.
  const modPrints = {
    "Calibre Grosso": "Balas longas",
    Discreta: "Coldre saque rápido",
    Explosiva: "Munição Jurada",
    Tática: "Faca tática",
    "Visão de Calor": "Óculos de visão térmica",
    Antielemento: "Catalisador ritualístico de Conhecimento",
    Ritualística: "Componentes ritualísticos de (elemento)",
    Senciente: "Vislumbre do Fim",
    Consumidora: "Ampulheta do tempo sofrido",
    Erosiva: "Dose d'A Praga",
    Lancinante: "Primeira Adaga, A",
    Predadora: "Mandíbula agonizante",
    Blindada: "Proteção pesada",
    Reforçada: "Proteção leve",
    Aprimorado: "Kit de perícia",
    Discreto: "Óculos escuros",
    "Função adicional": "Chaves",
    "Aprimorado (função adicional)": "Manual operacional",
    Instrumental: "Utensílio",
    Profética: "Lente de revelação (modificação)",
    Sombria: "Casaco de Lodo",
    Cinética: "Braçadeira reforçada",
    Lépida: "Pé de morto",
    Voltaica: "Ligação direta infernal",
    Letárgica: "Relógio de Arnaldo",
    Repulsiva: "Amarras Mortais",
    Regenerativa: "Peitoral da Segunda Chance",
    Sádica: "Coroa de Espinhos",
    Carisma: "Máscara das Pessoas nas Sombras",
    Conjuração: "Pergaminho da Pertinácia",
    "Escudo Mental": "Arreio neural",
    Reflexão: "Espelho refletor",
    Sagacidade: "Tábula do saber custoso",
    Defesa: "Escudo",
    Destreza: "Shuriken",
    Potência: "Catalisador potencializador de (elemento)",
    "Esforço Adicional": "Alimento energético",
    Disposição: "Coração Pulsante",
    Pujança: "Punhos Enraivecidos",
    Vitalidade: "Frasco de Vitalidade",
  };
  function workshopIcon(name) {
    if (modPrints[name]) return ilustracoes.nexGlyph(modPrints[name]);
    const metal = "url(#nexMetal)",
      black = "#090a0c",
      silver = "#a9acb1",
      path = (d, fill = metal, w = 3) =>
        `<path d="${d}" fill="${fill}" stroke="${w ? black : "none"}" stroke-width="${w}"/>`,
      cut = (d) => path(d, black, 0),
      shade = (d) => path(d, silver, 0),
      line = (d, w = 3) => path(d, "none", w),
      box = (x, y, w, h, r = 2, f = metal) =>
        `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="${black}" stroke-width="3"/>`,
      dot = (x, y, r, f = black, w = 0) =>
        `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${black}" stroke-width="${w}"/>`,
      group = (tr, content) => `<g transform="${tr}">${content}</g>`,
      tilt = (a, svg) => group("rotate(" + a + " 50 50)", svg),
      place = (x, y, k, svg) =>
        group("translate(" + x + " " + y + ") scale(" + k + ") translate(-50 -50)", svg),
      orig = (n) => ilustracoes.printArt[ilustracoes.printIndex.get(ilustracoes.sketchKey(n))],
      spark = (x, y, k) =>
        group(
          "translate(" + x + " " + y + ") scale(" + k + ")",
          path("M0 -15L4 -4 14 0 4 4 0 15 -4 4 -14 0 -4 -4Z", "#fff", 2),
        ),
      drop =
        path("M50 3C42 22 16 47 16 65A34 34 0 0 0 84 65C84 46 58 23 50 3Z") +
        cut("M47 27Q4 78 52 87Q26 72 47 27Z") +
        shade("M58 35Q95 76 57 88Q80 71 58 35Z"),
      gun = path("M-6 41H31V58H-6Z") + box(-9, 37, 13, 25) + line("M10 47H24"),
      shield = (d) =>
        tilt(
          -13,
          path("M50 2L92 13V56Q87 84 50 100Q13 84 8 56V13Z") +
            cut("M50 11L84 20V55Q80 77 50 91Q20 77 16 55V20Z") +
            dot(15, 18, 2) +
            dot(85, 18, 2) +
            dot(50, 95, 2) +
            d,
        );
    let art,
      scale = 0.53;
    switch (name) {
      case "Alongada":
        scale = 0.5;
        art = tilt(
          -41,
          box(-9, 33, 34, 33) +
            line("M-2 34V65M6 34V65M14 34V65") +
            box(24, 39, 81, 22) +
            box(93, 34, 16, 32) +
            cut("M30 44H88L79 49H30Z") +
            shade("M26 56H91V60H26Z") +
            path("M74 39L81 28H88V39Z"),
        );
        break;
      case "Certeira":
        art = tilt(
          -15,
          box(38, 0, 24, 100, 4) +
            box(0, 38, 100, 24, 4) +
            dot(50, 50, 43, metal, 3) +
            dot(50, 50, 34) +
            dot(50, 50, 25, metal, 3) +
            line("M50 19V38M50 62V81M19 50H38M62 50H81", 4) +
            dot(50, 50, 7) +
            dot(48, 48, 2, "white"),
        );
        scale = 0.49;
        break;
      case "Compensador":
        scale = 0.5;
        art = tilt(
          -35,
          gun +
            box(16, 28, 90, 44, 5) +
            box(14, 27, 12, 46) +
            line("M96 29V71M32 64H90") +
            cut("M35 34H47L42 56H30ZM55 34H67L62 56H50ZM75 34H87L82 56H70Z"),
        );
        break;
      case "Cruel":
        scale = 0.48;
        art = place(43, 47, 0.93, orig("Machete")) + place(80, 77, 0.46, drop);
        break;
      case "Dum Dum":
        art = tilt(
          32,
          path("M26 39V11L33 1L44 14L50 4L58 14L69 1L74 11V39Z") +
            cut("M33 8L44 19V30ZM68 9L56 18V29Z") +
            box(24, 34, 52, 57) +
            box(21, 86, 58, 10) +
            line("M25 43H74M25 78H74M34 49V69") +
            shade("M60 46H73V76H60Z"),
        );
        break;
      case "Ferrolho Automático":
        scale = 0.5;
        art = tilt(
          -34,
          box(-4, 44, 108, 26) +
            box(8, 37, 64, 39) +
            box(-7, 40, 15, 34) +
            line("M79 45V69M87 45V69M95 45V69") +
            cut("M17 47H62V56H17Z") +
            box(26, 21, 11, 32) +
            dot(31, 19, 13, metal, 3) +
            dot(28, 16, 5) +
            line("M16 65H42M50 65H63"),
        );
        break;
      case "Mira Laser":
        scale = 0.5;
        art = tilt(
          -32,
          box(8, 28, 46, 13) +
            box(-4, 36, 72, 37, 5) +
            box(-7, 39, 15, 31) +
            box(60, 40, 14, 29) +
            cut("M14 43H50L44 53H14Z") +
            line("M16 62H38") +
            dot(49, 62, 4) +
            box(74, 51, 27, 6) +
            dot(103, 54, 7, metal, 3),
        );
        break;
      case "Mira Telescópica":
        scale = 0.48;
        art = tilt(
          -37,
          box(21, 58, 42, 15) +
            path("M-8 32H13L24 40H66L83 27H107V73H83L66 60H24L13 68H-8Z") +
            box(32, 32, 23, 36) +
            box(35, 21, 17, 11) +
            box(30, 18, 27, 9) +
            dot(43, 50, 7) +
            line("M0 33V67M8 33V67M87 28V72M98 28V72M59 46H70") +
            shade("M69 57L81 49V68Z"),
        );
        break;
      case "Perigosa":
        art = place(49, 53, 0.96, orig("Punhal")) + spark(76, 15, 0.98) + spark(88, 35, 0.53);
        break;
      case "Silenciador":
        scale = 0.5;
        art = tilt(
          -38,
          gun +
            box(12, 31, 96, 38, 7) +
            box(12, 32, 13, 36) +
            line("M93 33V67M100 33V67M33 41H84M33 49H70") +
            shade("M28 58H91V66H28Z") +
            dot(83, 50, 3),
        );
        break;
      case "Empuxo":
        scale = 0.455;
        art =
          place(56, 51, 0.9, orig("Machadinha")) +
          path("M2 58Q-3 11 36 11L35 1L56 16L33 32L35 21Q9 22 2 58Z");
        break;
      case "Energética":
        art =
          place(46, 53, 1, orig("Espada")) +
          path("M21 4L3 33H15L9 54L36 21H23L32 4ZM87 48L68 72H79L72 95L97 63H84L94 48Z");
        break;
      case "Vibrante":
        art =
          place(50, 49, 0.92, orig("Baioneta")) +
          path("M3 54Q-1 15 38 6Q11 21 11 54ZM97 46Q101 85 62 94Q89 79 89 46Z") +
          path("M17 54Q16 33 35 24L24 49ZM83 46Q84 67 65 76L76 51Z");
        break;
      case "Repulsora":
        art = shield(path("M50 20L24 47H37V62L50 75L63 62V47H76Z") + cut("M50 30L55 41V61L50 66Z"));
        break;
      case "Sanguinária":
        scale = 0.5;
        art = place(45, 47, 0.95, orig("Faca")) + place(80, 68, 0.54, drop) + place(53, 87, 0.25, drop);
        break;
      case "Antibombas":
        art = shield(
          dot(47, 54, 21, metal, 3) +
            line("M34 49Q38 41 44 41") +
            path("M48 34L56 25L67 34L60 40Z") +
            spark(69, 23, 0.8),
        );
        break;
      case "Abascanta":
        art = shield(path("M50 21L22 65H78Z") + cut("M50 35L34 59H66Z") + dot(50, 52, 6, metal));
        break;
      default:
        const element = name.split(" · ")[1];
        art = shield(place(50, 47, 0.61, orig("Catalisador ritualístico de " + element) || drop));
    }
    return ilustracoes.nexFrame("oficina", "translate(32 32) scale(" + scale + ") translate(-50 -50)", art);
  }
  function workshopRow(kind, name, description, chosen, element = "") {
    const id = "effect-" + util.proximoId();
    return `<article class="preview-card${chosen ? " on" : ""}">
   <div class="preview-row">
    <label class="preview-item">
     <input type="checkbox" data-pick="${kind}" value="${util.escapar(name)}" aria-label="${util.escapar(name)}" aria-describedby="${id}" ${chosen ? "checked" : ""}>
     <span class="preview-name"><span class="gear-icon">${workshopIcon(name)}</span><span class="gear-name">${util.escapar(name)}</span></span>
     <svg class="chosen-mark" aria-hidden="true" viewBox="0 0 20 20"><path d="M3 10l4 4 10-10"/></svg>
    </label>
    <button type="button" class="preview-toggle" aria-expanded="false" aria-label="Detalhes de ${util.escapar(name)}" aria-controls="${id}">${cartoes.seta}</button>
   </div>
   <div class="xp-body" id="${id}" inert><div class="xp-in"><div class="xp-pad"><p class="preview-text">${util.escapar(description)}</p></div></div></div>
   ${element ? `<span class="preview-element" hidden aria-label="${util.escapar(element)}"></span>` : ""}
  </article>`;
  }
  function workshopCurses(rows, chosen) {
    const groups = new Map();
    for (const [name, element, desc] of rows) {
      if (!groups.has(element)) groups.set(element, []);
      groups.get(element).push(workshopRow("curse", name, desc, chosen.includes(name), element));
    }
    return [...groups]
      .map(
        ([element, cards]) =>
          `<div class="work-group"><h4>${util.escapar(element)} · ${util.escapar(equipamentos.atributoMaldicao[element])}</h4><div class="cat-list">${cards.join("")}</div></div>`,
      )
      .join("");
  }
  function setupWorkshop(root) {
    const query = root.querySelector(".work-search"),
      pills = root.querySelector(".work-picks"),
      empty = root.querySelector(".work-empty"),
      tabs = [...root.querySelectorAll("[data-show]")],
      panels = [...root.querySelectorAll("[data-panel]")],
      choices = [...root.querySelectorAll("[data-pick]")];
    const options = choices.map((input) => {
      const card = input.closest(".preview-card");
      return {
        input,
        card,
        search: util.normalizarBusca(input.value + " " + card.querySelector(".preview-text").textContent),
      };
    });
    function filter() {
      const matches = util.filtroBusca(query.value, true);
      options.forEach(({ card, search }) => (card.hidden = !!matches && !matches(search)));
      for (const group of root.querySelectorAll(".work-group"))
        group.hidden = !group.querySelector(".preview-card:not([hidden])");
      empty.hidden = !!root.querySelector("[data-panel]:not([hidden]) .preview-card:not([hidden])");
    }
    function show(kind) {
      panels.forEach((panel) => (panel.hidden = panel.dataset.panel !== kind));
      tabs.forEach((tab) => tab.setAttribute("aria-pressed", String(tab.dataset.show === kind)));
      query.placeholder = kind === "mod" ? "Buscar melhoria…" : "Buscar maldição…";
      query.setAttribute("aria-label", query.placeholder);
      query.value = "";
      filter();
    }
    function update() {
      const picked = choices.filter((input) => input.checked);
      root.querySelector(".work-total").textContent =
        picked.length === 1 ? "1 escolha" : picked.length + " escolhas";
      options.forEach(({ input, card }) => card.classList.toggle("on", input.checked));
      tabs.forEach((tab) => {
        const n = picked.filter((el) => el.dataset.pick === tab.dataset.show).length;
        tab.textContent =
          (tab.dataset.show === "mod" ? "Melhorias" : "Maldições") + (n ? " (" + n + ")" : "");
      });
      pills.replaceChildren();
      picked.forEach((input) => {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = input.value + " ×";
        b.setAttribute("aria-label", "Remover " + input.value);
        b.onclick = () => input.click();
        pills.append(b);
      });
    }
    tabs.forEach((tab) => (tab.onclick = () => show(tab.dataset.show)));
    query.oninput = filter;
    root.addEventListener("change", update);
    show("mod");
    update();
  }
  function abrir(e, a) {
    let o = estado.fichaAtual();
    if (!["arm", "inv"].includes(e)) return;
    let t = o[e][a];
    if (!t) return;
    let r = Y1(t, e);
    if (!r) return;
    let s = rolagens.modificacoes(t),
      i = t.maldicoes || [],
      n = (m, h) => {
        if (t.n === "Soqueira") return ["Certeira", "Cruel", "Discreta", "Perigosa", "Tática"].includes(m);
        if (r === "arm") return rolagens.aceitaMelhoria(rolagens.requisitos[m], { ...t, mods: h });
        if (r === "pro") {
          if (["Blindada", "Antibombas"].includes(m)) return regras.normalizar(t.n).startsWith("protecao pesada");
          if (m === "Discreta") return regras.normalizar(t.n).startsWith("protecao leve") && !h.includes("Reforçada");
          if (m === "Reforçada") return !h.includes("Discreta");
        }
        return m !== "Aprimorado (função adicional)" || h.includes("Função adicional");
      },
      c = (r === "arm" ? equipamentos.melhoriasArmas : equipamentos.melhorias[r]).filter(
        ([m]) =>
          s.includes(m) ||
          ((!["Dum Dum", "Explosiva"].includes(m) || r === "mun") &&
            n(m, ["Ferrolho Automático", "Função adicional"])),
      ),
      l = Z1(r, t).filter(([m]) => m !== "Empuxo" || t.sk === "Luta"),
      f = `<div class="kit-view" id="oficina">
    <div class="work-item">
     <span class="gear-icon">${ilustracoes.nexGlyph(t.n)}</span>
     <div><b>${util.escapar(t.n)}</b><small id="prevCat"></small></div>
     <span class="work-total" aria-live="polite"></span>
    </div>
    <div class="work-picks"></div>
    ${t.n === "Coronhada" && ["1d4", "1d6", "1d4/1d6"].includes(t.dano) ? '<label class="kit-option"><input id="coronha" type="checkbox" ' + (t.dano === "1d6" ? "checked" : "") + "><span>Coronhada com 1d6 em vez de 1d4</span></label>" : ""}
    ${l.length ? '<div class="work-tabs"><button type="button" data-show="mod">Melhorias</button><button type="button" data-show="curse">Maldições</button></div>' : ""}
    <input type="search" class="work-search" placeholder="Buscar melhoria…" aria-label="Buscar melhoria">
    <section data-panel="mod">
     ${regras.foraDaOrdem() ? "" : "<small>Cada melhoria aumenta a categoria em um nível.</small>"}
     <div class="cat-list">${c.map(([m, h]) => workshopRow("mod", m, h, s.includes(m))).join("")}</div>
    </section>
    ${
      l.length
        ? `<section data-panel="curse" hidden>
      <small>${regras.foraDaOrdem() ? "" : "A primeira soma duas categorias. Cada outra soma uma. A partir de Agente Especial. "}Falhar no atributo indicado custa 2 SAN por maldição. Bônus iguais não se acumulam.</small>
      ${workshopCurses(l, i)}
    </section>`
        : ""
    }
    <small class="work-empty" role="status" hidden>Nenhum resultado. Tente outro termo.</small>
    <small>Use o campo abaixo para indicar perícia, ritual ou elemento. Aplique manualmente os efeitos de uso, bônus de atributo, dano condicional e custos de SAN.${r === "mun" ? " Os bônus acompanham a próxima recarga com esta caixa." : ""}</small>
    <label>Notas das melhorias<textarea id="modNota" rows="2">${util.escapar(t.notaMod || "")}</textarea></label>
    <p id="avisoMod" role="status"></p></div>`,
      Q = (m) =>
        Array.from(document.querySelectorAll('#oficina [data-pick="' + m + '"]:checked'), (h) => h.value);
    function g() {
      let m = Q("mod"),
        h = Q("curse"),
        A = {
          ...t,
          mods: [...s.filter((q) => !c.some(([C]) => q === C)), ...m],
          maldicoes: [...i.filter((q) => !l.some(([C]) => q === C)), ...h],
          notaMod: util.buscar("#modNota").value.trim(),
        };
      util.buscar("#coronha") && (A.dano = util.buscar("#coronha").checked ? "1d6" : "1d4");
      let P = e === "arm" ? rolagens.categoriaArma(A) : rolagens.categoriaItem(A);
      util.buscar("#prevCat").textContent = (regras.foraDaOrdem() ? "" : "Cat. " + P + " · ") + regras.espacos(A, o) + " esp.";
      let E = equipamentos.elementosIncompativeis(l.filter(([q]) => h.includes(q)).map(([, q]) => q)),
        p = m.find((q) => !n(q, m)),
        b = p
          ? "Verifique os requisitos de " + p + "."
          : E
            ? "Esses elementos são opressores entre si. Remova uma das maldições."
            : "";
      return (
        (util.buscar("#avisoMod").textContent =
          b ||
          (regras.foraDaOrdem() || ["0", "I", "II", "III", "IV"].includes(P)
            ? ""
            : "A categoria ultrapassa IV. Confira os limites com o mestre.")),
        (util.buscar("#dlg .primary").disabled = !!b),
        b ? null : A
      );
    }
    (dialogos.abrir("Melhorias", f, () => {
      let m = g();
      if (!m || o !== estado.fichaAtual() || o[e][a] !== t || !regras.validarCarga(regras.simularItem(o, e, m, a))) return !1;
      Object.assign(t, m);
    }),
      (util.buscar("#oficina").onchange = g),
      setupWorkshop(util.buscar("#oficina")),
      g());
  }

  return {
    resumoMelhorias, abrir,
  };
}

function montarInventarioFicha({
  regras, util, rolagens, ilustracoes, oficina, equipamentos, poderes, editor, painel, condicoes,
  atributos, seletores, personagens,
}) {
  function gearRank(cat, count = 0) {
    if (regras.foraDaOrdem()) return "";
    const rank = ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"].indexOf(String(cat));
    const level = rank < 0 ? Number(cat) : rank;
    const title =
      "Categoria " + util.escapar(cat) + (count ? " (+" + count + (count === 1 ? " melhoria" : " melhorias") + ")" : "");
    if (!Number.isInteger(level) || level < 0 || level > 10)
      return '<span class="gear-rank">' + title + "</span>";
    if (level === 0) return "";
    return (
      '<span class="gear-rank" role="img" aria-label="' +
      title +
      '" title="' +
      title +
      '">' +
      '<span class="lit"></span>'.repeat(level) +
      "</span>"
    );
  }
  function cl(e, a, o) {
    let t = e.trilha === "Aniquilador" && e.nex >= 10,
      r = t && e.favArm === a.n,
      s = regras.espacos(a, e),
      i = rolagens.dadosAtaque(a),
      n = rolagens.carregador(a);
    return `
      <article class="wp-card tam-g${r ? " fav" : ""}" data-org="arm" data-oi="${o}" tabindex="0">
        <div class="wp-top">
          ${ilustracoes.gearIcon(a.n, s)}
          <div class="inv-card-title">
            <div class="wp-name"><div class="gear-name"><h4 >${util.escapar(a.n)}</h4>${gearRank(rolagens.categoriaArma(a), a.mods?.length)}</div></div>
            <div class="inv-chips">
              ${oficina.resumoMelhorias(
                a,
                "arm",
                o,
                (mods) => `<div class="wp-info">
                <div class="wp-facts">
                  <span class="inv-chip">${util.escapar(a.sk)}${i.hit ? " +" + i.hit : ""}${i.agile ? '<span class="wp-dot"></span>Ágil' : ""}</span>
                  ${i.range != null || a.tipo ? `<span class="inv-chip">${[i.range != null ? (i.range && i.range !== "—" ? util.escapar(i.range) : "Corpo a corpo") : "", a.tipo ? util.escapar(equipamentos.tiposDano[a.tipo] || a.tipo) : ""].filter(Boolean).join('<span class="wp-dot"></span>')}</span>` : ""}
                </div>
                ${n ? `<div class="wp-facts"><span class="inv-chip">${util.escapar(n.m)}</span></div>` : ""}
                ${mods ? `<div class="wp-facts">${mods}</div>` : ""}
              </div>`,
              )}
            </div>
          </div>
        </div>
        ${a.modsMunicao?.length ? `<p class="inv-desc">Munição · ${util.escapar(a.modsMunicao.join(" · "))}</p>` : ""}
        ${a.notaMod ? `<p class="inv-desc">${util.escapar(a.notaMod)}</p>` : ""}
        ${rolagens.botaoBaioneta(a, o)}
        <div class="cb-rolls">
          ${rolagens.botaoAtaque(o, i)}
          <button class="cb-roll" data-a="dano" data-i="${o}"><b>Dano</b><i>${util.escapar((i.dice + i.extra).toUpperCase())}</i></button>
          <button class="cb-roll" data-a="crit" data-i="${o}"><b>Crítico</b><i>${util.escapar(i.crit)}</i></button>
        </div>
        ${rolagens.controleMunicao(a, o)}
        ${
          t
            ? `<footer>
          ${r && regras.foraDaOrdem() && e.nex >= 99 ? `<small class="fav-note">+2 ameaça, +1 dado</small>` : r && !regras.foraDaOrdem() ? `<small class="fav-note">Categoria −${e.nex >= 99 ? 3 : e.nex >= 45 ? 2 : 1}${e.nex >= 99 ? ", +2 ameaça, +1 dado" : ""}</small>` : ""}
          <span style="flex:1"></span>
          <button class="mini-btn${r ? " on" : ""}" data-a="favarm" data-i="${o}">${r ? "Favorita" : "Favoritar"}</button>
        </footer>`
            : ""
        }
        ${poderes.botaoRemover("arm", o, a.n)}
      </article>`;
  }
  const invKind = {
    pro: "Proteção",
    mun: "Munição",
    ace: "Acessório",
    exp: "Explosivo",
    ope: "Operacional",
    par: "Paranormal",
    amal: "Amaldiçoado",
  };
  const invGroups = new Map(Object.keys(invKind).flatMap((key) => equipamentos.itens[key].map(([name]) => [regras.normalizar(name), key])));
  const itemPersonalizado = (item) => item && !item.grupo && !rolagens.usaMunicao(item);
  function ll(e, a, o) {
    const t = regras.espacos(a, e),
      ammo = rolagens.usaMunicao(a);
    const desc =
      regras.descontoMilitar(a) && a.desc === "Não usa espaço e aumenta a capacidade de carga em 2 espaços."
        ? equipamentos.itens.ope.find((row) => row[0] === "Mochila militar")[3]
        : a.desc;
    const kind = ammo ? "Munição" : invKind[a.grupo] || invKind[invGroups.get(regras.normalizar(a.n))] || "Equipamento";
    return `
      <article class="inv-card item-card tam-g" data-cat="${util.escapar(rolagens.categoriaItem(a))}" data-org="inv" data-oi="${o}" tabindex="0">
        <div class="inv-card-top">
          ${ilustracoes.gearIcon(a.n, t)}
          <div class="inv-card-title">
            <div class="wp-name"><div class="gear-name"><h4>${util.escapar(a.n)}</h4>${gearRank(rolagens.categoriaItem(a), a.mods?.length)}</div></div>
            <div class="inv-chips">
              ${oficina.resumoMelhorias(
                a,
                "inv",
                o,
                (mods) => `<div class="wp-info item-facts"><div class="wp-facts">
                <span class="inv-chip">${util.escapar(kind)}</span>
                ${regras.descontoMilitar(a) || regras.bonusCarga(a) ? `<span class="inv-chip"${regras.mochilaMilitar(a) ? ' title="Não cumulativo"' : ""}>${editor.resumoEspacos(a)}</span>` : ""}
                ${mods}
              </div></div>`,
              )}
            </div>
          </div>
        </div>
        ${
          a.notaMod || (!ammo && a.desc)
            ? `<div class="item-copy">
          ${a.notaMod ? `<p class="inv-desc">${util.escapar(a.notaMod)}</p>` : ""}
          ${!ammo && a.desc ? `<p class="inv-desc">${util.escapar(desc)}</p>` : ""}
        </div>`
            : ""
        }
        ${rolagens.controleUsos(a, o)}
        ${itemPersonalizado(a) ? `<button type="button" class="mini-btn" data-a="edit" data-l="inv" data-i="${o}">Editar</button>` : ""}
        ${poderes.botaoRemover("inv", o, a.n)}
      </article>`;
  }
  function combate({ ficha: e }) {
    let a = e.origem === "Policial" ? 2 : 0,
      o = painel.defesa(e, condicoes.penalidade("def")),
      t = atributos.pericia("Fortitude", e).t ? atributos.bonusPericia("Fortitude", e) : "–",
      r = atributos.pericia("Reflexos", e).t ? o + atributos.bonusPericia("Reflexos", e) : "–",
      s = regras.calcularCarga(e),
      i = s.used,
      n = s.cap,
      c = s.overloaded,
      l = s.excessive,
      f = l ? `Acima do máximo (${regras.formatarNumero(s.maximum)})` : c ? "Sobrecarregado (−5 / −3m)" : "Dentro do limite",
      Q = n > 0 ? Math.max(0, Math.min(100, (i / n) * 100)) : 0,
      g = e.arm.map((S, $) => cl(e, S, $)).join(""),
      m = regras.foraDaOrdem(e)
        ? ""
        : ["I", "II", "III", "IV"]
            .map((S) => {
              const N = e.inv.filter((z) => rolagens.categoriaItem(z) === S).length + e.arm.filter((z) => rolagens.categoriaArma(z) === S).length;
              return `<div class="inv-cat" title="Categoria ${S} · ${N} ${N === 1 ? "item" : "itens"}"><span class="inv-cat-n">Cat. ${S}</span><em>${N}</em></div>`;
            })
            .join(""),
      h = e.inv.map((S, $) => ll(e, S, $)).join(""),
      A = {};
    ((A.def = `<div class="cb-blk cb-statblk" data-blk="def">
        <div class="cb-stat" title="10 + AGI + Proteção${a ? " + Patrulha (+2)" : ""}${c ? " − Sobrecarga (5)" : ""} − Condições">
          <small>Defesa</small><strong>${o}</strong>
          <em>Prot. +${painel.campo("def", painel.bonusDefesa(e), 'type="number" aria-label="Proteção"')}</em>
        </div></div>`),
      (A.bloq = `<div class="cb-blk cb-statblk" data-blk="bloq">
        <div class="cb-stat" title="Requer treino em Fortitude">
          <small>Bloqueio</small><strong>${t}</strong><em>Redução de dano</em>
        </div></div>`),
      (A.esq = `<div class="cb-blk cb-statblk" data-blk="esq">
        <div class="cb-stat" title="Defesa + Reflexos (requer treino em Reflexos)">
          <small>Esquiva</small><strong>${r}</strong><em>Defesa + Reflexos</em>
        </div></div>`));
    let P = (S) => {
        let $ = poderes.combateMisto(e)
          ? "Catálogo de armas e inventário"
          : S === "arm"
            ? "Catálogo de armas"
            : "Catálogo de itens";
        return poderes.botaoAdicionar("cat", "Catálogo", $, S);
      },
      E = (S, $ = !1) => {
        let N = S === "arm",
          L = N ? "Armas" : "Inventário",
          w = N ? e.arm.length : e.inv.length,
          y = `<div class="org-grid">${N ? g : h}</div>`;
        if ($) return `<div class="mg-grp combat-part" data-mg="${S}">${y}</div>`;
        let M = poderes.titulo(L, w, P(N ? "arm" : "all")).replace('class="sec-hd"', 'class="sec-hd combat-grip"');
        const dica = N ? "Adicione uma arma para rolar ataques e dano." : "Inclua equipamentos para acompanhar a carga.";
        return `<div class="cb-blk combat-part" data-blk="${S}">${M}${w ? y : poderes.dicaSecao(dica)}</div>`;
      };
    ((A.arm = E("arm")),
      (A.itens = E("itens")),
      (A.load = `<div class="cb-blk" data-blk="load">
      <div class="inv-load">
        <div class="inv-load-top">
          <div class="inv-load-n">
            <small>Carga</small>
            <strong class="${l ? "over" : c ? "warn" : ""}">${regras.formatarNumero(i)}<i>/${regras.formatarNumero(n)}</i></strong>
          </div>
          <div class="inv-pat"><small>Patente</small>${seletores.criar({ key: "patente", val: e.patente, options: Object.keys(personagens.limitesPatente), variant: "csel-strip" })}</div>
        </div>
        <div class="inv-load-meta"><span>Máx. <b>${regras.formatarNumero(s.maximum)}</b></span><span>Armas ${regras.formatarNumero(s.usedArm)}</span><span>Itens ${regras.formatarNumero(s.usedItems)}</span>${s.backpackDiscount ? `<span>Mochila −${regras.formatarNumero(s.backpackDiscount)}</span>` : ""}${s.itemBonus ? `<span>Capacidade +${regras.formatarNumero(s.itemBonus)}</span>` : ""}</div>
        ${c ? `<div class="inv-status-row"><span class="inv-status ${l ? "bad" : "warn"}">${f}</span></div>` : ""}
        <div class="inv-bar"><div class="${l ? "over" : c ? "warn" : ""}" style="width:${Q}%"></div></div>
        ${regras.foraDaOrdem(e) ? "" : `<div class="inv-cats">${m}</div>`}
      </div></div>`));
    let p = poderes.combateMisto(e);
    p &&
      (A.arm = `<div class="cb-blk combat-group" data-blk="arm">
        ${poderes.titulo("Armas e Inventário", e.arm.length + e.inv.length, P("all")).replace('class="sec-hd"', 'class="sec-hd combat-grip"')}
        ${E("arm", !0)}${E("itens", !0)}
        ${e.arm.length || e.inv.length ? "" : poderes.dicaSecao("Escolha armas e equipamentos no catálogo.")}
      </div>`);
    let b = ["load", "def", "bloq", "esq", "arm", "itens"],
      q = Array.isArray(e.cbOrder) ? e.cbOrder : [];
    e.cbLoadFirst || (q = ["load", ...q.filter((S) => S !== "load")]);
    let C = q
      .flatMap((S) => (S === "hud" ? ["def", "bloq", "esq"] : [S === "invh" ? "itens" : S]))
      .filter((S, $, N) => b.includes(S) && N.indexOf(S) === $);
    b.forEach((S) => {
      C.includes(S) || C.push(S);
    });
    let V = C.filter((S) => !p || S !== "itens");
    return `<div class="panel-scroll com-inv cb" data-ord="cbOrder" data-cnt="${V.length}">${V.map((S) => A[S]).join("")}</div>`;
  }

  return {
    gearRank, itemPersonalizado, combate,
  };
}
