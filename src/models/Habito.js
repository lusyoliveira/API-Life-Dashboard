import { DataTypes } from "sequelize";
import sequelize from "../config/dbConexao.js";

export function defineHabitoModel(instance) {
  return instance.define(
    "Habito",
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
          notEmpty: { msg: "O nome do hábito é obrigatório." }
        }
      },
      categoria: {
        type: DataTypes.STRING(60),
        allowNull: false,
        defaultValue: "Saúde"
      },
      frequencia: {
        type: DataTypes.ENUM("diario", "semanal"),
        allowNull: false,
        defaultValue: "diario"
      },
      metaSemanal: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 7,
        field: "meta_semanal",
        validate: {
          min: { args: [1], msg: "A meta semanal deve ser no mínimo 1." },
          max: { args: [7], msg: "A meta semanal deve ser no máximo 7." }
        }
      },
      unidade: {
        type: DataTypes.STRING(40),
        allowNull: true
      },
      metaDiaria: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true,
        field: "meta_diaria"
      },
      ativo: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },
      criadoEm: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
        field: "criado_em"
      },
      atualizadoEm: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
        field: "atualizado_em"
      }
    },
    {
      tableName: "cuidados_habitos",
      timestamps: true,
      createdAt: "criado_em",
      updatedAt: "atualizado_em",
      underscored: true
    }
  );
}

const Habito = defineHabitoModel(sequelize);
export default Habito;
