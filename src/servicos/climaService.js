import Service from "./Services.js";
import sequelize from "../config/dbConexao.js";
import Clima from "../models/Clima.js";
import ClimaCurrent from "../models/ClimaCurrent.js";
import ClimaCurrentUnits from "../models/ClimaCurrentUnits.js";
import ClimaDaily from "../models/ClimaDaily.js";
import ClimaDailyUnits from "../models/ClimaDailyUnits.js";

const toInt = (v) => (v === null || v === undefined || v === "" ? null : Math.round(Number(v)));
const toNum = (v) => (v === null || v === undefined || v === "" ? null : Number(v));
const toStr = (v) => (v === null || v === undefined ? null : String(v));

class ClimaServices extends Service {
    constructor() {
        super(Clima);
    }

    async atualizar(id, dados = {}) {
        const climaId = Number(id);

        return sequelize.transaction(async (transaction) => {
            const clima = await Clima.findByPk(climaId, { transaction });
            if (!clima) {
                return null;
            }

            const camposClima = {};
            const colunasClima = [
                "name", "latitude", "longitude", "elevation", "feature_code",
                "country_code", "admin1_id", "admin2_id", "timezone",
                "population", "country_id", "country", "admin1", "admin2"
            ];
            for (const campo of colunasClima) {
                if (dados[campo] !== undefined) {
                    camposClima[campo] = dados[campo];
                }
            }
            if (Object.keys(camposClima).length > 0) {
                await clima.update(camposClima, { transaction });
            }

            const current = dados.ClimaCurrent || dados.current;
            if (current && typeof current === "object") {
                const payloadCurrent = {
                    climaId,
                    time: current.time ?? null,
                    interval: toInt(current.interval),
                    weather_code: toInt(current.weather_code),
                    temperature_2m: toNum(current.temperature_2m),
                    relative_humidity_2m: toInt(current.relative_humidity_2m),
                    apparent_temperature: toNum(current.apparent_temperature),
                    is_day: toInt(current.is_day),
                    wind_speed_10m: toNum(current.wind_speed_10m),
                    wind_direction_10m: toInt(current.wind_direction_10m),
                    wind_gusts_10m: toNum(current.wind_gusts_10m),
                    precipitation: toInt(current.precipitation),
                    rain: toInt(current.rain),
                    showers: toInt(current.showers),
                    snowfall: toInt(current.snowfall),
                    cloud_cover: toInt(current.cloud_cover),
                    pressure_msl: toNum(current.pressure_msl),
                    surface_pressure: toNum(current.surface_pressure)
                };

                const existente = await ClimaCurrent.findOne({ where: { climaId }, transaction });
                if (existente) {
                    await existente.update(payloadCurrent, { transaction });
                } else {
                    await ClimaCurrent.create(payloadCurrent, { transaction });
                }
            }

            const currentUnits = dados.ClimaCurrentUnits || dados.current_units;
            if (currentUnits && typeof currentUnits === "object") {
                const payloadUnits = {
                    climaId,
                    time: toStr(currentUnits.time),
                    interval: toStr(currentUnits.interval),
                    weather_code: toStr(currentUnits.weather_code),
                    temperature_2m: toStr(currentUnits.temperature_2m),
                    relative_humidity_2m: toStr(currentUnits.relative_humidity_2m),
                    apparent_temperature: toStr(currentUnits.apparent_temperature),
                    is_day: toStr(currentUnits.is_day),
                    wind_speed_10m: toStr(currentUnits.wind_speed_10m),
                    wind_direction_10m: toStr(currentUnits.wind_direction_10m),
                    wind_gusts_10m: toStr(currentUnits.wind_gusts_10m),
                    precipitation: toStr(currentUnits.precipitation),
                    rain: toStr(currentUnits.rain),
                    showers: toStr(currentUnits.showers),
                    snowfall: toStr(currentUnits.snowfall),
                    cloud_cover: toStr(currentUnits.cloud_cover),
                    pressure_msl: toStr(currentUnits.pressure_msl),
                    surface_pressure: toStr(currentUnits.surface_pressure)
                };

                const existente = await ClimaCurrentUnits.findOne({ where: { climaId }, transaction });
                if (existente) {
                    await existente.update(payloadUnits, { transaction });
                } else {
                    await ClimaCurrentUnits.create(payloadUnits, { transaction });
                }
            }

            const daily = Array.isArray(dados.ClimaDaily) ? dados.ClimaDaily : null;
            if (daily && daily.length > 0) {
                const registrosDaily = daily.map((dia) => ({
                    climaId,
                    time: dia.time ?? null,
                    weather_code: toInt(dia.weather_code),
                    temperature_2m_max: toStr(dia.temperature_2m_max),
                    temperature_2m_min: toStr(dia.temperature_2m_min)
                }));

                await ClimaDaily.destroy({ where: { climaId }, transaction });
                await ClimaDaily.bulkCreate(registrosDaily, { transaction });
            }

            const dailyUnits = dados.ClimaDailyUnits || dados.daily_units;
            if (dailyUnits && typeof dailyUnits === "object") {
                const payloadDailyUnits = {
                    climaId,
                    time: toStr(dailyUnits.time),
                    weather_code: toStr(dailyUnits.weather_code),
                    temperature_2m_max: toStr(dailyUnits.temperature_2m_max),
                    temperature_2m_min: toStr(dailyUnits.temperature_2m_min)
                };

                const existente = await ClimaDailyUnits.findOne({ where: { climaId }, transaction });
                if (existente) {
                    await existente.update(payloadDailyUnits, { transaction });
                } else {
                    await ClimaDailyUnits.create(payloadDailyUnits, { transaction });
                }
            }

            return true;
        });
    }
}

export default ClimaServices;