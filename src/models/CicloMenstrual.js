import { DataTypes } from "sequelize";
import sequelize from "../config/dbConexao.js";

export function defineCicloMenstrualModel(instance) {
  return instance.define(
    "CicloMenstrual",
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
      dataInicio: {
        type: DataTypes.DATEONLY,
        allowNull: false,
        field: "data_inicio"
      },
      dataFim: {
        type: DataTypes.DATEONLY,
        allowNull: true,
        field: "data_fim"
      },
      fluxo: {
        type: DataTypes.ENUM("leve", "moderado", "intenso"),
        allowNull: false,
        defaultValue: "moderado"
      },
      sintomas: {
        type: DataTypes.STRING(300),
        allowNull: true
      },
      observacao: {
        type: DataTypes.STRING(400),
        allowNull: true
      }
    },
    {
      tableName: "cuidados_ciclos_menstruais",
      timestamps: false,
      underscored: true
    }
  );
}

const CicloMenstrual = defineCicloMenstrualModel(sequelize);
export default CicloMenstrual;
