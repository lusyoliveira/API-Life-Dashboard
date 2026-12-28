import { DataTypes } from "sequelize";
import sequelize from "../config/dbConexao.js";

const TokenRecuperacaoSenha = sequelize.define(
  "TokenRecuperacaoSenha",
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
    codigoHash: {
      type: DataTypes.STRING(64),
      allowNull: false,
      field: "codigo_hash"
    },
    ipSolicitacao: {
      type: DataTypes.STRING(64),
      allowNull: true,
      field: "ip_solicitacao"
    },
    expiraEm: {
      type: DataTypes.DATE,
      allowNull: false,
      field: "expira_em"
    },
    usadoEm: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "usado_em"
    },
    tentativas: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    },
    criadoEm: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "criado_em"
    }
  },
  {
    tableName: "tokens_recuperacao_senha",
    timestamps: false
  }
);

export default TokenRecuperacaoSenha;