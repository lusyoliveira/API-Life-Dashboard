import express from "express";
import FeriadoController from "../controllers/feriadoController.js";

const rotas = express.Router();

rotas.get("/Feriados", FeriadoController.listarTodosRegistros);
rotas.get("/Feriados/:id", FeriadoController.listarRegistrosPorID);
rotas.post("/Feriados", FeriadoController.cadastrarRegistro);
rotas.put("/Feriados/:id", FeriadoController.atualizarRegistro);
rotas.delete("/Feriados/:id", FeriadoController.excluirRegistro);

export default rotas;