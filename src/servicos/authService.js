import { Op } from 'sequelize';
import {
  Usuario,
  SessaoUsuario,
  TokenRecuperacaoSenha,
  LogSeguranca
} from '../models/associacoes.js';
import {
  avaliarForcaSenha,
  compararHashSeguro,
  descreverDispositivo,
  gerarCodigoRecuperacao,
  gerarTokenSessao,
  hashSenha,
  hashSHA256,
  obterIp,
  sanitizarFotoPerfil,
  serializarUsuario,
  validarEmail,
  validarUsername,
  verificarSenha
} from '../utils/seguranca.js';
import { enviarEmailRecuperacaoSenha } from './emailService.js';

const DURACAO_SESSAO_PADRAO_MS = 24 * 60 * 60 * 1000;
const DURACAO_SESSAO_LEMBRAR_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_TENTATIVAS_LOGIN = 5;
const BLOQUEIO_LOGIN_MS = 15 * 60 * 1000;
const EXPIRACAO_RECUPERACAO_MS = 15 * 60 * 1000;
const MAX_TENTATIVAS_CODIGO = 5;

function criarErroHttp(status, message, extra = {}) {
  const err = new Error(message);
  err.status = status;
  Object.assign(err, extra);
  return err;
}

class AuthService {
  async registrarLog({ usuarioId = null, evento, emailInformado = '', req, detalhes = '' }) {
    try {
      await LogSeguranca.create({
        usuarioId,
        evento: String(evento).slice(0, 64),
        emailInformado: emailInformado ? String(emailInformado).slice(0, 180) : null,
        ip: req ? obterIp(req) : null,
        userAgent: req ? String(req.headers['user-agent'] || '').slice(0, 255) : null,
        dispositivo: req ? descreverDispositivo(req.headers['user-agent']) : null,
        detalhes: String(detalhes || '').slice(0, 255)
      });
    } catch (erro) {
      console.error('Falha ao registrar log de segurança:', erro?.message);
    }
  }

  async criarSessao(usuario, req, lembrarMe = false) {
    const token = gerarTokenSessao();
    const agora = Date.now();
    const duracao = lembrarMe ? DURACAO_SESSAO_LEMBRAR_MS : DURACAO_SESSAO_PADRAO_MS;
    const sessao = await SessaoUsuario.create({
      usuarioId: usuario.id,
      tokenHash: hashSHA256(token),
      ip: obterIp(req),
      userAgent: String(req.headers['user-agent'] || '').slice(0, 255),
      dispositivo: descreverDispositivo(req.headers['user-agent']),
      lembrarMe: Boolean(lembrarMe),
      criadaEm: new Date(agora),
      ultimoUso: new Date(agora),
      expiraEm: new Date(agora + duracao)
    });
    return { token, sessao };
  }

  async cadastrar(dados, req) {
    const nome = String(dados?.nome || '').trim().slice(0, 120);
    // Aceita tanto `login` (campo real do model) quanto `username` (enviado pelo frontend)
    const login = validarUsername(dados?.login ?? dados?.username);
    const email = validarEmail(dados?.email);
    const senha = String(dados?.senha || '');
    const confirmarSenha = String(dados?.confirmarSenha ?? senha);
    const bio = String(dados?.bio || '').trim().slice(0, 400);
    const fotoRes = sanitizarFotoPerfil(dados?.fotoPerfil);

    if (nome.length < 2) throw criarErroHttp(400, 'Informe seu nome completo (mínimo 2 caracteres).');
    if (!login) throw criarErroHttp(400, 'Login/username inválido (use 3 a 32 caracteres: letras, números, ., _, -).');
    if (!email) throw criarErroHttp(400, 'Informe um endereço de e-mail válido.');
    if (senha !== confirmarSenha) throw criarErroHttp(400, 'A confirmação de senha não confere.');
    const forca = avaliarForcaSenha(senha);
    if (!forca.valida) throw criarErroHttp(400, `Senha fraca: ${forca.erros.join(', ')}.`);
    if (!fotoRes.ok) throw criarErroHttp(400, fotoRes.erro);

    const existenteEmail = await Usuario.findOne({ where: { email } });
    if (existenteEmail) throw criarErroHttp(409, 'Já existe uma conta cadastrada com este e-mail.');

    const existenteLogin = await Usuario.findOne({ where: { login } });
    if (existenteLogin) throw criarErroHttp(409, 'Este login (@) já está em uso.');

    const totalUsuarios = await Usuario.count();
    const agora = new Date();
    const usuario = await Usuario.create({
      login,
      nome,
      email,
      senha: await hashSenha(senha),
      bio,
      fotoPerfil: fotoRes.valor,
      role: totalUsuarios === 0 ? 'admin' : 'user',
      ativo: true,
      emailVerificado: false,
      online: true,
      estadoPresenca: 'online',
      ultimoAcesso: agora,
      ultimoLogin: agora,
      senhaAlteradaEm: agora,
      cadastro: agora,
      alteracao: agora
    });

    const { token, sessao } = await this.criarSessao(usuario, req, false);
    await this.registrarLog({
      usuarioId: usuario.id,
      evento: 'cadastro',
      emailInformado: email,
      req,
      detalhes: 'Conta criada com sucesso'
    });

    return {
      token,
      sessaoId: sessao.id,
      usuario: serializarUsuario(usuario, { incluirEmail: true, incluirSeguranca: true })
    };
  }

