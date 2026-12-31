import cuidadosService from "../servicos/cuidadosPessoaisService.js";

class CuidadosPessoaisController {
  obterResumo = async (req, res, next) => {
    try {
      const resumo = await cuidadosService.obterResumo(req.usuario.id, req.query.data);
      res.status(200).json(resumo);
    } catch (erro) {
      console.error("[CuidadosPessoais] Erro em obterResumo:", {
        nome: erro?.name,
        mensagem: erro?.message,
        banco: erro?.parent?.message || erro?.original?.message || null,
        sql: erro?.sql || null
      });
      next(erro);
    }
  };

  // Hábitos
  listarHabitos = async (req, res, next) => {
    try {
      res.status(200).json(await cuidadosService.listarHabitos(req.usuario.id, req.query.data));
    } catch (erro) {
      next(erro);
    }
  };

  criarHabito = async (req, res, next) => {
    try {
      const criado = await cuidadosService.criarHabito(req.usuario.id, req.body);
      res.status(201).json(criado);
    } catch (erro) {
      next(erro);
    }
  };

  atualizarHabito = async (req, res, next) => {
    try {
      res.status(200).json(await cuidadosService.atualizarHabito(req.usuario.id, req.params.id, req.body));
    } catch (erro) {
      next(erro);
    }
  };

  excluirHabito = async (req, res, next) => {
    try {
      await cuidadosService.excluirHabito(req.usuario.id, req.params.id);
      res.status(204).end();
    } catch (erro) {
      next(erro);
    }
  };

  registrarCheckinHabito = async (req, res, next) => {
    try {
      const registro = await cuidadosService.alternarCheckinHabito(req.usuario.id, req.params.id, req.body);
      res.status(200).json(registro);
    } catch (erro) {
      next(erro);
    }
  };

  // Refeições
  listarRefeicoes = async (req, res, next) => {
    try {
      res.status(200).json(await cuidadosService.listarRefeicoes(req.usuario.id, req.query));
    } catch (erro) {
      next(erro);
    }
  };

  criarRefeicao = async (req, res, next) => {
    try {
      res.status(201).json(await cuidadosService.criarRefeicao(req.usuario.id, req.body));
    } catch (erro) {
      next(erro);
    }
  };

  atualizarRefeicao = async (req, res, next) => {
    try {
      res.status(200).json(await cuidadosService.atualizarRefeicao(req.usuario.id, req.params.id, req.body));
    } catch (erro) {
      next(erro);
    }
  };

  excluirRefeicao = async (req, res, next) => {
    try {
      await cuidadosService.excluirRefeicao(req.usuario.id, req.params.id);
      res.status(204).end();
    } catch (erro) {
      next(erro);
    }
  };

  // Refeições padrões
  listarRefeicoesPadrao = async (req, res, next) => {
    try {
      res.status(200).json(await cuidadosService.listarRefeicoesPadrao(req.usuario.id, req.query));
    } catch (erro) {
      next(erro);
    }
  };

  criarRefeicaoPadrao = async (req, res, next) => {
    try {
      res.status(201).json(await cuidadosService.criarRefeicaoPadrao(req.usuario.id, req.body));
    } catch (erro) {
      next(erro);
    }
  };

  atualizarRefeicaoPadrao = async (req, res, next) => {
    try {
      res.status(200).json(await cuidadosService.atualizarRefeicaoPadrao(req.usuario.id, req.params.id, req.body));
    } catch (erro) {
      next(erro);
    }
  };

  excluirRefeicaoPadrao = async (req, res, next) => {
    try {
      await cuidadosService.excluirRefeicaoPadrao(req.usuario.id, req.params.id);
      res.status(204).end();
    } catch (erro) {
      next(erro);
    }
  };

  aplicarRefeicaoPadrao = async (req, res, next) => {
    try {
      res.status(201).json(await cuidadosService.aplicarRefeicaoPadrao(req.usuario.id, req.params.id, req.body));
    } catch (erro) {
      next(erro);
    }
  };

  // Exercícios
  listarExercicios = async (req, res, next) => {
    try {
      res.status(200).json(await cuidadosService.listarExercicios(req.usuario.id, req.query));
    } catch (erro) {
      next(erro);
    }
  };

  criarExercicio = async (req, res, next) => {
    try {
      res.status(201).json(await cuidadosService.criarExercicio(req.usuario.id, req.body));
    } catch (erro) {
      next(erro);
    }
  };

  atualizarExercicio = async (req, res, next) => {
    try {
      res.status(200).json(await cuidadosService.atualizarExercicio(req.usuario.id, req.params.id, req.body));
    } catch (erro) {
      next(erro);
    }
  };

  excluirExercicio = async (req, res, next) => {
    try {
      await cuidadosService.excluirExercicio(req.usuario.id, req.params.id);
      res.status(204).end();
    } catch (erro) {
      next(erro);
    }
  };

  // Cronograma semanal
  listarCronograma = async (req, res, next) => {
    try {
      res.status(200).json(await cuidadosService.listarCronograma(req.usuario.id));
    } catch (erro) {
      next(erro);
    }
  };

  criarCronograma = async (req, res, next) => {
    try {
      res.status(201).json(await cuidadosService.criarCronograma(req.usuario.id, req.body));
    } catch (erro) {
      next(erro);
    }
  };

