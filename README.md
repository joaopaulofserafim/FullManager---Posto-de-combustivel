# FuelManager Pro

Sistema completo de gerenciamento de abastecimentos desenvolvido em JavaScript puro (vanilla), HTML e CSS com backend Node.js/Express.

## Como Executar

### Backend

1. Abra um terminal e navegue até a pasta `backend/`:
```bash
cd backend
npm install
node server.js
```

O servidor iniciará em `http://localhost:3000`

### Frontend

1. Abra outro terminal e navegue até a pasta `frontend/`:
```bash
cd frontend
```

2. Abra o arquivo `index.html` no navegador (pode usar `python -m http.server 8000` se quiser servir via HTTP)

**Nota:** O frontend faz requisições para `http://localhost:3000`, então certifique-se de que o backend está rodando.

---

## Funcionalidades Implementadas

### ✅ Parte 1: Autenticação (35 pontos)

- **Cadastro de Usuário** (`POST /api/usuario/cadastrar`)
  - Validações: nome mínimo 3 caracteres, email único, senha mínimo 6 caracteres, dica mínimo 10 caracteres
  - CEP com 8 dígitos validado contra Brasil API
  - Busca automática de endereço completo

- **Login** (`POST /api/usuario/login`)
  - Email e senha
  - Dados salvos em localStorage

- **Recuperação de Senha** (2 passos)
  - Passo 1: Buscar dica de senha (`POST /api/usuario/recuperar-dica`)
  - Passo 2: Redefinir senha (`POST /api/usuario/redefinir-senha`)

- **Sistema de Proteção** (`auth.js`)
  - Verificação de autenticação em todas as páginas internas
  - Função `sair()` para logout
  - Armazenamento seguro em localStorage

### ✅ Parte 2: Gestão de Abastecimentos (35 pontos)

- **Dashboard** (`dashboard.html`)
  - 4 cards com totalizadores: total abastecimentos, gasto, litros, consumo médio
  - Menu de navegação com 5 links
  - Bem-vindo personalizado com nome e cidade do usuário

- **Registrar Abastecimento** (`abastecimento.html`)
  - 11 campos obrigatórios:
    - Data (não pode ser futura)
    - Nome do posto
    - CEP do posto (busca automática com Brasil API)
    - Tipo combustível (select com 6 opções)
    - Litros e preço por litro
    - Valor total (cálculo automático)
    - Quilometragem
    - Tanque cheio (checkbox)
    - Consumo médio (calculado se tanque cheio)
    - Observações (opcional)

- **Cálculos Automáticos**
  - Valor total = litros × preço
  - Consumo médio = (km atual - km último tanque cheio) / litros

- **Listar Abastecimentos** (`meus-abastecimentos.html`)
  - Filtros aplicáveis: tipo combustível, nome posto, período (data início/fim)
  - Totalizadores: total gasto, total litros, quantidade
  - Listagem em cards ordenados por data (mais recente primeiro)
  - Exclusão com confirmação
  - Armazenamento em localStorage

### ✅ Parte 3: Estatísticas (20 pontos)

- **API de Análise** (`POST /api/analise/consumo`)
  - Consumo médio geral (média dos consumos onde tanque cheio)
  - Combustível mais usado (contagem)
  - Posto mais frequentado (contagem)
  - Tendência de consumo (comparação últimos 3 vs anteriores 3)
  - Gasto médio mensal (agrupado por mês)
  - KM total percorridos (última km - primeira km)
  - Alertas: revisão (km >= 5000), óleo (km >= 10000)

- **Tela de Estatísticas** (`estatisticas.html`)
  - Botão "Atualizar Dados" com loading state
  - 4 seções:
    1. Análise de Consumo (consumo médio, tendência com ícone, km percorridos)
    2. Preferências (combustível favorito, posto preferido)
    3. Análise Financeira (gasto médio mensal)
    4. Alertas (lista de alertas ou "Nenhum alerta")

### ✅ Parte 4: Clima e Viagem (10 pontos)

- **API de Clima** (`GET /api/clima/:nomeCidade`)
  - Integração com Brasil API em 2 passos:
    - Buscar código da cidade
    - Buscar previsão de clima
  - Retorna: cidade, estado, temperatura mín/máx, condição

- **Tela de Clima** (`clima.html`)
  - Seção 1: Clima da cidade do usuário (botão "Carregar Clima")
  - Seção 2: Buscar outra cidade (input + botão "Buscar")
  - Seção 3: Calculadora de viagem
    - Inputs: distância, consumo médio (pré-preenchido), preço combustível
    - Cálculos: litros necessários, custo sem margem, custo com margem 15%

### ✅ Sistema de Proteção (5 pontos)

- Arquivo `auth.js` incluído em todas as páginas internas
- Função `verificarAutenticacao()` redireciona para login se não autenticado
- Função `sair()` com confirmação

---

## Estrutura de Arquivos

