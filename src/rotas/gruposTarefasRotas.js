import express from "express";
import GruposTarefasController from "../controllers/GruposTarefasController.js";

const rotas = express.Router();

rotas.get("/gruposTarefas", GruposTarefasController.listarTodosRegistros);
rotas.get("/gruposTarefas/:id", GruposTarefasController.listarRegistrosPorID);
rotas.post("/gruposTarefas", GruposTarefasController.cadastrarRegistro);
rotas.put("/gruposTarefas/:id", GruposTarefasController.atualizarRegistro);
rotas.delete("/gruposTarefas/:id", GruposTarefasController.excluirRegistro);

export default rotas;