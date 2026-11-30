// Recursos LINGUÍSTICOS locais, transparentes e extensíveis.
// São listas GERAIS (vocabulário), sem associações entre requisitos ou especialidades específicas.
// Para estender: adicione palavras/famílias aqui ou passe opcoes.familiasExtras ao conversor.

export const STOPWORDS_TEXTO =
  'a o as os um uma uns umas de do da dos das em no na nos nas e ou que por com ao aos se seu sua ' +
  'seus suas ser sao foi como mais ja pelo pela pelos pelas entre sobre deve devem ter tem ha tambem ' +
  'quando onde qual quais este esta esse essa isso ate apos lhe ele ela eles elas nao outro outra ' +
  'outros outras pode podem sendo cujo cuja mesmo mesma aquele aquela dele dela nesse nessa neste ' +
  'nesta num numa quer sim';

// Palavras vagas que nunca servem de âncora nem entram na cobertura.
export const GENERICAS_BRUTAS = [
  'atividade', 'sistema', 'forma', 'tipo', 'parte', 'exemplo', 'importância', 'relação', 'diferente',
  'conhecimento', 'grupo', 'tema', 'assunto', 'uso', 'caso', 'vez', 'aspecto', 'modo', 'maneira',
  'situação', 'processo', 'escoteiro', 'escoteira', 'escotista', 'patrulha', 'tropa', 'jovem',
  'equipe', 'principal', 'básico', 'simples', 'geral', 'vários', 'alguns', 'algum', 'próprio',
  'pessoal', 'material', 'pessoa', 'dia', 'tempo', 'nome', 'funcionamento', 'função', 'objetivo',
  'finalidade', 'necessário', 'habilidade', 'vida', 'mundo', 'ano', 'semana',
];

// Marcadores de contexto: os termos após eles (até o próximo verbo) são "contexto".
export const CONTEXTO_MARCADORES = ['para', 'durante', 'visando'];

// Termos que descrevem o PRODUTO esperado (entrega), não o assunto.
export const ENTREGAS_BRUTAS = [
  'modelo', 'maquete', 'desenho', 'quadro', 'cartaz', 'relatório', 'lista', 'mapa', 'painel',
  'diário', 'apresentação', 'diagrama', 'esquema', 'caderno', 'álbum', 'croqui', 'planilha',
  'jogo', 'cartilha', 'exposição', 'texto', 'redação', 'vídeo',
];

// Marcadores de condição/restrição.
export const CONDICOES_BRUTAS = [
  'sem', 'exceto', 'apenas', 'somente', 'cada', 'todo', 'toda', 'antes', 'depois', 'menos',
  'mínimo', 'máximo',
];

export const NUMEROS_EXTENSO = {
  dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8,
  nove: 9, dez: 10, doze: 12, quinze: 15, vinte: 20,
};

