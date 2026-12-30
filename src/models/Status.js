import { DataTypes } from "sequelize";
import sequelize from "../config/dbConexao.js";

const Status = sequelize.define("Status", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  descricao: { 
    type: DataTypes.STRING, 
    allowNull: false,
        validate: {
        notNull: { msg: "Descrição é obrigatório" },
        notEmpty: { msg: "Descrição não pode ser enviado em branco" } 
        }
    },
  tipo: { type: DataTypes.STRING, allowNull: false,
        validate: {
        notNull: { msg: "Tipo é obrigatório" },
        notEmpty: { msg: "Tipo não pode ser enviado em branco" } 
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
  tableName: "status",
  timestamps: false
});

export default Status;