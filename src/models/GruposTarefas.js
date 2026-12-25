import { DataTypes } from "sequelize";
import sequelize from "../config/dbConexao.js";

const GruposTarefas = sequelize.define("GruposTarefas", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  nome: {
    type: DataTypes.STRING(60),
    allowNull: false,
    validate: {
      notNull: { msg: "Nome do grupo é obrigatório" },
      notEmpty: { msg: "Nome do grupo não pode ser enviado em branco" }
    }
  },
  cor: {
    type: DataTypes.STRING(20),
    allowNull: true,
    defaultValue: "#1d52a8"
  },
  icone: {
    type: DataTypes.STRING(50),
    allowNull: true,
    defaultValue: "bi-folder2"
  }
}, {
  tableName: "gruposTarefas",
  timestamps: false
});

export default GruposTarefas;