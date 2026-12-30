import { Op } from "sequelize";
import {
  Habito,
  HabitoRegistro,
  Refeicao,
  Exercicio,
  CronogramaExercicio,
  MonitoramentoSono,
  MonitoramentoPeso,
  CicloMenstrual,
  Medicamento,
  MedicamentoRegistro,
  Unidades
} from "../models/associacoes.js";

const REFEICOES_VALIDAS = new Set(["cafe_manha", "almoco", "jantar"]);
const INTENSIDADES_VALIDAS = new Set(["leve", "moderada", "intensa"]);
const QUALIDADES_SONO = new Set(["otimo", "bom", "regular", "ruim"]);
const FLUXOS_VALIDOS = new Set(["leve", "moderado", "intenso"]);
const STATUS_MED_VALIDOS = new Set(["tomado", "pulado"]);

function criarErroHttp(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function validarDataISO(valor, campo = "data") {
  const texto = String(valor || "").trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
    throw criarErroHttp(400, `Informe uma ${campo} válida no formato AAAA-MM-DD.`);
  }
  return texto;
}

function sanitizarHorario(valor) {
  if (valor === null || valor === undefined || valor === "") return null;
  const texto = String(valor).trim();
  return /^\d{2}:\d{2}$/.test(texto) ? texto : null;
}

function calcularDiasEntre(dataA, dataB) {
  const a = new Date(`${dataA}T00:00:00Z`);
  const b = new Date(`${dataB}T00:00:00Z`);
  return Math.round((b - a) / 86400000);
}

