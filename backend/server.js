const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('../frontend'));

// ============ DADOS EM MEMÓRIA ============
let usuarios = [];
let abastecimentos = [];

// ============ HELPER: VALIDAR CEP ============
async function validarCEP(cep) {
  try {
    const response = await fetch(`https://brasilapi.com.br/api/cep/v1/${cep}`);
    if (!response.ok) return null;
    const data = await response.json();
    return {
      rua: data.street || '',
      bairro: data.neighborhood || '',
      cidade: data.city || '',
      estado: data.state || '',
      endereco: `${data.street || ''}, ${data.neighborhood || ''}, ${data.city || ''} - ${data.state || ''}`
    };
  } catch (error) {
    console.error('Erro ao validar CEP:', error);
    return null;
  }
}

// ============ HELPER: BUSCAR CLIMA ============
async function buscarClima(nomeCidade) {
  try {
    // Passo 1: Buscar código da cidade
    const cidadeResponse = await fetch(`https://brasilapi.com.br/api/cptec/v1/cidade/${nomeCidade}`);
    if (!cidadeResponse.ok) return null;
    const cidadeData = await cidadeResponse.json();
    
    if (!cidadeData || cidadeData.length === 0) return null;
    
    const codigoCidade = cidadeData[0].id;
    const nomeCidadeFormatado = cidadeData[0].nome;
    const estado = cidadeData[0].estado;

    // Passo 2: Buscar previsão
    const climaResponse = await fetch(`https://brasilapi.com.br/api/cptec/v1/clima/previsao/${codigoCidade}`);
    if (!climaResponse.ok) return null;
    const climaData = await climaResponse.json();

    if (!climaData || !climaData.clima || climaData.clima.length === 0) return null;

    const clima = climaData.clima[0];
    return {
      cidade: nomeCidadeFormatado,
      estado: estado,
      temperatura_min: clima.min,
      temperatura_max: clima.max,
      condicao: clima.condicao
    };
  } catch (error) {
    console.error('Erro ao buscar clima:', error);
    return null;
  }
}

// ============ API: AUTENTICAÇÃO ============

// POST /api/usuario/cadastrar
app.post('/api/usuario/cadastrar', async (req, res) => {
  const { nome, email, senha, dicaSenha, cep } = req.body;

  // Validações
  if (!nome || !email || !senha || !dicaSenha || !cep) {
    return res.status(400).json({ erro: 'Todos os campos são obrigatórios' });
  }

  if (nome.length < 3) {
    return res.status(400).json({ erro: 'Nome mínimo 3 caracteres' });
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ erro: 'Email inválido' });
  }

  if (usuarios.find(u => u.email === email)) {
    return res.status(400).json({ erro: 'Email já existe no sistema' });
  }

  if (senha.length < 6) {
    return res.status(400).json({ erro: 'Senha mínimo 6 caracteres' });
  }

  if (dicaSenha.length < 10) {
    return res.status(400).json({ erro: 'Dica de senha mínimo 10 caracteres' });
  }

  if (!/^\d{8}$/.test(cep)) {
    return res.status(400).json({ erro: 'CEP com 8 dígitos' });
  }

  // Validar CEP com Brasil API
  const endereco = await validarCEP(cep);
  if (!endereco) {
    return res.status(404).json({ erro: 'CEP inválido ou não encontrado' });
  }

  // Criar usuário
  const novoUsuario = {
    id: Date.now(),
    nome,
    email,
    senha,
    dicaSenha,
    cep,
    endereco: endereco.endereco,
    dataCadastro: new Date()
  };

  usuarios.push(novoUsuario);

  res.status(201).json({
    mensagem: 'Usuário cadastrado com sucesso',
    usuario: {
      id: novoUsuario.id,
      nome: novoUsuario.nome,
      email: novoUsuario.email,
      endereco: novoUsuario.endereco
    }
  });
});

// POST /api/usuario/login
app.post('/api/usuario/login', (req, res) => {
  const { email, senha } = req.body;

  if (!email || !senha) {
    return res.status(400).json({ erro: 'Email e senha são obrigatórios' });
  }

  const usuario = usuarios.find(u => u.email === email && u.senha === senha);

  if (!usuario) {
    return res.status(401).json({ erro: 'Email ou senha incorretos' });
  }

  res.json({
    mensagem: 'Login realizado com sucesso',
    usuario: {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      endereco: usuario.endereco,
      cep: usuario.cep
    }
  });
});