// Verbos de ação com NÍVEL DE EXIGÊNCIA genérico:
// 1 conhecer/identificar · 2 explicar/compreender · 3 observar/investigar/registrar
// 4 executar/construir/demonstrar · 5 planejar/organizar/criar projeto
// grupo = conjugação aceita (ar | er | ir). "excluir" evita substantivos homógrafos.
export const ACOES = [
  { id: 'conhecer', nivel: 1, raizes: ['conhec'], grupo: 'er' },
  { id: 'identificar', nivel: 1, raizes: ['identific', 'identifiqu'], grupo: 'ar' },
  { id: 'citar', nivel: 1, raizes: ['cit'], grupo: 'ar' },
  { id: 'listar', nivel: 1, raizes: ['list'], grupo: 'ar' },
  { id: 'nomear', nivel: 1, raizes: ['nome'], grupo: 'ar' },
  { id: 'reconhecer', nivel: 1, raizes: ['reconhec'], grupo: 'er' },
  { id: 'definir', nivel: 1, raizes: ['defin'], grupo: 'ir' },
  { id: 'indicar', nivel: 1, raizes: ['indic', 'indiqu'], grupo: 'ar', excluir: ['indice'] },
  { id: 'localizar', nivel: 1, raizes: ['localiz'], grupo: 'ar' },
  { id: 'mostrar', nivel: 1, raizes: ['mostr'], grupo: 'ar' },
  { id: 'explicar', nivel: 2, raizes: ['explic', 'expliqu'], grupo: 'ar' },
  { id: 'descrever', nivel: 2, raizes: ['descrev'], grupo: 'er' },
  { id: 'compreender', nivel: 2, raizes: ['compreend'], grupo: 'er' },
  { id: 'diferenciar', nivel: 2, raizes: ['diferenci'], grupo: 'ar' },
  { id: 'comparar', nivel: 2, raizes: ['compar'], grupo: 'ar' },
  { id: 'relacionar', nivel: 2, raizes: ['relacion'], grupo: 'ar' },
  { id: 'justificar', nivel: 2, raizes: ['justific', 'justifiqu'], grupo: 'ar' },
  { id: 'resumir', nivel: 2, raizes: ['resum'], grupo: 'ir' },
  { id: 'avaliar', nivel: 2, raizes: ['avali'], grupo: 'ar' },
  { id: 'observar', nivel: 3, raizes: ['observ'], grupo: 'ar' },
  { id: 'pesquisar', nivel: 3, raizes: ['pesquis'], grupo: 'ar' },
  { id: 'investigar', nivel: 3, raizes: ['investig', 'investigu'], grupo: 'ar' },
  { id: 'visitar', nivel: 3, raizes: ['visit'], grupo: 'ar' },
  { id: 'entrevistar', nivel: 3, raizes: ['entrevist'], grupo: 'ar' },
  { id: 'participar', nivel: 3, raizes: ['particip'], grupo: 'ar' },
  { id: 'acompanhar', nivel: 3, raizes: ['acompanh'], grupo: 'ar' },
  { id: 'assistir', nivel: 3, raizes: ['assist'], grupo: 'ir' },
  { id: 'perceber', nivel: 3, raizes: ['perceb'], grupo: 'er' },
  { id: 'registrar', nivel: 3, raizes: ['registr'], grupo: 'ar' },
  { id: 'anotar', nivel: 3, raizes: ['anot'], grupo: 'ar' },
  { id: 'demonstrar', nivel: 4, raizes: ['demonstr'], grupo: 'ar' },
  { id: 'executar', nivel: 4, raizes: ['execut'], grupo: 'ar' },
  { id: 'realizar', nivel: 4, raizes: ['realiz'], grupo: 'ar' },
  { id: 'fazer', nivel: 4, raizes: ['faz'], grupo: 'er' },
  { id: 'construir', nivel: 4, raizes: ['constru'], grupo: 'ir' },
  { id: 'montar', nivel: 4, raizes: ['mont'], grupo: 'ar', excluir: ['monte'] },
  { id: 'preparar', nivel: 4, raizes: ['prepar'], grupo: 'ar' },
  { id: 'praticar', nivel: 4, raizes: ['pratic', 'pratiqu'], grupo: 'ar' },
  { id: 'aplicar', nivel: 4, raizes: ['aplic', 'apliqu'], grupo: 'ar' },
  { id: 'utilizar', nivel: 4, raizes: ['utiliz'], grupo: 'ar' },
  { id: 'usar', nivel: 4, raizes: ['us'], grupo: 'ar' },
  { id: 'produzir', nivel: 4, raizes: ['produz'], grupo: 'ir' },
  { id: 'confeccionar', nivel: 4, raizes: ['confeccion'], grupo: 'ar' },
  { id: 'testar', nivel: 4, raizes: ['test'], grupo: 'ar', excluir: ['teste'] },
  { id: 'medir', nivel: 4, raizes: ['med'], grupo: 'ir' },
  { id: 'desenhar', nivel: 4, raizes: ['desenh'], grupo: 'ar' },
  { id: 'escrever', nivel: 4, raizes: ['escrev'], grupo: 'er' },
  { id: 'apresentar', nivel: 4, raizes: ['apresent'], grupo: 'ar' },
  { id: 'planejar', nivel: 5, raizes: ['planej'], grupo: 'ar' },
  { id: 'organizar', nivel: 5, raizes: ['organiz'], grupo: 'ar' },
  { id: 'elaborar', nivel: 5, raizes: ['elabor'], grupo: 'ar' },
  { id: 'criar', nivel: 5, raizes: ['cri'], grupo: 'ar' },
  { id: 'desenvolver', nivel: 5, raizes: ['desenvolv'], grupo: 'er' },
  { id: 'liderar', nivel: 5, raizes: ['lider'], grupo: 'ar' },
  { id: 'coordenar', nivel: 5, raizes: ['coorden'], grupo: 'ar' },
  { id: 'projetar', nivel: 5, raizes: ['projet'], grupo: 'ar' },
  { id: 'simular', nivel: 5, raizes: ['simul'], grupo: 'ar' },
];

