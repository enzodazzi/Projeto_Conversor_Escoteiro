const mongoose = require("mongoose");

const requisitoSchema = new mongoose.Schema({
  numero: { type: Number, required: true },
  descricao: { type: String, required: true, trim: true }
}, { _id: false, id: false });

const planoAntigoSchema = new mongoose.Schema({
  especialidade: { type: String, required: true, trim: true, index: true },
  ramo: { type: String, trim: true, index: true },
  Ramo: { type: String, trim: true },
  requisitos: { type: [requisitoSchema], default: [] }
}, {
  collection: "plano_antigo",
  versionKey: false,
  strict: true
});

module.exports = mongoose.models.PlanoAntigo
  || mongoose.model("PlanoAntigo", planoAntigoSchema);
