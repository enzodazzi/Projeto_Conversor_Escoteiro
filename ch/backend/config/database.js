const mongoose = require("mongoose");

async function connectDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI não foi definida. Configure a variável no arquivo .env.");
  }

  await mongoose.connect(uri, {
    dbName: process.env.MONGODB_DB || "especialidades",
    serverSelectionTimeoutMS: 10000
  });

  console.log(`MongoDB conectado: ${mongoose.connection.name}`);
  return mongoose.connection;
}

module.exports = connectDatabase;
