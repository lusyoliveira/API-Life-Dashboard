import { DataTypes } from "sequelize";
import sequelize from "../config/dbConexao.js";

export function defineCronogramaExercicioModel(instance) {
  return instance.define(
    "CronogramaExercicio",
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
      diaSemana: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: "dia_semana",
        validate: {
          min: { args: [0], msg: "Dia da semana inválido (0 = Domingo a 6 = Sábado)." },
          max: { args: [6], msg: "Dia da semana inválido (0 = Domingo a 6 = Sábado)." }
        }
      },
      atividade: {
        type: DataTypes.STRING(150),
        allowNull: false,
        validate: {
          notEmpty: { msg: "A atividade do cronograma é obrigatória." }
        }
      },
      categoria: {
        type: DataTypes.STRING(60),
        allowNull: false,
        defaultValue: "Musculação"
      },
      horario: {
        type: DataTypes.STRING(5),
        allowNull: true
      },
      duracaoMinutos: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 45,
        field: "duracao_minutos"
      },
      caloriasEstimadas: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 250,
        field: "calorias_estimadas"
      },
      intensidade: {
        type: DataTypes.ENUM("leve", "moderada", "intensa"),
        allowNull: false,
        defaultValue: "moderada"
      },
      observacao: {
        type: DataTypes.STRING(300),
        allowNull: true
      },
      ativo: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
      }
    },
    {
      tableName: "cuidados_cronograma_exercicios",
      timestamps: false,
      underscored: true
    }
  );
}

const CronogramaExercicio = defineCronogramaExercicioModel(sequelize);
export default CronogramaExercicio;
