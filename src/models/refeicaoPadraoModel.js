import { DataTypes } from "sequelize";
import sequelize from "../config/dbConexao.js";

const RefeicaoPadrao = sequelize.define(
"RefeicaoPadrao",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      allowNull: false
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
    tipoRefeicao: {
      type: DataTypes.ENUM("cafe_manha", "almoco", "jantar"),
      allowNull: false,
      defaultValue: "cafe_manha",
      field: "tipo_refeicao",
      validate: {
        isIn: {
          args: [["cafe_manha", "almoco", "jantar"]],
          msg: "tipoRefeicao deve ser cafe_manha, almoco ou jantar."
        }
      }
    },
    descricao: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: {
        notEmpty: {
          msg: "Informe a descrição dos alimentos."
        },
        len: {
          args: [1, 255],
          msg: "A descrição deve ter entre 1 e 255 caracteres."
        }
      }
    },
    calorias: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: {
          args: [0],
          msg: "Calorias não podem ser negativas."
        }
      }
    },
    horario: {
      type: DataTypes.STRING(5),
      allowNull: true,
      defaultValue: null,
      validate: {
        isValidTime(value) {
          if (value === null || value === "") return;
          if (!/^\d{2}:\d{2}$/.test(value)) {
            throw new Error("Horário deve estar no formato HH:MM.");
          }
        }
      }
    },
    unidadeId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: null,
      field: "unidade_id",
      references: {
        model: "unidades",
        key: "id"
      }
    },
    quantidade: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 1,
      validate: {
        min: {
          args: [0],
          msg: "Quantidade não pode ser negativa."
        }
      }
    },
    observacao: {
      type: DataTypes.STRING(400),
      allowNull: true,
      defaultValue: null
    },
    ativo: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    }
  },
{
  tableName: "cuidados_refeicoes_padrao",
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ["usuario_id"] },
    { fields: ["tipo_refeicao"] },
    { fields: ["unidade_id"] },
    { fields: ["ativo"] }
  ]
}
);

export default RefeicaoPadrao;
