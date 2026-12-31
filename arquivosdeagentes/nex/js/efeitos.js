// Aplicar a escolha local antes da primeira pintura, inclusive fora do portal.
// Depois do login, o portal sincroniza a preferência da conta.
try {
  if (JSON.parse(localStorage.getItem("portal-guest"))?.still) {
    document.documentElement.setAttribute("data-sem-efeitos", "");
  }
} catch {
  // Sem armazenamento local, a preferência do sistema continua válida.
}

// Primeiro script defer do portal. Registrar falhas antes de executar as dependências.
if (document.currentScript?.defer) {
  for (const script of document.querySelectorAll("script[defer][src]")) {
    script.addEventListener("error", () => {
      if (!script.matches('[src^="nex/js/inicio.js?"]')) {
        script.dataset.falhaInicial = "";
        return;
      }
      // O carregador também pode falhar. Repetir apenas o pedido, sem navegar.
      const aviso = document.getElementById("falha-inicio");
      function repetir() {
        aviso.hidden = true;
        const entrada = document.createElement("script");
        entrada.src = script.src;
        entrada.onerror = () => {
          entrada.remove();
          aviso.hidden = false;
          aviso.querySelector("button").onclick = repetir;
        };
        document.head.append(entrada);
      }
      repetir();
    }, { once: true });
  }
}
