# Backend — Módulo de Login, Usuários, Segurança e Presença Online

Arquivos separados e **alinhados ao seu `models/Usuario.js` existente** (`../config/dbConexao.js`, `id: INTEGER`, `login`, `nome`, `email`, `senha`, `ativo`, `cadastro`, `alteracao`, `timestamps: false`).

## Ajustes feitos com base no seu model

- **Import de conexão:** todos os 4 models usam `import sequelize from "../config/dbConexao.js";`.
- **Chave estrangeira compatível:** `sessoes_usuario`, `tokens_recuperacao_senha` e `logs_seguranca` usam `INTEGER` / `INT` em `usuario_id` (evitando erro de FK incompatível com `usuarios.id`).
- **Campos originais preservados:** `login`, `nome`, `email`, `senha`, `ativo`, `cadastro` e `alteracao` foram mantidos intactos (`alteracao` é atualizado explicitamente no `authService.js`).
- **Correção de mensagem de validação:** em `ativo`, a mensagem `"Assistido é obrigatório"` foi corrigida para `"Status ativo é obrigatório"`.
- **Segurança no `senha`:** `defaultScope` oculta o campo `senha` em todas as consultas padrão; `Usuario.scope("comCredenciais")` é usado apenas durante login e troca de senha.
- **Compatibilidade `login` / `username`:** a API aceita ambos ao cadastrar/editar e retorna ambos na resposta para compatibilidade total com o frontend e com o restante do seu backend.
- **Migration incremental:** `migrations/20261228000001-create-auth-tables.js` e os scripts SQL fazem `ALTER TABLE usuarios` sem apagar registros existentes.

> **Importante sobre senhas antigas:** se já existir algum usuário salvo com senha em texto puro na tabela `usuarios`, converta-a com `hashSenha()` de `utils/seguranca.js` (formato `scrypt$...`) antes de testar o login com esse registro.

## Como Ajustar Usuário já Existentes
- Dentro da pasta do seu backend, escolha uma das 3 opções:
1. Apenas gerar o hash (sem conectar ao banco) e colar no SQL:
```
node scripts/definirSenhaUsuario.js --gerar
```
-  Depois atualize o usuário no banco:
```SQL
UPDATE usuarios SET senha = 'HASH_GERADO_AQUI', alteracao = CURRENT_TIMESTAMP WHERE email = 'seu@email.com';
```
2. Atualizar um usuário específico direto pelo Sequelize:
```Bash
node scripts/definirSenhaUsuario.js --email seu@email.com
```
3. Converter automaticamente senhas antigas em texto puro (somente as que ainda não começam com scrypt$):
```Bash
node scripts/definirSenhaUsuario.js --migrar
```

## Arquivos em `backend/`

- `models/Usuario.js` — Seu model original estendido com `bio`, `foto_perfil`, `role`, `email_verificado`, `online`, `estado_presenca`, `ultimo_acesso`, `ultimo_login`, `senha_alterada_em`, `tentativas_falhas` e `bloqueado_ate`.
- `models/SessaoUsuario.js` — Tabela `sessoes_usuario`.
- `models/TokenRecuperacaoSenha.js` — Tabela `tokens_recuperacao_senha`.
- `models/LogSeguranca.js` — Tabela `logs_seguranca`.
- `models/associacoes.js` — Associações completas atualizadas.
- `utils/seguranca.js` — `scrypt`, `timingSafeEqual`, validação de imagem por magic bytes (bloqueia SVG), força de senha e cálculo real de presença online.
- `middlewares/authMiddleware.js` — `autenticar`, `autorizarRole` e `criarRateLimiter`.
- `servicos/emailService.js` — Envio opcional via SMTP (`nodemailer`).
- `servicos/authService.js` — Cadastro, login com bloqueio após 5 falhas, logout, recuperação em 2 etapas, edição de perfil/foto/senha, heartbeat, sessões e usuários online.
- `controllers/authController.js` — Controller Express.
- `routes/authRoutes.js` — Rotas `/auth/*` e `/usuarios/online`.
- `migrations/20261228000001-create-auth-tables.js` — Migration incremental Sequelize CLI.
- `sql/create_auth_tables.sql` — Script PostgreSQL (`ALTER TABLE usuarios` + novas tabelas).
- `sql/create_auth_tables.mysql.sql` — Script MySQL / MariaDB (`ALTER TABLE usuarios` + novas tabelas).

## Como registrar no seu `routes/index.js` / `server.js`

```js
import express from 'express';
import cookieParser from 'cookie-parser';
import authRoutes from './routes/authRoutes.js';

app.set('trust proxy', 1);
app.use(express.json({ limit: '5mb' }));
app.use(cookieParser());
app.use('/api', authRoutes);
```