// POST /api/usuario/recuperar-dica
app.post('/api/usuario/recuperar-dica', (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ erro: 'Email é obrigatório' });
  }

  const usuario = usuarios.find(u => u.email === email);

  if (!usuario) {
    return res.status(404).json({ erro: 'Email não encontrado' });
  }

  res.json({
    dicaSenha: usuario.dicaSenha
  });
});

// POST /api/usuario/redefinir-senha
app.post('/api/usuario/redefinir-senha', (req, res) => {
  const { email, novaSenha, confirmaSenha } = req.body;

  if (!email || !novaSenha || !confirmaSenha) {
    return res.status(400).json({ erro: 'Todos os campos são obrigatórios' });
  }

  if (novaSenha !== confirmaSenha) {
    return res.status(400).json({ erro: 'Senhas não conferem' });
  }

  if (novaSenha.length < 6) {
    return res.status(400).json({ erro: 'Senha mínimo 6 caracteres' });
  }

  const usuario = usuarios.find(u => u.email === email);

  if (!usuario) {
    return res.status(404).json({ erro: 'Email não encontrado' });
  }

  usuario.senha = novaSenha;

  res.json({
    mensagem: 'Senha redefinida com sucesso'
  });
});

// ============ API: ABASTECIMENTOS ============

// POST /api/abastecimento/registrar
app.post('/api/abastecimento/registrar', async (req, res) => {
  const { usuarioId, data, posto, enderecoPosto, tipoCombustivel, litros, precoPorLitro, quilometragem, tanqueCheio, observacoes } = req.body;

  // Validações
  if (!usuarioId || !data || !posto || !tipoCombustivel || !litros || !precoPorLitro || !quilometragem) {
    return res.status(400).json({ erro: 'Campos obrigatórios faltando' });
  }

  const dataObj = new Date(data);
  if (dataObj > new Date()) {
    return res.status(400).json({ erro: 'Data não pode ser futura' });
  }

  // Verificar se km >= km anterior
  const abastecimentosUsuario = abastecimentos.filter(a => a.usuarioId === usuarioId);
  if (abastecimentosUsuario.length > 0) {
    const kmAnterior = Math.max(...abastecimentosUsuario.map(a => a.quilometragem));
    if (quilometragem < kmAnterior) {
      return res.status(400).json({ erro: 'Quilometragem deve ser >= da anterior' });
    }
  }

  // Calcular consumo médio se tanque cheio
  let consumoMedio = null;
  if (tanqueCheio && abastecimentosUsuario.length > 0) {
    const ultimoTanqueCheio = abastecimentosUsuario.filter(a => a.tanqueCheio).pop();
    if (ultimoTanqueCheio) {
      const kmPercorridos = quilometragem - ultimoTanqueCheio.quilometragem;
      consumoMedio = kmPercorridos / litros;
    }
  }

  // Criar abastecimento
  const novoAbastecimento = {
    id: Date.now(),
    usuarioId,
    data,
    posto,
    enderecoPosto,
    tipoCombustivel,
    litros: parseFloat(litros),
    precoPorLitro: parseFloat(precoPorLitro),
    valorTotal: parseFloat(litros) * parseFloat(precoPorLitro),
    quilometragem: parseInt(quilometragem),
    tanqueCheio: tanqueCheio === true || tanqueCheio === 'true',
    consumoMedio,
    observacoes: observacoes || ''
  };

  abastecimentos.push(novoAbastecimento);

  res.status(201).json({
    mensagem: 'Abastecimento registrado com sucesso',
    abastecimento: novoAbastecimento
  });
});

// GET /api/abastecimento/listar/:usuarioId
app.get('/api/abastecimento/listar/:usuarioId', (req, res) => {
  const { usuarioId } = req.params;
  const abastecimentosUsuario = abastecimentos.filter(a => a.usuarioId === parseInt(usuarioId));
  
  // Ordenar por data (mais recente primeiro)
  abastecimentosUsuario.sort((a, b) => new Date(b.data) - new Date(a.data));

  res.json({
    abastecimentos: abastecimentosUsuario
  });
});

// DELETE /api/abastecimento/excluir/:id
app.delete('/api/abastecimento/excluir/:id', (req, res) => {
  const { id } = req.params;
  const index = abastecimentos.findIndex(a => a.id === parseInt(id));

  if (index === -1) {
    return res.status(404).json({ erro: 'Abastecimento não encontrado' });
  }

  const removido = abastecimentos.splice(index, 1);

  res.json({
    mensagem: 'Abastecimento excluído com sucesso',
    abastecimento: removido[0]
  });
});

