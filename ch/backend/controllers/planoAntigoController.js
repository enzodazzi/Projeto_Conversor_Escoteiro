const PlanoAntigo = require("../models/PlanoAntigo");

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function listarEspecialidades(req, res, next) {
  try {
    const filtro = {};
    const busca = String(req.query.busca || "").trim();
    const ramo = String(req.query.ramo || "").trim();

    if (busca) filtro.especialidade = { $regex: escapeRegex(busca), $options: "i" };
    if (ramo) filtro.$or = [{ ramo }, { Ramo: ramo }];

    const documentos = await PlanoAntigo.find(filtro)
      .select({ especialidade: 1, ramo: 1, Ramo: 1 })
      .sort({ especialidade: 1 })
      .lean();

    const items = documentos.map(documento => ({
      _id: documento._id,
      especialidade: documento.especialidade,
      ramo: documento.ramo || documento.Ramo || ""
    }));

    res.json({ total: items.length, items });
  } catch (error) {
    next(error);
  }
}

async function obterEspecialidade(req, res, next) {
  try {
    const nome = String(req.params.nome || "").trim();
    const documento = await PlanoAntigo.findOne({ especialidade: nome }).lean();

    if (!documento) {
      return res.status(404).json({ error: "Especialidade não encontrada no plano antigo." });
    }

    res.json({ item: documento });
  } catch (error) {
    next(error);
  }
}

module.exports = { listarEspecialidades, obterEspecialidade };
