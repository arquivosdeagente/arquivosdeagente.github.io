function montarEditorFicha({
  rolagens, util, regras, personagens, equipamentos, tipos, seletores, estado, grimorio, dialogos,
  cartoes,
}) {
  const camposUso = [
    ["usesMax", "Usos totais", "count"],
    ["usesLeft", "Restantes", "count"],
  ];
  function campoUso(e, a) {
    return `<input type="number" inputmode="numeric" min="0" max="9999" step="1" id="f_${e}" value="${a == null || a === "" ? "" : rolagens.inteiro(a)}">`;
  }
  function lerUsos(e) {
    let a = util.buscar("#f_usesMax").value;
    e.usesMax = a === "" ? regras.usosItem(String(e.n).trim()) || 0 : rolagens.inteiro(a);
    let o = util.buscar("#f_usesLeft").value;
    e.usesLeft = o === "" ? e.usesMax : Math.min(e.usesMax, rolagens.inteiro(o));
  }
  const formularios = {
    rit: [
      ["n", "Nome do ritual"], ["el", "Elemento", personagens.elementos], ["c", "Círculo", [1, 2, 3, 4]],
      ["exec", "Execução", null, "Padrão"], ["alc", "Alcance", null, "Curto"],
      ["alvo", "Alvo ou área"], ["dur", "Duração", null, "Instantânea"],
      ["res", "Resistência", null, "Vontade"], ["bon", "Bônus", null, "+5 DT"],
      ["nor", "Normal", null, "3d8+3"],
      ["dis", "Discente", null, "5d8+2"], ["pd", "PE extra"],
      ["ver", "Verdadeiro", null, "7d8+7"], ["pv", "PE extra"],
      ["desc", "Descrição e efeitos", 1],
    ],
    arm: [
      ["n", "Nome da arma ou ataque"],
      ["sk", "Perícia", ["Luta", "Pontaria", "Ocultismo"]],
      ["agil", "Arma ágil", ["Automático", "Sim", "Não"]],
      ["dano", "Dano", null, "1d10+3"], ["crit", "Crítico", null, "19/x3"],
      ["alc", "Alcance", ["—", "Curto", "Médio", "Longo", "Extremo"]],
      ["tipo", "Tipo de dano", ["—", "Impacto", "Corte", "Perfuração", "Balístico", "Fogo"]],
      ["cat", "Categoria", ["0", "I", "II", "III", "IV"]], ["esp", "Espaços"],
      ["mun", "Tipo de munição", equipamentos.municoes], ["cap", "Capacidade"],
      ["desc", "Modificações e notas", 1],
    ],
    hab: [
      ["n", "Nome da habilidade ou poder"], ["tipo", "Tipo", tipos.tiposHabilidade],
      ["pe", "Custo em PE"], ["desc", "Descrição e efeitos", 1],
    ],
    anot: [["n", "Título"], ["desc", "Anotações", 1]],
    inv: [
      ["n", "Nome do item"], ["cat", "Categoria", ["0", "I", "II", "III", "IV"]],
      ["esp", "Espaços"], ...camposUso, ["desc", "Descrição e modificações", 1],
    ],
  };
  const marcadorImagem = /\[\[img:([a-z0-9]+)\]\]/g,
    obterImagem = (e, a) => {
      let o = e && Object.prototype.hasOwnProperty.call(e, a) ? String(e[a]) : "";
      return o.startsWith("data:image/") ? o : "";
    },
    temImagem = (e) => String(e.desc || "").search(marcadorImagem) >= 0;
  function descricao(e, a) {
    return String(e.desc || "")
      .split(marcadorImagem)
      .map((o, t) => {
        if (t % 2 === 0) return util.escapar(o);
        let r = obterImagem(e.imgs, o);
        if (!r) return "";
        let s = `<img src="${util.escapar(r)}" alt="Imagem da anotação">`;
        return a
          ? `<span class="an-fig" contenteditable="false" data-img="${o}">${s}<button type="button" class="an-del" aria-label="Remover imagem">✕</button></span>`
          : s;
      })
      .join("");
  }
  function x1(e) {
    let a = "",
      o = (t) =>
        t.childNodes.forEach((r) => {
          if (r.nodeType === 3) a += r.nodeValue;
          else {
            if (r.nodeType !== 1) return;
            r.dataset.img
              ? (a += `[[img:${r.dataset.img}]]`)
              : r.tagName === "BR"
                ? (a += `
`)
                : (/^(DIV|P)$/.test(r.tagName) &&
                    a &&
                    !a.endsWith(`
`) &&
                    (a += `
`),
                  o(r));
          }
        });
    return (o(e), a.replace(/\n$/, ""));
  }
  function A1(e) {
    let a = util.buscar("#f_desc");
    if (!a) return;
    let o = null,
      t = () => {
        let i = getSelection();
        i.rangeCount && a.contains(i.anchorNode) && (o = i.getRangeAt(0).cloneRange());
      };
    ["keyup", "pointerup", "input", "blur"].forEach((i) => a.addEventListener(i, t));
    let r = () => a.classList.toggle("vazio", !a.textContent && !a.querySelector("img"));
    (a.addEventListener("input", r),
      r(),
      a.addEventListener("beforeinput", (i) => {
        i.inputType === "insertParagraph" && (i.preventDefault(), document.execCommand("insertLineBreak"));
      }),
      a.addEventListener("paste", (i) => {
        (i.preventDefault(), document.execCommand("insertText", !1, i.clipboardData.getData("text/plain")));
      }),
      a.addEventListener("drop", (i) => i.preventDefault()),
      a.addEventListener("click", (i) => {
        let n = i.target.closest(".an-del");
        n && (n.parentElement.remove(), (o = null), r());
      }));
    let s = util.buscar("#anFile");
    (util.buscar("#anAdd").addEventListener("click", () => {
      ((s.value = ""), s.click());
    }),
      s.addEventListener("change", async () => {
        try {
          if (!s.files[0]) return;
          let i = await createImageBitmap(s.files[0]),
            n = Math.min(1, 900 / Math.max(i.width, i.height)),
            c = document.createElement("canvas");
          ((c.width = Math.max(1, Math.round(i.width * n))),
            (c.height = Math.max(1, Math.round(i.height * n))),
            c.getContext("2d").drawImage(i, 0, 0, c.width, c.height));
          let l = c.toDataURL("image/webp", 0.75);
          l.startsWith("data:image/webp") || (l = c.toDataURL("image/jpeg", 0.75));
          let u = util.novoId()
            .toLowerCase()
            .replace(/[^a-z0-9]/g, "");
          e.imgs = { ...e.imgs, [u]: l };
          let f = document.createElement("div");
          f.innerHTML = descricao({ desc: `[[img:${u}]]`, imgs: e.imgs }, !0);
          let Q = f.firstChild,
            g = document.createTextNode(`
`),
            m = o;
          ((!m || !a.contains(m.startContainer)) &&
            ((m = document.createRange()), m.selectNodeContents(a), m.collapse(!1)),
            m.deleteContents(),
            m.insertNode(g),
            m.insertNode(Q),
            m.setStart(g, 1),
            m.collapse(!0),
            (o = m),
            r(),
            a.focus({ preventScroll: !0 }));
          let h = getSelection();
          (h.removeAllRanges(), h.addRange(m));
        } catch {
          regras.avisar("Não foi possível abrir essa imagem. Tente um arquivo JPG ou PNG.");
        }
      }));
  }

  function campoCarga(item) {
    const desconto = regras.descontoMilitar(item);
    const bonus = desconto ? 2 : regras.bonusCarga(item);
    const seletor = seletores.criar({
      key: "_item.carga",
      label: "Carga",
      val: bonus ? "Libera" : "Ocupa",
      options: ["Ocupa", "Libera"],
      onPick() {
        util.buscar("#f_esp").dispatchEvent(new Event("input"));
      },
    });
    return `<div class="form-grid-2 form-span-2 carga-item">
      <label>Carga${seletor}</label>
      <label>Espaços<input id="f_esp" inputmode="decimal" autocomplete="off" aria-describedby="resumoCarga"
        data-desconto="${desconto}" value="${regras.formatarNumero(bonus || regras.espacosBase(item))}"></label>
      <div class="form-span-2 dlg-hint" id="resumoCarga" role="status"></div>
    </div>`;
  }
  function lerCarga(item) {
    const campo = util.buscar("#f_esp");
    const texto = campo.value.trim().replace(",", ".").replace("−", "-");
    const seletor = util.buscar(".carga-item .csel");
    const modo = seletores.obter(seletor.dataset.csel);
    // Aceita também um valor negativo colado ou digitado no teclado.
    if (/^-[\d.]*$/.test(texto)) {
      modo.val = "Libera";
      campo.value = campo.value.trim().slice(1);
    }
    seletor.querySelector(".csel-val").textContent = modo.val;
    seletor.querySelector("button").setAttribute("aria-label", "Carga atual: " + modo.val);
    const valido = /^[+-]?(?:\d{1,8}(?:\.\d{0,2})?|\.\d{1,2})$/.test(texto);
    campo.setAttribute("aria-invalid", String(!valido));
    if (!valido) {
      util.buscar("#resumoCarga").textContent = "Digite um número com até 8 dígitos e 2 casas decimais.";
      return false;
    }
    const valor = Math.abs(Number(texto));
    const libera = modo.val === "Libera";
    item.esp = libera ? 0 : valor;
    if (campo.dataset.desconto === "true" && regras.mochilaMilitar(item) && libera && valor === 2) {
      delete item.bonusCarga;
    } else {
      item.bonusCarga = libera ? valor : 0;
    }
    return true;
  }
  function resumoEspacos(item) {
    if (regras.descontoMilitar(item)) return "−2 na carga";
    const bonus = regras.bonusCarga(item);
    return bonus ? "+" + regras.formatarNumero(bonus) + " de capacidade" : regras.formatarNumero(regras.espacosBase(item)) + " esp.";
  }
  function ativarCarga(item, ficha, indice) {
    const campo = util.buscar("#f_esp");
    const nome = util.buscar("#f_n");
    function atualizar() {
      const novo = { ...item, n: nome.value.trim() };
      if (!lerCarga(novo)) return;
      let resumo = resumoEspacos(novo);
      if (ficha) {
        const carga = regras.calcularCarga(regras.simularItem(ficha, "inv", novo, indice));
        resumo = `Carga prevista ${regras.formatarNumero(carga.used)}/${regras.formatarNumero(carga.cap)}`;
        if (carga.overloaded) resumo += carga.excessive ? " · Acima do máximo" : " · Sobrecarga";
      } else if (!regras.bonusCarga(novo) && !regras.descontoMilitar(novo)) {
        resumo = novo.esp ? `Ocupa ${regras.formatarNumero(novo.esp)} ${novo.esp === 1 ? "espaço" : "espaços"}` : "Não ocupa espaço";
      }
      if (regras.mochilaMilitar(novo) && (regras.descontoMilitar(novo) || regras.bonusCarga(novo))) resumo += " · Não cumulativo";
      util.buscar("#resumoCarga").textContent = resumo;
    }
    campo.addEventListener("input", atualizar);
    nome.addEventListener("input", atualizar);
    atualizar();
  }
  const secoes = {
    arm: { sk: "Ataque", cat: "Equipamento", mun: "Munição" },
    rit: { exec: "Conjuração", nor: "Dados e custos" },
  };
  const dicas = {
    usesLeft: "Total 0 desativa a contagem. Sem valor em “Restantes”, vale o total.",
    pe: "Habilidades passivas custam 0 PE.",
    cap: "Use 0 para armas sem carregador.",
    bon: "O bônus aparece no cartão quando não há dados de rolagem.",
  };
  function formulario(tipo, dados, campos, prefixo, carga = false) {
    const semCategoria = !campos.some(([chave]) => chave === "cat");
    const conteudo = campos.map(([chave, rotulo, opcoes, exemplo]) => {
      if (carga && chave === "esp") return campoCarga(dados);
      if (tipo === "anot" && chave === "desc") return `<div class="form-span-2 an-field"><span>Anotações</span>
        <div id="f_desc" class="an-editor" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Texto da anotação" data-ph="Escreva aqui. Para inserir uma imagem, posicione o cursor e use Adicionar.">${descricao(dados, true)}</div>
        <button type="button" class="mini-btn an-add" id="anAdd" aria-label="Adicionar imagem" title="Adicionar imagem"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8" cy="8" r="1.5"/><path d="M3 18l5-5 3 3 5-6 5 6"/></svg>Adicionar</button>
        <input type="file" id="anFile" accept="image/*" hidden></div>`;
      const secao = secoes[tipo]?.[chave];
      const largo = chave === "n" || opcoes === 1 || chave === "nor" ||
        (carga && chave === "cat") || (tipo === "arm" && chave === "esp" && semCategoria);
      const valor = dados[chave] ?? "";
      let controle;
      if (Array.isArray(opcoes)) {
        controle = seletores.criar({
          key: prefixo + "." + chave, label: rotulo, val: valor, options: opcoes,
          onPick: escolha => { dados[chave] = escolha; },
        });
      } else if (opcoes === "count") {
        controle = campoUso(chave, chave === "usesLeft" && !dados.usesMax ? "" : valor);
      } else if (opcoes === 1) {
        controle = `<textarea id="f_${chave}" rows="3">${util.escapar(valor)}</textarea>`;
      } else {
        const versao = chave === "pd" ? "discente" : chave === "pv" ? "verdadeiro" : "";
        const teclado = chave === "esp" ? ' inputmode="decimal"' : ["cap", "pe", "pd", "pv"].includes(chave) ? ' inputmode="numeric"' : "";
        controle = `<input id="f_${chave}" value="${util.escapar(valor)}"${teclado}${exemplo ? ` placeholder="${exemplo}"` : ""}${versao ? ` aria-label="PE extra · ${versao}"` : ""}>`;
      }
      return (secao ? `<h4 class="form-span-2 criacao-secao">${secao}</h4>` : "") +
        `<label class="${largo ? "form-span-2" : ""}">${rotulo}${controle}</label>` +
        (dicas[chave] ? `<small class="form-span-2 criacao-dica">${dicas[chave]}</small>` : "");
    });
    return `<div class="form-grid-2 criacao-form">${conteudo.join("")}</div>`;
  }

  function editar(e, a) {
    let o =
        estado.fichaAtual()[e][a] ||
        (e === "rit"
          ? grimorio.ritual("", "Energia", 1)
          : e === "arm"
            ? {
                n: "",
                sk: "Luta",
                dano: "1d8+2",
                crit: "19/x2",
                cat: "0",
                esp: 1,
                desc: "",
                cap: 0,
                mun: "Nenhuma",
              }
            : e === "hab"
              ? { n: "", pe: 0, desc: "" }
              : e === "anot"
                ? { n: "", desc: "" }
                : { n: "", cat: "0", esp: 1, desc: "", qm: "" }),
      t = { ...o };
    (e === "arm" && ((t.agil ||= "Automático"), (t.alc ||= "—"), (t.tipo = equipamentos.tiposDano[t.tipo] || t.tipo || "—")),
      e === "arm" && (t.esp = regras.espacosBase(t)),
      e === "hab" && !t.tipo && (t.tipo = tipos.tipoHabilidade(o) || "Poder"));
    let r = e === "inv" && rolagens.usaMunicao(o),
      s = e === "inv" && !r,
      i = formularios[e].filter(([u]) => !(r && ["desc", "usesMax", "usesLeft"].includes(u)) && !(u === "cat" && regras.foraDaOrdem())),
      c = formulario(e, t, i, "_f", s),
      l = {
        rit: "Ritual",
        arm: "Arma ou ataque",
        hab: "Habilidade ou poder",
        inv: "Item",
        anot: "Anotação",
      };
    (dialogos.abrir((a == null ? "Criar " : "Editar ") + (l[e] || "Item").toLowerCase(), c, () => {
      let u = { ...t };
      for (const [f, , Q] of i) {
        if (Array.isArray(Q) || Q === "count" || (s && f === "esp")) continue;
        if (e === "anot" && f === "desc") {
          u.desc = x1(util.buscar("#f_desc"));
          u.imgs = Object.fromEntries(
            [...u.desc.matchAll(marcadorImagem)].map((g) => [g[1], obterImagem(t.imgs, g[1])]).filter((g) => g[1]),
          );
        } else u[f] = util.buscar("#f_" + f).value;
      }
      u.n = u.n.trim() || "Sem nome";
      if (s) {
        if (!lerCarga(u)) { util.buscar("#f_esp").focus(); return false; }
        lerUsos(u);
      }
      if (e === "hab" && u.tipo === "Origem") u.manualCost = true;
      if (e === "arm") u.tipo = Object.keys(equipamentos.tiposDano).find((f) => equipamentos.tiposDano[f] === u.tipo) || "";
      if (e === "rit") {
        u.c = +u.c || 1;
        u.el = grimorio.normalizarElemento(u.el);
      }
      if (e === "arm" || e === "inv") {
        u.esp = regras.espacosBase(u);
        if (!regras.validarCarga(regras.simularItem(estado.fichaAtual(), e, u, a))) return false;
      }
      (e === "anot" && cartoes.marcar(u), a == null ? estado.fichaAtual()[e].push(u) : (estado.notaAberta(o) && estado.abrirNota(u), (estado.fichaAtual()[e][a] = u)));
    }, { okLabel: a == null ? "Criar" : "Salvar" }),
      (e === "arm" || e === "inv") && (util.buscar("#dlg").dataset.loadForm = "1"),
      s && ativarCarga(t, estado.fichaAtual(), a),
      e === "anot" && A1(t));
  }

  return {
    formulario, lerUsos, formularios, temImagem, descricao, lerCarga, resumoEspacos,
    ativarCarga, editar,
  };
}

