import Agenda from "./Agenda.js";
import Area from "./Area.js";
import Catalogo from "./Catalogo.js";
import Curso from "./Curso.js";
import Conta from "./Conta.js";
import Categoria from "./Categoria.js";
import Contatos from "./Contatos.js";
import Clima from "./Clima.js";
import ClimaDaily from "./ClimaDaily.js";
import ClimaDailyUnits from "./ClimaDailyUnits.js";
import ClimaCurrent from "./ClimaCurrent.js";
import ClimaCurrentUnits from "./ClimaCurrentUnits.js";
import Diario from "./Diario.js";
import Episodio from "./Episodio.js";
import Etiquetas from "./Etiquetas.js";
import Grupos from "./Grupo.js";
import Status from "./Status.js";
import Plataforma from "./Plataforma.js";
import Tarefas from "./Tarefa.js";
import Tipo from "./Tipo.js";
import Transacao from "./Transacao.js";
import Temporada from "./Temporada.js";
import Usuario from "./Usuario.js";
import SessaoUsuario from "./SessaoUsuario.js";
import TokenRecuperacaoSenha from "./TokenRecuperacaoSenha.js";
import LogSeguranca from "./LogSeguranca.js";
import Configuracao from "./Configuracao.js";
import Habito from "./Habito.js";
import HabitoRegistro from "./HabitoRegistro.js";
import Refeicao from "./Refeicao.js";
import RefeicaoPadrao from "./refeicaoPadraoModel.js";
import Exercicio from "./Exercicio.js";
import CronogramaExercicio from "./CronogramaExercicio.js";
import MonitoramentoSono from "./MonitoramentoSono.js";
import MonitoramentoPeso from "./MonitoramentoPeso.js";
import MonitoramentoPassos from "./MonitoramentoPassos.js"
import CicloMenstrual from "./CicloMenstrual.js";
import Medicamento from "./Medicamento.js";
import MedicamentoRegistro from "./MedicamentoRegistro.js";
import Unidades from "./Unidade.js";

