import { DataTypes } from "sequelize";
import sequelize from "../config/dbConexao.js";

const MonitoramentoPassos = sequelize.define(
  "MonitoramentoPassos",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    usuarioId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "usuario_id"
    },
    data: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    passos: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    },
    caloriasAtivas: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      field: "calorias_ativas"
    },
    caloriasBasais: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      field: "calorias_basais"
    },
    distanciaKm: {
      type: DataTypes.DECIMAL(8, 2),
      allowNull: false,
      defaultValue: 0,
      field: "distancia_km"
    },
    origem: {
      type: DataTypes.STRING(40),
      allowNull: false,
      defaultValue: "manual"
    },
    chaveImportacao: {
      type: DataTypes.STRING(180),
      allowNull: true,
      field: "chave_importacao"
    },
    observacao: {
      type: DataTypes.STRING(400),
      allowNull: true
    }
  },
  {
    tableName: "cuidados_monitoramento_passos",
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ["usuario_id", "data"]
      },
      {
        fields: ["usuario_id", "chave_importacao"]
      }
    ]
  }
);

export default MonitoramentoPassos;
