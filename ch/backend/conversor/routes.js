import {
  controllerAnalisarConversaoEspecialidades
} from "./controller.js";

const registrarConversaoEspecialidadesRoutes = app => {
  app.post(
    "/api/conversao/especialidades",
    controllerAnalisarConversaoEspecialidades
  );
};

export default registrarConversaoEspecialidadesRoutes;
