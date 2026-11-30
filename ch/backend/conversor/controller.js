import { getPlanoAntigo } from "../models/PlanoAntigo.js";
import { getPlanoNovo1 } from "../models/PlanoNovo1.js";
import { adaptarMarcacoes, adaptarPlano } from "../conversor/adaptador.js";
import { adaptarRelatorio } from "../conversor/formatarRelatorio.js";
import { converterRequisitos, ErroEntrada } from "../conversor/index.js";

export const controllerAnalisarConversaoEspecialidades = async (req, res) => {
  try {
    if (!Array.isArray(req.body?.especialidades)) {
      throw new ErroEntrada('Envie "especialidades" como um array.');
    }

    const [planoAntigo, planoNovo] = await Promise.all([
      getPlanoAntigo(),
      getPlanoNovo1()
    ]);

    const validacao = adaptarMarcacoes(req.body, planoAntigo);
    if (validacao.requisitosAntigosMarcados.length === 0) {
      throw new ErroEntrada('Nenhum requisito antigo marcado válido.', {
        rejeitadas: validacao.rejeitadas,
        avisos: validacao.avisos,
      });
    }
    const relatorio = converterRequisitos({
      requisitosAntigosMarcados: validacao.requisitosAntigosMarcados,
      requisitosNovos: adaptarPlano(planoNovo),
      corpusAdicional: adaptarPlano(planoAntigo),
    });

    const resposta = adaptarRelatorio(relatorio);
    resposta.avisos.unshift(...validacao.avisos);
    resposta.rejeitadas.unshift(...validacao.rejeitadas);
    return res.status(200).json(resposta);
  } catch (error) {
    if (error instanceof ErroEntrada) {
      return res.status(400).json({
        error: error.message,
        detalhes: error.detalhes ?? []
      });
    }

    console.error("Falha ao analisar a conversão de especialidades:", error);
    return res.status(500).json({
      error: "Não foi possível analisar os requisitos das especialidades."
    });
  }
};
