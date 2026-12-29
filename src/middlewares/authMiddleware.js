import { Op } from 'sequelize';
import { SessaoUsuario, Usuario } from '../models/associacoes.js';
import { hashSHA256, obterIp } from '../utils/seguranca.js';

export const COOKIE_SESSAO = 'ld_session';

export function extrairCredencialSessao(req) {
  const authHeader = String(req.headers.authorization || '').trim();
  if (authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return { token, origem: 'bearer' };
  }
  const cookieToken = req.cookies?.[COOKIE_SESSAO];
  if (cookieToken && typeof cookieToken === 'string') {
    return { token: cookieToken.trim(), origem: 'cookie' };
  }
  return { token: '', origem: '' };
}

export function isOrigemConfiavel(req) {
  if (req.headers['x-requested-with'] === 'LifeDashboard') return true;
  const origin = req.headers.origin;
  if (!origin || typeof origin !== 'string') return false;
  try {
    const originHost = new URL(origin).host;
    const forwardedHost = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim();
    const requestHost = forwardedHost || String(req.headers.host || '').trim();
    if (requestHost && originHost === requestHost) return true;
    const appUrl = String(process.env.APP_URL || '').trim();
    if (appUrl && new URL(origin).origin === new URL(appUrl).origin) return true;
    return false;
  } catch {
    return false;
  }
}

export async function autenticar(req, res, next) {
  try {
    const { token, origem } = extrairCredencialSessao(req);
    if (!token) {
      return res.status(401).json({ error: 'Sessão não autenticada. Faça login para continuar.' });
    }

    const metodoMutacao = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method);
    if (origem === 'cookie' && metodoMutacao && !isOrigemConfiavel(req)) {
      return res.status(403).json({ error: 'Origem da requisição não autorizada.' });
    }

    const tokenHash = hashSHA256(token);
    const sessao = await SessaoUsuario.findOne({
      where: {
        tokenHash,
        revogadaEm: null,
        expiraEm: { [Op.gt]: new Date() }
      }
    });

    if (!sessao) {
      return res.status(401).json({ error: 'Sua sessão expirou ou foi encerrada. Faça login novamente.' });
    }

    const usuario = await Usuario.findByPk(sessao.usuarioId);
    if (!usuario || usuario.ativo === false) {
      return res.status(401).json({ error: 'Conta não encontrada ou desativada.' });
    }

    await sessao.update({ ultimoUso: new Date() });

    req.usuario = usuario;
    req.sessao = sessao;
    next();
  } catch (erro) {
    next(erro);
  }
}

export async function autenticarOpcional(req, _res, next) {
  try {
    const { token } = extrairCredencialSessao(req);
    if (!token) {
      req.usuario = null;
      req.sessao = null;
      return next();
    }

    const tokenHash = hashSHA256(token);
    const sessao = await SessaoUsuario.findOne({
      where: {
        tokenHash,
        revogadaEm: null,
        expiraEm: { [Op.gt]: new Date() }
      }
    });
    if (!sessao) {
      req.usuario = null;
      req.sessao = null;
      return next();
    }

    const usuario = await Usuario.findByPk(sessao.usuarioId);
    if (!usuario || usuario.ativo === false) {
      req.usuario = null;
      req.sessao = null;
      return next();
    }

    await sessao.update({ ultimoUso: new Date() });
    req.usuario = usuario;
    req.sessao = sessao;
    return next();
  } catch (erro) {
    return next(erro);
  }
}

export function autorizarRole(...rolesPermitidas) {
  return (req, res, next) => {
    if (!req.usuario) {
      return res.status(401).json({ error: 'Sessão não autenticada.' });
    }
    if (!rolesPermitidas.includes(req.usuario.role)) {
      return res.status(403).json({ error: 'Você não tem permissão para realizar esta ação.' });
    }
    next();
  };
}

export function criarRateLimiter({ max, janelaMs, mensagem }) {
  const registros = new Map();
  return (req, res, next) => {
    const chave = obterIp(req);
    const agora = Date.now();
    const anteriores = (registros.get(chave) || []).filter((ts) => agora - ts < janelaMs);
    if (anteriores.length >= max) {
      const retryAfterSeconds = Math.max(1, Math.ceil((janelaMs - (agora - anteriores[0])) / 1000));
      res.set('Retry-After', String(retryAfterSeconds));
      return res.status(429).json({
        error: mensagem || 'Muitas tentativas. Aguarde alguns minutos.',
        retryAfterSeconds
      });
    }
    anteriores.push(agora);
    registros.set(chave, anteriores);
    next();
  };
}
