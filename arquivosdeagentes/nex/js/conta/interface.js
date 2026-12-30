// Perfil, avisos e manutenção. As callbacks recebem as operações da sessão ativa.
function montarInterfaceConta(iconeConta) {
  // O recorte usa as coordenadas da imagem original, inclusive ao redimensionar a janela.
  function recortarFoto(imagem, tela, zoom) {
    const ctx = tela.getContext("2d");
    let x = imagem.width / 2, y = imagem.height / 2;
    let lado, arrasto;
    function desenhar() {
      lado = Math.min(imagem.width, imagem.height) / zoom.valueAsNumber;
      const metade = lado / 2;
      x = Math.max(metade, Math.min(x, imagem.width - metade));
      y = Math.max(metade, Math.min(y, imagem.height - metade));
      ctx.fillStyle = "#191919";
      ctx.fillRect(0, 0, tela.width, tela.height);
      ctx.drawImage(imagem, x - metade, y - metade, lado, lado, 0, 0, tela.width, tela.height);
    }
    zoom.value = "1";
    zoom.oninput = desenhar;
    tela.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      tela.setPointerCapture(e.pointerId);
      arrasto = { x: e.clientX, y: e.clientY };
    };
    tela.onpointermove = (e) => {
      if (!arrasto || !tela.hasPointerCapture(e.pointerId)) return;
      const escala = lado / tela.getBoundingClientRect().width;
      x += (arrasto.x - e.clientX) * escala;
      y += (arrasto.y - e.clientY) * escala;
      arrasto = { x: e.clientX, y: e.clientY };
      desenhar();
    };
    tela.onlostpointercapture = () => { arrasto = null; };
    tela.onkeydown = (e) => {
      const direcao = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (!direcao) return;
      e.preventDefault();
      x += direcao[0] * lado / 25;
      y += direcao[1] * lado / 25;
      desenhar();
    };
    desenhar();
    return () => {
      zoom.oninput = tela.onkeydown = tela.onpointerdown = tela.onpointermove = tela.onlostpointercapture = null;
      imagem.close();
    };
  }

  function editorPerfil(perfil, salvarNome) {
    const form = document.createElement("form");
    form.className = "op-perfil";
    form.innerHTML = `
      <div class="op-foto">
        <button type="button" class="op-avatar" aria-label="Editar foto de perfil">
          <span class="op-previa"></span>
        </button>
        <canvas hidden width="192" height="192" tabindex="0" aria-label="Posição da foto" aria-describedby="op-ajuste"></canvas>
        <div class="op-recorte" hidden>
          <span id="op-ajuste">Arraste a foto ou use as setas para ajustar.</span>
          <div><span aria-hidden="true">−</span>
            <input type="range" aria-label="Zoom da foto" min="1" max="3" step="0.05" value="1">
            <span aria-hidden="true">+</span>
          </div>
        </div>
        <div class="op-foto-acoes">
          <button type="button" class="op-trocar">${iconeConta("camera")}Trocar foto</button>
          <button type="button" class="op-remover" aria-label="Remover foto">Remover</button>
        </div>
        <input type="file" hidden accept="image/jpeg,image/png,image/webp" aria-label="Foto de perfil">
      </div>
      <label class="op-nome">Nome do jogador
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m4 16 12-12 4 4-12 12-5 1zM13 7l4 4"/></svg>
        <input name="playerName" maxlength="36" required autocomplete="nickname" placeholder="Seu nome ou apelido">
      </label>
      <div class="op-salvar">
        <button type="button" hidden>Desfazer</button>
        <button type="submit">Salvar perfil</button>
      </div>
      <p role="alert"></p>`;
    const nome = form.elements.playerName;
    const avatar = form.querySelector(".op-avatar");
    const previa = form.querySelector(".op-previa");
    const arquivo = form.querySelector('[type="file"]');
    const tela = form.querySelector("canvas");
    const recorte = form.querySelector(".op-recorte");
    const zoom = form.querySelector('[type="range"]');
    const trocar = form.querySelector(".op-trocar");
    const remover = form.querySelector(".op-remover");
    const desfazer = form.querySelector(".op-salvar button");
    const salvar = form.querySelector('[type="submit"]');
    const aviso = form.querySelector("[role=alert]");
    let foto = perfil.foto, liberar;
    nome.value = perfil.nome;

    function alteracoes() {
      desfazer.hidden = !liberar && foto === perfil.foto && nome.value === perfil.nome;
      salvar.disabled = desfazer.hidden || desfazer.disabled;
    }
    function mostrarFoto() {
      avatar.hidden = !!liberar;
      tela.hidden = recorte.hidden = !liberar;
      remover.hidden = !foto && !liberar;
      if (foto) {
        const img = new Image();
        img.alt = "";
        img.src = foto;
        previa.replaceChildren(img);
      } else {
        const inicial = Array.from(nome.value.trim() || perfil.nome)[0];
        previa.textContent = inicial.toUpperCase();
      }
      alteracoes();
    }
    function encerrarRecorte() {
      liberar?.();
      liberar = null;
    }
    form.liberarFoto = encerrarRecorte;
    function ocupado(ativo) {
      avatar.disabled = trocar.disabled = arquivo.disabled = remover.disabled = desfazer.disabled = zoom.disabled = ativo;
      tela.inert = nome.readOnly = ativo;
      form.setAttribute("aria-busy", String(ativo));
      alteracoes();
    }
    mostrarFoto();
    nome.oninput = () => {
      nome.setCustomValidity("");
      aviso.textContent = "";
      if (!foto && !liberar) mostrarFoto();
      else alteracoes();
    };
    avatar.onclick = trocar.onclick = () => arquivo.click();
    desfazer.onclick = () => {
      encerrarRecorte();
      foto = perfil.foto;
      nome.value = perfil.nome;
      nome.setCustomValidity("");
      aviso.textContent = "";
      mostrarFoto();
      nome.focus();
    };
    remover.onclick = () => {
      encerrarRecorte();
      foto = "";
      mostrarFoto();
      avatar.focus();
      aviso.textContent = "";
    };
    arquivo.onchange = async () => {
      const selecionado = arquivo.files[0];
      if (!selecionado) return;
      arquivo.value = "";
      ocupado(true);
      aviso.textContent = "Preparando foto…";
      try {
        if (!["image/jpeg", "image/png", "image/webp"].includes(selecionado.type) || selecionado.size > 5 * 1024 * 1024)
          throw Error();
        const imagem = await createImageBitmap(selecionado);
        if (!form.closest("dialog[open]")) return imagem.close();
        encerrarRecorte();
        liberar = recortarFoto(imagem, tela, zoom);
        mostrarFoto();
        aviso.textContent = "";
      } catch {
        aviso.textContent = "Escolha uma imagem JPG, PNG ou WebP válida de até 5 MB.";
      } finally {
        ocupado(false);
      }
      if (liberar) tela.focus({ preventScroll: true });
    };
    form.onsubmit = async (evento) => {
      evento.preventDefault();
      if (salvar.disabled) return;
      const jogador = nome.value.trim();
      if (!jogador) {
        nome.setCustomValidity("Informe o nome do jogador.");
        return nome.reportValidity();
      }
      ocupado(true);
      salvar.textContent = "Salvando…";
      aviso.textContent = "";
      let nomeSalvo = false;
      try {
        const novaFoto = liberar ? tela.toDataURL("image/jpeg", 0.85) : foto;
        if (jogador !== perfil.nome) {
          await salvarNome(jogador);
          perfil.nome = jogador;
          nomeSalvo = true;
        }
        nome.value = jogador;
        if (novaFoto !== perfil.foto) await perfil.salvarFoto(novaFoto);
        perfil.foto = foto = novaFoto;
        encerrarRecorte();
        mostrarFoto();
        aviso.textContent = "Perfil salvo.";
      } catch {
        aviso.textContent = nomeSalvo
          ? "Nome salvo. Não foi possível salvar a foto. Tente novamente."
          : "Não foi possível salvar. Confira a conexão e tente novamente.";
      } finally {
        ocupado(false);
        salvar.textContent = "Salvar perfil";
        if (form.closest("dialog[open]")) aviso.scrollIntoView({ block: "nearest", behavior: "instant" });
      }
    };
    return form;
  }

  function criarElemento(tag, texto = "", classe = "") {
    return Object.assign(document.createElement(tag), { textContent: texto, className: classe });
  }

  function relogioManutencao(fim) {
    const relogio = criarElemento("time");
    const prazo = Date.parse(fim);
    function atualizar() {
      const segundos = Math.max(0, Math.ceil((prazo - Date.now()) / 1000));
      relogio.textContent = [Math.floor(segundos / 3600), Math.floor(segundos / 60) % 60, segundos % 60]
        .map(valor => String(valor).padStart(2, "0"))
        .join(":");
      if (segundos > 0) setTimeout(() => {
        if (relogio.isConnected) atualizar();
      }, 1000);
    }
    atualizar();
    return relogio;
  }

  function painelManutencao(plano = {}, aviso = "") {
    const painel = criarElemento("section", "", "op-pause");
    painel.append(
      criarElemento("i", "", "op-seal"),
      criarElemento("strong", "ARQUIVOS DE AGENTES"),
      criarElemento("small", "SISTEMA TEMPORARIAMENTE INDISPONÍVEL"),
      criarElemento("h1", plano.title || "Sistema em manutenção"),
      criarElemento("p", plano.body || "O acesso aos arquivos está temporariamente interrompido."),
    );
    if (plano.reason) painel.append(criarElemento("p", plano.reason, "op-reason"));
    if (plano.progress != null) {
      painel.append(
        Object.assign(criarElemento("progress"), { max: 100, value: plano.progress }),
        criarElemento("small", plano.progress + "% concluído"),
      );
    }
    const fim = plano.ends || plano.eta;
    if (fim && Number.isFinite(Date.parse(fim))) {
      const rotulo = plano.ends ? "Reabertura programada para " : "Previsão de retorno em ";
      painel.append(criarElemento("p", rotulo + new Date(fim).toLocaleString("pt-BR")));
      if (plano.countdown) painel.append(relogioManutencao(fim));
    }
    if (aviso) painel.append(criarElemento("small", aviso));
    return painel;
  }

  function criarMensagem(aviso, dispensar) {
    const mensagem = criarElemento("section", "", "op-message op-" + aviso.mode);
    mensagem.append(criarElemento("strong", aviso.title), criarElemento("p", aviso.body));
    if (dispensar) {
      mensagem.append(Object.assign(criarElemento("button", "Dispensar"), { onclick: dispensar, type: "button" }));
    }
    return mensagem;
  }

  function montarAvisos() {
    const faixa = criarElemento("div", "", "op-messages");
    document.body.append(faixa);
    const ativos = new Map();
    const dispensados = new Set();

    function remover(chave) {
      const ativo = ativos.get(chave);
      if (!ativo) return;
      clearTimeout(ativo.timer);
      ativo.elemento.remove();
      ativos.delete(chave);
    }

    return function exibirAvisos(avisos, escopo) {
      const atuais = new Map(avisos.map(aviso => [escopo + ":" + aviso.id, aviso]));
      for (const chave of ativos.keys()) {
        if (!atuais.has(chave)) remover(chave);
      }
      for (const [chave, aviso] of atuais) {
        if (dispensados.has(chave) || ativos.has(chave)) continue;
        if (aviso.mode === "modal" && document.querySelector("dialog[open]")) continue;
        try {
          if (sessionStorage.getItem(chave)) continue;
        } catch {}
        function dispensar() {
          dispensados.add(chave);
          try { sessionStorage.setItem(chave, "1"); } catch {}
          remover(chave);
        }
        const mensagem = criarMensagem(aviso, dispensar);
        if (aviso.mode === "modal") {
          const dialogo = criarElemento("dialog", "", "op-bulletin");
          dialogo.append(mensagem);
          dialogo.oncancel = dispensar;
          document.body.append(dialogo);
          ativos.set(chave, { elemento: dialogo });
          dialogo.showModal();
        } else {
          mensagem.setAttribute("role", "status");
          faixa.append(mensagem);
          const timer = aviso.mode === "toast" ? setTimeout(dispensar, 15000) : null;
          ativos.set(chave, { elemento: mensagem, timer });
        }
      }
    };
  }

  return { editorPerfil, painelManutencao, montarAvisos, criarMensagem };
}
