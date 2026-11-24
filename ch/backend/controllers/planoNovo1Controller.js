import {getPlanoNovo1} from "../models/PlanoNovo1.js"


const planosNovos1 = await getPlanoNovo1();

async function buscarPorNome(nome) {
    return planosNovos1.find(p => p.especialidade === nome);
}

export const controllerGetPlanoNovo1Nome = async(req, res) => {
    const plano = await buscarPorNome(req.params.nome);
    if(!plano){
        return res.status(404).json({error: "plano novo1 não encontrado"});
    }
    return res.status(200).json(plano);
}

export const controllerGetPlanoNovo1 = async (req, res) => {
    const planos = await getPlanoNovo1();
    res.status(200).json(planos);
}