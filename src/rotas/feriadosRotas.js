import express from "express";
import FeriadoController from "../controllers/feriadoController.js";

const rotas = express.Router();

rotas.get("/feriados", FeriadoController.listarTodosRegistros);
rotas.get("/feriados/:id", FeriadoController.listarRegistrosPorID);
rotas.post("/feriados", FeriadoController.cadastrarRegistro);
rotas.put("/feriados/:id", FeriadoController.atualizarRegistro);
rotas.put("/feriados/sincronizar", FeriadoController.obterFeriadoCalDays);
rotas.delete("/feriados/:id", FeriadoController.excluirRegistro);

export default rotas;