// Relacionamentos
Agenda.belongsTo(Categoria, { foreignKey: "categoriaId", as: "Categoria" });
Agenda.belongsTo(Status, { foreignKey: "statusId", as: "Status" });
Agenda.belongsTo(Tipo, { foreignKey: "tipoId", as: "Tipo" });
Agenda.belongsToMany(Contatos, { through: "AgendaContatos", as: "Contatos", foreignKey: "agendaId", otherKey: "contatoId" });
Contatos.belongsToMany(Agenda, { through: "AgendaContatos", as: "Agenda", foreignKey: "contatoId", otherKey: "agendaId" });
Catalogo.belongsTo(Tipo, { foreignKey: "tipoId", as: "Tipo" });
Catalogo.belongsTo(Status, { foreignKey: "statusId", as: "Status" });
Catalogo.belongsTo(Plataforma, { foreignKey: "plataformaId", as: "Plataforma" });
Curso.belongsTo(Plataforma, { foreignKey: "plataformaId", as: "Plataforma" });
Curso.belongsTo(Area, { foreignKey: "areaId", as: "Area" });
Curso.belongsTo(Status, { foreignKey: "statusId", as: "Status" });
ClimaDaily.belongsTo(Clima, { foreignKey: "climaId" });
ClimaDailyUnits.belongsTo(Clima, { foreignKey: "climaId" });
ClimaCurrent.belongsTo(Clima, { foreignKey: "climaId" });
ClimaCurrentUnits.belongsTo(Clima, { foreignKey: "climaId" });
// Corrigido: ambos os lados da associação N:N usam a tabela intermediária 'diario_entradas_etiquetas'
Diario.belongsToMany(Etiquetas, {
  through: "diario_entradas_etiquetas",
  foreignKey: "entrada_id",
  otherKey: "etiqueta_id",
  as: "etiquetas",
  timestamps: false
});
Episodio.belongsTo(Temporada, { foreignKey: "temporadaId", as: "Temporada" });
Etiquetas.belongsToMany(Diario, {
  through: "diario_entradas_etiquetas",
  foreignKey: "etiqueta_id",
  otherKey: "entrada_id",
  as: "diario",
  timestamps: false
});
Transacao.belongsTo(Conta, { foreignKey: "contaOrigemId", as: "ContaOrigem" });
Transacao.belongsTo(Conta, { foreignKey: "contaDestinoId", as: "ContaDestino" });
Transacao.belongsTo(Categoria, { foreignKey: "categoriaId", as: "Categoria" });
Temporada.belongsTo(Catalogo, { foreignKey: "tituloId", as: "Catalogo" });
Tarefas.belongsTo(Grupos, { foreignKey: "grupoId", as: "Grupo" });
Contatos.belongsTo(Grupos, { foreignKey: "grupoId", as: "Grupo" });
Tipo.hasMany(Agenda, { foreignKey: "tipoId" });
Tipo.hasMany(Catalogo, { foreignKey: "tipoId" });
Status.hasMany(Agenda, { foreignKey: "statusId" });
Status.hasMany(Catalogo, { foreignKey: "statusId" });
Status.hasMany(Curso, { foreignKey: "statusId" });
Plataforma.hasMany(Catalogo, { foreignKey: "plataformaId" });
Plataforma.hasMany(Curso, { foreignKey: "plataformaId" });
Area.hasMany(Curso, { foreignKey: "areaId" });
Conta.hasMany(Transacao, { foreignKey: "contaOrigemId", as: "ContaOrigem" });
Conta.hasMany(Transacao, { foreignKey: "contaDestinoId", as: "ContaDestino" });
Categoria.hasMany(Agenda, { foreignKey: "categoriaId" });
Categoria.hasMany(Transacao, { foreignKey: "categoriaId" });
Clima.hasOne(ClimaCurrent, { foreignKey: "climaId", as: "ClimaCurrent" });
Clima.hasOne(ClimaCurrentUnits, { foreignKey: "climaId", as: "ClimaCurrentUnits" });
Clima.hasMany(ClimaDaily, { foreignKey: "climaId", as: "ClimaDaily" });
Clima.hasOne(ClimaDailyUnits, { foreignKey: "climaId", as: "ClimaDailyUnits" });
Catalogo.hasMany(Temporada, { foreignKey: "tituloId", as: "listaTemporadas", onDelete: "CASCADE" });
Temporada.hasMany(Episodio, { foreignKey: "temporadaId", as: "listaEpisodios", onDelete: "CASCADE" });
//Contatos.hasMany(Agenda, { foreignKey: "contatosIds", as: "Agenda" });
Grupos.hasMany(Tarefas, { foreignKey: "grupoId", as: "Tarefas" });
Grupos.hasMany(Contatos, { foreignKey: "grupoId", as: "Contatos" });

// Relacionamentos de Autenticação e Segurança
Usuario.hasMany(SessaoUsuario, { foreignKey: "usuarioId", as: "Sessoes", onDelete: "CASCADE" });
SessaoUsuario.belongsTo(Usuario, { foreignKey: "usuarioId", as: "Usuario" });

Usuario.hasMany(TokenRecuperacaoSenha, { foreignKey: "usuarioId", as: "TokensRecuperacao", onDelete: "CASCADE" });
TokenRecuperacaoSenha.belongsTo(Usuario, { foreignKey: "usuarioId", as: "Usuario" });

Usuario.hasMany(LogSeguranca, { foreignKey: "usuarioId", as: "LogsSeguranca", onDelete: "SET NULL" });
LogSeguranca.belongsTo(Usuario, { foreignKey: "usuarioId", as: "Usuario" });

Usuario.hasOne(Configuracao, { foreignKey: "usuarioId", as: "Configuracao", onDelete: "CASCADE" });
Configuracao.belongsTo(Usuario, { foreignKey: "usuarioId", as: "Usuario" });

// Relacionamentos do módulo Cuidados Pessoais
Usuario.hasMany(Habito, { foreignKey: "usuarioId", as: "Habitos", onDelete: "CASCADE" });
Habito.belongsTo(Usuario, { foreignKey: "usuarioId", as: "Usuario" });
Habito.hasMany(HabitoRegistro, { foreignKey: "habitoId", as: "Registros", onDelete: "CASCADE" });
HabitoRegistro.belongsTo(Habito, { foreignKey: "habitoId", as: "Habito" });
HabitoRegistro.belongsTo(Usuario, { foreignKey: "usuarioId", as: "Usuario" });

