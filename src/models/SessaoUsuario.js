import { DataTypes } from "sequelize";
import sequelize from "../config/dbConexao.js";

const SessaoUsuario = sequelize.define(
  "SessaoUsuario",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    usuarioId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "usuario_id"
    },
    tokenHash: {
      type: DataTypes.STRING(64),
      allowNull: false,
      unique: true,
      field: "token_hash"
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
    lembrarMe: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: "lembrar_me"
    },
    expiraEm: {
      type: DataTypes.DATE,
      allowNull: false,
      field: "expira_em"
    },
    ultimoUso: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "ultimo_uso"
    },
    revogadaEm: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "revogada_em"
    },
    criadaEm: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "criada_em"
    }
  },
  {
    tableName: "sessoes_usuario",
    timestamps: false
  }
);

export default SessaoUsuario;