import conectarAoBanco from "../config/database.js"


const conexao = await conectarAoBanco( 
    process.env.MONGODB_URI
);

export const getPlanoNovo1 = async () => {
    const db = conexao.db("especialidades");
    const colecao = db.collection("plano_novo_1");
    return colecao.find().toArray();
}