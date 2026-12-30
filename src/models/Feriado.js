import { DataTypes } from "sequelize";
import sequelize from "../config/dbConexao.js";

const Feriado = sequelize.define("Feriado", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  data: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
  },
  usuarioId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: "usuarios",
      key: "id"
    }
  },
  ano: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      notNull: { msg: "Ano é obrigatório" },
      notEmpty: { msg: "Ano do grupo não pode ser enviado em branco" }
    }
  },
  descricao: {
    type: DataTypes.STRING(60),
    allowNull: false,
    validate: {
      notNull: { msg: "Descrição é obrigatório" },
      notEmpty: { msg: "Descrição não pode ser enviado em branco" }
    }
  },
  ativo: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true
  },
  criadoEm: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  },
  atualizadoEm: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: "feriados",
  timestamps: false
});

export default Feriado;