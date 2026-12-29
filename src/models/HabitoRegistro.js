import { DataTypes } from "sequelize";
import sequelize from "../config/dbConexao.js";

export function defineHabitoRegistroModel(instance) {
  return instance.define(
    "HabitoRegistro",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      habitoId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: "habito_id",
        references: {
          model: "cuidados_habitos",
          key: "id"
        }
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
      concluido: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },
      valor: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true
      },
      observacao: {
        type: DataTypes.STRING(300),
        allowNull: true
      }
    },
    {
      tableName: "cuidados_habitos_registros",
      timestamps: false,
      underscored: true,
      indexes: [
        {
          unique: true,
          fields: ["habito_id", "data"]
        }
      ]
    }
  );
}

const HabitoRegistro = defineHabitoRegistroModel(sequelize);
export default HabitoRegistro;
