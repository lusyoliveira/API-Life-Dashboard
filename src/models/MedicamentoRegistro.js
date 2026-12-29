import { DataTypes } from "sequelize";
import sequelize from "../config/dbConexao.js";

export function defineMedicamentoRegistroModel(instance) {
  return instance.define(
    "MedicamentoRegistro",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      medicamentoId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: "medicamento_id",
        references: {
          model: "cuidados_medicamentos",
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
      horario: {
        type: DataTypes.STRING(5),
        allowNull: true
      },
      status: {
        type: DataTypes.ENUM("tomado", "pulado"),
        allowNull: false,
        defaultValue: "tomado"
      },
      observacao: {
        type: DataTypes.STRING(300),
        allowNull: true
      },
      registradoEm: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
        field: "registrado_em"
      }
    },
    {
      tableName: "cuidados_medicamentos_registros",
      timestamps: false,
      underscored: true
    }
  );
}

const MedicamentoRegistro = defineMedicamentoRegistroModel(sequelize);
export default MedicamentoRegistro;
