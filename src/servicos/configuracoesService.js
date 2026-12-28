import Service from "./Services.js";
import Configuracoes from "../models/Configuracao.js";

const CAMPOS_PERMITIDOS = [
  "ativaMAL",
  "chaveMAL",
  "usuarioMAL",
  "ultimaSincronizacaoMAL",
  "primeiraSincronizacaoMALConcluida",
  "ativaOutlook",
  "chaveOutlook",
  "ativaGoogle",
  "chaveGoogle",
  "cidade",
  "latitude",
  "longitude",
  "ativaClima",
  "atualizaClima",
  "ultimaAtualizacaoClima",
  "dataContagem",
  "descricaoContagem",
  "ativaTMDB",
  "chaveTMDB",
  "salvarImagemCatalogo",
  "corSol",
  "corPlanetaHora",
  "corPlanetaMinuto",
  "corPlanetaSegundo"
];

const HEX_COR_REGEX = /^#[0-9a-fA-F]{6}$/;

function criarErroHttp(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function normalizarCor(valor, padrao) {
  const texto = String(valor || "").trim();
  return HEX_COR_REGEX.test(texto) ? texto.toLowerCase() : padrao;
}

function normalizarData(valor) {
  if (valor === null || valor === undefined || valor === "") return null;
  const data = new Date(valor);
  return Number.isNaN(data.getTime()) ? null : data;
}

function sanitizarPayload(dados = {}) {
  const saida = {};
  const tem = (campo) => Object.prototype.hasOwnProperty.call(dados, campo);

  for (const campo of CAMPOS_PERMITIDOS) {
    if (!tem(campo)) continue;
    const valor = dados[campo];

    if (
      [
        "ativaMAL",
        "primeiraSincronizacaoMALConcluida",
        "ativaOutlook",
        "ativaGoogle",
        "ativaClima",
        "ativaTMDB",
        "salvarImagemCatalogo"
      ].includes(campo)
    ) {
      saida[campo] = Boolean(valor);
      continue;
    }

    if (
      [
        "chaveMAL",
        "usuarioMAL",
        "chaveOutlook",
        "chaveGoogle",
        "chaveTMDB",
        "cidade",
        "descricaoContagem"
      ].includes(campo)
    ) {
      saida[campo] = typeof valor === "string" ? valor.trim() : "";
      continue;
    }

    if (campo === "latitude" || campo === "longitude") {
      saida[campo] = valor === null || valor === undefined ? "" : String(valor).trim();
      continue;
    }

    if (campo === "atualizaClima") {
      const minutos = Number(valor);
      saida[campo] = Number.isFinite(minutos) && minutos >= 120 ? Math.round(minutos) : 120;
      continue;
    }

    if (["ultimaSincronizacaoMAL", "ultimaAtualizacaoClima", "dataContagem"].includes(campo)) {
      saida[campo] = normalizarData(valor);
      continue;
    }

    if (campo === "corSol") saida[campo] = normalizarCor(valor, "#e0e025");
    else if (campo === "corPlanetaHora") saida[campo] = normalizarCor(valor, "#1d52a8");
    else if (campo === "corPlanetaMinuto") saida[campo] = normalizarCor(valor, "#f97316");
    else if (campo === "corPlanetaSegundo") saida[campo] = normalizarCor(valor, "#808080");
  }

  return saida;
}

class ConfiguracoesServices extends Service {
  constructor() {
    super(Configuracoes);
  }

  valoresPadrao(usuarioId) {
    const agora = new Date();
    return {
      usuarioId,
      ativaMAL: false,
      chaveMAL: "",
      usuarioMAL: "",
      ultimaSincronizacaoMAL: null,
      primeiraSincronizacaoMALConcluida: false,
      ativaOutlook: false,
      chaveOutlook: "",
      ativaGoogle: false,
      chaveGoogle: "",
      cidade: "São Paulo",
      latitude: "-23.5505",
      longitude: "-46.6333",
      ativaClima: false,
      atualizaClima: 120,
      ultimaAtualizacaoClima: null,
      dataContagem: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      descricaoContagem: "Contagem regressiva",
      ativaTMDB: false,
      chaveTMDB: "",
      salvarImagemCatalogo: false,
      corSol: "#e0e025",
      corPlanetaHora: "#1d52a8",
      corPlanetaMinuto: "#f97316",
      corPlanetaSegundo: "#808080",
      cadastro: agora,
      alteracao: agora
    };
  }

  async obterOuCriarPorUsuario(usuarioId) {
    let config = await this.model.findOne({ where: { usuarioId } });
    if (!config) {
      config = await this.model.create(this.valoresPadrao(usuarioId));
    }
    return config;
  }

  async buscarPorIdDoUsuario(id, usuarioId) {
    const config = await this.model.findOne({
      where: { id, usuarioId }
    });
    if (!config) {
      throw criarErroHttp(404, "Configuração não encontrada para este usuário.");
    }
    return config;
  }

  async salvarParaUsuario(usuarioId, dados) {
    const config = await this.obterOuCriarPorUsuario(usuarioId);
    const payload = sanitizarPayload(dados);
    payload.alteracao = new Date();
    await config.update(payload);
    return config;
  }

  async atualizarDoUsuario(id, usuarioId, dados) {
    const config = await this.buscarPorIdDoUsuario(id, usuarioId);
    const payload = sanitizarPayload(dados);
    payload.alteracao = new Date();
    await config.update(payload);
    return config;
  }
}

export default ConfiguracoesServices;
