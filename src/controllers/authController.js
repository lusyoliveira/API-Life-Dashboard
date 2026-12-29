import authService from '../servicos/authService.js';
import { COOKIE_SESSAO, extrairCredencialSessao } from '../middlewares/authMiddleware.js';
import { serializarUsuario } from '../utils/seguranca.js';

const ehHttps = (req) =>
  Boolean(req.secure || String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https');

function definirCookie(req, res, token, lembrarMe) {
  if (!ehHttps(req)) return;
  res.cookie(COOKIE_SESSAO, token, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    partitioned: true,
    path: '/',
    maxAge: lembrarMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000
  });
}

function limparCookie(req, res) {
  if (!ehHttps(req)) return;
  res.clearCookie(COOKIE_SESSAO, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    partitioned: true,
    path: '/'
  });
}

function responderErro(res, erro, next) {
  if (erro?.status) {
    if (erro.retryAfterSeconds) {
      res.set('Retry-After', String(erro.retryAfterSeconds));
    }
    return res.status(erro.status).json({
      error: erro.message,
      ...(erro.retryAfterSeconds ? { retryAfterSeconds: erro.retryAfterSeconds } : {})
    });
  }
  return next(erro);
}

class AuthController {
  cadastrar = async (req, res, next) => {
    try {
      const resultado = await authService.cadastrar(req.body, req);
      definirCookie(req, res, resultado.token, false);
      res.status(201).json({ message: 'Conta criada com sucesso!', ...resultado });
    } catch (erro) {
      responderErro(res, erro, next);
    }
  };

  login = async (req, res, next) => {
    try {
      const resultado = await authService.login(req.body, req);
      definirCookie(req, res, resultado.token, Boolean(req.body?.lembrarMe));
      res.status(200).json({ message: 'Login realizado com sucesso!', ...resultado });
    } catch (erro) {
      responderErro(res, erro, next);
    }
  };

  logout = async (req, res, next) => {
    try {
      const { token } = extrairCredencialSessao(req);
      await authService.logout(token, req);
      limparCookie(req, res);
      res.status(200).json({ ok: true, message: 'Você saiu da sua conta com segurança.' });
    } catch (erro) {
      responderErro(res, erro, next);
    }
  };

  solicitarRecuperacao = async (req, res, next) => {
    try {
      const resultado = await authService.solicitarRecuperacao(req.body?.email, req);
      res.status(200).json(resultado);
    } catch (erro) {
      responderErro(res, erro, next);
    }
  };

  redefinirSenha = async (req, res, next) => {
    try {
      const resultado = await authService.redefinirSenha(req.body, req);
      res.status(200).json(resultado);
    } catch (erro) {
      responderErro(res, erro, next);
    }
  };

  meuPerfil = async (req, res, next) => {
    try {
      if (!req.usuario || !req.sessao) {
        return res.status(200).json({
          autenticado: false,
          usuario: null
        });
      }
      const sessoes = await authService.listarSessoes(req.usuario.id, req.sessao.id);
      return res.status(200).json({
        autenticado: true,
        usuario: serializarUsuario(req.usuario, { incluirEmail: true, incluirSeguranca: true }),
        sessaoAtualId: req.sessao.id,
        sessoesAtivas: sessoes.length
      });
    } catch (erro) {
      responderErro(res, erro, next);
    }
  };

  atualizarPerfil = async (req, res, next) => {
    try {
      const usuario = await authService.atualizarPerfil(req.usuario, req.body, req);
      res.status(200).json({ message: 'Dados do perfil atualizados com sucesso!', usuario });
    } catch (erro) {
      responderErro(res, erro, next);
    }
  };

  atualizarFoto = async (req, res, next) => {
    try {
      const usuario = await authService.atualizarPerfil(
        req.usuario,
        { fotoPerfil: req.body?.fotoPerfil },
        req
      );
      res.status(200).json({ message: 'Foto de perfil atualizada!', usuario });
    } catch (erro) {
      responderErro(res, erro, next);
    }
  };

  removerFoto = async (req, res, next) => {
    try {
      const usuario = await authService.atualizarPerfil(req.usuario, { fotoPerfil: '' }, req);
      res.status(200).json({ message: 'Foto de perfil removida.', usuario });
    } catch (erro) {
      responderErro(res, erro, next);
    }
  };

  alterarSenha = async (req, res, next) => {
    try {
      const resultado = await authService.alterarSenha(req.usuario, req.sessao, req.body, req);
      res.status(200).json({ ok: true, message: 'Senha alterada com sucesso!', ...resultado });
    } catch (erro) {
      responderErro(res, erro, next);
    }
  };

  heartbeat = async (req, res, next) => {
    try {
      const resultado = await authService.heartbeat(req.usuario, req.sessao, req.body?.estado);
      res.status(200).json(resultado);
    } catch (erro) {
      responderErro(res, erro, next);
    }
  };

  listarSessoes = async (req, res, next) => {
    try {
      const sessoes = await authService.listarSessoes(req.usuario.id, req.sessao.id);
      res.status(200).json(sessoes);
    } catch (erro) {
      responderErro(res, erro, next);
    }
  };

  revogarSessao = async (req, res, next) => {
    try {
      await authService.revogarSessao(req.usuario, req.params.sessionId, req);
      res.status(200).json({ ok: true, message: 'Sessão encerrada com sucesso.' });
    } catch (erro) {
      responderErro(res, erro, next);
    }
  };

  revogarOutrasSessoes = async (req, res, next) => {
    try {
      const revogadas = await authService.revogarOutrasSessoes(req.usuario, req.sessao.id, req);
      res.status(200).json({ ok: true, revogadas, message: `${revogadas} sessão(ões) encerrada(s).` });
    } catch (erro) {
      responderErro(res, erro, next);
    }
  };

  listarLogsSeguranca = async (req, res, next) => {
    try {
      const logs = await authService.listarLogsSeguranca(req.usuario.id);
      res.status(200).json(logs);
    } catch (erro) {
      responderErro(res, erro, next);
    }
  };

  listarUsuariosOnline = async (req, res, next) => {
    try {
      const resultado = await authService.listarUsuariosOnline(req.usuario.id);
      res.status(200).json(resultado);
    } catch (erro) {
      responderErro(res, erro, next);
    }
  };
}

export default new AuthController();
