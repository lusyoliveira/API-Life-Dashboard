import { DataTypes } from "sequelize";
import sequelize from "../config/dbConexao.js";

export function defineMedicamentoModel(instance) {
  return instance.define(
    "Medicamento",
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
      nome: {
        type: DataTypes.STRING(150),
        allowNull: false,
        validate: {
          notEmpty: { msg: "O nome do medicamento é obrigatório." }
        }
      },
      dosagem: {
        type: DataTypes.STRING(80),
        allowNull: false
      },
      forma: {
        type: DataTypes.STRING(60),
        allowNull: false,
        defaultValue: "Comprimido"
      },
      frequencia: {
        type: DataTypes.STRING(80),
        allowNull: false,
        defaultValue: "1x ao dia"
      },
      horarios: {
        type: DataTypes.STRING(120),
        allowNull: true
      },
      estoque: {
        type: DataTypes.INTEGER,
        allowNull: true,
        defaultValue: null
      },
      dataInicio: {
        type: DataTypes.DATEONLY,
        allowNull: true,
        field: "data_inicio"
      },
      dataFim: {
        type: DataTypes.DATEONLY,
        allowNull: true,
        field: "data_fim"
      },
      ativo: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },
      observacao: {
        type: DataTypes.STRING(400),
        allowNull: true
      }
    },
    {
      tableName: "cuidados_medicamentos",
      timestamps: false,
      underscored: true
    }
  );
}

const Medicamento = defineMedicamentoModel(sequelize);
export default Medicamento;
