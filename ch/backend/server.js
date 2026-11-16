require("dotenv").config();

const path = require("node:path");
const express = require("express");
const mongoose = require("mongoose");
const connectDatabase = require("./config/database");
const PlanoAntigo = require("./models/PlanoAntigo");
const planoAntigoRoutes = require("./routes/planoAntigoRoutes");

const app = express();
const port = Number(process.env.PORT) || 3000;
const projectRoot = path.resolve(__dirname, "..");

function getConnectionTarget() {
  try {
    const uri = process.env.MONGODB_URI.replace(/^mongodb(?:\+srv)?:\/\//, "https://");
    return new URL(uri).hostname;
  } catch {
    return null;
  }
}

app.disable("x-powered-by");
app.use(express.json({ limit: "100kb" }));

app.get("/api/health", async (_req, res) => {
  const connected = mongoose.connection.readyState === 1;
  if (!connected) {
    return res.status(503).json({ status: "indisponivel", database: null });
  }

  const collection = PlanoAntigo.collection.collectionName;
  const collectionExists = await mongoose.connection.db
    .listCollections({ name: collection }, { nameOnly: true })
    .hasNext();
  const documentCount = collectionExists
    ? await PlanoAntigo.collection.countDocuments()
    : 0;
  const sample = collectionExists
    ? await PlanoAntigo.collection.findOne({}, { projection: { _id: 0 } })
    : null;

  res.json({
    status: "ok",
    database: mongoose.connection.name,
    connectionTarget: getConnectionTarget(),
    expectedCollection: collection,
    collectionExists,
    documentCount,
    sampleFields: sample ? Object.keys(sample) : []
  });
});

app.use("/api/plano-antigo", planoAntigoRoutes);

app.use(express.static(projectRoot, {
  dotfiles: "ignore",
  index: "index.html"
}));

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Rota da API não encontrada." });
});

app.use((error, _req, res, _next) => {
  console.error("Erro na API:", error.message);
  res.status(500).json({ error: "Não foi possível concluir a consulta ao banco de dados." });
});

connectDatabase()
  .then(() => app.listen(port, () => {
    console.log(`Aplicação disponível em http://localhost:${port}`);
  }))
  .catch(error => {
    console.error(`Falha ao iniciar: ${error.message}`);
    process.exit(1);
  });
