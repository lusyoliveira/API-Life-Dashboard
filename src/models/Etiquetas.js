import { DataTypes } from 'sequelize';
import sequelize from "../config/dbConexao.js";

export function EtiquetaModel(instance) {
  return instance.define(
    'Etiqueta',
    {
      id: {
        type: DataTypes.BIGINT,
        primaryKey: true,
        autoIncrement: true
      },
      nome: {
        type: DataTypes.STRING(80),
        allowNull: false,
        validate: {
          notEmpty: { msg: 'O nome da etiqueta é obrigatório.' }
        }
      },
      slug: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true
      },
      dataCriacao: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
        field: 'data_criacao'
      },
      tipo: {
        type: DataTypes.STRING,
        allowNull: true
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
    },
    {
      tableName: 'etiquetas',
      timestamps: false,
      underscored: true
    }
  );
}

const Etiquetas = EtiquetaModel(sequelize);

export default Etiquetas;