function somarDias(dataISO, dias) {
  const d = new Date(`${dataISO}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

function obterHojeISO() {
  return new Date().toISOString().slice(0, 10);
}

function calcularSequenciaHabito(datasConcluidas, dataReferencia) {
  const conjunto = new Set(datasConcluidas);
  let atual = conjunto.has(dataReferencia)
    ? dataReferencia
    : somarDias(dataReferencia, -1);
  let sequencia = 0;

  while (conjunto.has(atual)) {
    sequencia++;
    atual = somarDias(atual, -1);
  }
  return sequencia;
}

class CuidadosPessoaisService {
  // ---------------- VISÃO GERAL / RESUMO ----------------
  async obterResumo(usuarioId, dataRef) {
    const data = dataRef ? validarDataISO(dataRef) : obterHojeISO();
    const inicio7 = somarDias(data, -6);
    const inicio14 = somarDias(data, -13);

    const criarIncludeUnidade = () => [{ model: Unidades, as: "Unidade", required: false }];
    const [
      habitos,
      registrosHabito,
      refeicoesHoje,
      todasRefeicoes,
      exerciciosHoje,
      exerciciosSemana,
      todosExercicios,
      cronograma,
      sonoRecente,
      todosSono,
      pesosRecentes,
      ciclos,
      medicamentos,
      registrosMedHoje,
      todosRegistrosMed
    ] = await Promise.all([
      Habito.findAll({ where: { usuarioId, ativo: true }, order: [["id", "ASC"]] }),
      HabitoRegistro.findAll({
        where: { usuarioId, concluido: true, data: { [Op.gte]: somarDias(data, -60), [Op.lte]: data } }
      }),
      Refeicao.findAll({
        where: { usuarioId, data },
        include: criarIncludeUnidade(),
        order: [["tipoRefeicao", "ASC"], ["horario", "ASC"], ["id", "ASC"]]
      }),
      Refeicao.findAll({
        where: { usuarioId },
        include: criarIncludeUnidade(),
        order: [["data", "DESC"], ["id", "DESC"]],
        limit: 100
      }),
      Exercicio.findAll({ where: { usuarioId, data }, order: [["id", "DESC"]] }),
      Exercicio.findAll({ where: { usuarioId, data: { [Op.gte]: inicio7, [Op.lte]: data } }, order: [["data", "ASC"]] }),
      Exercicio.findAll({ where: { usuarioId }, order: [["data", "DESC"], ["id", "DESC"]], limit: 50 }),
      CronogramaExercicio.findAll({ where: { usuarioId, ativo: true }, order: [["diaSemana", "ASC"], ["horario", "ASC"], ["id", "ASC"]] }),
      MonitoramentoSono.findAll({ where: { usuarioId, data: { [Op.gte]: inicio14, [Op.lte]: data } }, order: [["data", "ASC"]] }),
      MonitoramentoSono.findAll({ where: { usuarioId }, order: [["data", "DESC"]], limit: 30 }),
      MonitoramentoPeso.findAll({ where: { usuarioId }, order: [["data", "DESC"], ["id", "DESC"]], limit: 20 }),
      CicloMenstrual.findAll({ where: { usuarioId }, order: [["dataInicio", "DESC"]] }),
      Medicamento.findAll({ where: { usuarioId }, order: [["ativo", "DESC"], ["nome", "ASC"]] }),
      MedicamentoRegistro.findAll({ where: { usuarioId, data }, order: [["registradoEm", "DESC"]] }),
      MedicamentoRegistro.findAll({ where: { usuarioId }, order: [["data", "DESC"], ["registradoEm", "DESC"]], limit: 50 })
    ]);

    const habitosComStatus = habitos.map((habito) => {
      const doHabito = registrosHabito.filter((r) => r.habitoId === habito.id).map((r) => r.data);
      const concluidosSemana = doHabito.filter((d) => d >= inicio7 && d <= data).length;
      return {
        ...habito.toJSON(),
        concluidoHoje: doHabito.includes(data),
        sequenciaAtual: calcularSequenciaHabito(doHabito, data),
        concluidosSemana
      };
    });

    const caloriasPorRefeicao = {
      cafe_manha: 0,
      almoco: 0,
      jantar: 0
    };
    refeicoesHoje.forEach((r) => {
      if (Object.prototype.hasOwnProperty.call(caloriasPorRefeicao, r.tipoRefeicao)) {
        caloriasPorRefeicao[r.tipoRefeicao] += Number(r.calorias) || 0;
      }
    });
    const totalCaloriasConsumidas =
      caloriasPorRefeicao.cafe_manha + caloriasPorRefeicao.almoco + caloriasPorRefeicao.jantar;
    const totalCaloriasGastas = exerciciosHoje.reduce((acc, e) => acc + (Number(e.caloriasGastas) || 0), 0);
    const totalMinutosExercicioDia = exerciciosHoje.reduce((acc, e) => acc + (Number(e.duracaoMinutos) || 0), 0);

    const mediaSono = sonoRecente.length
      ? Number((sonoRecente.reduce((acc, s) => acc + Number(s.horasDormidas || 0), 0) / sonoRecente.length).toFixed(1))
      : null;

    const previsaoCiclo = this.calcularPrevisaoCiclo(ciclos);

    return {
      data,
      habitos: habitosComStatus,
      refeicoesHoje,
      todasRefeicoes,
      caloriasPorRefeicao,
      totalCaloriasConsumidas,
      exerciciosHoje,
      exerciciosSemana,
      todosExercicios,
      totalCaloriasGastas,
      saldoCalorico: totalCaloriasConsumidas - totalCaloriasGastas,
      totalMinutosExercicioDia,
      cronograma,
      sonoRecente,
      todosSono,
      mediaSono,
      pesosRecentes: [...pesosRecentes].reverse(),
      ultimoPeso: pesosRecentes[0] || null,
      ciclos,
      previsaoCiclo,
      medicamentos,
      registrosMedHoje,
      todosRegistrosMed
    };
  }

  calcularPrevisaoCiclo(ciclos = []) {
    if (!ciclos.length) {
      return { mediaCicloDias: 28, proximaPrevisao: null, ultimoInicio: null };
    }
    const ordenados = [...ciclos].sort((a, b) => String(b.dataInicio).localeCompare(String(a.dataInicio)));
    const intervalos = [];
    for (let i = 0; i < ordenados.length - 1; i++) {
      const diff = calcularDiasEntre(ordenados[i + 1].dataInicio, ordenados[i].dataInicio);
      if (diff >= 18 && diff <= 45) intervalos.push(diff);
    }
    const mediaCicloDias = intervalos.length
      ? Math.round(intervalos.reduce((acc, v) => acc + v, 0) / intervalos.length)
      : 28;
    const ultimoInicio = ordenados[0].dataInicio;
    return {
      mediaCicloDias,
      ultimoInicio,
      proximaPrevisao: somarDias(ultimoInicio, mediaCicloDias)
    };
  }

  // ---------------- HÁBITOS ----------------
  async listarHabitos(usuarioId, dataRef) {
    const data = dataRef ? validarDataISO(dataRef) : obterHojeISO();
    const inicio7 = somarDias(data, -6);
    const habitos = await Habito.findAll({
      where: { usuarioId },
      order: [["ativo", "DESC"], ["id", "ASC"]]
    });
    const registros = await HabitoRegistro.findAll({
      where: { usuarioId, data: { [Op.gte]: somarDias(data, -60), [Op.lte]: data } }
    });
    return habitos.map((h) => {
      const doHabito = registros.filter((r) => r.habitoId === h.id && r.concluido);
      const datas = doHabito.map((r) => r.data);
      const historicoSemana = [];
      for (let i = 6; i >= 0; i--) {
        const d = somarDias(data, -i);
        historicoSemana.push({ data: d, concluido: datas.includes(d) });
      }
      return {
        ...h.toJSON(),
        concluidoHoje: datas.includes(data),
        sequenciaAtual: calcularSequenciaHabito(datas, data),
        concluidosSemana: datas.filter((d) => d >= inicio7 && d <= data).length,
        historicoSemana
      };
    });
  }

  async criarHabito(usuarioId, body) {
    const nome = String(body.nome || "").trim();
    if (!nome) throw criarErroHttp(400, "O nome do hábito é obrigatório.");
    const frequencia = body.frequencia === "semanal" ? "semanal" : "diario";
    const metaSemanal = Math.min(7, Math.max(1, Number(body.metaSemanal) || (frequencia === "diario" ? 7 : 3)));
    return Habito.create({
      usuarioId,
      nome,
      categoria: String(body.categoria || "Saúde").trim().slice(0, 60),
      frequencia,
      metaSemanal,
      unidade: body.unidade ? String(body.unidade).trim().slice(0, 40) : null,
      metaDiaria: body.metaDiaria !== undefined && body.metaDiaria !== "" && body.metaDiaria !== null
        ? Number(body.metaDiaria)
        : null,
      ativo: body.ativo !== undefined ? Boolean(body.ativo) : true
    });
  }

  async atualizarHabito(usuarioId, id, body) {
    const habito = await Habito.findOne({ where: { id, usuarioId } });
    if (!habito) throw criarErroHttp(404, "Hábito não encontrado.");
    const payload = {};
    if (body.nome !== undefined) {
      const nome = String(body.nome).trim();
      if (!nome) throw criarErroHttp(400, "O nome do hábito é obrigatório.");
      payload.nome = nome;
    }
    if (body.categoria !== undefined) payload.categoria = String(body.categoria || "Saúde").trim().slice(0, 60);
    if (body.frequencia !== undefined) payload.frequencia = body.frequencia === "semanal" ? "semanal" : "diario";
    if (body.metaSemanal !== undefined) {
      payload.metaSemanal = Math.min(7, Math.max(1, Number(body.metaSemanal) || 7));
    }
    if (body.unidade !== undefined) payload.unidade = body.unidade ? String(body.unidade).trim().slice(0, 40) : null;
    if (body.metaDiaria !== undefined) {
      payload.metaDiaria = body.metaDiaria === "" || body.metaDiaria === null ? null : Number(body.metaDiaria);
    }
    if (body.ativo !== undefined) payload.ativo = Boolean(body.ativo);
    await habito.update(payload);
    return habito;
  }

  async excluirHabito(usuarioId, id) {
    const habito = await Habito.findOne({ where: { id, usuarioId } });
    if (!habito) throw criarErroHttp(404, "Hábito não encontrado.");
    await habito.destroy();
  }

  async alternarCheckinHabito(usuarioId, habitoId, body) {
    const habito = await Habito.findOne({ where: { id: habitoId, usuarioId } });
    if (!habito) throw criarErroHttp(404, "Hábito não encontrado.");
    const data = validarDataISO(body.data || obterHojeISO());
    const concluido = body.concluido !== undefined ? Boolean(body.concluido) : true;
    const existente = await HabitoRegistro.findOne({ where: { habitoId: habito.id, usuarioId, data } });

    if (existente) {
      await existente.update({
        concluido,
        valor: body.valor !== undefined && body.valor !== "" ? Number(body.valor) : existente.valor,
        observacao: body.observacao !== undefined ? String(body.observacao || "").trim() : existente.observacao
      });
      return existente;
    }

    return HabitoRegistro.create({
      habitoId: habito.id,
      usuarioId,
      data,
      concluido,
      valor: body.valor !== undefined && body.valor !== "" ? Number(body.valor) : null,
      observacao: body.observacao ? String(body.observacao).trim().slice(0, 300) : null
    });
  }

  // ---------------- REFEIÇÕES ----------------
  async listarRefeicoes(usuarioId, { data, inicio, fim } = {}) {
    const where = { usuarioId };
    if (data) where.data = validarDataISO(data);
    else if (inicio || fim) {
      where.data = {};
      if (inicio) where.data[Op.gte] = validarDataISO(inicio, "data inicial");
      if (fim) where.data[Op.lte] = validarDataISO(fim, "data final");
    }
    return Refeicao.findAll({
      where,
      include: [{ model: Unidades, as: "Unidade", required: false }],
      order: [["data", "DESC"], ["tipoRefeicao", "ASC"], ["horario", "ASC"], ["id", "ASC"]]
    });
  }

  async criarRefeicao(usuarioId, body) {
    const tipoRefeicao = String(body.tipoRefeicao || "").trim();
    if (!REFEICOES_VALIDAS.has(tipoRefeicao)) {
      throw criarErroHttp(400, "Selecione uma refeição válida (café da manhã, almoço ou jantar).");
    }
    const descricao = String(body.descricao || "").trim();
    if (!descricao) throw criarErroHttp(400, "Informe a descrição da refeição.");
    const calorias = Number(body.calorias);
    if (!Number.isFinite(calorias) || calorias < 0) {
      throw criarErroHttp(400, "Informe uma quantidade válida de calorias.");
    }
    const unidadeId =
      body.unidadeId !== undefined && body.unidadeId !== null && body.unidadeId !== ""
        ? Number(body.unidadeId)
        : null;
    if (unidadeId !== null && !Number.isFinite(unidadeId)) {
      throw criarErroHttp(400, "Selecione uma unidade de medida válida.");
    }
    const quantidade =
      body.quantidade !== undefined && body.quantidade !== null && body.quantidade !== ""
        ? Number(body.quantidade)
        : 1;
    if (!Number.isFinite(quantidade) || quantidade < 0) {
      throw criarErroHttp(400, "Informe uma quantidade válida.");
    }
    const criada = await Refeicao.create({
      usuarioId,
      data: validarDataISO(body.data || obterHojeISO()),
      tipoRefeicao,
      descricao: descricao.slice(0, 255),
      calorias: Math.round(calorias),
      horario: sanitizarHorario(body.horario),
      unidadeId,
      quantidade,
      observacao: body.observacao ? String(body.observacao).trim().slice(0, 400) : null
    });
    return Refeicao.findByPk(criada.id, {
      include: [{ model: Unidades, as: "Unidade", required: false }]
    });
  }

  async atualizarRefeicao(usuarioId, id, body) {
    const item = await Refeicao.findOne({ where: { id, usuarioId } });
    if (!item) throw criarErroHttp(404, "Refeição não encontrada.");
    const payload = {};
    if (body.data !== undefined) payload.data = validarDataISO(body.data);
    if (body.tipoRefeicao !== undefined) {
      if (!REFEICOES_VALIDAS.has(body.tipoRefeicao)) throw criarErroHttp(400, "Tipo de refeição inválido.");
      payload.tipoRefeicao = body.tipoRefeicao;
    }
    if (body.descricao !== undefined) {
      const desc = String(body.descricao).trim();
      if (!desc) throw criarErroHttp(400, "A descrição é obrigatória.");
      payload.descricao = desc.slice(0, 255);
    }
    if (body.calorias !== undefined) {
      const kcal = Number(body.calorias);
      if (!Number.isFinite(kcal) || kcal < 0) throw criarErroHttp(400, "Calorias inválidas.");
      payload.calorias = Math.round(kcal);
    }
    if (body.horario !== undefined) payload.horario = sanitizarHorario(body.horario);
    if (body.unidadeId !== undefined) {
      const unidadeId =
        body.unidadeId === "" || body.unidadeId === null ? null : Number(body.unidadeId);
      if (unidadeId !== null && !Number.isFinite(unidadeId)) {
        throw criarErroHttp(400, "Selecione uma unidade de medida válida.");
      }
      payload.unidadeId = unidadeId;
    }
    if (body.quantidade !== undefined) {
      const quantidade = Number(body.quantidade);
      if (!Number.isFinite(quantidade) || quantidade < 0) {
        throw criarErroHttp(400, "Informe uma quantidade válida.");
      }
      payload.quantidade = quantidade;
    }
    if (body.observacao !== undefined) payload.observacao = body.observacao ? String(body.observacao).trim().slice(0, 400) : null;
    await item.update(payload);
    return Refeicao.findByPk(item.id, {
      include: [{ model: Unidades, as: "Unidade", required: false }]
    });
  }

  async excluirRefeicao(usuarioId, id) {
    const item = await Refeicao.findOne({ where: { id, usuarioId } });
    if (!item) throw criarErroHttp(404, "Refeição não encontrada.");
    await item.destroy();
  }

  // ---------------- EXERCÍCIOS ----------------
  async listarExercicios(usuarioId, { data, inicio, fim } = {}) {
    const where = { usuarioId };
    if (data) where.data = validarDataISO(data);
    else if (inicio || fim) {
      where.data = {};
      if (inicio) where.data[Op.gte] = validarDataISO(inicio, "data inicial");
      if (fim) where.data[Op.lte] = validarDataISO(fim, "data final");
    }
    return Exercicio.findAll({ where, order: [["data", "DESC"], ["id", "DESC"]] });
  }

  async criarExercicio(usuarioId, body) {
    const atividade = String(body.atividade || "").trim();
    if (!atividade) throw criarErroHttp(400, "Informe a atividade física.");
    const duracaoMinutos = Number(body.duracaoMinutos);
    if (!Number.isFinite(duracaoMinutos) || duracaoMinutos < 1) {
      throw criarErroHttp(400, "A duração deve ser de pelo menos 1 minuto.");
    }
    const caloriasGastas = Number(body.caloriasGastas);
    if (!Number.isFinite(caloriasGastas) || caloriasGastas < 0) {
      throw criarErroHttp(400, "Informe um gasto calórico válido.");
    }
    const intensidade = INTENSIDADES_VALIDAS.has(body.intensidade) ? body.intensidade : "moderada";
    return Exercicio.create({
      usuarioId,
      data: validarDataISO(body.data || obterHojeISO()),
      atividade: atividade.slice(0, 150),
      categoria: String(body.categoria || "Cardio").trim().slice(0, 60),
      duracaoMinutos: Math.round(duracaoMinutos),
      caloriasGastas: Math.round(caloriasGastas),
      intensidade,
      observacao: body.observacao ? String(body.observacao).trim().slice(0, 400) : null
    });
  }

  async atualizarExercicio(usuarioId, id, body) {
    const item = await Exercicio.findOne({ where: { id, usuarioId } });
    if (!item) throw criarErroHttp(404, "Exercício não encontrado.");
    const payload = {};
    if (body.data !== undefined) payload.data = validarDataISO(body.data);
    if (body.atividade !== undefined) payload.atividade = String(body.atividade).trim().slice(0, 150);
    if (body.categoria !== undefined) payload.categoria = String(body.categoria || "Cardio").trim().slice(0, 60);
    if (body.duracaoMinutos !== undefined) payload.duracaoMinutos = Math.max(1, Math.round(Number(body.duracaoMinutos) || 1));
    if (body.caloriasGastas !== undefined) payload.caloriasGastas = Math.max(0, Math.round(Number(body.caloriasGastas) || 0));
    if (body.intensidade !== undefined && INTENSIDADES_VALIDAS.has(body.intensidade)) payload.intensidade = body.intensidade;
    if (body.observacao !== undefined) payload.observacao = body.observacao ? String(body.observacao).trim().slice(0, 400) : null;
    await item.update(payload);
    return item;
  }

  async excluirExercicio(usuarioId, id) {
    const item = await Exercicio.findOne({ where: { id, usuarioId } });
    if (!item) throw criarErroHttp(404, "Exercício não encontrado.");
    await item.destroy();
  }

  // ---------------- CRONOGRAMA SEMANAL DE EXERCÍCIOS ----------------
  async listarCronograma(usuarioId) {
    return CronogramaExercicio.findAll({
      where: { usuarioId },
      order: [["diaSemana", "ASC"], ["horario", "ASC"], ["id", "ASC"]]
    });
  }

  async criarCronograma(usuarioId, body) {
    const diaSemana = Number(body.diaSemana);
    if (!Number.isInteger(diaSemana) || diaSemana < 0 || diaSemana > 6) {
      throw criarErroHttp(400, "Dia da semana inválido (0 = Domingo a 6 = Sábado).");
    }
    const atividade = String(body.atividade || "").trim();
    if (!atividade) throw criarErroHttp(400, "Informe a atividade do cronograma.");
    return CronogramaExercicio.create({
      usuarioId,
      diaSemana,
      atividade: atividade.slice(0, 150),
      categoria: String(body.categoria || "Musculação").trim().slice(0, 60),
      horario: sanitizarHorario(body.horario),
      duracaoMinutos: Math.max(1, Math.round(Number(body.duracaoMinutos) || 45)),
      caloriasEstimadas: Math.max(0, Math.round(Number(body.caloriasEstimadas) || 0)),
      intensidade: INTENSIDADES_VALIDAS.has(body.intensidade) ? body.intensidade : "moderada",
      observacao: body.observacao ? String(body.observacao).trim().slice(0, 300) : null,
      ativo: body.ativo !== undefined ? Boolean(body.ativo) : true
    });
  }

  async atualizarCronograma(usuarioId, id, body) {
    const item = await CronogramaExercicio.findOne({ where: { id, usuarioId } });
    if (!item) throw criarErroHttp(404, "Item do cronograma não encontrado.");
    const payload = {};
    if (body.diaSemana !== undefined) {
      const d = Number(body.diaSemana);
      if (!Number.isInteger(d) || d < 0 || d > 6) throw criarErroHttp(400, "Dia da semana inválido.");
      payload.diaSemana = d;
    }
    if (body.atividade !== undefined) payload.atividade = String(body.atividade).trim().slice(0, 150);
    if (body.categoria !== undefined) payload.categoria = String(body.categoria || "Musculação").trim().slice(0, 60);
    if (body.horario !== undefined) payload.horario = sanitizarHorario(body.horario);
    if (body.duracaoMinutos !== undefined) payload.duracaoMinutos = Math.max(1, Math.round(Number(body.duracaoMinutos) || 45));
    if (body.caloriasEstimadas !== undefined) payload.caloriasEstimadas = Math.max(0, Math.round(Number(body.caloriasEstimadas) || 0));
    if (body.intensidade !== undefined && INTENSIDADES_VALIDAS.has(body.intensidade)) payload.intensidade = body.intensidade;
    if (body.observacao !== undefined) payload.observacao = body.observacao ? String(body.observacao).trim().slice(0, 300) : null;
    if (body.ativo !== undefined) payload.ativo = Boolean(body.ativo);
    await item.update(payload);
    return item;
  }

  async excluirCronograma(usuarioId, id) {
    const item = await CronogramaExercicio.findOne({ where: { id, usuarioId } });
    if (!item) throw criarErroHttp(404, "Item do cronograma não encontrado.");
    await item.destroy();
  }

  // ---------------- SONO ----------------
  async listarSono(usuarioId, { limite = 30 } = {}) {
    return MonitoramentoSono.findAll({
      where: { usuarioId },
      order: [["data", "DESC"]],
      limit: Math.min(180, Math.max(1, Number(limite) || 30))
    });
  }

  async salvarSono(usuarioId, body) {
    const data = validarDataISO(body.data || obterHojeISO());
    const horasDormidas = Number(body.horasDormidas);
    if (!Number.isFinite(horasDormidas) || horasDormidas < 0 || horasDormidas > 24) {
      throw criarErroHttp(400, "Informe entre 0 e 24 horas dormidas.");
    }
    const qualidade = QUALIDADES_SONO.has(body.qualidade) ? body.qualidade : "bom";
    const payload = {
      horaDormir: sanitizarHorario(body.horaDormir),
      horaAcordar: sanitizarHorario(body.horaAcordar),
      horasDormidas: Number(horasDormidas.toFixed(2)),
      qualidade,
      observacao: body.observacao ? String(body.observacao).trim().slice(0, 400) : null
    };
    const existente = await MonitoramentoSono.findOne({ where: { usuarioId, data } });
    if (existente) {
      await existente.update(payload);
      return existente;
    }
    return MonitoramentoSono.create({ usuarioId, data, ...payload });
  }

  async excluirSono(usuarioId, id) {
    const item = await MonitoramentoSono.findOne({ where: { id, usuarioId } });
    if (!item) throw criarErroHttp(404, "Registro de sono não encontrado.");
    await item.destroy();
  }

  // ---------------- PESO ----------------
  async listarPeso(usuarioId, { limite = 60 } = {}) {
    return MonitoramentoPeso.findAll({
      where: { usuarioId },
      order: [["data", "DESC"], ["id", "DESC"]],
      limit: Math.min(365, Math.max(1, Number(limite) || 60))
    });
  }

  async criarPeso(usuarioId, body) {
    const pesoKg = Number(body.pesoKg);
    if (!Number.isFinite(pesoKg) || pesoKg < 1 || pesoKg > 500) {
      throw criarErroHttp(400, "Informe um peso válido em kg.");
    }
    return MonitoramentoPeso.create({
      usuarioId,
      data: validarDataISO(body.data || obterHojeISO()),
      pesoKg: Number(pesoKg.toFixed(2)),
      observacao: body.observacao ? String(body.observacao).trim().slice(0, 300) : null
    });
  }

  async excluirPeso(usuarioId, id) {
    const item = await MonitoramentoPeso.findOne({ where: { id, usuarioId } });
    if (!item) throw criarErroHttp(404, "Registro de peso não encontrado.");
    await item.destroy();
  }

  // ---------------- MENSTRUAÇÃO ----------------
  async listarCiclos(usuarioId) {
    const ciclos = await CicloMenstrual.findAll({
      where: { usuarioId },
      order: [["dataInicio", "DESC"]]
    });
    return {
      ciclos,
      previsao: this.calcularPrevisaoCiclo(ciclos)
    };
  }

  async criarCiclo(usuarioId, body) {
    const dataInicio = validarDataISO(body.dataInicio, "data de início");
    const dataFim = body.dataFim ? validarDataISO(body.dataFim, "data de término") : null;
    if (dataFim && dataFim < dataInicio) {
      throw criarErroHttp(400, "A data de término não pode ser anterior ao início.");
    }
    return CicloMenstrual.create({
      usuarioId,
      dataInicio,
      dataFim,
      fluxo: FLUXOS_VALIDOS.has(body.fluxo) ? body.fluxo : "moderado",
      sintomas: body.sintomas ? String(body.sintomas).trim().slice(0, 300) : null,
      observacao: body.observacao ? String(body.observacao).trim().slice(0, 400) : null
    });
  }

  async atualizarCiclo(usuarioId, id, body) {
    const item = await CicloMenstrual.findOne({ where: { id, usuarioId } });
    if (!item) throw criarErroHttp(404, "Registro de ciclo não encontrado.");
    const dataInicio = body.dataInicio ? validarDataISO(body.dataInicio, "data de início") : item.dataInicio;
    const dataFim = body.dataFim !== undefined
      ? (body.dataFim ? validarDataISO(body.dataFim, "data de término") : null)
      : item.dataFim;
    if (dataFim && dataFim < dataInicio) {
      throw criarErroHttp(400, "A data de término não pode ser anterior ao início.");
    }
    await item.update({
      dataInicio,
      dataFim,
      fluxo: body.fluxo && FLUXOS_VALIDOS.has(body.fluxo) ? body.fluxo : item.fluxo,
      sintomas: body.sintomas !== undefined ? String(body.sintomas || "").trim().slice(0, 300) || null : item.sintomas,
      observacao: body.observacao !== undefined ? String(body.observacao || "").trim().slice(0, 400) || null : item.observacao
    });
    return item;
  }

  async excluirCiclo(usuarioId, id) {
    const item = await CicloMenstrual.findOne({ where: { id, usuarioId } });
    if (!item) throw criarErroHttp(404, "Registro de ciclo não encontrado.");
    await item.destroy();
  }

  // ---------------- MEDICAMENTOS ----------------
  async listarMedicamentos(usuarioId, dataRef) {
    const data = dataRef ? validarDataISO(dataRef) : obterHojeISO();
    const [medicamentos, registros] = await Promise.all([
      Medicamento.findAll({ where: { usuarioId }, order: [["ativo", "DESC"], ["nome", "ASC"]] }),
      MedicamentoRegistro.findAll({
        where: { usuarioId, data: { [Op.gte]: somarDias(data, -30), [Op.lte]: data } },
        order: [["data", "DESC"], ["registradoEm", "DESC"]]
      })
    ]);
    return { medicamentos, registros };
  }

  async criarMedicamento(usuarioId, body) {
    const nome = String(body.nome || "").trim();
    const dosagem = String(body.dosagem || "").trim();
    if (!nome || !dosagem) throw criarErroHttp(400, "Nome e dosagem do medicamento são obrigatórios.");
    return Medicamento.create({
      usuarioId,
      nome: nome.slice(0, 150),
      dosagem: dosagem.slice(0, 80),
      forma: String(body.forma || "Comprimido").trim().slice(0, 60),
      frequencia: String(body.frequencia || "1x ao dia").trim().slice(0, 80),
      horarios: body.horarios ? String(body.horarios).trim().slice(0, 120) : null,
      estoque: body.estoque !== undefined && body.estoque !== "" && body.estoque !== null ? Math.max(0, Math.round(Number(body.estoque))) : null,
      dataInicio: body.dataInicio ? validarDataISO(body.dataInicio, "data de início") : null,
      dataFim: body.dataFim ? validarDataISO(body.dataFim, "data de término") : null,
      ativo: body.ativo !== undefined ? Boolean(body.ativo) : true,
      observacao: body.observacao ? String(body.observacao).trim().slice(0, 400) : null
    });
  }

  async atualizarMedicamento(usuarioId, id, body) {
    const item = await Medicamento.findOne({ where: { id, usuarioId } });
    if (!item) throw criarErroHttp(404, "Medicamento não encontrado.");
    const payload = {};
    if (body.nome !== undefined) payload.nome = String(body.nome).trim().slice(0, 150);
    if (body.dosagem !== undefined) payload.dosagem = String(body.dosagem).trim().slice(0, 80);
    if (body.forma !== undefined) payload.forma = String(body.forma).trim().slice(0, 60);
    if (body.frequencia !== undefined) payload.frequencia = String(body.frequencia).trim().slice(0, 80);
    if (body.horarios !== undefined) payload.horarios = body.horarios ? String(body.horarios).trim().slice(0, 120) : null;
    if (body.estoque !== undefined) {
      payload.estoque = body.estoque === "" || body.estoque === null ? null : Math.max(0, Math.round(Number(body.estoque)));
    }
    if (body.dataInicio !== undefined) payload.dataInicio = body.dataInicio ? validarDataISO(body.dataInicio) : null;
    if (body.dataFim !== undefined) payload.dataFim = body.dataFim ? validarDataISO(body.dataFim) : null;
    if (body.ativo !== undefined) payload.ativo = Boolean(body.ativo);
    if (body.observacao !== undefined) payload.observacao = body.observacao ? String(body.observacao).trim().slice(0, 400) : null;
    await item.update(payload);
    return item;
  }

  async excluirMedicamento(usuarioId, id) {
    const item = await Medicamento.findOne({ where: { id, usuarioId } });
    if (!item) throw criarErroHttp(404, "Medicamento não encontrado.");
    await item.destroy();
  }

  async registrarDoseMedicamento(usuarioId, medicamentoId, body) {
    const med = await Medicamento.findOne({ where: { id: medicamentoId, usuarioId } });
    if (!med) throw criarErroHttp(404, "Medicamento não encontrado.");
    const status = STATUS_MED_VALIDOS.has(body.status) ? body.status : "tomado";
    const registro = await MedicamentoRegistro.create({
      medicamentoId: med.id,
      usuarioId,
      data: validarDataISO(body.data || obterHojeISO()),
      horario: sanitizarHorario(body.horario),
      status,
      observacao: body.observacao ? String(body.observacao).trim().slice(0, 300) : null,
      registradoEm: new Date()
    });
    if (status === "tomado" && med.estoque !== null && med.estoque > 0) {
      await med.update({ estoque: med.estoque - 1 });
    }
    return registro;
  }

  async excluirRegistroMedicamento(usuarioId, id) {
    const item = await MedicamentoRegistro.findOne({ where: { id, usuarioId } });
    if (!item) throw criarErroHttp(404, "Registro de dose não encontrado.");
    await item.destroy();
  }
}

export default new CuidadosPessoaisService();
