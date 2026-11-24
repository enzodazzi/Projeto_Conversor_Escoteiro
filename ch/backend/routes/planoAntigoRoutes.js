import {
    controllerGetPlanoAntigo,
    controllerGetPlanoAntigoNome
    }
   from "../controllers/planoAntigoController.js";
import {
    controllerGetPlanoNovo1,
    controllerGetPlanoNovo1Nome
    }
   from "../controllers/planoNovo1Controller.js";


const getPlanoAntigoRoutes = (app) => {
    app.get ("/plano_antigo", controllerGetPlanoAntigo);
    app.get("/plano_antigo/:nome", controllerGetPlanoAntigoNome);
    
}


export default getPlanoAntigoRoutes;
