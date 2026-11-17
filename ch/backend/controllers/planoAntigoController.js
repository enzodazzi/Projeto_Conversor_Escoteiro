import {getPlanoAntigo} from "../models/PlanoAntigo.js"


const planosAntigos = await getPlanoAntigo();

async function buscarPorNome(nome) {
    return planosAntigos.find(p => p.especialidade === nome);
}

export const controllerGetPlanoAntigoNome = async(req, res) => {
    const plano = await buscarPorNome(req.params.nome);
    if(!plano){
        return res.status(404).json({error: "plano antigo não encontrado"});
    }
    return res.status(200).json(plano);
}

export const controllerGetPlanoAntigo = async (req, res) => {
    const planos = await getPlanoAntigo();
    res.status(200).json(planos);
}
