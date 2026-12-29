import express from 'express';
import AuthController from '../controllers/authController.js';
import { autenticar, autenticarOpcional, criarRateLimiter } from '../middlewares/authMiddleware.js';

const routes = express.Router();

const limitarLogin = criarRateLimiter({
  max: 15,
  janelaMs: 15 * 60 * 1000,
  mensagem: 'Muitas tentativas de login a partir deste endereço. Aguarde 15 minutos.'
});
const limitarCadastro = criarRateLimiter({
  max: 10,
  janelaMs: 60 * 60 * 1000,
  mensagem: 'Limite temporário de cadastros atingido. Tente novamente mais tarde.'
});
const limitarRecuperacao = criarRateLimiter({
  max: 8,
  janelaMs: 15 * 60 * 1000,
  mensagem: 'Muitas solicitações de recuperação de senha. Aguarde 15 minutos.'
});

routes
  // Rotas públicas
  .post('/auth/register', limitarCadastro, AuthController.cadastrar)
  .post('/auth/login', limitarLogin, AuthController.login)
  .post('/auth/logout', AuthController.logout)
  .post('/auth/forgot-password', limitarRecuperacao, AuthController.solicitarRecuperacao)
  .post('/auth/reset-password', limitarRecuperacao, AuthController.redefinirSenha)

  // Rotas autenticadas (perfil, senha, foto, presença e segurança)
  .get('/auth/me', autenticarOpcional, AuthController.meuPerfil)
  .put('/auth/me', autenticar, AuthController.atualizarPerfil)
  .put('/auth/me/avatar', autenticar, AuthController.atualizarFoto)
  .delete('/auth/me/avatar', autenticar, AuthController.removerFoto)
  .put('/auth/me/password', autenticar, AuthController.alterarSenha)
  .post('/auth/heartbeat', autenticar, AuthController.heartbeat)
  .get('/auth/sessions', autenticar, AuthController.listarSessoes)
  .delete('/auth/sessions/:sessionId', autenticar, AuthController.revogarSessao)
  .delete('/auth/sessions', autenticar, AuthController.revogarOutrasSessoes)
  .get('/auth/security-logs', autenticar, AuthController.listarLogsSeguranca)
  .get('/usuarios/online', autenticar, AuthController.listarUsuariosOnline);

export default routes;
