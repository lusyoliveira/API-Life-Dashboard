import { DataTypes } from "sequelize";
import sequelize from "../config/dbConexao.js";

export function defineRefeicaoModel(instance) {
  return instance.define(
    "Refeicao",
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
      tipoRefeicao: {
        type: DataTypes.ENUM("cafe_manha", "almoco", "jantar"),
        allowNull: false,
        field: "tipo_refeicao"
      },
      descricao: {
        type: DataTypes.STRING(255),
        allowNull: false,
        validate: {
          notEmpty: { msg: "A descrição da refeição é obrigatória." }
        }
      },
      calorias: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: {
          min: { args: [0], msg: "As calorias não podem ser negativas." }
        }
      },
      horario: {
        type: DataTypes.STRING(5),
        allowNull: true
      },
      unidadeId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: "unidade",
          key: "id"
        }
      },
      quantidade: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: {
          min: { args: [0], msg: "As calorias não podem ser negativas." }
        }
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
      tableName: "cuidados_refeicoes",
      timestamps: false,
      underscored: true
    }
  );
}

const Refeicao = defineRefeicaoModel(sequelize);
export default Refeicao;
