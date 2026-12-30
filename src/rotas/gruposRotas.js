import express from "express";
import GrupoController from "../controllers/grupoController.js";

const rotas = express.Router();

rotas.get("/gruposTarefas", GrupoController.listarTodosRegistros);
rotas.get("/gruposTarefas/:id", GrupoController.listarRegistrosPorID);
rotas.post("/gruposTarefas", GrupoController.cadastrarRegistro);
rotas.put("/gruposTarefas/:id", GrupoController.atualizarRegistro);
rotas.delete("/gruposTarefas/:id", GrupoController.excluirRegistro);

export default rotas;