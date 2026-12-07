import test from 'node:test';
import assert from 'node:assert/strict';
import { criarChaveAvaliacao, gerarSugestoesConversor2, normalizar } from './modelo.js';

const fonte = (especialidade, numero, descricao, ramo = 'Saúde') => ({ especialidade, numero, descricao, ramo });
const destino = (especialidade, numero, descricao, ramo = 'Saúde') => ({ especialidade, numero, descricao, ramo });

test('normaliza acentos e diferenças de caixa para chaves consistentes', () => {
  assert.equal(normalizar('Ação, Saúde!'), 'acao saude');
  assert.equal(criarChaveAvaliacao([fonte('Primeiros Socorros', 7, 'Desobstrução')], destino('Primeiros Socorros', 4, 'Engasgo')),
    'primeiros socorros#7=>primeiros socorros#4');
});

test('busca inicial ordena requisito de conteúdo próximo antes de tema sem relação', () => {
  const origem = [
    fonte('Primeiros Socorros', 7, 'Demonstrar manobras de desobstrução das vias aéreas em uma pessoa engasgada.'),
  ];
  const novos = [
    destino('Primeiros Socorros', 4, 'Reconhecer sinais de engasgo e demonstrar manobra de desobstrução das vias aéreas.'),
    destino('Astronomia', 2, 'Identificar constelações e explicar os movimentos dos planetas.', 'Ciência'),
  ];
  const result = gerarSugestoesConversor2({ requisitosAntigosMarcados: origem, requisitosNovos: novos });
  assert.equal(result.modelo.ativo, false);
  assert.equal(result.candidatos[0].destino.numero, 4);
  assert.equal(result.candidatos[0].fontes[0].numero, 7);
  assert.equal(result.candidatos[0].modo, 'busca_inicial');
});

test('treina o classificador após alcançar o mínimo de avaliações e categorias', () => {
  const fontes = [
    fonte('Primeiros Socorros', 7, 'Demonstrar manobras de desobstrução das vias aéreas em pessoas engasgadas.'),
    fonte('Astronomia', 2, 'Identificar estrelas, constelações e movimentos dos planetas.', 'Ciência'),
    fonte('Culinária', 3, 'Preparar alimentos e organizar a cozinha com segurança.', 'Habilidades'),
  ];
  const destinos = [
    destino('Primeiros Socorros', 4, 'Reconhecer engasgo e demonstrar desobstrução segura das vias aéreas.'),
    destino('Astronomia', 4, 'Reconhecer constelações e descrever o movimento dos planetas.', 'Ciência'),
    destino('Culinária', 5, 'Preparar uma refeição e manter utensílios e ambiente limpos.', 'Habilidades'),
  ];
  const avaliacoes = [];
  for (let i = 0; i < 12; i += 1) {
    const classe = ['pertinente', 'parcial', 'nao_pertinente'][i % 3];
    const index = i % 3;
    avaliacoes.push({ rotulo: classe, fontes: [fontes[index]], destino: destinos[index] });
  }
  const result = gerarSugestoesConversor2({ requisitosAntigosMarcados: fontes, requisitosNovos: destinos, avaliacoes });
  assert.equal(result.modelo.ativo, true);
  assert.equal(result.modelo.totalAvaliacoes, 12);
  assert.ok(result.candidatos.every((item) => item.modo === 'modelo_treinado'));
});

test('não ativa o classificador se faltar diversidade mínima de rótulos', () => {
  const origem = fonte('Primeiros Socorros', 7, 'Desobstruir vias aéreas de pessoa engasgada.');
  const alvo = destino('Primeiros Socorros', 4, 'Reconhecer engasgo e demonstrar desobstrução das vias aéreas.');
  const avaliacoes = Array.from({ length: 20 }, () => ({ rotulo: 'pertinente', fontes: [origem], destino: alvo }));
  const result = gerarSugestoesConversor2({ requisitosAntigosMarcados: [origem], requisitosNovos: [alvo], avaliacoes });
  assert.equal(result.modelo.ativo, false);
  assert.equal(result.modelo.contagem.parcial, 0);
});

test('recupera e prioriza avaliação salva para destino e evidência já marcados', () => {
  const origem = fonte('Costura', 2, 'Costurar tecido e fazer uma bainha simples.', 'Habilidades');
  const destinos = [
    destino('Astronomia', 1, 'Listar os planetas do sistema solar e explicar suas órbitas.', 'Ciência'),
    destino('Costura', 4, 'Costurar tecido e confeccionar uma bainha simples.', 'Habilidades'),
  ];
  const avaliacoes = [{
    rotulo: 'pertinente',
    fontes: [origem],
    destino: destinos[0],
    atualizadoEm: new Date('2026-12-01T12:00:00Z'),
  }];

  const result = gerarSugestoesConversor2({
    requisitosAntigosMarcados: [origem],
    requisitosNovos: destinos,
    avaliacoes,
  });

  assert.equal(result.candidatos[0].destino.especialidade, 'Astronomia');
  assert.equal(result.candidatos[0].rotuloSalvo, 'pertinente');
  assert.equal(result.candidatos[0].avaliacaoSalva.rotulo, 'pertinente');
  assert.equal(result.candidatos[0].fontes[0].especialidade, 'Costura');
  assert.equal(result.candidatos[0].fontes[0].numero, 2);
});
