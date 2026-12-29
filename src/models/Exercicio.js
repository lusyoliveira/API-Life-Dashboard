import { DataTypes } from "sequelize";
import sequelize from "../config/dbConexao.js";

export function defineExercicioModel(instance) {
  return instance.define(
    "Exercicio",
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
      atividade: {
        type: DataTypes.STRING(150),
        allowNull: false,
        validate: {
          notEmpty: { msg: "O nome da atividade é obrigatório." }
        }
      },
      categoria: {
        type: DataTypes.STRING(60),
        allowNull: false,
        defaultValue: "Cardio"
      },
      duracaoMinutos: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: "duracao_minutos",
        validate: {
          min: { args: [1], msg: "A duração deve ser de pelo menos 1 minuto." }
        }
      },
      caloriasGastas: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: "calorias_gastas",
        validate: {
          min: { args: [0], msg: "As calorias gastas não podem ser negativas." }
        }
      },
      intensidade: {
        type: DataTypes.ENUM("leve", "moderada", "intensa"),
        allowNull: false,
        defaultValue: "moderada"
      },
      observacao: {
        type: DataTypes.STRING(400),
        allowNull: true
      },
      criadoEm: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
        field: "criado_em"
      }
    },
    {
      tableName: "cuidados_exercicios",
      timestamps: false,
      underscored: true
    }
  );
}

const Exercicio = defineExercicioModel(sequelize);
export default Exercicio;
