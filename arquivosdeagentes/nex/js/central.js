// As duas entradas da Central usam os mesmos scripts, inclusive ao abrir index.html em disco.
(() => {
  "use strict";
  const versao = new URL(document.currentScript.src).search;
  const scripts = new Map();
  function carregar(caminho) {
    if (!scripts.has(caminho)) {
      const tarefa = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = caminho + ".js" + versao;
        script.onload = resolve;
        script.onerror = () => {
          scripts.delete(caminho);
          script.remove();
          reject(Error("Não foi possível carregar a seção. Verifique sua conexão."));
        };
        document.head.append(script);
      });
      scripts.set(caminho, tarefa);
    }
    return scripts.get(caminho);
  }

  async function iniciar() {
    await Promise.all([carregar("dev/ui"), carregar("dev/main")]);
    const ui = montarInterfaceCentral();
    // Apenas caminhos definidos aqui podem carregar código. O hash só seleciona a seção.
    async function carregarSecao(chave) {
      switch (chave) {
        case "transition":
          await carregar("dev/transition");
          return montarTransicaoCentral(ui);
        case "home":
        case "stats":
          await carregar("dev/overview");
          return montarVisaoCentral(ui);
        case "accounts":
        case "online":
        case "sheets":
        case "audit":
          await carregar("dev/lists");
          return montarListasCentral(ui);
        case "roles":
        case "settings":
        case "plan":
        case "news":
          await Promise.all(["dev/controls", "dev/lists", "nex/js/conta/interface"].map(carregar));
          return montarControlesCentral(ui, montarListasCentral(ui), montarInterfaceConta());
        case "habilidades":
          if (!ui.can("settings")) throw Error("Acesso restrito.");
          await Promise.all(["nex/js/personagens", "nex/js/ficha/catalogo-base", "nex/js/editor"].map(carregar));
          return { render: root => abrirEditorHabilidades(root, ui.db) };
        default:
          throw Error("Seção desconhecida.");
      }
    }
    iniciarCentral(ui, carregarSecao);
  }

  iniciar().catch(erro => {
    document.querySelector("#gate p").textContent = erro.message;
  });
})();
