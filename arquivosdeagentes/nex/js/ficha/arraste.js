// Blocos, grupos e cartões compartilham o ponteiro e o ciclo de cancelamento.
// A regra de destino de cada um permanece independente da entrada usada.
function registrarArrasteFicha({ estado, util, movimento, sessao, atualizacao, tipos }) {
  let arraste = null;
  const seletorCartao = "#app [data-org]";
  const campoDeBloco = ".cb-blk .search-box, .cb-blk .dt-box";
  const controles = "button,select,textarea,.csel,[contenteditable],.org-x";
  const bloqueadoBloco = controles + ',.csel-menu,input:not([type="search"]):not([data-k="dt"])';
  const bloqueadoCartao = controles + ",input";

  // Evita abrir o teclado ao arrastar uma seção pela busca ou pela DT.
  let toqueCampo;
  function prepararCampo(evento) {
    toqueCampo = null;
    if (evento.pointerType === "mouse" || evento.target.closest("button")) return;
    const campo = evento.target.closest(campoDeBloco);
    const input = campo?.querySelector("input");
    if (!input) return;
    toqueCampo = { campo, input, id: evento.pointerId, x: evento.clientX, y: evento.clientY, tempo: Date.now() };
    if (document.activeElement !== input) input.readOnly = true;
  }

  function focarCampo(evento) {
    if (evento.pointerId !== toqueCampo?.id) return;
    const { campo, input, x, y, tempo } = toqueCampo;
    toqueCampo = null;
    if (!campo.matches(".search-box") && evento.target !== input) return;
    if (Date.now() - tempo >= 250 || Math.hypot(evento.clientX - x, evento.clientY - y) >= 14) return;
    input.readOnly = false;
    input.focus();
  }

  function rolarNaBorda(gesto, intervalo) {
    const elemento = gesto.cartao || gesto.bloco;
    const { y, limite: limitePainel = Infinity } = gesto;
    const pagina = document.scrollingElement || document.documentElement;
    const tela = util.areaVisivel();
    for (let pai = elemento.parentElement; pai; pai = pai.parentElement) {
      const global = pai === pagina || pai === document.body;
      const rolagem = global ? pagina : pai;
      if (!global && !/auto|scroll/.test(getComputedStyle(pai).overflowY)) continue;
      const caixa = global ? { top: tela.topo, bottom: tela.fundo } : pai.getBoundingClientRect();
      const topo = Math.max(tela.topo, caixa.top);
      const fundo = Math.min(tela.fundo, caixa.bottom);
      const faixa = Math.min(90, (fundo - topo) * .18);
      if (faixa <= 0) continue;
      const distancia = y < topo + faixa ? y - topo - faixa : Math.max(0, y - fundo + faixa);
      const limite = rolagem === elemento.parentElement ? limitePainel : Infinity;
      const maximo = Math.min(limite, rolagem.scrollHeight - rolagem.clientHeight);
      const podeRolar = distancia < 0 ? rolagem.scrollTop > 0 : distancia > 0 && rolagem.scrollTop < maximo - 1;
      if (podeRolar) {
        const intensidade = Math.min(1, Math.abs(distancia) / faixa);
        const velocidade = 60 + 390 * intensidade ** 2;
        const total = gesto.fracao + velocidade * intervalo / (1000 * util.escala(rolagem));
        const pixels = Math.floor(total);
        gesto.fracao = total - pixels;
        if (pixels) rolagem.scrollBy({
          top: Math.min(Math.sign(distancia) * pixels, limite - rolagem.scrollTop), behavior: "instant",
        });
        return true;
      }
      if (global) break;
    }
    return false;
  }

  const tituloDoItem = alvo => alvo.closest(".combat-group [data-mg] .inv-card-title h4");
  function parteDoCombate(alvo) {
    const grupo = alvo.closest(".combat-group");
    if (!grupo || !alvo.closest(".combat-grip > span, .combat-grip > i")) return null;
    return grupo.querySelector(":scope > .mg-grp:has([data-org])") || grupo.querySelector(":scope > .mg-grp");
  }

  // Só o clique sintético do gesto deve ser consumido. O próximo toque é independente.
  let cliqueDoArrasto = false;
  document.addEventListener("pointerdown", () => { cliqueDoArrasto = false; }, true);
  document.addEventListener("click", evento => {
    if (!cliqueDoArrasto || !evento.detail) return;
    cliqueDoArrasto = false;
    evento.stopPropagation();
    evento.preventDefault();
  }, true);

  const arrasteDireto = el => !!el.closest(".cb-blk > .sec-hd, .cb-statblk, .inv-load-n, .rf-lbl, .dt-box, .rs-count");
  const misturas = {
    habOrder: { campo: "habMix", chaves: tipos.gruposHabilidades },
    cbOrder: { campo: "cbMix", chaves: ["arm", "itens"] },
  };
  const partes = el => [...new Set([el.dataset.blk, ...Array.from(el.querySelectorAll(":scope > [data-mg]"), p => p.dataset.mg)])];
  const blocos = painel => Array.from(painel.querySelectorAll(":scope > [data-blk]"));

  function destinoBloco(gesto) {
    const { painel, bloco, parte, x, y } = gesto;
    const area = gesto.area;
    const distancia = Math.hypot(x - gesto.inicioX, y - gesto.inicioY);
    if (distancia < 5 && Math.abs(painel.scrollTop - gesto.rolagem) < 5) return null;
    // Pelo título, o grupo viaja inteiro. Só um gesto lateral até a
    // borda separa uma parte, mesmo se o título começar perto da margem.
    if (parte && gesto.origem === bloco) {
      const dx = x - gesto.inicioX;
      const dy = y - gesto.inicioY;
      const margem = Math.min(24 * gesto.zoom, area.width * .12);
      const naBorda = dx < 0 ? x <= area.left + margem : x >= area.right - margem;
      if (naBorda && Math.abs(dx) >= Math.max(18, Math.abs(dy) * 1.2) &&
          x >= area.left - 32 && x <= area.right + 32 && y >= area.top && y <= area.bottom)
        return { acao: "separar", alvo: bloco, depois: dx > 0 };
    }
    if (x < area.left - 12 || x > area.right + 12 || y < area.top - 16 || y > area.bottom + 16) return null;
    // Os blocos ficam imóveis até soltar. Nos intervalos vale a borda mais próxima.
    let alvo, caixa, menor = Infinity;
    for (const el of blocos(painel)) {
      const rect = el.getBoundingClientRect();
      if (!rect.height || !rect.width) continue;
      const d = Math.hypot(Math.max(0, rect.left - x, x - rect.right), Math.max(0, rect.top - y, y - rect.bottom));
      if (d < menor) {
        alvo = el;
        caixa = rect;
        menor = d;
      }
    }
    if (!alvo) return null;
    if (parte && gesto.origem !== bloco) {
      if (alvo === bloco) {
        const limite = Math.min(24 * gesto.zoom, caixa.width * .15);
        if (x < caixa.left + limite || x > caixa.right - limite)
          return { acao: "separar", alvo, depois: x > caixa.left + caixa.width / 2 };
        if (y >= caixa.top && y <= caixa.bottom) return null;
      }
      return { acao: "separar", alvo, depois: y > caixa.top + caixa.height / 2 };
    }
    if (alvo === bloco) return null;
    const config = misturas[painel.dataset.ord];
    if (config?.chaves.includes(bloco.dataset.blk) && config.chaves.includes(alvo.dataset.blk)) {
      // A zona de mesclagem acompanha apenas o trecho visível de listas longas.
      const topo = Math.max(caixa.top, area.top, 0);
      const fundo = Math.min(caixa.bottom, area.bottom, innerHeight);
      const altura = fundo - topo;
      const borda = altura * .28;
      if (!menor && altura >= Math.min(28 * gesto.zoom, caixa.height) &&
          y > topo + borda && y < fundo - borda &&
          x > caixa.left + caixa.width * .15 && x < caixa.right - caixa.width * .15) return { acao: "mesclar", alvo };
    }
    const horizontal = caixa.width < area.width * .8 && y >= caixa.top && y <= caixa.bottom;
    // Os três indicadores ocupam posições discretas. Soltar sobre o terceiro
    // deve alcançar a terceira posição mesmo na primeira metade dele.
    if (horizontal && bloco.classList.contains("cb-statblk") && alvo.classList.contains("cb-statblk"))
      return { acao: "mover", alvo, depois: !!(bloco.compareDocumentPosition(alvo) & Node.DOCUMENT_POSITION_FOLLOWING) };
    let depois = horizontal ? x > caixa.left + caixa.width / 2 : y > caixa.top + caixa.height / 2;
    // Ao atingir o vizinho, a metade mais próxima também deve trocar as posições.
    if ((depois ? alvo.nextElementSibling : alvo.previousElementSibling) === bloco) {
      if (menor > (gesto.toque ? 6 : 0)) return null;
      depois = !depois;
    }
    return { acao: "mover", alvo, depois };
  }

  function aplicarDestino({ painel, bloco, parte, ficha, soltura }, { acao, alvo, depois }) {
    const ordem = painel.dataset.ord;
    const config = misturas[ordem];
    const lista = blocos(painel);
    if (lista.length !== Number(painel.dataset.cnt)) return;
    const chaves = lista.map(el => el.dataset.blk);
    let chave = bloco.dataset.blk;
    if (acao === "mesclar") {
      const uniao = [...partes(bloco), ...partes(alvo)];
      const grupo = config.chaves.filter(k => uniao.includes(k));
      ficha[config.campo] = grupo;
      // A renderização usa a chave de armas ou a última habilidade como base.
      chave = ordem === "cbOrder" ? "arm" : grupo.at(-1);
      chaves.splice(chaves.indexOf(bloco.dataset.blk), 1);
      chaves[chaves.indexOf(alvo.dataset.blk)] = chave;
    } else {
      if (acao === "separar") {
        chave = parte.dataset.mg;
        const restantes = partes(bloco).filter(k => k !== chave);
        ficha[config.campo] = restantes.length > 1 ? restantes : [];
        if (chave === bloco.dataset.blk) chaves[chaves.indexOf(chave)] = restantes[0];
      } else chaves.splice(chaves.indexOf(chave), 1);
      const referencia = acao === "separar" ? lista.indexOf(alvo) : chaves.indexOf(alvo.dataset.blk);
      chaves.splice(referencia + Number(depois), 0, chave);
    }
    const posicoes = new Map(lista.map(el => [el.dataset.blk, el.getBoundingClientRect()]));
    if (acao === "mover") posicoes.set(chave, soltura);
    if (acao === "mesclar") posicoes.set(chave, posicoes.get(alvo.dataset.blk));
    ficha[ordem] = chaves;
    if (ordem === "cbOrder") ficha.cbLoadFirst = 1;
    sessao.salvar();
    atualizacao.renderizar(["right"]);
    if (!movimento.nexMotionEnabled()) return;
    for (const el of blocos(util.buscar('#app [data-ord="' + ordem + '"]'))) {
      const antes = posicoes.get(el.dataset.blk);
      if (antes) encaixar(el, antes);
    }
  }

  const encaixes = new WeakMap();
  function encaixar(el, antes) {
    const agora = el.getBoundingClientRect();
    const zoom = util.escala(el);
    const dx = (antes.left - agora.left) / zoom;
    const dy = (antes.top - agora.top) / zoom;
    if (!dx && !dy) return;
    const animacao = movimento.nexAnimate(el, [
      { translate: `${dx}px ${dy}px` },
      { translate: "0 0" },
    ], { duration: movimento.duracao(), easing: "cubic-bezier(.2,.8,.2,1)" });
    if (animacao) encaixes.set(el, animacao);
  }

  function identificarAlvo(evento, ficha) {
    const alvo = evento.target;
    const cartao = alvo.closest(seletorCartao);
    const mouse = evento.pointerType === "mouse";
    if (cartao && !tituloDoItem(alvo) && ficha[cartao.dataset.org]?.length > 1) {
      if (alvo.closest(bloqueadoCartao)) return null;
      return {
        cartao, painel: cartao.parentElement, lista: cartao.dataset.org, de: Number(cartao.dataset.oi),
        mouse, direto: mouse, espera: mouse ? 180 : 280,
      };
    }
    const bloco = alvo.closest("#app [data-ord] > .cb-blk");
    if (!bloco || alvo.closest(bloqueadoBloco)) return null;
    const titulo = parteDoCombate(alvo);
    const parte = titulo || alvo.closest(".mg-grp");
    const painel = bloco.parentElement;
    if (!parte && painel.dataset.cnt < 2) return null;
    if (painel.dataset.mov && !painel.dataset.mov.split(",").includes(bloco.dataset.blk)) return null;
    const origem = titulo ? bloco : parte || bloco;
    encaixes.get(bloco)?.cancel();
    if (origem !== bloco) encaixes.get(origem)?.cancel();
    return {
      bloco, painel, parte, origem, toque: evento.pointerType === "touch",
      direto: mouse || arrasteDireto(alvo), espera: 210,
    };
  }

  function iniciarBloco(gesto) {
    gesto.area = gesto.painel.getBoundingClientRect();
    gesto.rolagem = gesto.painel.scrollTop;
    gesto.limite = gesto.painel.scrollHeight - gesto.painel.clientHeight;
    gesto.translate = gesto.origem.style.translate;
    gesto.origem.classList.add("blk-drag");
  }

  function moverBloco(gesto, intervalo) {
    const { area, x, y, inicioX, inicioY } = gesto;
    if (Math.abs(y - inicioY) > 6 && x >= area.left && x <= area.right &&
        y >= area.top && y <= area.bottom && rolarNaBorda(gesto, intervalo)) agendar();
    const dx = (x - inicioX) / gesto.zoom;
    const dy = (y - inicioY) / gesto.zoom + gesto.painel.scrollTop - gesto.rolagem;
    gesto.origem.style.translate = `${dx}px ${dy}px`;
  }

  function terminarBloco(gesto, confirmar) {
    if (confirmar) gesto.soltura = gesto.origem.getBoundingClientRect();
    // A posição de destino é medida sem o deslocamento do arraste.
    gesto.origem.style.translate = gesto.translate;
    gesto.origem.classList.remove("blk-drag");
    if (!confirmar) return;
    const final = destinoBloco(gesto);
    if (final) aplicarDestino(gesto, final);
    else if (movimento.nexMotionEnabled()) encaixar(gesto.origem, gesto.soltura);
  }

  function iniciarCartao(gesto) {
    const { cartao, painel, zoom, inicioX, inicioY } = gesto;
    const caixa = cartao.getBoundingClientRect();
    const copia = cartao.cloneNode(true);
    for (const atributo of ["data-org", "data-oi", "tabindex"]) copia.removeAttribute(atributo);
    copia.inert = true;
    copia.querySelectorAll("[id]").forEach(el => el.removeAttribute("id"));
    gesto.proximoOriginal = cartao.nextElementSibling;
    gesto.copia = copia;
    gesto.offX = inicioX - caixa.left;
    gesto.offY = inicioY - caixa.top;
    gesto.animacoes = [];
    gesto.para = gesto.de;
    copia.style.cssText = `position:fixed;margin:0;left:0;top:0;transform:none;width:${caixa.width / zoom}px`;
    copia.style.transformOrigin = `${gesto.offX / zoom}px ${gesto.offY / zoom}px`;
    painel.append(copia);
    const posicao = copia.getBoundingClientRect();
    gesto.ox = posicao.left;
    gesto.oy = posicao.top;
    copia.style.removeProperty("transform");
    copia.classList.add("org-ghost");
    window.getSelection()?.removeAllRanges();
    cartao.classList.add("org-ph");
  }

  // Os alvos são medidos em repouso. Um cartão em animação também
  // pode receber o dedo, sem desviar a posição de soltura.
  function medir(gesto) {
    const grade = gesto.painel;
    gesto.area = grade.getBoundingClientRect();
    gesto.alvos = Array.from(grade.children)
      .filter(el => el.dataset.org === gesto.lista)
      .map(el => ({ el, rect: el.getBoundingClientRect() }));
  }

  // Em uma coluna com intervalos uniformes a lista conserva a altura.
  // Deslocar só os cartões atravessados evita remontar a lista a cada troca.
  function iniciarLista(gesto) {
    medir(gesto);
    const itens = gesto.alvos;
    gesto.inicio = itens.findIndex(item => item.el === gesto.cartao);
    if (itens.length < 2 || gesto.inicio < 0) return;
    const gap = itens[1].rect.top - itens[0].rect.bottom;
    gesto.linear = gap >= 0 && itens.every(({ el, rect }, i) =>
      !el.style.translate && rect.width >= gesto.area.width * .75 && rect.height > 0 &&
      (!i || (itens[i - 1].el.nextElementSibling === el &&
        Math.abs(rect.top - itens[i - 1].rect.bottom - gap) < .5)));
    if (gesto.linear) {
      gesto.gap = gap;
      for (const item of itens) item.inicial = item.rect.top;
    }
  }

  function moverNaLista(gesto, origem, destino) {
    const { alvos, gap, zoom } = gesto;
    const inicio = Math.min(origem, destino);
    const fim = Math.max(origem, destino);
    let topo = alvos[inicio].rect.top;
    const [movido] = alvos.splice(origem, 1);
    alvos.splice(destino, 0, movido);
    for (let i = inicio; i <= fim; i++) {
      const item = alvos[i];
      const { rect, el } = item;
      item.deslocamento = (topo - item.inicial) / zoom;
      el.style.translate = item.deslocamento ? `0 ${item.deslocamento}px` : "";
      item.rect = new DOMRect(rect.left, topo, rect.width, rect.height);
      topo += rect.height + gap;
    }
  }

  function reposicionar(gesto, mover) {
    const grade = gesto.painel;
    const antes = new Map();
    if (movimento.nexMotionEnabled()) {
      for (const el of grade.children) {
        if (el === gesto.cartao || el.dataset.org !== gesto.lista) continue;
        const rect = el.getBoundingClientRect();
        if (rect.bottom >= 0 && rect.top <= innerHeight) antes.set(el, rect);
      }
    }
    for (const animacao of gesto.animacoes) animacao.cancel();
    gesto.animacoes.length = 0;
    mover();
    medir(gesto);
    if (!antes.size) return;
    const duration = movimento.duracao();
    for (const { el, rect } of gesto.alvos) {
      const origem = antes.get(el);
      if (!origem) continue;
      const dx = (origem.left - rect.left) / gesto.zoom;
      const dy = (origem.top - rect.top) / gesto.zoom;
      if (Math.abs(dx) + Math.abs(dy) < .5) continue;
      const animacao = movimento.nexAnimate(el, [
        { transform: `translate(${dx}px,${dy}px)` }, { transform: "none" },
      ], { duration, easing: "cubic-bezier(.2,.8,.2,1)", id: "org-flip" });
      if (animacao) gesto.animacoes.push(animacao);
    }
  }

  function moverCartao(gesto) {
    const { cartao, painel, de, zoom } = gesto;
    if (!gesto.alvos) iniciarLista(gesto);
    const area = painel.getBoundingClientRect();
    const x = gesto.x - area.left + gesto.area.left;
    const y = gesto.y - area.top + gesto.area.top;
    gesto.copia.style.transform =
      `translate3d(${(gesto.x - gesto.offX - gesto.ox) / zoom}px,${(gesto.y - gesto.offY - gesto.oy) / zoom}px,0) scale(1.025)`;

    const alvo = gesto.alvos.find(({ el, rect }) => el !== cartao &&
      x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom);
    if (!alvo) return;
    const { el, rect } = alvo;
    const origem = gesto.alvos.findIndex(item => item.el === cartao);
    const vizinho = gesto.alvos.indexOf(alvo);
    const horizontal = rect.width < area.width * .75;
    const posicao = horizontal ? x - rect.left : y - rect.top;
    const tamanho = horizontal ? rect.width : rect.height;
    let depois = posicao > tamanho / 2;
    if (!gesto.mouse) {
      // Basta entrar alguns pixels no vizinho. Para inverter o movimento,
      // o dedo tem de sair da nova posição e cruzar a borda de volta.
      const margem = Math.min(12, tamanho * .24);
      if (vizinho === origem + 1 && posicao >= margem) depois = true;
      if (vizinho === origem - 1 && posicao <= tamanho - margem) depois = false;
    }
    // Com alturas diferentes, o mesmo vizinho pode continuar sob o dedo
    // após a troca. Só desfazer quando o usuário realmente voltar.
    const eixo = horizontal ? x : y;
    if (!gesto.mouse && gesto.ultima?.el === el && depois !== gesto.ultima.depois &&
        (depois ? 1 : -1) * (eixo - gesto.ultima.eixo) < 6) return;
    const indice = vizinho + Number(depois) - Number(origem < vizinho);
    if (indice === origem || origem < 0) return;
    gesto.ultima = { el, depois, eixo };
    if (gesto.linear) moverNaLista(gesto, origem, indice);
    else reposicionar(gesto, () => painel.insertBefore(cartao, depois ? el.nextElementSibling : el));

    // O índice visível pode divergir do índice salvo quando há filtros.
    const seguinte = gesto.alvos[indice + 1]?.el;
    const anterior = gesto.alvos[indice - 1]?.el;
    if (indice === gesto.inicio) gesto.para = de;
    else if (seguinte) {
      const proximo = Number(seguinte.dataset.oi);
      gesto.para = proximo > de ? proximo - 1 : proximo;
    } else if (anterior) {
      const ultimo = Number(anterior.dataset.oi);
      gesto.para = ultimo < de ? ultimo + 1 : ultimo;
    }
  }

  function terminarCartao(gesto, confirmar) {
    const { lista, de, para, cartao, painel, proximoOriginal, ficha } = gesto;
    const salvar = confirmar && ficha[lista] && para !== de;
    if (gesto.linear) {
      for (const { el, deslocamento } of gesto.alvos) {
        if (deslocamento) el.style.removeProperty("translate");
      }
    } else if (!salvar && cartao.parentElement === painel && cartao.nextElementSibling !== proximoOriginal) {
      reposicionar(gesto, () => painel.insertBefore(cartao, proximoOriginal?.parentElement === painel ? proximoOriginal : null));
    }
    cartao.classList.remove("org-ph");
    gesto.copia.remove();
    if (!salvar) return;
    const [item] = ficha[lista].splice(de, 1);
    ficha[lista].splice(para, 0, item);
    movimento.vibrar();
    sessao.salvar();
    atualizacao.renderizar(["right"]);
    const movido = buscarCartao(lista, para);
    if (movido) {
      movido.classList.add("org-dropped");
      setTimeout(() => movido.classList.remove("org-dropped"), 700);
    }
  }

  function buscarCartao(lista, indice) {
    return document.querySelector(`#app [data-org="${lista}"][data-oi="${indice}"]`);
  }

  function valido(gesto) {
    const elemento = gesto.cartao || gesto.bloco;
    return gesto.ficha === estado.fichaAtual() && elemento.parentElement === gesto.painel &&
      gesto.painel.isConnected && !elemento.closest("[inert]");
  }

  function agendar() {
    if (arraste?.ativo && !arraste.frame) arraste.frame = requestAnimationFrame(atualizar);
  }

  function atualizar(agora) {
    const gesto = arraste;
    if (!gesto?.ativo) return;
    if (!valido(gesto)) return cancelar();
    gesto.frame = 0;
    const intervalo = Math.min(48, agora - (gesto.tempo || agora - 16));
    gesto.tempo = agora;
    if (gesto.cartao) {
      if (rolarNaBorda(gesto, intervalo)) agendar();
      moverCartao(gesto);
    } else moverBloco(gesto, intervalo);
  }

  function impedirRolagem(evento) {
    if (evento.cancelable) evento.preventDefault();
  }

  function iniciar() {
    const gesto = arraste;
    if (!gesto || gesto.ativo) return;
    if (!valido(gesto)) return cancelar();
    clearTimeout(gesto.timer);
    gesto.ativo = true;
    gesto.zoom = util.escala(gesto.cartao || gesto.bloco);
    if (gesto.cartao) iniciarCartao(gesto);
    else iniciarBloco(gesto);
    document.body.classList.add("org-dragging");
    document.addEventListener("touchmove", impedirRolagem, { passive: false });
    document.addEventListener("scroll", agendar, true);
    try { gesto.painel.setPointerCapture(gesto.id); } catch {}
    movimento.vibrar();
    atualizar(performance.now());
  }

  function terminar(evento) {
    const gesto = arraste;
    if (!gesto || (evento && evento.pointerId !== gesto.id)) return;
    arraste = null;
    clearTimeout(gesto.timer);
    if (!gesto.ativo) return;
    cliqueDoArrasto = true;
    cancelAnimationFrame(gesto.frame);
    document.removeEventListener("scroll", agendar, true);
    document.removeEventListener("touchmove", impedirRolagem);
    const confirmar = evento?.type === "pointerup" && valido(gesto);
    if (confirmar) {
      gesto.x = evento.clientX;
      gesto.y = evento.clientY;
      if (gesto.cartao) moverCartao(gesto);
    }
    if (gesto.painel.hasPointerCapture(gesto.id)) gesto.painel.releasePointerCapture(gesto.id);
    document.body.classList.remove("org-dragging");
    if (gesto.cartao) terminarCartao(gesto, confirmar);
    else terminarBloco(gesto, confirmar);
  }

  function cancelar() {
    toqueCampo = null;
    terminar();
  }

  document.addEventListener("pointerdown", evento => {
    prepararCampo(evento);
    if (!evento.isPrimary) return cancelar();
    if (arraste || evento.button !== 0) return;
    const ficha = estado.fichaAtual();
    if (!ficha) return;
    const alvo = identificarAlvo(evento, ficha);
    if (!alvo) return;
    const { clientX: x, clientY: y, pointerId: id } = evento;
    arraste = {
      ...alvo, ficha, id, x, y, inicioX: x, inicioY: y, fracao: 0,
      timer: setTimeout(iniciar, alvo.espera),
    };
  });
  document.addEventListener("pointermove", evento => {
    const gesto = arraste;
    if (!gesto || gesto.id !== evento.pointerId) return;
    gesto.x = evento.clientX;
    gesto.y = evento.clientY;
    if (gesto.ativo) {
      evento.preventDefault();
      agendar();
      return;
    }
    const distancia = Math.hypot(gesto.x - gesto.inicioX, gesto.y - gesto.inicioY);
    // Nos cartões, o toque longo diferencia o arraste de uma rolagem.
    if (gesto.cartao && distancia <= (gesto.mouse ? 6 : 14)) return;
    if (gesto.bloco && distancia < (gesto.direto ? 5 : 14)) return;
    if (gesto.direto) iniciar();
    else cancelar();
  }, { passive: false });
  document.addEventListener("pointerup", evento => {
    focarCampo(evento);
    terminar(evento);
  });
  document.addEventListener("pointercancel", evento => {
    if (evento.pointerId === toqueCampo?.id) toqueCampo = null;
    terminar(evento);
  });
  document.addEventListener("lostpointercapture", evento => {
    if (evento.target === arraste?.painel) terminar(evento);
  });
  document.addEventListener("contextmenu", evento => {
    if (arraste || evento.target.closest(campoDeBloco)) evento.preventDefault();
  });
  window.addEventListener("resize", cancelar);
  window.addEventListener("blur", cancelar);
  document.addEventListener("visibilitychange", cancelar);
  document.addEventListener("keydown", evento => {
    if (arraste && evento.key === "Escape") return cancelar();
    if (!evento.altKey || !evento.target.matches?.(seletorCartao)) return;
    if (evento.key !== "ArrowUp" && evento.key !== "ArrowDown") return;
    evento.preventDefault();
    const { org, oi } = evento.target.dataset;
    const lista = estado.fichaAtual()[org];
    const de = Number(oi);
    const para = de + (evento.key === "ArrowUp" ? -1 : 1);
    if (!lista?.[de] || !lista[para]) return;
    [lista[de], lista[para]] = [lista[para], lista[de]];
    sessao.salvar();
    atualizacao.renderizar();
    buscarCartao(org, para)?.focus();
  });

  return arrasteDireto;
}
