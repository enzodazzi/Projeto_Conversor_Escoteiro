import {
  controllerConversaoPrincipalConversor2,
  controllerGerarSugestoesConversor2,
  controllerSalvarAvaliacaoConversor2,
  controllerStatusConversor2,
} from './controller.js';

export default function registrarConversor2Routes(app) {
  app.post('/api/conversor2/conversao', controllerConversaoPrincipalConversor2);
  app.get('/api/conversor2/status', controllerStatusConversor2);
  app.post('/api/conversor2/sugestoes', controllerGerarSugestoesConversor2);
  app.post('/api/conversor2/avaliacoes', controllerSalvarAvaliacaoConversor2);
}
