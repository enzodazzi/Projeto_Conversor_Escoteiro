# Conversor do Programa Educativo

Aplicação web desenvolvida para apoiar escotistas e chefes do **Grupo Escoteiro do Mar Almirante Tamandaré (61º/SC)** — vinculado à **União dos Escoteiros do Brasil (UEB)** — na transição e aproveitamento de especialidades dos jovens entre o programa educativo anterior e a atualização de **2026**.

O sistema possui front-end em HTML/CSS/JavaScript e API Node.js que consulta as coleções MongoDB `especialidades.plano_antigo` e `especialidades.plano_novo_1`, executando um motor heurístico determinístico baseado em métricas textuais e léxico local para sugerir equivalências de requisitos como apoio à avaliação do chefe. A API também serve os arquivos estáticos, para que as páginas e os endpoints usem a mesma origem.

## Tecnologias utilizadas

- **Front-end:** HTML5, CSS3 (modular e responsivo) e JavaScript (ES6+ com persistência temporária via `sessionStorage`).
- **Back-end:** Node.js (`>=20.19.0`) e Express 5.
- **Banco de dados:** MongoDB (MongoDB Atlas), utilizando o driver oficial `mongodb` para consulta ao banco `especialidades`.

## Arquivos

- `index.html`: tela de dados do jovem.
- `especialidades.html`: tela de seleção de especialidades.
- `progressao.html`: tela de seleção de progressões.
- `resultado.html`: painel de aproveitamento e sugestões de validação.
- `styles/global.css`: identidade visual, layout responsivo e componentes compartilhados.
- `styles/dados.css`, `styles/especialidades.css`, `styles/progressao.css` e `styles/resultado.css`: estilos específicos de cada etapa.
- `pages/especialidades.js`, `pages/progressao.js` e `pages/resultado.js`: interações das telas com listas que dependem do catálogo e dos dados escolhidos.
- `pages/shared.js`: componentes reutilizados nas telas de seleção.
- `app.js`: estado da sessão, navegação e envio dos requisitos marcados para análise.
- `data.js`: catálogo demonstrativo usado na etapa de progressão.
- `package.json`: dependências e comandos para iniciar o servidor.
- `.env.example`: modelo de configuração da conexão; copie para `.env` e preencha a URI privada.
- `backend/config/database.js`: abre a conexão com o cluster MongoDB Atlas.
- `backend/models/PlanoAntigo.js` e `backend/models/PlanoNovo1.js`: consultam respectivamente as coleções `plano_antigo` e `plano_novo_1` no banco `especialidades`.
- `backend/controllers/planoAntigoController.js` e `backend/controllers/planoNovo1Controller.js`: executam consultas e preparam respostas JSON.
- `backend/routes/planoAntigoRoutes.js` e `backend/routes/planoNovo1Routes.js`: definem os endpoints de consulta dos planos.
- `backend/conversor/`: motor de análise textual (`motor.js`, `lexico.js`, `texto.js`, `adaptador.js`, `formatarRelatorio.js`, `config.js`, `index.js`, `controller.js` e `routes.js`).
- `backend/server.js`: inicia o servidor na porta `3000`, monta rotas e serve as páginas.

## Dados e funcionamento da API

As especialidades e os requisitos dos planos antigo e novo são carregados diretamente do MongoDB. O arquivo `data.js` mantém apenas exemplos locais para a etapa de progressão.

- `GET /plano_antigo` e `GET /plano_antigo/:nome`: retornam o catálogo e os requisitos das especialidades do programa anterior.
- `GET /plano_novo1` e `GET /plano_novo1/:nome`: retornam o catálogo e os requisitos das especialidades do programa atualizado (UEB 2026).
- `POST /api/conversao/especialidades`: recebe as especialidades e requisitos marcados pelo jovem e retorna o relatório analítico agrupado por especialidade nova (classificando em sugestões de validação ou itens sem evidência suficiente).

A etapa de progressão está temporariamente desativada pela chave `FEATURES.progression` em `app.js`. Seus arquivos e dados continuam no projeto, mas a navegação pula essa tela e o resultado considera apenas as especialidades.

Os dados do jovem são preenchidos manualmente e mantidos na sessão do navegador (`sessionStorage`). O salvamento dessas conversões no banco será uma etapa posterior.

## Inicialização local

1. Clone o repositório e acesse a pasta da aplicação:
   ```bash
   git clone https://github.com/enzodazzi/Projeto_Conversor_Escoteiro
   cd Projeto_Conversor_Escoteiro/ch
   ```
2. Copie `.env.example` para `.env` e coloque sua string de conexão do MongoDB Atlas em `MONGODB_URI`:
   ```env
   MONGODB_URI=mongodb+srv://<usuario>:<senha>@<cluster>.mongodb.net/?retryWrites=true&w=majority
   ```
3. Instale as dependências:
   ```bash
   npm i
   ```
4. Inicie o servidor em modo de desenvolvimento (`npm run dev`) ou produção (`npm start`) e abra `http://localhost:3000`.

Não coloque a URI real no HTML, no JavaScript do navegador nem no Git. O `.gitignore` exclui `.env` e `node_modules`.

## Como popular o banco

O projeto não utiliza script de *seed* automatizado (`npm run seed`), pois consome a base já estruturada no MongoDB Atlas. Caso precise configurar uma nova instância do banco:

1. Crie o banco de dados **`especialidades`**.
2. Crie as coleções **`plano_antigo`** e **`plano_novo_1`**.
3. Importe os arquivos de exemplo disponíveis na pasta `database/` (`database/plano_antigo.sample.json` e `database/plano_novo_1.sample.json`) para suas respectivas coleções via MongoDB Compass ou `mongoimport`, seguindo a estrutura abaixo:
   ```json
   {
     "especialidade": "Marinharia",
     "ramo": "Habilidades Escoteiras",
     "requisitos": [
       {
         "numero": 1,
         "descricao": "Descrição do requisito..."
       }
     ]
   }
   ```

## Usuários de teste / credenciais de demonstração

Não se aplica. A aplicação não possui sistema de autenticação ou login; os dados informados na tela inicial permanecem apenas na sessão local do navegador durante o uso.

## Link do deploy (produção)

- **Aplicação:** `https://projeto-conversor-escoteiro.onrender.com/index.html`
