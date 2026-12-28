import express from "express";
import ConfiguracoesController from "../controllers/configuracoesController.js";
import { autenticar } from "../middlewares/authMiddleware.js";

const rotas = express.Router();

rotas
  .get("/configuracoes", autenticar, ConfiguracoesController.listarTodosRegistros)
  .get("/configuracoes/:id", autenticar, ConfiguracoesController.listarRegistrosPorID)
  .post("/configuracoes", autenticar, ConfiguracoesController.cadastrarRegistro)
  .put("/configuracoes/:id", autenticar, ConfiguracoesController.atualizarRegistro)
  .patch("/configuracoes/:id", autenticar, ConfiguracoesController.atualizarRegistro);

export default rotas;
