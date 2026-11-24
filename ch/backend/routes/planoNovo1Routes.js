import {
    controllerGetPlanoNovo1,
    controllerGetPlanoNovo1Nome
    }
   from "../controllers/planoNovo1Controller.js";


const getPlanoNovo1Routes = (app) => {
    app.get ("/plano_novo1", controllerGetPlanoNovo1);
    app.get("/plano_novo1/:nome", controllerGetPlanoNovo1Nome);
    
}


export default getPlanoNovo1Routes;