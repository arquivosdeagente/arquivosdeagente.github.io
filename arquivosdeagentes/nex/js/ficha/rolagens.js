function montarRolagensFicha({
  movimento, dialogos, util, regras, equipamentos, estado, atributos, personagens, seletores, sessao,
  atualizacao,
}) {
  const rolarDado = (e) => 1 + Math.floor(Math.random() * e);
  function teste(e, a, o) {
    movimento.vibrar();
    let t = dialogos.quantidadeDados(a),
      r = Array.from({ length: t }, () => rolarDado(20)),
      s = a > 0 ? Math.max(...r) : Math.min(...r),
      i = Number(o) || 0,
      n = s + i;
    return (
      dialogos.abrir(
        util.escapar(e),
        `
    <div class="dlg-stats">
      <div class="dlg-stat"><strong class="nex-resultado">${regras.formatarNumero(n)}</strong><span>Resultado total</span></div>
    </div>
    <div class="dlg-rows stack">
      <div class="dlg-row nex-d20"><b>Dados d20</b><span>${r.join(", ")}; ${a > 0 ? "maior" : "menor"}: <em>${s}</em></span></div>
      <div class="dlg-row"><b>Bônus e penalidades</b><span>${i >= 0 ? "+" : ""}${regras.formatarNumero(i)}</span></div>
    </div>
  `,
        null,
        { size: "sm" },
      ),
      n
    );
  }
  function calcularDano(e, a, o = 1) {
    let t = 0,
      r = [],
      s = String(a).toLowerCase().replace(/\s/g, ""),
      i = s.match(/^(\d+d\d+)×10$/);
    if (i) {
      let n = calcularDano(e, i[1], o);
      return { sum: n.sum * 10, parts: [...n.parts, "× 10"] };
    }
    for (let n of s.matchAll(/([+-]?)(\d*)d(\d+)|([+-]?)(\d+)/g))
      if (n[3]) {
        let c = Math.min((n[2] === "" ? 1 : +n[2]) * o, 100),
          l = +n[3],
          u = n[1] === "-" ? -1 : 1,
          f = Array.from({ length: c }, () => rolarDado(l));
        ((t += u * f.reduce((Q, g) => Q + g, 0)),
          r.push(`${n[1] === "-" ? "-" : ""}[${f.join("+") || "0"}]`));
      } else if (n[5]) {
        let c = +(n[4] + n[5]);
        ((t += c), r.push((c >= 0 ? "+" : "") + c));
      }
    return r.length ? { sum: t, parts: r } : null;
  }
  const modificacoes = (e) => [
      ...new Set(
        (e.mods || []).map((a) => (a === "Dura-Dura" ? "Dum Dum" : a === "Contrapeso" ? "Compensador" : a)),
      ),
    ],
    valorCategoria = (e) => ({ 0: 0, I: 1, II: 2, III: 3, IV: 4 })[String(e ?? "0")] ?? 0,
    numeroRomano = (e) => ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"][e] || String(e),
    usaBalas = (e) => e.tipo === "B" || /bala|cartucho/i.test(e.mun || ""),
    requisitos = {
      Certeira: "contato",
      Cruel: "contato",
      Alongada: "fogo",
      "Calibre Grosso": "fogo",
      Compensador: "auto",
      "Dum Dum": "balas",
      Explosiva: "balas",
      "Ferrolho Automático": "fogo",
      "Mira Laser": "fogo",
      "Mira Telescópica": "fogo",
      Perigosa: "contato",
      Silenciador: "fogo",
      "Visão de Calor": "fogo",
    },
    aceitaMelhoria = (e, a) =>
      e === "fogo"
        ? usaBalas(a)
        : e === "balas"
          ? /balas (curtas|longas)/i.test(a.mun || "")
          : e === "auto"
            ? usaBalas(a) &&
              (/autom[aá]tic|rajada/i.test(a.desc || "") ||
                /autom[aá]tic|rajada/i.test(equipamentos.armas.find((o) => o[0] === a.n)?.[10] || "") ||
                /metralhadora|fuzil de assalto/i.test(a.n || "") ||
                (a.mods || []).includes("Ferrolho Automático"))
            : e === "contato"
              ? !usaBalas(a) && (a.sk === "Luta" || /flecha/i.test(a.mun) || regras.normalizar(a.n) === "estilingue")
              : !0,
    categoriaItem = (e) => (regras.foraDaOrdem() ? "" : numeroRomano(valorCategoria(e.cat) + equipamentos.aumentoCategoria(e))),
    categoriaArma = (e) => {
      if (regras.foraDaOrdem()) return "";
      let o =
        estado.fichaAtual().trilha === "Aniquilador" && estado.fichaAtual().nex >= 10 && estado.fichaAtual().favArm === e.n
          ? estado.fichaAtual().nex >= 99
            ? 3
            : estado.fichaAtual().nex >= 45
              ? 2
              : 1
          : 0;
      return numeroRomano(Math.max(0, valorCategoria(e.cat) + equipamentos.aumentoCategoria(e) - o));
    },
    armasAgeis = new Set([
      "faca",
      "punhal",
      "cajado",
      "nunchaku",
      "florete",
      "katana",
      "faca tatica",
      "bastao policial",
    ]),
    baioneta = (e) => regras.normalizar(e.n) === "baioneta",
    agil = (e) =>
      e.sk === "Luta" &&
      (e.agil === "Sim" ||
        (e.agil !== "Não" &&
          (armasAgeis.has(regras.normalizar(e.n)) ||
            (baioneta(e) && e.fixada === !0) ||
            (["desarmado", "ataque desarmado", "soco"].includes(regras.normalizar(e.n)) && regras.temHabilidade(estado.fichaAtual(), "Artista Marcial"))))),
    temModificacao = (e, a) => !!(e.mods?.includes(a) || e.modsMunicao?.includes(a));
  function dadosAtaque(e) {
    let a = agil(e),
      o = atributos.pericia(e.sk).a,
      t = [e.atributoArma, estado.fichaAtual().sk[e.sk]?.a].find((P) => P === "AGI" || P === "FOR"),
      r = a ? t || (Number(estado.fichaAtual().attr.AGI) >= Number(estado.fichaAtual().attr.FOR) ? "AGI" : "FOR") : o,
      s = temModificacao(e, "Alongada") || temModificacao(e, "Certeira") ? 2 : 0,
      i = Number(/x(\d+)/i.exec(e.crit)?.[1] || 2) + Number(temModificacao(e, "Dum Dum") || temModificacao(e, "Dura-Dura")),
      n = estado.fichaAtual().trilha === "Aniquilador" && estado.fichaAtual().nex >= 99 && estado.fichaAtual().favArm === e.n,
      c =
        Number(/^(\d+)/.exec(e.crit)?.[1] || 20) -
        (temModificacao(e, "Perigosa") || temModificacao(e, "Mira Laser") ? 2 : 0) -
        (n ? 2 : 0) -
        (e.maldicoes?.includes("Predadora") ? 21 - Number(/^(\d+)/.exec(e.crit)?.[1] || 20) : 0),
      l = c === 20 ? "x" + i : c + (i === 2 ? "" : "/x" + i),
      u = String(e.dano || "")
        .split("/")[0]
        .trim();
    baioneta(e) && e.fixada && u === "1d4" && (u = "1d6");
    let f = /^\s*\d*d\d+\s*$/i.test(u);
    (n && (u = u.replace(/(\d*)d(\d+)/i, (P, E, p) => Number(E || 1) + 1 + "d" + p)),
      temModificacao(e, "Calibre Grosso") && (u = u.replace(/(\d*)d(\d+)/i, (P, E, p) => Number(E || 1) + 1 + "d" + p)));
    let Q = e.sk === "Luta" && (a || equipamentos.armas.some((P) => P[0] === e.n && P[7] === "Luta")),
      g =
        ((f && Q && Number(estado.fichaAtual().attr[a ? r : "FOR"])) || 0) +
        (temModificacao(e, "Cruel") ? 2 : 0) +
        (usaBalas(e) && estado.fichaAtual().origem === "Militar" ? 2 : 0);
    g && (u += (g > 0 ? "+" : "") + g);
    let m = (temModificacao(e, "Explosiva") ? "+2d6" : "") + (e.maldicoes?.includes("Erosiva") ? "+1d8" : "");
    e.maldicoes?.includes("Lancinante") && (u += "+1d8");
    let h = ["Curto", "Médio", "Longo", "Extremo"],
      A =
        (temModificacao(e, "Mira Telescópica") || e.maldicoes?.includes("Predadora")) && h.includes(e.alc)
          ? h[
              Math.min(
                3,
                h.indexOf(e.alc) + Number(temModificacao(e, "Mira Telescópica")) + +!!e.maldicoes?.includes("Predadora"),
              )
            ]
          : e.alc;
    return { agile: a, attr: r, hit: s, mult: i, crit: l, dice: u, extra: m, range: A };
  }
  function botaoBaioneta(e, a) {
    return baioneta(e)
      ? `<button type="button" class="bay-switch" data-a="bayonet" data-i="${a}" aria-pressed="${!!e.fixada}">${e.fixada ? "✓ " : ""}Fixada em arma de fogo de duas mãos</button>`
      : "";
  }
  function botaoAtaque(e, a) {
    let o = personagens.nomesAtributos[a.attr] || a.attr,
      t = `type="button" data-a="atk" data-i="${e}" aria-label="Ataque / ${util.escapar(o)}"`;
    if (!a.agile) return `<button class="cb-roll" ${t}><b>Ataque</b><i>${util.escapar(o)}</i></button>`;
    let r = seletores.criar({
      variant: "attack-pick",
      val: a.attr,
      label: "Atributo de ataque",
      options: ["FOR", "AGI"].map((s) => ({ val: s, label: personagens.nomesAtributos[s] })),
      onPick: (s) => dialogos.executar("weaponattr", e, s),
    });
    return `<div class="cb-roll attack-cell">
    <button class="attack-roll" ${t}><b>Ataque</b></button>
    ${r}
  </div>`;
  }
  function rolarDano(e, a, o = 1, t = "", r = "") {
    movimento.vibrar();
    let s = calcularDano(e, a, o);
    if (!s) {
      regras.avisar("Não há uma fórmula de dados válida para rolar.");
      return;
    }
    let i = t && calcularDano(e, t),
      n = a.replace(/(\d*)d(\d+)/gi, (l, u, f) => {
        let Q = (u === "" ? 1 : Number(u)) * o;
        return o === 1 && Q <= 100 ? l : Math.min(Q, 100) + "d" + f;
      }),
      c = s.parts.join(" ") + (i ? " + " + i.parts.join(" ") : "");
    dialogos.abrir(
      util.escapar(e),
      `<div class="dlg-stats"><div class="dlg-stat"><strong class="nex-resultado">${s.sum + (i?.sum || 0)}</strong><span>Resultado total</span></div></div>
    <div class="dlg-rows stack"><div class="dlg-row"><b>Fórmula</b><span>${util.escapar(n + t)}</span></div>
    <div class="dlg-row"><b>Rolagem</b><span>${util.escapar(c)}</span></div>${r ? `<div class="dlg-row"><b>Esforço</b><span>${util.escapar(r)}</span></div>` : ""}</div>`,
      null,
      { size: "sm" },
    );
  }
  function inteiro(e) {
    return Math.max(0, Math.min(9999, Math.trunc(Number(e) || 0)));
  }
  function f1(e, a, o) {
    let t = ((100 * e) / a).toFixed(1);
    return `<div class="wp-am-line" role="meter" aria-label="${o}" title="${o}" aria-valuemin="0" aria-valuemax="${a}" aria-valuenow="${e}">
    <i style="width:${t}%"></i><b>${e}/${a}</b>
  </div>`;
  }
  const usaMunicao = (e) =>
    !!e &&
    (!!(e.mun && e.mun !== "Nenhuma") ||
      (e.qm != null && e.qm !== "") ||
      equipamentos.itens.mun.some((a) => regras.normalizar(a[0]) === regras.normalizar(e.n)));
  function v1(e) {
    let a = e.qm != null && e.qm !== "",
      o = a ? Bc(e) : inteiro(e.usesMax),
      t = Math.min(o, a ? Math.max(0, Number(e.qm) || 0) : inteiro(e.usesLeft));
    return { ammo: a, max: o, left: t };
  }
  function controleUsos(e, a) {
    let { ammo: o, max: t, left: r } = v1(e);
    return t
      ? `<div class="wp-ammo">
    ${f1(r, t, o ? "Munição" : "Usos")}
    <button type="button" class="use-btn sm" data-a="consumeItem" data-i="${a}" ${r ? "" : "disabled"}><b>${r ? "Usar" : "Esgotado"}</b></button></div>`
      : "";
  }
  function carregador(e) {
    let a = Math.max(0, +e.cap || 0),
      o = e.mun && e.mun !== "Nenhuma" ? e.mun : "";
    if (!a || !o) return null;
    let t = e.carga == null || e.carga === "" ? a : +e.carga;
    return { cap: a, m: o, c: Math.max(0, Math.min(a, t || 0)) };
  }
  function Bc(e) {
    return Math.max(+e.qmax || equipamentos.itens.mun.find((a) => a[0] === (e.mun || e.n))?.[4] || 1, +e.qm || 0);
  }
  function b1(e) {
    return estado.fichaAtual().inv.filter((a) => a.qm !== "" && a.qm != null && (a.mun || a.n) === e && +a.qm > 0);
  }
  function Ks(e) {
    return b1(e).reduce((a, o) => a + Number(o.qm), 0);
  }
  function controleMunicao(e, a) {
    let o = carregador(e);
    if (!o) return "";
    let t = Ks(o.m),
      r = `${util.escapar(o.m)}: ${o.c}/${o.cap}, reserva ${t}`;
    return `<div class="wp-ammo">
    ${f1(o.c, o.cap, r)}
    ${/^Balas/.test(o.m) && aceitaMelhoria("auto", e) ? `<button type="button" class="use-btn sm" data-a="rajada" data-i="${a}" title="Rajada: gasta 10 balas e causa +2 dados de dano (regra opcional de munição)"${o.c >= 10 ? "" : " disabled"}>Rajada</button>` : ""}
    <button type="button" class="use-btn sm" data-a="${o.c ? "usar" : "reload"}" data-i="${a}"${o.c || t ? "" : " disabled"}><b>${o.c ? "Usar" : t ? "Recarregar" : "Sem reserva"}</b></button>
  </div>`;
  }
  function consumir(e, a = 1) {
    let o = estado.fichaAtual().inv.indexOf(e);
    if (o < 0 || a <= 0) return 0;
    let { ammo: t, max: r, left: s } = v1(e),
      i = Math.min(a, s);
    return i
      ? (i === s ? estado.fichaAtual().inv.splice(o, 1) : t ? ((e.qmax = r), (e.qm = s - i)) : (e.usesLeft = s - i), i)
      : 0;
  }
  function recarregar(e) {
    let a = e && carregador(e);
    if (!a || a.c === a.cap) return !1;
    let o = a.c,
      t = o ? e.modsMunicao || [] : null;
    for (let r of b1(a.m)) {
      let s = ["Dum Dum", "Explosiva"].filter((i) => r.mods?.includes(i));
      if (!(t && t.join() !== s.join()) && ((t = s), (o += consumir(r, a.cap - o)), o === a.cap)) break;
    }
    return o === a.c ? !1 : ((e.modsMunicao = t), (e.carga = o), !0);
  }
  function disparar(e, a) {
    let o = e && carregador(e);
    return !o || o.c < a ? !1 : ((e.carga = o.c - a), !0);
  }
  function salvarAlteracao(e) {
    e && (sessao.salvar(), atualizacao.renderizar());
  }

  return {
    teste, calcularDano, modificacoes, requisitos, aceitaMelhoria, categoriaItem, categoriaArma,
    baioneta, agil, dadosAtaque, botaoBaioneta, botaoAtaque, rolarDano, inteiro, usaMunicao,
    controleUsos, carregador, controleMunicao, consumir, recarregar, disparar, salvarAlteracao,
  };
}
