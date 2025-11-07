// ============ AUTENTICAÇÃO ============

function verificarAutenticacao() {
  const usuarioLogado = localStorage.getItem('usuarioLogado');
  if (!usuarioLogado) {
    window.location.href = 'index.html';
    return null;
  }
  return JSON.parse(usuarioLogado);
}

function obterAbastecimentos() {
  const usuario = verificarAutenticacao();
  if (!usuario) return [];
  
  const chave = `abastecimentos_user_${usuario.id}`;
  const dados = localStorage.getItem(chave);
  return dados ? JSON.parse(dados) : [];
}

function salvarAbastecimentos(array) {
  const usuario = verificarAutenticacao();
  if (!usuario) return;
  
  const chave = `abastecimentos_user_${usuario.id}`;
  localStorage.setItem(chave, JSON.stringify(array));
}

function sair() {
  if (confirm('Deseja realmente sair?')) {
    localStorage.removeItem('usuarioLogado');
    window.location.href = 'index.html';
  }
}