function montarCamposFicha({
  util, regras, atributos, modelo, progressao, estado, personagens, grimorio, trilhas,
}) {
  function lerJson(e) {
    let a = util.buscar("#jsonFile");
    ((a.value = ""),
      (a.onchange = async () => {
        try {
          let o = a.files?.[0];
          if (!o) return;
          let t = await o.text(),
            r = JSON.parse(t);
          e(r);
        } catch {
          regras.avisar("Não consegui ler esse arquivo JSON. Confira se é um backup válido.");
        }
      }),
      a.click());
  }
  function atualizarCampo(e, a) {
    let o = atributos.limites(),
      t = e.split("."),
      s =
        e === "nex" ||
        e === "def" ||
        e === "dt" ||
        t[0] === "attr" ||
        t[0] === "cur" ||
        t[0] === "max" ||
        t[0] === "bonusRes" ||
        (t[0] === "sk" && t[2] === "x")
          ? Math.trunc(+a) || 0
          : a;
    if (
      (t[0] === "attr" && (s = Math.max(modelo.minimoAtributo, Math.min(modelo.maximoAtributo, s))), !(e === "nex" && !progressao.niveisPermitidos(estado.fichaAtual().classe).includes(s)))
    ) {
      if (e === "origem") {
        s !== estado.fichaAtual().origem && (delete estado.fichaAtual().premonitionSkill, delete estado.fichaAtual().scenePE);
        let i = personagens.origens[estado.fichaAtual().origem],
          n = personagens.origens[s];
        if (i) {
          i.sk.forEach((l) => {
            atributos.pericia(l).t === 1 && (estado.fichaAtual().sk[l] = { ...atributos.pericia(l), t: 0 });
          });
          let c = `${i.pow} (Origem: ${estado.fichaAtual().origem})`;
          estado.fichaAtual().hab = estado.fichaAtual().hab.filter((l) => l.n !== c);
        }
        if (n) {
          n.sk.forEach((l) => {
            estado.fichaAtual().sk[l]?.t || (estado.fichaAtual().sk[l] = { ...atributos.pericia(l), t: 1 });
          });
          let c = `${n.pow} (Origem: ${s})`;
          estado.fichaAtual().hab.some((l) => l.n === c) || estado.fichaAtual().hab.push({ n: c, pe: personagens.custoOrigem(s), desc: n.desc });
        }
      }
      if (
        (t[0] === "sk"
          ? (estado.fichaAtual().sk[t[1]] = { ...estado.fichaAtual().sk[t[1]], [t[2]]: s })
          : t[0] === "rit" && t[2]
            ? (estado.fichaAtual().rit[+t[1]][t[2]] = t[2] === "el" ? grimorio.normalizarElemento(s) : s)
            : t[1]
              ? (estado.fichaAtual()[t[0]] || (estado.fichaAtual()[t[0]] = {}), (estado.fichaAtual()[t[0]][t[1]] = s))
              : (estado.fichaAtual()[e] = s),
        e === "trilha" &&
          !/Sem Trilha|Nenhuma/.test(String(s)) &&
          estado.fichaAtual().nex < 10 &&
          (estado.fichaAtual().trilha = trilhas.porClasse[estado.fichaAtual().classe]?.[0] || "Sem Trilha"),
        e === "classe")
      ) {
        let i = trilhas.porClasse[s] || ["Sem Trilha"];
        (i.includes(estado.fichaAtual().trilha) || (estado.fichaAtual().trilha = i[0]),
          progressao.semClasseOuMundano(s)
            ? (estado.fichaAtual().nex = 0)
            : s === "Sobrevivente" && estado.fichaAtual().nex > 25
              ? (estado.fichaAtual().nex = 5)
              : estado.fichaAtual().nex === 0 && (estado.fichaAtual().nex = 5));
      }
      if (
        (e === "cur.pv" && s > 0 && (estado.fichaAtual().morrendoPts = 0),
        e === "cur.san" && s > 0 && (estado.fichaAtual().insanoPts = 0),
        estado.fichaAtual().auto && e !== "cur.pv" && e !== "cur.pe" && e !== "cur.san")
      ) {
        let i = atributos.limites();
        ["pv", "pe", "san"].forEach((n) => {
          (estado.fichaAtual().cur[n] == null || estado.fichaAtual().cur[n] === o[n]) && (estado.fichaAtual().cur[n] = i[n]);
        });
      }
    }
  }
  function atualizarTitulo(e) {
    util.buscar("#agentTitle").textContent = String(e).trim() || "Ficha";
  }

  return {
    lerJson, atualizarCampo, atualizarTitulo,
  };
}
