import 'dotenv/config';
import express from "express";
import getPlanoAntigoRoutes from "./routes/planoAntigoRoutes.js";
import getPlanoNovo1Routes from "./routes/planoNovo1Routes.js";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
app.use(express.json());
const backendDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(backendDirectory, "..");
app.use(express.static(projectRoot));
app.listen(3000, () => {
   console.log("Servidor escutando...");
});
getPlanoAntigoRoutes(app);
getPlanoNovo1Routes(app);

app.get("/api" , (req, res) => {
   res.status(200).send(
    "uma resposta a uma requisição HTTP GET"
   );
});