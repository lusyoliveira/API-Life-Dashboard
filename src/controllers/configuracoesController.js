import Controller from "./Controller.js";
import ConfiguracoesServices from "../servicos/configuracoesService.js";

const configuracoes = new ConfiguracoesServices();

function responderErro(res, erro, next) {
  if (erro?.status) {
    return res.status(erro.status).json({ error: erro.message });
  }
  return next(erro);
}

class ConfiguracoesController extends Controller {
  constructor() {
    super(configuracoes);
  }

  listarTodosRegistros = async (req, res, next) => {
    try {
      const config = await this.entidadeservice.obterOuCriarPorUsuario(req.usuario.id);
      // Retorna array para manter compatibilidade com ConfiguracaoViewModel.obterConfiguracoes()
      res.status(200).json([config]);
    } catch (erro) {
      responderErro(res, erro, next);
    }
  };

  listarRegistrosPorID = async (req, res, next) => {
    try {
      const config = await this.entidadeservice.buscarPorIdDoUsuario(
        req.params.id,
        req.usuario.id
      );
      res.status(200).json(config);
    } catch (erro) {
      responderErro(res, erro, next);
    }
  };

  cadastrarRegistro = async (req, res, next) => {
    try {
      const config = await this.entidadeservice.salvarParaUsuario(req.usuario.id, req.body);
      res.status(200).json(config);
    } catch (erro) {
      responderErro(res, erro, next);
    }
  };

  atualizarRegistro = async (req, res, next) => {
    try {
      const config = await this.entidadeservice.atualizarDoUsuario(
        req.params.id,
        req.usuario.id,
        req.body
      );
      res.status(200).json(config);
    } catch (erro) {
      responderErro(res, erro, next);
    }
  };
}

export default new ConfiguracoesController();
