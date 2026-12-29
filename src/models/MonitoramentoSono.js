import { DataTypes } from "sequelize";
import sequelize from "../config/dbConexao.js";

export function defineMonitoramentoSonoModel(instance) {
  return instance.define(
    "MonitoramentoSono",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      usuarioId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: "usuario_id",
        references: {
          model: "usuarios",
          key: "id"
        }
      },
      data: {
        type: DataTypes.DATEONLY,
        allowNull: false
      },
      horaDormir: {
        type: DataTypes.STRING(5),
        allowNull: true,
        field: "hora_dormir"
      },
      horaAcordar: {
        type: DataTypes.STRING(5),
        allowNull: true,
        field: "hora_acordar"
      },
      horasDormidas: {
        type: DataTypes.DECIMAL(4, 2),
        allowNull: false,
        field: "horas_dormidas",
        validate: {
          min: { args: [0], msg: "Horas dormidas não pode ser negativo." },
          max: { args: [24], msg: "Horas dormidas deve ser no máximo 24." }
        }
      },
      qualidade: {
        type: DataTypes.ENUM("otimo", "bom", "regular", "ruim"),
        allowNull: false,
        defaultValue: "bom"
      },
      observacao: {
        type: DataTypes.STRING(400),
        allowNull: true
      }
    },
    {
      tableName: "cuidados_sono",
      timestamps: false,
      underscored: true,
      indexes: [
        {
          unique: true,
          fields: ["usuario_id", "data"]
        }
      ]
    }
  );
}

const MonitoramentoSono = defineMonitoramentoSonoModel(sequelize);
export default MonitoramentoSono;