  atualizarCronograma = async (req, res, next) => {
    try {
      res.status(200).json(await cuidadosService.atualizarCronograma(req.usuario.id, req.params.id, req.body));
    } catch (erro) {
      next(erro);
    }
  };

  excluirCronograma = async (req, res, next) => {
    try {
      await cuidadosService.excluirCronograma(req.usuario.id, req.params.id);
      res.status(204).end();
    } catch (erro) {
      next(erro);
    }
  };

  // Sono
  listarSono = async (req, res, next) => {
    try {
      res.status(200).json(await cuidadosService.listarSono(req.usuario.id, req.query));
    } catch (erro) {
      next(erro);
    }
  };

  salvarSono = async (req, res, next) => {
    try {
      res.status(200).json(await cuidadosService.salvarSono(req.usuario.id, req.body));
    } catch (erro) {
      next(erro);
    }
  };

  excluirSono = async (req, res, next) => {
    try {
      await cuidadosService.excluirSono(req.usuario.id, req.params.id);
      res.status(204).end();
    } catch (erro) {
      next(erro);
    }
  };

  // Peso
  listarPeso = async (req, res, next) => {
    try {
      res.status(200).json(await cuidadosService.listarPeso(req.usuario.id, req.query));
    } catch (erro) {
      next(erro);
    }
  };

  criarPeso = async (req, res, next) => {
    try {
      res.status(201).json(await cuidadosService.criarPeso(req.usuario.id, req.body));
    } catch (erro) {
      next(erro);
    }
  };

  excluirPeso = async (req, res, next) => {
    try {
      await cuidadosService.excluirPeso(req.usuario.id, req.params.id);
      res.status(204).end();
    } catch (erro) {
      next(erro);
    }
  };

  // Passos e energia diária
  listarPassos = async (req, res, next) => {
    try {
      res.status(200).json(await cuidadosService.listarPassos(req.usuario.id, req.query));
    } catch (erro) {
      next(erro);
    }
  };

  salvarPassos = async (req, res, next) => {
    try {
      res.status(200).json(await cuidadosService.salvarPassos(req.usuario.id, req.body));
    } catch (erro) {
      next(erro);
    }
  };

  excluirPassos = async (req, res, next) => {
    try {
      await cuidadosService.excluirPassos(req.usuario.id, req.params.id);
      res.status(204).end();
    } catch (erro) {
      next(erro);
    }
  };

  // Importação de dados de saúde
  obterChavesImportacao = async (req, res, next) => {
    try {
      res.status(200).json(await cuidadosService.obterChavesImportacao(req.usuario.id, req.query));
    } catch (erro) {
      next(erro);
    }
  };

  importarDadosSaude = async (req, res, next) => {
    try {
      res.status(200).json(await cuidadosService.importarDadosSaude(req.usuario.id, req.body));
    } catch (erro) {
      next(erro);
    }
  };

  // Menstruação
  listarCiclos = async (req, res, next) => {
    try {
      res.status(200).json(await cuidadosService.listarCiclos(req.usuario.id));
    } catch (erro) {
      next(erro);
    }
  };

  criarCiclo = async (req, res, next) => {
    try {
      res.status(201).json(await cuidadosService.criarCiclo(req.usuario.id, req.body));
    } catch (erro) {
      next(erro);
    }
  };

  atualizarCiclo = async (req, res, next) => {
    try {
      res.status(200).json(await cuidadosService.atualizarCiclo(req.usuario.id, req.params.id, req.body));
    } catch (erro) {
      next(erro);
    }
  };

  excluirCiclo = async (req, res, next) => {
    try {
      await cuidadosService.excluirCiclo(req.usuario.id, req.params.id);
      res.status(204).end();
    } catch (erro) {
      next(erro);
    }
  };

  // Medicamentos
  listarMedicamentos = async (req, res, next) => {
    try {
      res.status(200).json(await cuidadosService.listarMedicamentos(req.usuario.id, req.query.data));
    } catch (erro) {
      next(erro);
    }
  };

  criarMedicamento = async (req, res, next) => {
    try {
      res.status(201).json(await cuidadosService.criarMedicamento(req.usuario.id, req.body));
    } catch (erro) {
      next(erro);
    }
  };

  atualizarMedicamento = async (req, res, next) => {
    try {
      res.status(200).json(await cuidadosService.atualizarMedicamento(req.usuario.id, req.params.id, req.body));
    } catch (erro) {
      next(erro);
    }
  };

  excluirMedicamento = async (req, res, next) => {
    try {
      await cuidadosService.excluirMedicamento(req.usuario.id, req.params.id);
      res.status(204).end();
    } catch (erro) {
      next(erro);
    }
  };

  registrarDose = async (req, res, next) => {
    try {
      res.status(201).json(await cuidadosService.registrarDoseMedicamento(req.usuario.id, req.params.id, req.body));
    } catch (erro) {
      next(erro);
    }
  };

  excluirRegistroDose = async (req, res, next) => {
    try {
      await cuidadosService.excluirRegistroMedicamento(req.usuario.id, req.params.id);
      res.status(204).end();
    } catch (erro) {
      next(erro);
    }
  };
}

export default new CuidadosPessoaisController();
