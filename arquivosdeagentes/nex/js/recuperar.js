(() => {
  const authConfig = {
    url: "https://odwnsrppcdyedcbivdcy.supabase.co",
    key: "sb_publishable_Y6LVGArmBTjGNyx7fVTjeQ_hM6K4Sng",
  };

  const destino = location.pathname.endsWith("/recuperar.html") ? location.pathname : location.pathname + "?painel=recuperar";
  const aviso = document.querySelector("[role=status]");
  const formulario = document.querySelector("form");
  const campoSenha = formulario.querySelector("input");
  senhaNova.configurar(campoSenha);
  const cliente = window.supabase.createClient(authConfig.url, authConfig.key, {
    auth: { flowType: "implicit", storageKey: "op-recovery", persistSession: false, autoRefreshToken: false },
  });
  cliente.auth.onAuthStateChange((evento, sessao) => {
    if (evento === "PASSWORD_RECOVERY" && sessao) {
      history.replaceState(null, "", destino);
      aviso.textContent = senhaNova.ajuda;
      formulario.hidden = false;
    } else if (evento === "INITIAL_SESSION" && formulario.hidden) {
      history.replaceState(null, "", destino);
      aviso.textContent = "Link ausente ou expirado. Solicite uma nova redefinição.";
    }
  });
  formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const botao = formulario.querySelector("button");
    if (botao.disabled || formulario.hidden) return;
    if (!senhaNova.validar(campoSenha)) return campoSenha.reportValidity();
    botao.disabled = true;
    aviso.textContent = "Salvando senha…";
    const { error } = await cliente.auth.updateUser({ password: campoSenha.value });
    campoSenha.value = "";
    botao.disabled = false;
    if (error) {
      aviso.textContent = error.code === "weak_password" ? senhaNova.ajuda
        : "Não foi possível alterar a senha. Verifique a validade do link.";
      return;
    }
    formulario.hidden = true;
    aviso.textContent = "Senha alterada. Entre novamente no site.";
    await cliente.auth.signOut({ scope: "local" });
  });
})();
