// Aplicar a escolha local antes da primeira pintura, inclusive fora do portal.
// Depois do login, o portal sincroniza a preferência da conta.
try {
  if (JSON.parse(localStorage.getItem("portal-guest"))?.still) {
    document.documentElement.setAttribute("data-sem-efeitos", "");
  }
} catch {
  // Sem armazenamento local, a preferência do sistema continua válida.
}
