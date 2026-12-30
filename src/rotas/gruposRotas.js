import express from "express";
import GrupoController from "../controllers/grupoController.js";

const rotas = express.Router();

rotas.get("/grupos", GrupoController.listarTodosRegistros);
rotas.get("/grupos/:id", GrupoController.listarRegistrosPorID);
rotas.post("/grupos", GrupoController.cadastrarRegistro);
rotas.put("/grupos/:id", GrupoController.atualizarRegistro);
rotas.delete("/grupos/:id", GrupoController.excluirRegistro);

export default rotas;