import {
    controllerGetPlanoAntigo,
    controllerGetPlanoAntigoNome
    }
   from "../controllers/planoAntigoController.js";


const getPlanoAntigoRoutes = (app) => {
    app.get ("/plano_antigo", controllerGetPlanoAntigo);
    app.get("/plano_antigo/:nome", controllerGetPlanoAntigoNome);
    
}


export default getPlanoAntigoRoutes;
