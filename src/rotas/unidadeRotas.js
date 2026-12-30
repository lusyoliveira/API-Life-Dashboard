import express from "express";
import UnidadeController from "../controllers/unidadeController.js";

const rotas = express.Router();

rotas.get("/unidade", UnidadeController.listarTodosRegistros);
rotas.get("/unidade/:id", UnidadeController.listarRegistrosPorID);
rotas.post("/unidade/", UnidadeController.cadastrarRegistro);
rotas.put("/unidade/:id", UnidadeController.atualizarRegistro);
rotas.delete("/unidade/:id", UnidadeController.excluirRegistro);

export default rotas;