// FAMÍLIAS DE CONCEITOS: grupos de palavras relacionadas por assunto (vocabulário geral de
// diversas áreas). Uma palavra pode estar em várias famílias. Casamentos por família têm força
// menor, aparecem rotulados como "familia" no relatório e nunca bastam para uma sugestão "forte".
// Este é um ponto de extensão: acrescente famílias conforme o vocabulário real dos planos.
export const FAMILIAS = [
  ['digestão', 'digestivo', 'digerir', 'estômago', 'intestino', 'esôfago', 'fígado'],
  ['urina', 'urinário', 'rim', 'rins', 'renal', 'bexiga', 'excreção', 'excretor'],
  ['circulação', 'circulatório', 'sangue', 'sanguíneo', 'coração', 'cardíaco', 'artéria', 'veia', 'pulso', 'batimento'],
  ['respiração', 'respiratório', 'respirar', 'pulmão', 'pulmonar', 'ventilação', 'brônquio'],
  ['osso', 'ósseo', 'esqueleto', 'esquelético', 'músculo', 'muscular', 'articulação', 'musculoesquelético', 'tendão'],
  ['nervo', 'nervoso', 'cérebro', 'cerebral', 'neurônio', 'reflexo', 'sensorial', 'medula'],
  ['gestação', 'gravidez', 'embrião', 'feto', 'bebê', 'nascimento', 'parto', 'fecundação', 'útero', 'placenta'],
  ['socorro', 'ferimento', 'ferida', 'curativo', 'hemorragia', 'fratura', 'queimadura', 'trauma'],
  ['bússola', 'orientação', 'norte', 'rumo', 'azimute', 'direção', 'cardeal'],
  ['mapa', 'cartografia', 'topografia', 'topográfico', 'escala'],
  ['fogo', 'fogueira', 'chama', 'combustão', 'brasa', 'lenha', 'incêndio'],
  ['corda', 'laço', 'amarração', 'amarra', 'cabo'],
  ['comunicação', 'comunicar', 'mensagem', 'sinal', 'sinalização', 'código', 'semáforo', 'morse', 'rádio', 'telefone'],
  ['clima', 'meteorologia', 'meteorológico', 'nuvem', 'chuva', 'vento', 'temperatura', 'previsão'],
  ['astro', 'estrela', 'constelação', 'planeta', 'lua', 'lunar', 'sol', 'solar', 'astronomia', 'telescópio', 'céu'],
  ['água', 'hídrico', 'rio', 'lago', 'nascente', 'potável', 'hidrografia'],
  ['planta', 'vegetal', 'árvore', 'folha', 'flor', 'semente', 'botânica', 'vegetação', 'floresta', 'mata'],
  ['animal', 'fauna', 'mamífero', 'ave', 'pássaro', 'réptil', 'inseto', 'peixe', 'zoologia'],
  ['solo', 'rocha', 'mineral', 'geologia', 'erosão'],
  ['cozinha', 'cozinhar', 'receita', 'refeição', 'alimento', 'cardápio', 'ingrediente', 'nutrição'],
  ['higiene', 'limpeza', 'saneamento', 'lixo', 'resíduo', 'reciclagem'],
  ['segurança', 'risco', 'perigo', 'acidente', 'prevenção'],
  ['barraca', 'acampamento', 'acampar', 'camping', 'abrigo'],
  ['fotografia', 'foto', 'câmera', 'fotográfico'],
  ['eletricidade', 'elétrico', 'corrente', 'circuito', 'pilha', 'bateria'],
  ['música', 'musical', 'canto', 'canção', 'instrumento', 'ritmo'],
  ['ambiental', 'ecologia', 'ecossistema', 'conservação', 'preservação', 'sustentabilidade', 'poluição'],
  ['nadar', 'natação', 'nado', 'piscina', 'afogamento', 'salvamento'],
  ['bicicleta', 'ciclismo', 'pedal', 'ciclista'],
  ['escalada', 'rapel', 'montanha', 'escalar'],
  ['computador', 'programação', 'software', 'internet', 'digital', 'algoritmo'],
];