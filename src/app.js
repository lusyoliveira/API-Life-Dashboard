import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import sequelize from "./config/dbConexao.js";
import "./models/associacoes.js";
import rotas from "./rotas/index.js";
import manipulador404 from "./middlewares/manipulador404.js";
import manipularErros from "./middlewares/manipuladorErros.js";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();

async function conectarDB() {
  try {
    await sequelize.authenticate();
    console.log("Conectado ao SQLite com sucesso!");

    await sequelize.sync(); // cria tabelas novas automaticamente
    console.log("Tabelas sincronizadas!");
  } catch (erro) {
    console.error("Erro ao conectar no banco:", erro);
  }
}

await conectarDB();

// Necessário para cookies HttpOnly seguros atrás de proxy reverso
app.set("trust proxy", 1);

app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"]
  })
);

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));
// Necessário para ler o cookie de sessão (ld_session) em req.cookies
app.use(cookieParser());

app.use("/assets", express.static(path.join(__dirname, "assets")));

rotas(app);

app.use(manipulador404);
app.use(manipularErros);

export default app;