Usuario.hasMany(RefeicaoPadrao, { foreignKey: "usuarioId", as: "RefeicaoPadrao", onDelete: "CASCADE" });
RefeicaoPadrao.belongsTo(Usuario, { foreignKey: "usuarioId", as: "Usuario" });
RefeicaoPadrao.belongsTo(Unidades, { foreignKey: "unidadeId", as: "Unidade" });
Unidades.hasMany(RefeicaoPadrao, { foreignKey: "unidadeId", as: "RefeicaoPadrao" });

Usuario.hasMany(Refeicao, { foreignKey: "usuarioId", as: "Refeicoes", onDelete: "CASCADE" });
Refeicao.belongsTo(Usuario, { foreignKey: "usuarioId", as: "Usuario" });
Refeicao.belongsTo(Unidades, { foreignKey: "unidadeId", as: "Unidade" });
Unidades.hasMany(Refeicao, { foreignKey: "unidadeId", as: "Refeicoes" });

Usuario.hasMany(Exercicio, { foreignKey: "usuarioId", as: "Exercicios", onDelete: "CASCADE" });
Exercicio.belongsTo(Usuario, { foreignKey: "usuarioId", as: "Usuario" });

Usuario.hasMany(CronogramaExercicio, { foreignKey: "usuarioId", as: "CronogramaExercicios", onDelete: "CASCADE" });
CronogramaExercicio.belongsTo(Usuario, { foreignKey: "usuarioId", as: "Usuario" });

Usuario.hasMany(MonitoramentoSono, { foreignKey: "usuarioId", as: "RegistrosSono", onDelete: "CASCADE" });
MonitoramentoSono.belongsTo(Usuario, { foreignKey: "usuarioId", as: "Usuario" });

Usuario.hasMany(MonitoramentoPeso, { foreignKey: "usuarioId", as: "RegistrosPeso", onDelete: "CASCADE" });
MonitoramentoPeso.belongsTo(Usuario, { foreignKey: "usuarioId", as: "Usuario" });

Usuario.hasMany(MonitoramentoPassos, { foreignKey: "usuarioId", as: "RegistrosPasso", onDelete: "CASCADE" });
MonitoramentoPassos.belongsTo(Usuario, { foreignKey: "usuarioId", as: "Usuario" });

Usuario.hasMany(CicloMenstrual, { foreignKey: "usuarioId", as: "CiclosMenstruais", onDelete: "CASCADE" });
CicloMenstrual.belongsTo(Usuario, { foreignKey: "usuarioId", as: "Usuario" });

Usuario.hasMany(Medicamento, { foreignKey: "usuarioId", as: "Medicamentos", onDelete: "CASCADE" });
Medicamento.belongsTo(Usuario, { foreignKey: "usuarioId", as: "Usuario" });
Medicamento.hasMany(MedicamentoRegistro, { foreignKey: "medicamentoId", as: "Registros", onDelete: "CASCADE" });
MedicamentoRegistro.belongsTo(Medicamento, { foreignKey: "medicamentoId", as: "Medicamento" });
MedicamentoRegistro.belongsTo(Usuario, { foreignKey: "usuarioId", as: "Usuario" });

export {
  Agenda,
  Area,
  Catalogo,
  Categoria,
  Clima,
  ClimaCurrent,
  ClimaCurrentUnits,
  ClimaDaily,
  ClimaDailyUnits,
  Contatos,
  Curso,
  Conta,
  Diario,
  Etiquetas,
  Episodio,
  Grupos,
  Plataforma,
  Status,
  Tarefas,
  Tipo,
  Transacao,
  Temporada,
  Usuario,
  SessaoUsuario,
  TokenRecuperacaoSenha,
  LogSeguranca,
  Configuracao,
  Habito,
  HabitoRegistro,
  Refeicao,
  RefeicaoPadrao,
  Exercicio,
  CronogramaExercicio,
  MonitoramentoSono,
  MonitoramentoPeso,
  MonitoramentoPassos,
  CicloMenstrual,
  Medicamento,
  MedicamentoRegistro,
  Unidades,
};
