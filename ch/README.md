# Conversor do Programa Educativo

Aplicação com front-end HTML/CSS/JavaScript e API Node.js que consulta a coleção MongoDB `especialidades.plano_antigo`. A API também serve os arquivos estáticos, para que as páginas e `/api` usem a mesma origem.

## Arquivos

- `index.html`: tela de dados do jovem.
- `especialidades.html`: tela de seleção de especialidades.
- `progressao.html`: tela de seleção de progressões.
- `resultado.html`: painel de aproveitamento.
- `styles/global.css`: identidade visual, layout responsivo e componentes compartilhados.
- `styles/dados.css`, `styles/especialidades.css`, `styles/progressao.css` e `styles/resultado.css`: estilos específicos de cada etapa.
- `pages/especialidades.js`, `pages/progressao.js` e `pages/resultado.js`: interações das telas com listas que dependem do catálogo e dos dados escolhidos.
- `pages/shared.js`: componentes reutilizados nas telas de seleção.
- `app.js`: estado da sessão, importação, navegação e cálculo do resultado.
- `data.js`: catálogo de especialidades, progressões e requisitos usado pelo conversor.
- `package.json`: dependências e comandos para iniciar o servidor.
- `.env.example`: modelo de configuração da conexão; copie para `.env` e preencha a URI privada.
- `backend/config/database.js`: abre a conexão Mongoose com o banco `especialidades`.
- `backend/models/PlanoAntigo.js`: descreve os campos dos documentos de `plano_antigo`, aceitando `ramo` e `Ramo`.
- `backend/controllers/planoAntigoController.js`: executa consultas e prepara respostas JSON.
- `backend/routes/planoAntigoRoutes.js`: define os caminhos da API.
- `backend/server.js`: inicia o servidor, monta rotas e serve as páginas.

## Dados

As especialidades e os requisitos do plano antigo são carregados do MongoDB. O arquivo `data.js` ainda contém exemplos locais para a etapa de progressão. O JSON fornecido contém apenas requisitos antigos, sem correspondência no programa novo; por isso, os requisitos antigos marcados aparecem como itens que precisam de avaliação do Conselho, em vez de serem aprovados automaticamente.

## Inicialização local

1. Copie `.env.example` para `.env` e coloque sua URI em `MONGODB_URI`. `MONGODB_DB` já está definido como `especialidades`.
2. Instale as dependências com `npm install`.
3. Inicie o servidor com `npm start` e abra `http://localhost:3000`.
4. A rota `http://localhost:3000/api/health` informa se o servidor conectou ao banco, qual host do cluster está usando e quantos documentos existem na coleção esperada.

Não coloque a URI real no HTML, no JavaScript do navegador nem no Git. O `.gitignore` exclui `.env` e `node_modules`.

A API disponibiliza `GET /api/plano-antigo/especialidades` para nomes e ramos, com filtros opcionais `?busca=` e `?ramo=`, e `GET /api/plano-antigo/especialidades/:nome` para os requisitos de uma especialidade. A interface solicita a lista para a busca e carrega os requisitos completos apenas dos itens selecionados.

A etapa de progressão está temporariamente desativada pela chave `FEATURES.progression` em `app.js`. Seus arquivos e dados continuam no projeto, mas a navegação pula essa tela e o resultado não inclui requisitos de progressão.

Os dados do jovem são preenchidos manualmente e mantidos na sessão do navegador. O salvamento dessas conversões no banco será uma etapa posterior.
