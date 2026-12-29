import { DataTypes } from "sequelize";
import sequelize from "../config/dbConexao.js";

export function defineMonitoramentoPesoModel(instance) {
  return instance.define(
    "MonitoramentoPeso",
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
      pesoKg: {
        type: DataTypes.DECIMAL(5, 2),
        allowNull: false,
        field: "peso_kg",
        validate: {
          min: { args: [1], msg: "O peso informado é inválido." },
          max: { args: [500], msg: "O peso informado é inválido." }
        }
      },
      observacao: {
        type: DataTypes.STRING(300),
        allowNull: true
      }
    },
    {
      tableName: "cuidados_peso",
      timestamps: false,
      underscored: true
    }
  );
}

const MonitoramentoPeso = defineMonitoramentoPesoModel(sequelize);
export default MonitoramentoPeso;