  async login(dados, req) {
    const email = validarEmail(dados?.email);
    const senha = String(dados?.senha || '');
    const lembrarMe = Boolean(dados?.lembrarMe);

    if (!email || !senha) throw criarErroHttp(400, 'Informe seu e-mail e senha.');

    const usuario = await Usuario.scope('comCredenciais').findOne({ where: { email } });
    if (!usuario) {
      await hashSenha(senha); // Reduz diferença de tempo na resposta
      await this.registrarLog({
        evento: 'login_falha',
        emailInformado: email,
        req,
        detalhes: 'Credenciais inválidas'
      });
      throw criarErroHttp(401, 'E-mail ou senha inválidos.');
    }

    if (usuario.ativo === false) {
      throw criarErroHttp(403, 'Esta conta está desativada.');
    }

    if (usuario.bloqueadoAte && new Date(usuario.bloqueadoAte).getTime() > Date.now()) {
      const retryAfterSeconds = Math.ceil((new Date(usuario.bloqueadoAte).getTime() - Date.now()) / 1000);
      const minutos = Math.max(1, Math.ceil(retryAfterSeconds / 60));
      await this.registrarLog({
        usuarioId: usuario.id,
        evento: 'login_bloqueado',
        emailInformado: email,
        req,
        detalhes: `Bloqueada por ${minutos} min`
      });
      throw criarErroHttp(
        429,
        `Conta temporariamente bloqueada após várias tentativas incorretas. Tente em ${minutos} min.`,
        { retryAfterSeconds }
      );
    }

    const confere = await verificarSenha(senha, usuario.senha);
    if (!confere) {
      const tentativas = (Number(usuario.tentativasFalhas) || 0) + 1;
      if (tentativas >= MAX_TENTATIVAS_LOGIN) {
        await usuario.update({
          tentativasFalhas: tentativas,
          bloqueadoAte: new Date(Date.now() + BLOQUEIO_LOGIN_MS),
          alteracao: new Date()
        });
        await this.registrarLog({
          usuarioId: usuario.id,
          evento: 'conta_bloqueada',
          emailInformado: email,
          req,
          detalhes: `Bloqueada por 15 min após ${MAX_TENTATIVAS_LOGIN} falhas`
        });
        throw criarErroHttp(
          429,
          'Muitas tentativas incorretas. Sua conta foi bloqueada por 15 minutos.',
          { retryAfterSeconds: Math.ceil(BLOQUEIO_LOGIN_MS / 1000) }
        );
      }

      await usuario.update({ tentativasFalhas: tentativas, alteracao: new Date() });
      const restantes = MAX_TENTATIVAS_LOGIN - tentativas;
      await this.registrarLog({
        usuarioId: usuario.id,
        evento: 'login_falha',
        emailInformado: email,
        req,
        detalhes: `Senha incorreta (${restantes} tentativa(s) restante(s))`
      });
      throw criarErroHttp(
        401,
        restantes <= 2
          ? `E-mail ou senha inválidos. Restam ${restantes} tentativa(s) antes do bloqueio.`
          : 'E-mail ou senha inválidos.'
      );
    }

    const agora = new Date();
    await usuario.update({
      tentativasFalhas: 0,
      bloqueadoAte: null,
      online: true,
      estadoPresenca: 'online',
      ultimoAcesso: agora,
      ultimoLogin: agora,
      alteracao: agora
    });

    const { token, sessao } = await this.criarSessao(usuario, req, lembrarMe);
    await this.registrarLog({
      usuarioId: usuario.id,
      evento: 'login_sucesso',
      emailInformado: email,
      req,
      detalhes: lembrarMe ? 'Sessão estendida (30 dias)' : 'Sessão padrão (24h)'
    });

    return {
      token,
      sessaoId: sessao.id,
      usuario: serializarUsuario(usuario, { incluirEmail: true, incluirSeguranca: true })
    };
  }

