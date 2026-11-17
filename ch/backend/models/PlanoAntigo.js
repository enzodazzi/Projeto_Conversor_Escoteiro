import conectarAoBanco from "../config/database.js"


const conexao = await conectarAoBanco( 
    process.env.MONGODB_URI
);

export const getPlanoAntigo = async () => {
    const db = conexao.db("especialidades");
    const colecao = db.collection("plano_antigo");
    return colecao.find().toArray();
}