// ============ API: ANÁLISE/CONSUMO ============

// POST /api/analise/consumo
app.post('/api/analise/consumo', (req, res) => {
  const { abastecimentos: abastArray } = req.body;

  if (!abastArray || abastArray.length === 0) {
    return res.status(400).json({
      consumoMedioGeral: 0,
      combustivelMaisUsado: null,
      postoMaisFrequentado: null,
      tendenciaConsumo: 'estável',
      gastoMedioPorMes: 0,
      kmTotalPercorridos: 0,
      alertas: []
    });
  }

  // Consumo médio geral
  const abastComConsumo = abastArray.filter(a => a.consumoMedio && a.tanqueCheio);
  const consumoMedioGeral = abastComConsumo.length > 0
    ? abastComConsumo.reduce((sum, a) => sum + a.consumoMedio, 0) / abastComConsumo.length
    : 0;

  // Combustível mais usado
  const combustivelCount = {};
  abastArray.forEach(a => {
    combustivelCount[a.tipoCombustivel] = (combustivelCount[a.tipoCombustivel] || 0) + 1;
  });
  const combustivelMaisUsado = Object.keys(combustivelCount).length > 0
    ? Object.entries(combustivelCount).reduce((a, b) => a[1] > b[1] ? a : b)[0]
    : null;

  // Posto mais frequentado
  const postoCount = {};
  abastArray.forEach(a => {
    postoCount[a.posto] = (postoCount[a.posto] || 0) + 1;
  });
  const postoMaisFrequentado = Object.keys(postoCount).length > 0
    ? Object.entries(postoCount).reduce((a, b) => a[1] > b[1] ? a : b)[0]
    : null;

  // Tendência de consumo (últimos 3 vs anteriores 3)
  let tendenciaConsumo = 'estável';
  if (abastComConsumo.length >= 6) {
    const ultimos3 = abastComConsumo.slice(-3).reduce((sum, a) => sum + a.consumoMedio, 0) / 3;
    const anteriores3 = abastComConsumo.slice(-6, -3).reduce((sum, a) => sum + a.consumoMedio, 0) / 3;
    const variacao = ((ultimos3 - anteriores3) / anteriores3) * 100;
    if (variacao >= 5) tendenciaConsumo = 'melhorando';
    else if (variacao <= -5) tendenciaConsumo = 'piorando';
  }

  // Gasto médio por mês
  const gastosPorMes = {};
  abastArray.forEach(a => {
    const mes = new Date(a.data).toISOString().slice(0, 7);
    gastosPorMes[mes] = (gastosPorMes[mes] || 0) + a.valorTotal;
  });
  const gastoMedioPorMes = Object.keys(gastosPorMes).length > 0
    ? Object.values(gastosPorMes).reduce((a, b) => a + b, 0) / Object.keys(gastosPorMes).length
    : 0;

  // KM total percorridos
  const kmTotalPercorridos = abastArray.length > 0
    ? Math.max(...abastArray.map(a => a.quilometragem)) - Math.min(...abastArray.map(a => a.quilometragem))
    : 0;

  // Alertas
  const alertas = [];
  if (kmTotalPercorridos >= 5000) alertas.push('Revisão recomendada (km >= 5000)');
  if (kmTotalPercorridos >= 10000) alertas.push('Troca de óleo recomendada (km >= 10000)');

  res.json({
    consumoMedioGeral: parseFloat(consumoMedioGeral.toFixed(2)),
    combustivelMaisUsado,
    postoMaisFrequentado,
    tendenciaConsumo,
    gastoMedioPorMes: parseFloat(gastoMedioPorMes.toFixed(2)),
    kmTotalPercorridos,
    alertas
  });
});

// ============ API: CLIMA ============

// GET /api/clima/:nomeCidade
app.get('/api/clima/:nomeCidade', async (req, res) => {
  const { nomeCidade } = req.params;

  if (!nomeCidade) {
    return res.status(400).json({ erro: 'Nome da cidade é obrigatório' });
  }

  const clima = await buscarClima(nomeCidade);

  if (!clima) {
    return res.status(404).json({ erro: 'Cidade não encontrada ou clima indisponível' });
  }

  res.json(clima);
});

// ============ INICIAR SERVIDOR ============
app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