  async logout(token, req) {
    if (!token) return;
    const tokenHash = hashSHA256(token);
    const sessao = await SessaoUsuario.findOne({ where: { tokenHash, revogadaEm: null } });
    if (!sessao) return;

    const agora = new Date();
    await sessao.update({ revogadaEm: agora });

    const outrasAtivas = await SessaoUsuario.count({
      where: {
        usuarioId: sessao.usuarioId,
        revogadaEm: null,
        expiraEm: { [Op.gt]: agora }
      }
    });

    const usuario = await Usuario.findByPk(sessao.usuarioId);
    if (usuario) {
      if (outrasAtivas === 0) {
        await usuario.update({
          online: false,
          estadoPresenca: 'offline',
          ultimoAcesso: agora,
          alteracao: agora
        });
      }
      await this.registrarLog({
        usuarioId: usuario.id,
        evento: 'logout',
        emailInformado: usuario.email,
        req,
        detalhes: 'Sessão encerrada pelo usuário'
      });
    }
  }

  async solicitarRecuperacao(emailInformado, req) {
    const email = validarEmail(emailInformado);
    if (!email) throw criarErroHttp(400, 'Informe um endereço de e-mail válido.');

    const usuario = await Usuario.findOne({ where: { email, ativo: true } });
    const resposta = {
      message:
        'Se o e-mail informado estiver cadastrado, enviamos um código de recuperação de 6 dígitos válido por 15 minutos.'
    };

    if (usuario) {
      const agora = new Date();
      await TokenRecuperacaoSenha.update(
        { usadoEm: agora },
        { where: { usuarioId: usuario.id, usadoEm: null } }
      );

      const codigo = gerarCodigoRecuperacao();
      const expiraEm = new Date(Date.now() + EXPIRACAO_RECUPERACAO_MS);

      await TokenRecuperacaoSenha.create({
        usuarioId: usuario.id,
        codigoHash: hashSHA256(`${usuario.id}:${codigo}`),
        ipSolicitacao: obterIp(req),
        expiraEm
      });

      const envio = await enviarEmailRecuperacaoSenha({ email, nome: usuario.nome, codigo });
      await this.registrarLog({
        usuarioId: usuario.id,
        evento: 'recuperacao_solicitada',
        emailInformado: email,
        req,
        detalhes: envio.enviado ? 'Código enviado por e-mail' : 'Código gerado (SMTP não configurado)'
      });

      if (process.env.NODE_ENV !== 'production' && process.env.DEV_EXPOSE_RECOVERY_CODE === 'true') {
        resposta.previewEntrega = { codigo, expiraEm: expiraEm.toISOString() };
      }
    }

    return resposta;
  }

  async redefinirSenha(dados, req) {
    const email = validarEmail(dados?.email);
    const codigo = String(dados?.codigo || '').replace(/\D/g, '');
    const novaSenha = String(dados?.novaSenha || '');
    const confirmarSenha = String(dados?.confirmarSenha ?? novaSenha);

    if (!email || codigo.length !== 6) {
      throw criarErroHttp(400, 'Informe o e-mail e o código de 6 dígitos.');
    }
    if (novaSenha !== confirmarSenha) {
      throw criarErroHttp(400, 'A confirmação da nova senha não confere.');
    }
    const forca = avaliarForcaSenha(novaSenha);
    if (!forca.valida) throw criarErroHttp(400, `Senha fraca: ${forca.erros.join(', ')}.`);

    const usuario = await Usuario.findOne({ where: { email, ativo: true } });
    if (!usuario) throw criarErroHttp(400, 'Código inválido ou expirado.');

    const tokenRegistro = await TokenRecuperacaoSenha.findOne({
      where: {
        usuarioId: usuario.id,
        usadoEm: null,
        expiraEm: { [Op.gt]: new Date() }
      },
      order: [['criadoEm', 'DESC']]
    });

    if (!tokenRegistro) throw criarErroHttp(400, 'Código inválido ou expirado.');

    const hashTentativa = hashSHA256(`${usuario.id}:${codigo}`);
    if (!compararHashSeguro(tokenRegistro.codigoHash, hashTentativa)) {
      const tentativas = (Number(tokenRegistro.tentativas) || 0) + 1;
      await tokenRegistro.update(
        tentativas >= MAX_TENTATIVAS_CODIGO ? { tentativas, usadoEm: new Date() } : { tentativas }
      );
      throw criarErroHttp(400, 'Código inválido ou expirado.');
    }

    const agora = new Date();
    await tokenRegistro.update({ usadoEm: agora });
    await usuario.update({
      senha: await hashSenha(novaSenha),
      senhaAlteradaEm: agora,
      tentativasFalhas: 0,
      bloqueadoAte: null,
      online: false,
      estadoPresenca: 'offline',
      alteracao: agora
    });
    await SessaoUsuario.update(
      { revogadaEm: agora },
      { where: { usuarioId: usuario.id, revogadaEm: null } }
    );

    await this.registrarLog({
      usuarioId: usuario.id,
      evento: 'senha_redefinida',
      emailInformado: usuario.email,
      req,
      detalhes: 'Senha redefinida e sessões anteriores revogadas'
    });

    return {
      ok: true,
      message: 'Senha redefinida com sucesso! Faça login com a nova senha.'
    };
  }

