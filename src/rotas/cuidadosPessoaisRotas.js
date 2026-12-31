import express from "express";
import CuidadosPessoaisController from "../controllers/cuidadosPessoaisController.js";
import { autenticar } from "../middlewares/authMiddleware.js";

const rotas = express.Router();

rotas.use("/cuidados-pessoais", autenticar);

rotas
  .get("/cuidados-pessoais/resumo", CuidadosPessoaisController.obterResumo)

  // Hábitos
  .get("/cuidados-pessoais/habitos", CuidadosPessoaisController.listarHabitos)
  .post("/cuidados-pessoais/habitos", CuidadosPessoaisController.criarHabito)
  .put("/cuidados-pessoais/habitos/:id", CuidadosPessoaisController.atualizarHabito)
  .patch("/cuidados-pessoais/habitos/:id", CuidadosPessoaisController.atualizarHabito)
  .delete("/cuidados-pessoais/habitos/:id", CuidadosPessoaisController.excluirHabito)
  .post("/cuidados-pessoais/habitos/:id/checkin", CuidadosPessoaisController.registrarCheckinHabito)

  // Refeições
  .get("/cuidados-pessoais/refeicoes", CuidadosPessoaisController.listarRefeicoes)
  .post("/cuidados-pessoais/refeicoes", CuidadosPessoaisController.criarRefeicao)
  .put("/cuidados-pessoais/refeicoes/:id", CuidadosPessoaisController.atualizarRefeicao)
  .delete("/cuidados-pessoais/refeicoes/:id", CuidadosPessoaisController.excluirRefeicao)

  // Refeições padrões (templates reutilizáveis)
  .get("/cuidados-pessoais/refeicoes-padrao", CuidadosPessoaisController.listarRefeicoesPadrao)
  .post("/cuidados-pessoais/refeicoes-padrao", CuidadosPessoaisController.criarRefeicaoPadrao)
  .put("/cuidados-pessoais/refeicoes-padrao/:id", CuidadosPessoaisController.atualizarRefeicaoPadrao)
  .patch("/cuidados-pessoais/refeicoes-padrao/:id", CuidadosPessoaisController.atualizarRefeicaoPadrao)
  .delete("/cuidados-pessoais/refeicoes-padrao/:id", CuidadosPessoaisController.excluirRefeicaoPadrao)
  .post("/cuidados-pessoais/refeicoes-padrao/:id/aplicar", CuidadosPessoaisController.aplicarRefeicaoPadrao)

  // Exercícios
  .get("/cuidados-pessoais/exercicios", CuidadosPessoaisController.listarExercicios)
  .post("/cuidados-pessoais/exercicios", CuidadosPessoaisController.criarExercicio)
  .put("/cuidados-pessoais/exercicios/:id", CuidadosPessoaisController.atualizarExercicio)
  .delete("/cuidados-pessoais/exercicios/:id", CuidadosPessoaisController.excluirExercicio)

  // Cronograma semanal
  .get("/cuidados-pessoais/cronograma", CuidadosPessoaisController.listarCronograma)
  .post("/cuidados-pessoais/cronograma", CuidadosPessoaisController.criarCronograma)
  .put("/cuidados-pessoais/cronograma/:id", CuidadosPessoaisController.atualizarCronograma)
  .delete("/cuidados-pessoais/cronograma/:id", CuidadosPessoaisController.excluirCronograma)

  // Sono
  .get("/cuidados-pessoais/sono", CuidadosPessoaisController.listarSono)
  .post("/cuidados-pessoais/sono", CuidadosPessoaisController.salvarSono)
  .delete("/cuidados-pessoais/sono/:id", CuidadosPessoaisController.excluirSono)

  // Peso
  .get("/cuidados-pessoais/peso", CuidadosPessoaisController.listarPeso)
  .post("/cuidados-pessoais/peso", CuidadosPessoaisController.criarPeso)
  .delete("/cuidados-pessoais/peso/:id", CuidadosPessoaisController.excluirPeso)

  // Passos e energia diária
  .get("/cuidados-pessoais/passos", CuidadosPessoaisController.listarPassos)
  .post("/cuidados-pessoais/passos", CuidadosPessoaisController.salvarPassos)
  .delete("/cuidados-pessoais/passos/:id", CuidadosPessoaisController.excluirPassos)

  // Importação de dados de saúde (Apple Saúde e futuras integrações)
  .get("/cuidados-pessoais/importacao/chaves", CuidadosPessoaisController.obterChavesImportacao)
  .post("/cuidados-pessoais/importacao", CuidadosPessoaisController.importarDadosSaude)

  // Menstruação
  .get("/cuidados-pessoais/ciclos", CuidadosPessoaisController.listarCiclos)
  .post("/cuidados-pessoais/ciclos", CuidadosPessoaisController.criarCiclo)
  .put("/cuidados-pessoais/ciclos/:id", CuidadosPessoaisController.atualizarCiclo)
  .delete("/cuidados-pessoais/ciclos/:id", CuidadosPessoaisController.excluirCiclo)

  // Medicamentos
  .get("/cuidados-pessoais/medicamentos", CuidadosPessoaisController.listarMedicamentos)
  .post("/cuidados-pessoais/medicamentos", CuidadosPessoaisController.criarMedicamento)
  .put("/cuidados-pessoais/medicamentos/:id", CuidadosPessoaisController.atualizarMedicamento)
  .delete("/cuidados-pessoais/medicamentos/:id", CuidadosPessoaisController.excluirMedicamento)
  .post("/cuidados-pessoais/medicamentos/:id/registros", CuidadosPessoaisController.registrarDose)
  .delete("/cuidados-pessoais/medicamentos/registros/:id", CuidadosPessoaisController.excluirRegistroDose);

export default rotas;
