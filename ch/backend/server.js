import 'dotenv/config';
import express from "express";
import getPlanoAntigoRoutes from "./routes/planoAntigoRoutes.js";
import getPlanoNovo1Routes from "./routes/planoNovo1Routes.js";
import registrarConversor2Routes from "./conversor2/routes.js";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
app.use(express.json());
const backendDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(backendDirectory, "..");
app.use(express.static(projectRoot));

getPlanoAntigoRoutes(app);
getPlanoNovo1Routes(app);
registrarConversor2Routes(app);

app.get("/api" , (req, res) => {
   res.status(200).send(
    "uma resposta a uma requisição HTTP GET"
   );
});

app.listen(3000, () => {
   console.log("Servidor escutando...");
});