  async atualizarPerfil(usuario, dados, req) {
    const atualizacoes = {};

    if (dados?.nome !== undefined) {
      const nome = String(dados.nome || '').trim().slice(0, 120);
      if (nome.length < 2) throw criarErroHttp(400, 'Nome completo deve ter ao menos 2 caracteres.');
      atualizacoes.nome = nome;
    }

    if (dados?.login !== undefined || dados?.username !== undefined) {
      const login = validarUsername(dados.login ?? dados.username);
      if (!login) throw criarErroHttp(400, 'Login/username inválido.');
      const duplicado = await Usuario.findOne({
        where: { login, id: { [Op.ne]: usuario.id } }
      });
      if (duplicado) throw criarErroHttp(409, 'Este login (@) já está em uso.');
      atualizacoes.login = login;
    }

    if (dados?.email !== undefined) {
      const email = validarEmail(dados.email);
      if (!email) throw criarErroHttp(400, 'E-mail inválido.');
      const duplicado = await Usuario.findOne({
        where: { email, id: { [Op.ne]: usuario.id } }
      });
      if (duplicado) throw criarErroHttp(409, 'Este e-mail já está em uso.');
      if (email !== usuario.email) {
        atualizacoes.email = email;
        atualizacoes.emailVerificado = false;
      }
    }

    if (dados?.bio !== undefined) {
      atualizacoes.bio = String(dados.bio || '').trim().slice(0, 400);
    }

    if (dados?.fotoPerfil !== undefined) {
      const fotoRes = sanitizarFotoPerfil(dados.fotoPerfil);
      if (!fotoRes.ok) throw criarErroHttp(400, fotoRes.erro);
      atualizacoes.fotoPerfil = fotoRes.valor;
    }

    atualizacoes.alteracao = new Date();
    await usuario.update(atualizacoes);

    const camposLog = Object.keys(atualizacoes).filter((c) => c !== 'alteracao');
    await this.registrarLog({
      usuarioId: usuario.id,
      evento: 'perfil_atualizado',
      emailInformado: usuario.email,
      req,
      detalhes: `Campos: ${camposLog.join(', ') || 'nenhum'}`
    });

    return serializarUsuario(usuario, { incluirEmail: true, incluirSeguranca: true });
  }

  async alterarSenha(usuario, sessaoAtual, dados, req) {
    const senhaAtual = String(dados?.senhaAtual || '');
    const novaSenha = String(dados?.novaSenha || '');
    const confirmarSenha = String(dados?.confirmarSenha || '');
    const encerrarOutrasSessoes = dados?.encerrarOutrasSessoes !== false;

    if (!senhaAtual || !novaSenha || !confirmarSenha) {
      throw criarErroHttp(400, 'Preencha todos os campos de senha.');
    }

    const comCred = await Usuario.scope('comCredenciais').findByPk(usuario.id);
    const confere = await verificarSenha(senhaAtual, comCred?.senha);
    if (!confere) {
      await this.registrarLog({
        usuarioId: usuario.id,
        evento: 'senha_alteracao_falha',
        emailInformado: usuario.email,
        req,
        detalhes: 'Senha atual incorreta'
      });
      throw criarErroHttp(401, 'A senha atual informada está incorreta.');
    }

    if (novaSenha === senhaAtual) {
      throw criarErroHttp(400, 'A nova senha deve ser diferente da atual.');
    }
    if (novaSenha !== confirmarSenha) {
      throw criarErroHttp(400, 'A confirmação da nova senha não confere.');
    }
    const forca = avaliarForcaSenha(novaSenha);
    if (!forca.valida) throw criarErroHttp(400, `Senha fraca: ${forca.erros.join(', ')}.`);

    const agora = new Date();
    await comCred.update({
      senha: await hashSenha(novaSenha),
      senhaAlteradaEm: agora,
      alteracao: agora
    });

    let sessoesRevogadas = 0;
    if (encerrarOutrasSessoes) {
      const [qtd] = await SessaoUsuario.update(
        { revogadaEm: agora },
        {
          where: {
            usuarioId: usuario.id,
            id: { [Op.ne]: sessaoAtual.id },
            revogadaEm: null
          }
        }
      );
      sessoesRevogadas = qtd;
    }

    await this.registrarLog({
      usuarioId: usuario.id,
      evento: 'senha_alterada',
      emailInformado: usuario.email,
      req,
      detalhes: encerrarOutrasSessoes
        ? `Senha alterada (${sessoesRevogadas} sessão(ões) encerrada(s))`
        : 'Senha alterada'
    });

    return {
      sessoesRevogadas,
      usuario: serializarUsuario(comCred, { incluirEmail: true, incluirSeguranca: true })
    };
  }

