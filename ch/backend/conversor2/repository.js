import { MongoClient } from 'mongodb';

let client;
let connectionPromise;
let indexPromise;

async function getCollection() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI não foi definida.');
  if (!connectionPromise) {
    client = new MongoClient(process.env.MONGODB_URI);
    connectionPromise = client.connect().catch((error) => {
      connectionPromise = undefined;
      throw error;
    });
  }
  await connectionPromise;
  const collection = client.db('especialidades').collection('conversor2_feedback');
  if (!indexPromise) indexPromise = collection.createIndex({ chave: 1 }, { unique: true });
  await indexPromise;
  return collection;
}

export async function listarAvaliacoes() {
  const collection = await getCollection();
  return collection.find({}, { projection: { _id: 0 } }).sort({ atualizadoEm: -1 }).limit(5000).toArray();
}

export async function salvarAvaliacao(avaliacao) {
  const collection = await getCollection();
  await collection.updateOne(
    { chave: avaliacao.chave },
    { $set: { ...avaliacao, atualizadoEm: new Date() }, $setOnInsert: { criadoEm: new Date() } },
    { upsert: true },
  );
  return collection.countDocuments();
}