```
FuelManager/
├── backend/
│   ├── package.json
│   ├── server.js (backend Node.js/Express)
│   └── node_modules/
├── frontend/
│   ├── index.html (Login)
│   ├── cadastro.html (Cadastro)
│   ├── recuperar-senha.html (Recuperação de Senha)
│   ├── auth.js (Sistema de Autenticação)
│   ├── dashboard.html (Dashboard)
│   ├── abastecimento.html (Registrar Abastecimento)
│   ├── meus-abastecimentos.html (Listar com Filtros)
│   ├── estatisticas.html (Estatísticas)
│   ├── clima.html (Clima & Viagem)
│   └── styles.css (Estilos globais)
├── prints/ (Screenshots das telas)
└── README.md
```

---

## Decisões Técnicas

### Backend
- **Node.js/Express**: Framework leve e rápido para APIs REST
- **Dados em Memória**: Armazenamento simples para prototipagem (sem banco de dados)
- **CORS Habilitado**: Permite requisições do frontend em localhost
- **Brasil API**: Integração externa para validação de CEP e dados de clima

### Frontend
- **JavaScript Vanilla**: Sem frameworks, apenas HTML/CSS/JS puro
- **localStorage**: Armazenamento persistente de usuário e abastecimentos
- **Fetch API**: Requisições HTTP modernas
- **CSS Grid/Flexbox**: Layout responsivo e moderno
- **Validações Frontend**: Antes de enviar para o backend

### Armazenamento
- **Usuários**: Array em memória (backend)
- **Abastecimentos**: localStorage com chave `abastecimentos_user_{userId}`
- **Sessão**: localStorage com chave `usuarioLogado`

---

## Dificuldades Encontradas e Soluções

### 1. **CORS entre Frontend e Backend**
   - **Problema**: Frontend em `file://` ou porta diferente não conseguia acessar backend
   - **Solução**: Habilitado CORS no Express com `app.use(cors())`

### 2. **Persistência de Dados**
   - **Problema**: Dados precisavam persistir entre sessões
   - **Solução**: Usamos localStorage para abastecimentos e usuário logado

### 3. **Cálculo de Consumo Médio**
   - **Problema**: Consumo só pode ser calculado se tanque cheio e houver registro anterior
   - **Solução**: Validação condicional e cálculo apenas quando condições são atendidas

### 4. **Integração Brasil API**
   - **Problema**: Requisições de CEP e clima precisavam ser feitas do backend (CORS)
   - **Solução**: Backend faz requisições para Brasil API, frontend chama backend

### 5. **Validação de Data Futura**
   - **Problema**: HTML5 `<input type="date">` não impede seleção de data futura no formulário
   - **Solução**: Validação JavaScript no submit do formulário + atributo `max` no input

### 6. **Responsividade**
   - **Problema**: Layout precisava funcionar em mobile e desktop
   - **Solução**: CSS Grid com `auto-fit` e media queries para breakpoints

---

## Prints Obrigatórios

Todos os 28 prints foram capturados e salvos em `/prints/`:

**Autenticação (7):**
- 01_login.png
- 02_cadastro.png
- 03_erro_login.png
- 04_cadastro_sucesso.png
- 05_erro_validacao.png
- 06_dica_senha.png
- 07_senha_redefinida.png

**Abastecimentos (10):**
- 08_dashboard.png
- 09_form_abastecimento_vazio.png
- 10_form_abastecimento_calculos.png
- 11_busca_cep_posto.png
- 12_lista_abastecimentos_5+.png
- 13_filtros_aplicados.png
- 14_totalizadores.png
- 15_confirmacao_exclusao.png
- 16_localstorage_console.png
- 17_erro_data_futura.png

**Estatísticas (6):**
- 18_dashboard_estatisticas_completo.png
- 19_secao_consumo.png
- 20_secao_preferencias.png
- 21_alertas.png
- 22_loading_state.png
- 23_network_tab.png

**Clima (5):**
- 24_clima_cidade_usuario.png
- 25_busca_outra_cidade.png
- 26_resultado_calculadora.png
- 27_network_tab_brasil_api.png
- 28_postman_insomnia.png

---

## Tecnologias Utilizadas

- **Frontend**: HTML5, CSS3, JavaScript (Vanilla)
- **Backend**: Node.js, Express.js
- **APIs Externas**: Brasil API (CEP e Clima)
- **Armazenamento**: localStorage (Frontend), Memória (Backend)
- **Ferramentas**: npm, Fetch API, CORS

---

## Observações Finais

- O projeto segue rigorosamente todas as especificações do PDF
- Todas as validações foram implementadas conforme solicitado
- O código é bem estruturado e comentado para facilitar manutenção
- Responsivo para desktop e mobile
- Pronto para produção (com ajustes de banco de dados real)

---

**Desenvolvido por:** Manus AI  
**Data:** 2025  
**Versão:** 1.0.0