  async heartbeat(usuario, sessao, estadoRaw) {
    const validos = new Set(['online', 'ausente', 'offline']);
    const estado = validos.has(String(estadoRaw || '').toLowerCase())
      ? String(estadoRaw).toLowerCase()
      : 'online';
    const agora = new Date();
    await usuario.update({
      ultimoAcesso: agora,
      online: estado !== 'offline',
      estadoPresenca: estado
    });
    await sessao.update({ ultimoUso: agora });
    const serializado = serializarUsuario(usuario);
    return {
      online: serializado.online,
      statusOnline: serializado.statusOnline,
      ultimoAcesso: agora.toISOString()
    };
  }

  async listarSessoes(usuarioId, sessaoAtualId) {
    const sessoes = await SessaoUsuario.findAll({
      where: {
        usuarioId,
        revogadaEm: null,
        expiraEm: { [Op.gt]: new Date() }
      },
      order: [['ultimoUso', 'DESC']]
    });
    return sessoes.map((s) => ({
      id: s.id,
      dispositivo: s.dispositivo,
      ip: s.ip,
      lembrarMe: s.lembrarMe,
      criadaEm: s.criadaEm,
      ultimoUso: s.ultimoUso,
      expiraEm: s.expiraEm,
      atual: String(s.id) === String(sessaoAtualId)
    }));
  }

  async revogarSessao(usuario, sessionId, req) {
    const sessao = await SessaoUsuario.findOne({
      where: { id: sessionId, usuarioId: usuario.id, revogadaEm: null }
    });
    if (!sessao) throw criarErroHttp(404, 'Sessão não encontrada.');
    await sessao.update({ revogadaEm: new Date() });
    await this.registrarLog({
      usuarioId: usuario.id,
      evento: 'sessao_revogada',
      emailInformado: usuario.email,
      req,
      detalhes: `Sessão revogada: ${sessao.dispositivo || 'dispositivo'}`
    });
  }

  async revogarOutrasSessoes(usuario, sessaoAtualId, req) {
    const [revogadas] = await SessaoUsuario.update(
      { revogadaEm: new Date() },
      {
        where: {
          usuarioId: usuario.id,
          id: { [Op.ne]: sessaoAtualId },
          revogadaEm: null
        }
      }
    );
    await this.registrarLog({
      usuarioId: usuario.id,
      evento: 'sessoes_revogadas',
      emailInformado: usuario.email,
      req,
      detalhes: `${revogadas} outra(s) sessão(ões) encerrada(s)`
    });
    return revogadas;
  }

  async listarLogsSeguranca(usuarioId, limite = 25) {
    return LogSeguranca.findAll({
      where: { usuarioId },
      order: [['criadoEm', 'DESC']],
      limit: limite,
      attributes: ['id', 'evento', 'dispositivo', 'ip', 'detalhes', 'criadoEm']
    });
  }

  async listarUsuariosOnline(usuarioAtualId) {
    const usuarios = await Usuario.findAll({
      where: { ativo: true },
      order: [['nome', 'ASC']]
    });

    const lista = usuarios
      .map((u) => ({
        ...serializarUsuario(u, { incluirEmail: String(u.id) === String(usuarioAtualId) }),
        voce: String(u.id) === String(usuarioAtualId)
      }))
      .sort((a, b) => {
        const peso = { online: 0, ausente: 1, offline: 2 };
        const diff = (peso[a.statusOnline] ?? 2) - (peso[b.statusOnline] ?? 2);
        if (diff !== 0) return diff;
        return a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' });
      });

    const online = lista.filter((u) => u.statusOnline === 'online').length;
    const ausente = lista.filter((u) => u.statusOnline === 'ausente').length;

    return {
      usuarios: lista,
      resumo: {
        total: lista.length,
        online,
        ausente,
        offline: lista.length - online - ausente
      }
    };
  }
}

export default new AuthService();