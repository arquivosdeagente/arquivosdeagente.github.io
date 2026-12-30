// A edição usa os mesmos registros da ficha, em uma instância independente.
async function abrirEditorHabilidades(root, db) {
  const { data: catalogo, error } = await db.rpc("nex_catalogo");
  if (error || !catalogo?.itens) throw Error("Não foi possível carregar o catálogo.");

  const progressao = montarProgressaoFicha({ personagens: montarPersonagensFicha() });
  const habilidades = progressao.listarHabilidades().sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  const { itens } = catalogo;
  const normalizar = texto => texto.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  function indexar(item) {
    const nome = normalizar(item.nome);
    const texto = normalizar([item.nome, item.grupo, (itens[item.chave] || item).desc].join(" "));
    return { item, nome, partes: nome.split(" · "), texto };
  }
  const indice = new Map(habilidades.map(item => [item.chave, indexar(item)]));

  root.innerHTML = `<section class="panel editor-hab">
    <div id="pesquisa">
      <form class="filters" role="search">
        <label>Nome ou descrição<input type="search" placeholder="Buscar habilidade" enterkeyhint="search" autocomplete="off"></label>
        <label>Grupo<select id="grupo"><option value="">Todos</option></select></label>
        <label>Estado<select id="estado"><option value="">Todos</option>
          <option value="editado">Personalizados</option><option value="base">Padrão</option>
        </select></label>
        <button class="primary" type="submit">Pesquisar</button>
        <button type="button" id="clear-search">Limpar filtros</button>
      </form>
      <div class="row"><h2>Resultados</h2><small id="total" role="status"></small></div>
      <div id="resultados"></div>
      <div class="pager"><span></span><button type="button">Anterior</button><button type="button">Próxima</button></div>
    </div>
    <form id="edicao" hidden>
      <div class="row"><button type="button" id="voltar">‹ Voltar à busca</button><small id="categoria"></small></div>
      <h3 tabindex="-1"></h3>
      <p>Alterações entram em vigor ao reabrir o site ou app. Poderes e origens já copiados mantêm os valores salvos.</p>
      <label>Descrição<textarea required maxlength="6000" rows="7"></textarea></label>
      <p>Edite também os valores citados no texto. Use 0 para indicar que não há gasto.</p>
      <div id="custos"></div>
      <div class="row"><button class="primary" type="submit">Salvar para todos</button>
      <button type="button" id="restaurar">Restaurar padrão</button></div>
    <p role="status"></p></form></section>`;
  const buscar = seletor => root.querySelector(seletor);
  const pesquisa = buscar("#pesquisa");
  const filtros = buscar(".filters");
  const termo = buscar("input[type=search]");
  const grupo = buscar("#grupo");
  const estado = buscar("#estado");
  const resultados = buscar("#resultados");
  const paginacao = buscar(".pager");
  const [anterior, proxima] = paginacao.querySelectorAll("button");
  const edicao = buscar("#edicao");
  const descricao = buscar("textarea");
  const custos = buscar("#custos");
  const restaurar = buscar("#restaurar");
  const aviso = buscar("#edicao [role=status]");
  for (const nome of [...new Set(habilidades.map(item => item.grupo))].sort()) {
    grupo.add(new Option(nome, nome));
  }

  const porPagina = 8;
  let pagina = 0;
  let selecionada;
  let alterada = false;
  let salvando = false;

  function filtrar() {
    const palavras = normalizar(termo.value).split(/\s+/).filter(Boolean);
    const frase = palavras.join(" ");
    // Preserva a ordem alfabética dentro de cada grupo de relevância.
    const exatas = [], prefixos = [], nomes = [], demais = [];
    for (const { item, nome, partes, texto } of indice.values()) {
      if (grupo.value && grupo.value !== item.grupo) continue;
      if (estado.value && estado.value !== (itens[item.chave] ? "editado" : "base")) continue;
      if (!palavras.every(palavra => texto.includes(palavra))) continue;
      if (!frase) demais.push(item);
      else if (partes.includes(frase)) exatas.push(item);
      else if (partes.some(parte => parte.startsWith(frase))) prefixos.push(item);
      else if (palavras.every(palavra => nome.includes(palavra))) nomes.push(item);
      else demais.push(item);
    }
    return exatas.concat(prefixos, nomes, demais);
  }

  function botaoResultado(item) {
    const personalizado = itens[item.chave];
    const valores = (personalizado || item).custos.map(
      (valor, i) => valor + " " + (item.rotulos[i] === "SAN" ? "SAN" : "PE"),
    );
    const botao = document.createElement("button");
    botao.type = "button";
    botao.dataset.chave = item.chave;
    botao.innerHTML = '<span><strong></strong><small></small></span><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>';
    botao.querySelector("strong").textContent = item.nome;
    botao.querySelector("small").textContent = [item.grupo, valores.join(" / "), personalizado && "Personalizado"]
      .filter(Boolean).join(" · ");
    botao.onclick = () => {
      selecionada = item;
      preencherEdicao();
      buscar("h3").focus({ preventScroll: true });
      edicao.scrollIntoView({ block: "start" });
    };
    return botao;
  }

  function listar(destino = 0) {
    const lista = filtrar();
    const paginas = Math.ceil(lista.length / porPagina);
    pagina = Math.max(0, Math.min(destino, paginas - 1));
    const inicio = pagina * porPagina;
    buscar("#total").textContent = lista.length + " de " + habilidades.length;
    resultados.replaceChildren(...lista.slice(inicio, inicio + porPagina).map(botaoResultado));
    if (!lista.length) resultados.textContent = "Nenhuma habilidade encontrada. Tente outro termo ou limpe os filtros.";
    paginacao.hidden = paginas < 2;
    buscar(".pager span").textContent = "Página " + (pagina + 1) + " de " + paginas;
    anterior.disabled = pagina === 0;
    proxima.disabled = pagina >= paginas - 1;
  }

  function irParaPagina(destino) {
    listar(destino);
    (resultados.firstElementChild || termo).focus();
  }
  anterior.onclick = () => irParaPagina(pagina - 1);
  proxima.onclick = () => irParaPagina(pagina + 1);
  grupo.onchange = estado.onchange = termo.oninput = () => listar();
  filtros.onsubmit = evento => {
    evento.preventDefault();
    irParaPagina(0);
  };
  buscar("#clear-search").onclick = () => {
    filtros.reset();
    listar();
    termo.focus();
  };

  function preencherEdicao() {
    const atual = itens[selecionada.chave] || selecionada;
    alterada = false;
    aviso.textContent = "";
    pesquisa.hidden = true;
    edicao.hidden = false;
    buscar("#categoria").textContent = selecionada.grupo;
    buscar("h3").textContent = selecionada.nome;
    descricao.value = atual.desc;
    custos.replaceChildren();
    selecionada.rotulos.forEach((rotulo, i) => {
      const label = document.createElement("label");
      label.textContent = rotulo === "SAN" ? "Sanidade (SAN)" : rotulo + " (PE)";
      const input = document.createElement("input");
      Object.assign(input, {
        type: "number", min: "0", max: "999", step: "1", required: true, inputMode: "numeric", value: atual.custos[i],
      });
      label.append(input);
      custos.append(label);
    });
    restaurar.disabled = !itens[selecionada.chave];
  }

  buscar("#voltar").onclick = () => {
    if (salvando || (alterada && !confirm("Descartar as alterações não salvas?"))) return;
    edicao.hidden = true;
    pesquisa.hidden = false;
    listar(pagina);
    const botao = Array.from(resultados.children).find(el => el.dataset.chave === selecionada.chave);
    (botao || resultados.firstElementChild || termo).focus();
  };
  edicao.oninput = () => {
    alterada = true;
    aviso.textContent = "Ainda não salvo.";
  };

  async function salvar(valor) {
    if (salvando || !selecionada) return;
    const { chave } = selecionada;
    salvando = true;
    const campos = Array.from(edicao.elements);
    campos.forEach(campo => campo.disabled = true);
    aviso.textContent = "Salvando…";
    try {
      const resposta = await db.rpc("nex_editar_habilidade", { chave, valor, versao: catalogo.revisao });
      if (resposta.error) throw resposta.error;
      catalogo.revisao = resposta.data.revisao;
      if (valor) itens[chave] = valor;
      else delete itens[chave];
      indice.set(chave, indexar(selecionada));
      preencherEdicao();
      aviso.textContent = valor ? "Alteração publicada." : "Padrão restaurado.";
    } catch (erro) {
      aviso.textContent = erro.code === "40001"
        ? "Outro administrador salvou antes. Copie seu texto e recarregue."
        : "Não foi possível salvar. Confira sua conexão e seu acesso.";
    } finally {
      salvando = false;
      campos.forEach(campo => campo.disabled = false);
      restaurar.disabled = !itens[chave];
    }
  }

  edicao.onsubmit = evento => {
    evento.preventDefault();
    const desc = descricao.value.trim();
    if (!desc) {
      descricao.focus();
      aviso.textContent = "Informe uma descrição.";
      return;
    }
    salvar({ desc, custos: Array.from(custos.querySelectorAll("input"), campo => campo.valueAsNumber) });
  };
  restaurar.onclick = () => {
    if (confirm("Restaurar a descrição e os custos originais para todos?")) salvar(null);
  };
  listar();
}
