import { DataTypes } from "sequelize";
import sequelize from "../config/dbConexao.js";

const Unidades = sequelize.define(
  "Unidades",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    sigla: {
      type: DataTypes.STRING(3),
      allowNull: false,
      validate: {
        notNull: { msg: "A sigla da unidade é obrigatória." },
        notEmpty: { msg: "A sigla da unidade não pode ficar em branco." }
      }
    },
    descricao: {
      type: DataTypes.STRING(60),
      allowNull: false,
      validate: {
        notNull: { msg: "A descrição da unidade é obrigatória." },
        notEmpty: { msg: "A descrição da unidade não pode ficar em branco." }
      }
    },
    permiteFracionado: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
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
  },
  {
    tableName: "unidades",
    timestamps: false
  }
);

export default Unidades;
