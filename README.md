## Observação de conexão nos models

Em `models/Diario.js` e `models/Etiquetas.js`, ajuste o import `../config/db.js` para o mesmo caminho usado em `Agenda.js` no seu projeto backend.

## Registro de rotas no seu `routes/index.js`

```js
import diarioRoutes from "./diarioRoutes.js";
import etiquetasRoutes from "./etiquetasRoutes.js";

app.use(express.json(), diarioRoutes, etiquetasRoutes);
```
# Backend — Módulo Cuidados Pessoais

Estrutura completa em Node.js, Express e Sequelize seguindo o mesmo padrão dos módulos existentes (`Diario`, `Configuracao`, `Auth`).

## Arquivos criados

- `models/Habito.js` — Tabela `cuidados_habitos`
- `models/HabitoRegistro.js` — Tabela `cuidados_habitos_registros`
- `models/Refeicao.js` — Tabela `cuidados_refeicoes` (café da manhã, almoço e jantar)
- `models/Exercicio.js` — Tabela `cuidados_exercicios`
- `models/CronogramaExercicio.js` — Tabela `cuidados_cronograma_exercicios`
- `models/MonitoramentoSono.js` — Tabela `cuidados_sono`
- `models/MonitoramentoPeso.js` — Tabela `cuidados_peso`
- `models/CicloMenstrual.js` — Tabela `cuidados_ciclos_menstruais`
- `models/Medicamento.js` — Tabela `cuidados_medicamentos`
- `models/MedicamentoRegistro.js` — Tabela `cuidados_medicamentos_registros`
- `models/associacoes.js` — Atualizado com relacionamentos e exports
- `servicos/cuidadosPessoaisService.js` — Regras de negócio, cálculo de sequência de hábitos, saldo calórico e previsão média de ciclo menstrual
- `controllers/cuidadosPessoaisController.js` — Handlers Express com tratamento via `next(erro)`
- `routes/cuidadosPessoaisRoutes.js` — Rotas `/cuidados-pessoais/*` protegidas por `autenticar`
- `migrations/20261229000001-create-cuidados-pessoais-tables.js` — Migration Sequelize CLI
- `sql/create_cuidados_pessoais_tables.sql` — DDL PostgreSQL / ANSI SQL
- `sql/create_cuidados_pessoais_tables.mysql.sql` — DDL MySQL / MariaDB

## Registro no `routes/index.js` ou `rotas/index.js`

```js
import cuidadosPessoaisRoutes from "../routes/cuidadosPessoaisRoutes.js";

app.use(express.json(), cuidadosPessoaisRoutes);
```

Todas as rotas exigem sessão autenticada (`autenticar`) e filtram registros estritamente por `req.usuario.id`.
