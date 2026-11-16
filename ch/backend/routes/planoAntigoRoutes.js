const express = require("express");
const { listarEspecialidades, obterEspecialidade } = require("../controllers/planoAntigoController");

const router = express.Router();

router.get("/especialidades", listarEspecialidades);
router.get("/especialidades/:nome", obterEspecialidade);

module.exports = router;
