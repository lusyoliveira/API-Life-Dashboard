import { DataTypes } from "sequelize";
import sequelize from "../config/dbConexao.js";

const LogSeguranca = sequelize.define(
  "LogSeguranca",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    usuarioId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: "usuario_id"
    },
    evento: {
      type: DataTypes.STRING(64),
      allowNull: false
    },
    emailInformado: {
      type: DataTypes.STRING(180),
      allowNull: true,
      field: "email_informado"
    },
    ip: {
      type: DataTypes.STRING(64),
      allowNull: true
    },
    userAgent: {
      type: DataTypes.STRING(255),
      allowNull: true,
      field: "user_agent"
    },
    dispositivo: {
      type: DataTypes.STRING(100),
      allowNull: true
    },
    detalhes: {
      type: DataTypes.STRING(255),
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
    tableName: "logs_seguranca",
    timestamps: false
  }
);

export default LogSeguranca;