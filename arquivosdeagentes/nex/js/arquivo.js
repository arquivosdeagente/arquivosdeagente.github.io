// Preferências de visualização ficam fora da ficha e dos backups compartilhados.
function prepararArquivo({ movimento, seletores, fichas, atualizar, nivel, nome, util }) {
  const el = id => document.getElementById(id);
  const grade = el("archiveGrid"), busca = el("agentSearch"), ordem = el("archiveSort");
  const filtros = el("archiveFilters"), abrir = el("archiveFilter");
  const classe = el("archiveClass"), nex = el("archiveLevel");
  const aviso = el("archiveNotice");
  const chave = () => "arquivo-v1:" + (fichas.accountScope || "visitante");
  let conta, favoritas, posicoes, visiveis;

  function ler() {
    conta = chave();
    let salvo;
    try { salvo = JSON.parse(localStorage.getItem(conta)); } catch {}
    favoritas = new Set(Array.isArray(salvo?.favoritas) ? salvo.favoritas : []);
    posicoes = Array.isArray(salvo?.ordem) ? salvo.ordem : [];
  }
  const transicoes = new Set();
  function cancelarTransicoes() {
    for (const animacao of transicoes) animacao.cancel();
    transicoes.clear();
  }
  // A posição de cada cartão antes da mudança é a origem da animação.
  function reorganizar(id, soltura) {
    const animar = movimento.nexMotionEnabled() && grade.animate;
    const antes = new Map();
    if (animar) {
      for (const item of grade.children) {
        antes.set(item.dataset.id, item.dataset.id === id && soltura ? soltura : item.getBoundingClientRect());
      }
    }
    // Em comandos rápidos, partir da posição visível e medir o destino
    // sem o deslocamento da animação anterior.
    atualizar();
    const itens = [...grade.children];
    if (id) {
      const atual = itens.find(item => item.dataset.id === id);
      atual?.querySelector(".agent-options")?.focus({ preventScroll: true });
      atual?.scrollIntoView({ block: "nearest" });
    }
    if (!antes.size) return;
    const destino = itens.map(item => item.getBoundingClientRect());
    const estilo = getComputedStyle(grade);
    const easing = estilo.getPropertyValue("--ease-settle").trim() || "ease-out";
    const duracao = parseFloat(estilo.getPropertyValue("--motion-panel")) || 240;
    itens.forEach((item, i) => {
      const origem = antes.get(item.dataset.id), fim = destino[i];
      if (!origem || fim.bottom < 0 || fim.top > innerHeight) return;
      let x = origem.left - fim.left, y = origem.top - fim.top;
      if (Math.hypot(x, y) < 1) return;
      // Em listas longas, evita cruzar a tela inteira com um cartão.
      const longe = Math.abs(y) > fim.height * 1.5 || Math.abs(x) > fim.width * 1.5;
      if (longe) {
        x = Math.sign(x) * 20;
        y = Math.sign(y) * 24;
      }
      const animacao = movimento.nexAnimate(item, [
        { transform: `translate(${x}px, ${y}px)`, opacity: longe ? .55 : 1 },
        { transform: "translate(0, 0)", opacity: 1 },
      ], { duration: duracao, easing, id: "reordenar-ficha" });
      if (animacao) {
        transicoes.add(animacao);
        const remover = () => transicoes.delete(animacao);
        animacao.finished.then(remover, remover);
      }
    });
  }
  function salvar(id, soltura) {
    if (conta !== chave()) return;
    const ids = new Set(fichas.slots.map(f => f.id));
    const preferencias = {
      favoritas: [...favoritas].filter(i => ids.has(i)),
      ordem: posicoes.filter(i => ids.has(i)),
    };
    try {
      localStorage.setItem(conta, JSON.stringify(preferencias));
      aviso.textContent = "";
    } catch {
      aviso.textContent = "Sem espaço para salvar a organização neste navegador.";
    }
    reorganizar(id, soltura);
  }
  window.addEventListener("storage", e => {
    if (e.key !== chave()) return;
    ler();
    if (!el("archive").hidden) atualizar();
  });

  function filtro(grupo) {
    return grupo.querySelector("input:checked")?.value || "";
  }
  function ajustarFaixa(grupo) {
    const faixa = grupo.parentElement;
    if (!faixa.clientWidth || !grupo.firstElementChild) return;
    const tamanho = parseFloat(getComputedStyle(grupo.firstElementChild).fontSize);
    const largura = tamanho * (grupo === classe ? 8.3 : 6.5);
    const visiveis = Math.min(grupo.childElementCount, Math.max(1, Math.floor(grupo.clientWidth / largura)));
    grupo.style.setProperty("--visiveis", visiveis);
    for (const seta of faixa.previousElementSibling.querySelectorAll("button"))
      seta.hidden = visiveis === grupo.childElementCount;
    selecionar(grupo);
    atualizarSetas(faixa);
  }
  function atualizarSetas(faixa) {
    const [voltar, avancar] = faixa.previousElementSibling.querySelectorAll("button");
    voltar.disabled = faixa.scrollLeft < 1;
    avancar.disabled = faixa.scrollLeft + faixa.clientWidth >= faixa.scrollWidth - 1;
  }
  for (const grupo of [classe, nex]) {
    const faixa = grupo.parentElement;
    const titulo = faixa.previousElementSibling;
    const nome = titulo.textContent;
    for (const sentido of [-1, 1]) {
      const seta = document.createElement("button");
      seta.type = "button";
      seta.className = "filtro-seta";
      seta.hidden = true;
      seta.textContent = sentido < 0 ? "‹" : "›";
      seta.setAttribute("aria-label", (sentido < 0 ? "Opções anteriores de " : "Mais opções de ") + nome);
      seta.onclick = () => faixa.scrollBy({left: sentido * grupo.firstElementChild.offsetWidth,
        behavior: document.body.classList.contains("nex-still") || matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"});
      titulo.append(seta);
    }
    faixa.onscroll = () => atualizarSetas(faixa);
    new ResizeObserver(() => ajustarFaixa(grupo)).observe(grupo);
  }
  function selecionar(grupo) {
    const opcoes = [...grupo.querySelectorAll("input")];
    const indice = opcoes.findIndex(opcao => opcao.checked);
    grupo.style.setProperty("--i", Math.max(0, indice));
    if (indice >= 0 && !filtros.hidden) {
      const faixa = grupo.parentElement, aba = opcoes[indice].parentElement;
      if (aba.offsetLeft < faixa.scrollLeft) faixa.scrollLeft = aba.offsetLeft;
      else if (aba.offsetLeft + aba.offsetWidth > faixa.scrollLeft + grupo.clientWidth)
        faixa.scrollLeft = aba.offsetLeft + aba.offsetWidth - grupo.clientWidth;
    }
  }
  function opcoes(grupo, valores) {
    const anterior = filtro(grupo);
    const lista = ["", ...valores];
    const atuais = grupo.querySelectorAll("input");
    if (atuais.length === lista.length && lista.every((valor, i) => atuais[i].value === valor)) return;
    const ativo = lista.includes(anterior) ? anterior : "";
    grupo.replaceChildren(...lista.map(valor => {
      const aba = document.createElement("label");
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = grupo.id;
      radio.value = valor;
      radio.checked = valor === ativo;
      aba.append(radio, valor || grupo.dataset.todos);
      return aba;
    }));
    ajustarFaixa(grupo);
  }
  function preencher() {
    const unicos = lista => [...new Set(lista)];
    opcoes(classe, unicos(fichas.slots.map(f => f.classe).filter(Boolean)).sort((a,b) => a.localeCompare(b, "pt-BR")));
    opcoes(nex, unicos(fichas.slots.map(nivel)).sort((a,b) => a.localeCompare(b, "pt-BR", { numeric: true })));
  }

  function limpar() {
    busca.value = "";
    for (const grupo of [classe, nex]) {
      const todos = grupo.querySelector("input");
      if (todos) todos.checked = true;
      selecionar(grupo);
    }
    aviso.textContent = "";
  }
  function reiniciar() {
    limpar();
    if (conta !== chave()) montarOrdem();
    filtros.hidden = true;
    abrir.setAttribute("aria-expanded", "false");
    ler();
  }
  abrir.onclick = () => {
    filtros.hidden = !filtros.hidden;
    abrir.setAttribute("aria-expanded", String(!filtros.hidden));
    if (filtros.hidden) return;
    preencher();
  };
  el("archiveClear").onclick = () => {
    limpar();
    atualizar();
  };
  busca.oninput = () => atualizar();

  let criterio = "default";
  function montarOrdem() {
    seletores.limpar(ordem);
    criterio = "default";
    ordem.innerHTML = seletores.criar({
      label: "Ordenar fichas", val: criterio,
      options: [
        { val: "default", label: "Minha ordem" },
        { val: "changed", label: "Última edição" },
        { val: "name", label: "Nome (A–Z)" },
        { val: "nex", label: "Maior NEX" },
      ],
      onPick(valor) {
        if (valor === criterio) return;
        criterio = valor;
        reorganizar();
      },
    });
  }
  filtros.onchange = evento => {
    selecionar(evento.target.closest('[role="radiogroup"]'));
    atualizar();
  };

  function ordemManual() {
    if (!posicoes.length && !favoritas.size) return [...fichas.slots];
    const mapa = new Map(posicoes.map((id, i) => [id, i]));
    return [...fichas.slots].sort((a, b) =>
      Number(favoritas.has(b.id)) - Number(favoritas.has(a.id)) ||
      (mapa.get(a.id) ?? -1) - (mapa.get(b.id) ?? -1));
  }
  // O mesmo ciclo que recria os cartões invalida o texto da busca.
  let textos = new WeakMap();
  function textoBusca(ficha) {
    if (!textos.has(ficha)) {
      const campos = [nome(ficha), ficha.jogador, ficha.classe, ficha.trilha, ficha.origem];
      textos.set(ficha, util.normalizarBusca(campos.join(" ")));
    }
    return textos.get(ficha);
  }
  function filtrar(dadosAlterados) {
    cancelarTransicoes();
    if (conta !== chave()) reiniciar();
    if (dadosAlterados) {
      textos = new WeakMap();
      if (!filtros.hidden) preencher();
    }
    const classeAtiva = filtro(classe), nivelAtivo = filtro(nex);
    const ativos = [classeAtiva, nivelAtivo].filter(Boolean).length;
    const rotulo = abrir.querySelector("span");
    const texto = ativos ? "Filtros (" + ativos + ")" : "Filtros";
    if (rotulo.textContent !== texto) rotulo.textContent = texto;
    const corresponde = util.filtroBusca(busca.value, true);
    const itens = ordemManual().filter(f =>
      (!classeAtiva || f.classe === classeAtiva) &&
      (!nivelAtivo || nivel(f) === nivelAtivo) &&
      (!corresponde || corresponde(textoBusca(f))));
    const comparar = {
      name: (a,b) => nome(a).localeCompare(nome(b), "pt-BR"),
      changed: (a,b) => b.ts - a.ts,
      nex: (a,b) => b.nex - a.nex,
    }[criterio];
    if (comparar) itens.sort((a,b) => Number(favoritas.has(b.id)) - Number(favoritas.has(a.id)) || comparar(a,b));
    visiveis = { favoritas: [], outras: [] };
    for (const ficha of itens) grupo(ficha.id).push(ficha.id);
    return itens;
  }

  function podeMover(id) {
    return criterio === "default" && grupo(id).length > 1;
  }
  function favoritar(id) {
    if (!favoritas.delete(id)) favoritas.add(id);
    salvar(id);
  }
  // Ao mover com filtros ativos, preserva as posições das fichas fora do resultado.
  const grupo = id => favoritas.has(id) ? visiveis.favoritas : visiveis.outras;
  function mover(id, alvo, soltura) {
    const ids = [...grupo(id)];
    if (!ids.includes(id) || !ids.includes(alvo) || id === alvo) return;
    const destino = ids.indexOf(alvo);
    ids.splice(ids.indexOf(id), 1);
    ids.splice(destino, 0, id);
    const alterados = new Set(ids);
    let i = 0;
    posicoes = ordemManual().map(f => alterados.has(f.id) ? ids[i++] : f.id);
    salvar(id, soltura);
  }
  grade.addEventListener("click", e => {
    if (e.target.closest("[data-clear]")) {
      el("archiveClear").click();
      busca.focus();
    }
  });
  grade.addEventListener("keydown", e => {
    const passo = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key];
    if (!passo || !e.target.closest(".agent-grip")) return;
    e.preventDefault();
    const id = e.target.closest(".agent-entry").dataset.id;
    const lista = grupo(id);
    mover(id, lista[lista.indexOf(id) + passo]);
  });
  prepararArrasto(grade, grupo, mover, cancelarTransicoes);
  return { filtrar, reiniciar, podeMover, favoritar, favorita: id => favoritas.has(id) };
}

function prepararArrasto(grade, grupo, mover, cancelarTransicoes) {
  const area = document.getElementById("archive");
  let arrasto, ignorarClique = false;
  function encerrar() {
    if (!arrasto) return;
    cancelAnimationFrame(arrasto.frame);
    arrasto.item.classList.remove("moving");
    arrasto.item.style.removeProperty("translate");
    arrasto.alvo?.classList.remove("move-target");
    arrasto = null;
  }
  function destino(a, x, y) {
    const ponto = document.elementFromPoint(x, y);
    let item = ponto?.closest(".agent-entry");
    // Só ampliar a área de soltura nos espaços livres da grade.
    if (!item && a.toque && ponto === grade) {
      for (const [dx, dy] of [[0, 6], [0, -6], [6, 0], [-6, 0]]) {
        item = document.elementFromPoint(x + dx, y + dy)?.closest(".agent-entry");
        if (item) break;
      }
    }
    return item && grade.contains(item) && a.ids.has(item.dataset.id) ? item : null;
  }
  function agendar() {
    if (arrasto?.ativo && !arrasto.frame) arrasto.frame = requestAnimationFrame(desenhar);
  }
  function desenhar(agora) {
    const a = arrasto;
    if (!a?.item.isConnected || area.hidden || area.inert) return encerrar();
    a.frame = 0;
    // Velocidade proporcional à proximidade da borda e ao tempo entre quadros.
    const borda = 56;
    const distancia = a.y < borda ? a.y - borda : Math.max(0, a.y - innerHeight + borda);
    const intensidade = Math.max(-1, Math.min(1, distancia / borda));
    const topo = area.scrollTop;
    if (intensidade) {
      const tempo = a.ultimo ? Math.min(32, agora - a.ultimo) : 16;
      area.scrollTop += intensidade * tempo * .8;
    }
    a.ultimo = agora;
    const atual = area.scrollTop;
    const alvo = destino(a, a.x, a.y);
    if (alvo !== a.alvo) {
      a.alvo?.classList.remove("move-target");
      a.alvo = alvo;
      alvo?.classList.add("move-target");
    }
    a.item.style.translate = `${a.x - a.x0}px ${a.y - a.y0 + atual - a.topo}px`;
    if (atual !== topo) agendar();
  }
  // Soltar após Escape também pode gerar um clique no botão de opções.
  grade.addEventListener("click", e => {
    if (!ignorarClique || !e.detail || !e.target.closest(".agent-options")) return;
    ignorarClique = false;
    e.stopImmediatePropagation();
    e.preventDefault();
  }, true);
  grade.addEventListener("pointerdown", e => {
    if (!e.isPrimary || e.button !== 0 || arrasto) return;
    ignorarClique = false;
    const botao = e.target.closest(".agent-grip");
    if (!botao) return;
    const item = botao.closest(".agent-entry");
    botao.setPointerCapture(e.pointerId);
    arrasto = {
      item, ids: new Set(grupo(item.dataset.id)), ponteiro: e.pointerId, toque: e.pointerType === "touch",
      x0: e.clientX, y0: e.clientY, topo: area.scrollTop, ativo: false,
    };
  });
  grade.addEventListener("pointermove", e => {
    const a = arrasto;
    if (a?.ponteiro !== e.pointerId) return;
    a.x = e.clientX;
    a.y = e.clientY;
    if (!a.ativo && Math.hypot(a.x - a.x0, a.y - a.y0) > 6) {
      cancelarTransicoes();
      a.ativo = true;
      ignorarClique = true;
      a.item.classList.add("moving");
    }
    agendar();
  });
  grade.addEventListener("pointerup", e => {
    const a = arrasto;
    if (a?.ponteiro !== e.pointerId) return;
    const alvo = a.ativo && destino(a, e.clientX, e.clientY);
    const soltura = alvo && a.item.getBoundingClientRect();
    encerrar();
    if (alvo) mover(a.item.dataset.id, alvo.dataset.id, soltura);
  });
  for (const evento of ["pointercancel", "lostpointercapture"]) {
    grade.addEventListener(evento, e => {
      if (arrasto?.ponteiro === e.pointerId) encerrar();
    });
  }
  area.addEventListener("scroll", agendar, { passive: true });
  window.addEventListener("blur", encerrar);
  window.addEventListener("keydown", e => { if (e.key === "Escape") encerrar(); });
}
