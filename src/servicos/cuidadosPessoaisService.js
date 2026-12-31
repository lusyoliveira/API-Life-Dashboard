import { Op } from "sequelize";
import {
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

function normalizarTextoChave(texto) {
  return String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function gerarChaveNaturalExercicio(item) {
  return `${String(item.data || "").slice(0, 10)}|${normalizarTextoChave(item.atividade)}|${Math.round(Number(item.duracaoMinutos) || 0)}|${Math.round(Number(item.caloriasGastas) || 0)}`;
}

function gerarChaveNaturalPeso(item) {
  return `${String(item.data || "").slice(0, 10)}|${Number(item.pesoKg ?? item.peso ?? 0).toFixed(2)}`;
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
      refeicoesPadrao,
      exerciciosHoje,
      exerciciosSemana,
      todosExercicios,
      cronograma,
      sonoRecente,
      todosSono,
      pesosRecentes,
      passosHoje,
      passosRecentes,
      todosPassos,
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
      RefeicaoPadrao.findAll({
        where: { usuarioId, ativo: true },
        include: criarIncludeUnidade(),
        order: [["tipoRefeicao", "ASC"], ["descricao", "ASC"]]
      }),
      Exercicio.findAll({ where: { usuarioId, data }, order: [["id", "DESC"]] }),
      Exercicio.findAll({ where: { usuarioId, data: { [Op.gte]: inicio7, [Op.lte]: data } }, order: [["data", "ASC"]] }),
      Exercicio.findAll({ where: { usuarioId }, order: [["data", "DESC"], ["id", "DESC"]], limit: 50 }),
      CronogramaExercicio.findAll({ where: { usuarioId, ativo: true }, order: [["diaSemana", "ASC"], ["horario", "ASC"], ["id", "ASC"]] }),
      MonitoramentoSono.findAll({ where: { usuarioId, data: { [Op.gte]: inicio14, [Op.lte]: data } }, order: [["data", "ASC"]] }),
      MonitoramentoSono.findAll({ where: { usuarioId }, order: [["data", "DESC"]], limit: 30 }),
      MonitoramentoPeso.findAll({ where: { usuarioId }, order: [["data", "DESC"], ["id", "DESC"]], limit: 20 }),
      MonitoramentoPassos.findOne({ where: { usuarioId, data } }),
      MonitoramentoPassos.findAll({ where: { usuarioId, data: { [Op.gte]: inicio14, [Op.lte]: data } }, order: [["data", "ASC"]] }),
      MonitoramentoPassos.findAll({ where: { usuarioId }, order: [["data", "DESC"]], limit: 30 }),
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
      refeicoesPadrao,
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
      passosHoje: passosHoje || null,
      passosRecentes,
      todosPassos,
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

  // ---------------- REFEIÇÕES PADRÕES ----------------
  async listarRefeicoesPadrao(usuarioId, { tipoRefeicao, incluirInativas = false } = {}) {
    const where = { usuarioId };
    if (!incluirInativas || String(incluirInativas) === "false") {
      where.ativo = true;
    }
    if (tipoRefeicao) {
      if (!REFEICOES_VALIDAS.has(tipoRefeicao)) {
        throw criarErroHttp(400, "Tipo de refeição inválido.");
      }
      where.tipoRefeicao = tipoRefeicao;
    }
    return RefeicaoPadrao.findAll({
      where,
      include: [{ model: Unidades, as: "Unidade", required: false }],
      order: [["tipoRefeicao", "ASC"], ["descricao", "ASC"], ["id", "ASC"]]
    });
  }

  async criarRefeicaoPadrao(usuarioId, body) {
    const tipoRefeicao = String(body.tipoRefeicao || "").trim();
    if (!REFEICOES_VALIDAS.has(tipoRefeicao)) {
      throw criarErroHttp(400, "Selecione uma refeição válida (café da manhã, almoço ou jantar).");
    }
    const descricao = String(body.descricao || "").trim();
    if (!descricao) throw criarErroHttp(400, "Informe a descrição da refeição padrão.");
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

    const criada = await RefeicaoPadrao.create({
      usuarioId,
      tipoRefeicao,
      descricao: descricao.slice(0, 255),
      calorias: Math.round(calorias),
      horario: sanitizarHorario(body.horario),
      unidadeId,
      quantidade,
      observacao: body.observacao ? String(body.observacao).trim().slice(0, 400) : null,
      ativo: body.ativo !== undefined ? Boolean(body.ativo) : true
    });

    return RefeicaoPadrao.findByPk(criada.id, {
      include: [{ model: Unidades, as: "Unidade", required: false }]
    });
  }

  async atualizarRefeicaoPadrao(usuarioId, id, body) {
    const item = await RefeicaoPadrao.findOne({ where: { id, usuarioId } });
    if (!item) throw criarErroHttp(404, "Refeição padrão não encontrada.");
    const payload = {};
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
    if (body.observacao !== undefined) {
      payload.observacao = body.observacao ? String(body.observacao).trim().slice(0, 400) : null;
    }
    if (body.ativo !== undefined) payload.ativo = Boolean(body.ativo);

    await item.update(payload);
    return RefeicaoPadrao.findByPk(item.id, {
      include: [{ model: Unidades, as: "Unidade", required: false }]
    });
  }

  async excluirRefeicaoPadrao(usuarioId, id) {
    const item = await RefeicaoPadrao.findOne({ where: { id, usuarioId } });
    if (!item) throw criarErroHttp(404, "Refeição padrão não encontrada.");
    await item.destroy();
  }

  async aplicarRefeicaoPadrao(usuarioId, id, body = {}) {
    const padrao = await RefeicaoPadrao.findOne({ where: { id, usuarioId } });
    if (!padrao) throw criarErroHttp(404, "Refeição padrão não encontrada.");

    return this.criarRefeicao(usuarioId, {
      data: body.data || obterHojeISO(),
      tipoRefeicao: body.tipoRefeicao || padrao.tipoRefeicao,
      descricao: body.descricao !== undefined ? body.descricao : padrao.descricao,
      calorias: body.calorias !== undefined ? body.calorias : padrao.calorias,
      horario: body.horario !== undefined ? body.horario : padrao.horario,
      unidadeId: body.unidadeId !== undefined ? body.unidadeId : padrao.unidadeId,
      quantidade: body.quantidade !== undefined ? body.quantidade : padrao.quantidade,
      observacao: body.observacao !== undefined ? body.observacao : padrao.observacao
    });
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

  // ---------------- PASSOS E ENERGIA DIÁRIA ----------------
  async listarPassos(usuarioId, { inicio, fim, limite = 60 } = {}) {
    const where = { usuarioId };
    if (inicio || fim) {
      where.data = {};
      if (inicio) where.data[Op.gte] = validarDataISO(inicio, "data inicial");
      if (fim) where.data[Op.lte] = validarDataISO(fim, "data final");
    }
    return MonitoramentoPassos.findAll({
      where,
      order: [["data", "DESC"]],
      limit: Math.min(366, Math.max(1, Number(limite) || 60))
    });
  }

  async salvarPassos(usuarioId, body) {
    const data = validarDataISO(body.data || obterHojeISO());
    const payload = {
      passos: Math.max(0, Math.round(Number(body.passos) || 0)),
      caloriasAtivas: Math.max(0, Math.round(Number(body.caloriasAtivas) || 0)),
      caloriasBasais: Math.max(0, Math.round(Number(body.caloriasBasais) || 0)),
      distanciaKm: Math.max(0, Number((Number(body.distanciaKm) || 0).toFixed(2))),
      origem: String(body.origem || "manual").trim().slice(0, 40),
      chaveImportacao: body.chaveImportacao ? String(body.chaveImportacao).trim().slice(0, 180) : null,
      observacao: body.observacao ? String(body.observacao).trim().slice(0, 400) : null
    };
    const existente = await MonitoramentoPassos.findOne({ where: { usuarioId, data } });
    if (existente) {
      await existente.update(payload);
      return existente;
    }
    return MonitoramentoPassos.create({ usuarioId, data, ...payload });
  }

  async excluirPassos(usuarioId, id) {
    const item = await MonitoramentoPassos.findOne({ where: { id, usuarioId } });
    if (!item) throw criarErroHttp(404, "Registro de passos não encontrado.");
    await item.destroy();
  }

  // ---------------- IMPORTAÇÃO DE DADOS DE SAÚDE ----------------
  async obterChavesImportacao(usuarioId, { inicio, fim } = {}) {
    const filtroData = {};
    if (inicio) filtroData[Op.gte] = validarDataISO(inicio, "data inicial");
    if (fim) filtroData[Op.lte] = validarDataISO(fim, "data final");
    const temFiltro = Boolean(inicio || fim);
    const whereBase = temFiltro ? { usuarioId, data: filtroData } : { usuarioId };

    const [exercicios, pesos, sonos, passos] = await Promise.all([
      Exercicio.findAll({
        where: whereBase,
        attributes: ["data", "atividade", "categoria", "duracaoMinutos", "caloriasGastas", "chaveImportacao"]
      }),
      MonitoramentoPeso.findAll({
        where: whereBase,
        attributes: ["data", "pesoKg", "chaveImportacao"]
      }),
      MonitoramentoSono.findAll({
        where: whereBase,
        attributes: ["data"]
      }),
      MonitoramentoPassos.findAll({
        where: whereBase,
        attributes: ["data"]
      })
    ]);

    return {
      exerciciosChaves: exercicios.map((e) => e.chaveImportacao).filter(Boolean),
      exerciciosNaturais: exercicios.map((e) => gerarChaveNaturalExercicio(e)),
      smartwatchDatas: exercicios
        .filter((e) => String(e.categoria || "").trim().toLowerCase() === "smartwatch")
        .map((e) => e.data),
      pesoChaves: pesos.map((p) => p.chaveImportacao).filter(Boolean),
      pesoNaturais: pesos.map((p) => gerarChaveNaturalPeso(p)),
      sonoDatas: sonos.map((s) => s.data),
      passosDatas: passos.map((p) => p.data)
    };
  }

  async importarDadosSaude(usuarioId, body = {}) {
    const origem = String(body.origem || "apple_health").trim().slice(0, 40);
    const opcoes = body.opcoes && typeof body.opcoes === "object" ? body.opcoes : {};
    const juntarPassosComCalorias = opcoes.juntarPassosComCalorias !== false;
    const descontarTreinosDasCaloriasAtivas = opcoes.descontarTreinosDasCaloriasAtivas !== false;
    const atualizarDiasExistentes = Boolean(opcoes.atualizarDiasExistentes);

    const listaExercicios = Array.isArray(body.exercicios) ? body.exercicios : [];
    const listaPeso = Array.isArray(body.peso) ? body.peso : [];
    const listaSono = Array.isArray(body.sono) ? body.sono : [];
    const listaPassos = Array.isArray(body.passos) ? body.passos : [];

    // Calcula janela mínima/máxima das datas recebidas para consultar apenas o necessário
    const todasDatas = [
      ...listaExercicios.map((x) => x?.data),
      ...listaPeso.map((x) => x?.data),
      ...listaSono.map((x) => x?.data),
      ...listaPassos.map((x) => x?.data)
    ]
      .map((d) => String(d || "").slice(0, 10))
      .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
      .sort();

    const inicio = todasDatas[0] || null;
    const fim = todasDatas[todasDatas.length - 1] || null;
    const existentes = await this.obterChavesImportacao(usuarioId, { inicio, fim });

    const exChaves = new Set(existentes.exerciciosChaves);
    const exNaturais = new Set(existentes.exerciciosNaturais);
    const pesoChaves = new Set(existentes.pesoChaves);
    const pesoNaturais = new Set(existentes.pesoNaturais);
    const sonoDatas = new Set(existentes.sonoDatas);
    const passosDatas = new Set(existentes.passosDatas);

    const importados = { exercicios: 0, peso: 0, sono: 0, passos: 0, smartwatch: 0 };
    const ignorados = { exercicios: 0, peso: 0, sono: 0, passos: 0 };
    const erros = [];

    // 1. Exercícios (Workouts)
    const caloriasTreinosPorDia = new Map();
    for (const raw of listaExercicios) {
      try {
        const data = validarDataISO(raw.data);
        const atividade = String(raw.atividade || "").trim().slice(0, 150);
        if (!atividade) continue;
        const duracaoMinutos = Math.max(1, Math.round(Number(raw.duracaoMinutos) || 1));
        const caloriasGastas = Math.max(0, Math.round(Number(raw.caloriasGastas) || 0));
        const chaveImportacao = raw.chaveImportacao ? String(raw.chaveImportacao).trim().slice(0, 180) : null;
        const chaveNatural = gerarChaveNaturalExercicio({ data, atividade, duracaoMinutos, caloriasGastas });

        caloriasTreinosPorDia.set(data, (caloriasTreinosPorDia.get(data) || 0) + caloriasGastas);

        if ((chaveImportacao && exChaves.has(chaveImportacao)) || exNaturais.has(chaveNatural)) {
          ignorados.exercicios++;
          continue;
        }

        const intensidade = INTENSIDADES_VALIDAS.has(raw.intensidade) ? raw.intensidade : "moderada";
        await Exercicio.create({
          usuarioId,
          data,
          atividade,
          categoria: String(raw.categoria || "Cardio").trim().slice(0, 60),
          duracaoMinutos,
          caloriasGastas,
          intensidade,
          origem: String(raw.origem || origem).slice(0, 40),
          chaveImportacao,
          observacao: raw.observacao ? String(raw.observacao).trim().slice(0, 400) : null
        });

        if (chaveImportacao) exChaves.add(chaveImportacao);
        exNaturais.add(chaveNatural);
        importados.exercicios++;
      } catch (err) {
        erros.push(`Exercício (${raw?.data || "?"}): ${err.message}`);
      }
    }

    // 2. Peso
    for (const raw of listaPeso) {
      try {
        const data = validarDataISO(raw.data);
        const pesoKg = Number(Number(raw.pesoKg ?? raw.peso).toFixed(2));
        if (!Number.isFinite(pesoKg) || pesoKg < 1 || pesoKg > 500) continue;
        const chaveImportacao = raw.chaveImportacao ? String(raw.chaveImportacao).trim().slice(0, 180) : null;
        const chaveNatural = gerarChaveNaturalPeso({ data, pesoKg });

        if ((chaveImportacao && pesoChaves.has(chaveImportacao)) || pesoNaturais.has(chaveNatural)) {
          ignorados.peso++;
          continue;
        }

        await MonitoramentoPeso.create({
          usuarioId,
          data,
          pesoKg,
          origem: String(raw.origem || origem).slice(0, 40),
          chaveImportacao,
          observacao: raw.observacao ? String(raw.observacao).trim().slice(0, 300) : null
        });

        if (chaveImportacao) pesoChaves.add(chaveImportacao);
        pesoNaturais.add(chaveNatural);
        importados.peso++;
      } catch (err) {
        erros.push(`Peso (${raw?.data || "?"}): ${err.message}`);
      }
    }

    // 3. Sono (1 registro por data)
    for (const raw of listaSono) {
      try {
        const data = validarDataISO(raw.data);
        const horasDormidas = Number(raw.horasDormidas);
        if (!Number.isFinite(horasDormidas) || horasDormidas < 0 || horasDormidas > 24) continue;

        if (sonoDatas.has(data) && !atualizarDiasExistentes) {
          ignorados.sono++;
          continue;
        }

        const payload = {
          horaDormir: sanitizarHorario(raw.horaDormir),
          horaAcordar: sanitizarHorario(raw.horaAcordar),
          horasDormidas: Number(horasDormidas.toFixed(2)),
          qualidade: QUALIDADES_SONO.has(raw.qualidade) ? raw.qualidade : "bom",
          origem: String(raw.origem || origem).slice(0, 40),
          chaveImportacao: raw.chaveImportacao ? String(raw.chaveImportacao).trim().slice(0, 180) : null,
          observacao: raw.observacao ? String(raw.observacao).trim().slice(0, 400) : null
        };

        const existente = await MonitoramentoSono.findOne({ where: { usuarioId, data } });
        if (existente) {
          await existente.update(payload);
        } else {
          await MonitoramentoSono.create({ usuarioId, data, ...payload });
        }
        sonoDatas.add(data);
        importados.sono++;
      } catch (err) {
        erros.push(`Sono (${raw?.data || "?"}): ${err.message}`);
      }
    }

    // 4. Passos + calorias gastas no dia-a-dia
    for (const raw of listaPassos) {
      try {
        const data = validarDataISO(raw.data);
        if (passosDatas.has(data) && !atualizarDiasExistentes) {
          ignorados.passos++;
          continue;
        }

        const passos = Math.max(0, Math.round(Number(raw.passos) || 0));
        const caloriasAtivas = Math.max(0, Math.round(Number(raw.caloriasAtivas) || 0));
        const caloriasBasais = Math.max(0, Math.round(Number(raw.caloriasBasais) || 0));
        const distanciaKm = Math.max(0, Number((Number(raw.distanciaKm) || 0).toFixed(2)));
        const chaveImportacao = raw.chaveImportacao ? String(raw.chaveImportacao).trim().slice(0, 180) : null;

        const payloadPassos = {
          passos,
          caloriasAtivas,
          caloriasBasais,
          distanciaKm,
          origem: String(raw.origem || origem).slice(0, 40),
          chaveImportacao,
          observacao: raw.observacao ? String(raw.observacao).trim().slice(0, 400) : null
        };

        const existentePassos = await MonitoramentoPassos.findOne({ where: { usuarioId, data } });
        if (existentePassos) {
          await existentePassos.update(payloadPassos);
        } else {
          await MonitoramentoPassos.create({ usuarioId, data, ...payloadPassos });
        }
        passosDatas.add(data);
        importados.passos++;

        if (juntarPassosComCalorias && caloriasAtivas > 0) {
          const calTreinos = caloriasTreinosPorDia.get(data) || 0;
          const kcalDiaDia = raw.caloriasDiaDia !== undefined
            ? Math.max(0, Math.round(Number(raw.caloriasDiaDia) || 0))
            : (descontarTreinosDasCaloriasAtivas ? Math.max(0, caloriasAtivas - calTreinos) : caloriasAtivas);

          const swExistente = await Exercicio.findOne({
            where: { usuarioId, data, categoria: "Smartwatch" }
          });

          const obsPartes = [];
          if (passos > 0) obsPartes.push(`Passos: ${passos.toLocaleString("pt-BR")}`);
          if (distanciaKm > 0) obsPartes.push(`${distanciaKm.toFixed(2).replace(".", ",")} km`);
          if (descontarTreinosDasCaloriasAtivas && calTreinos > 0) {
            obsPartes.push(`Ativa total: ${caloriasAtivas} kcal − treinos: ${calTreinos} kcal`);
          }
          obsPartes.push(`Origem: ${origem === "apple_health" ? "Apple Saúde" : origem}`);

          const payloadSw = {
            atividade: "Gasto diário (Smartwatch)",
            categoria: "Smartwatch",
            duracaoMinutos: 1,
            caloriasGastas: kcalDiaDia,
            intensidade: "moderada",
            origem: String(raw.origem || origem).slice(0, 40),
            chaveImportacao: `${origem}:smartwatch:${data}`,
            observacao: obsPartes.join(" · ").slice(0, 400)
          };

          if (swExistente) {
            if (atualizarDiasExistentes) {
              await swExistente.update(payloadSw);
              importados.smartwatch++;
            }
          } else {
            await Exercicio.create({ usuarioId, data, ...payloadSw });
            importados.smartwatch++;
          }
        }
      } catch (err) {
        erros.push(`Passos (${raw?.data || "?"}): ${err.message}`);
      }
    }

    const totalImportados = importados.exercicios + importados.peso + importados.sono + importados.passos;
    const totalIgnorados = ignorados.exercicios + ignorados.peso + ignorados.sono + ignorados.passos;

    return {
      origem,
      importados,
      ignorados,
      totalImportados,
      totalIgnorados,
      erros
    };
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
