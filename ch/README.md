# Conversor do Programa Educativo

Aplicação web com páginas HTML, CSS e JavaScript, API Node.js/Express e MongoDB. O **Conversor 2.0** é o conversor principal: compara os requisitos antigos marcados com o plano novo, consulta avaliações humanas salvas e apresenta sugestões para revisão do chefe.

## Arquivos principais

- `index.html`, `especialidades.html` e `resultado.html`: dados do jovem, seleção e relatório.
- `treinamento.html`: tela experimental para avaliar sugestões e armazenar rótulos de treinamento.
- `app.js` e `pages/`: estado da sessão e interações das páginas.
- `backend/conversor2/`: comparação, adaptação dos documentos, montagem do relatório, rotas e persistência das avaliações.
- `backend/models/PlanoAntigo.js` e `backend/models/PlanoNovo1.js`: consultas às coleções dos planos.
- `backend/server.js`: API e servidor de arquivos estáticos.

## Configuração e execução

1. Configure `MONGODB_URI` no `.env` para conectar ao Atlas.
2. Instale as dependências com `npm install`.
3. Inicie com `npm start` e abra `http://localhost:3000`.
4. Execute `npm run test:conversor2` para rodar os testes locais do conversor.

O banco usado pelo projeto é `especialidades`; os planos são lidos das coleções `plano_antigo` e `plano_novo_1`. As avaliações humanas do Conversor 2.0 são salvas separadamente em `conversor2_feedback`.

O sistema produz sugestões para revisão. Uma sugestão nunca marca ou aprova automaticamente o cumprimento de um requisito.
