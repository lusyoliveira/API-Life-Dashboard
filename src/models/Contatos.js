import { DataTypes } from "sequelize";
import sequelize from "../config/dbConexao.js";

const Contatos = sequelize.define("Contatos", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  nome: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      notNull: { msg: "Nome é obrigatório" },
      notEmpty: { msg: "Nome não pode ser enviado em branco" }
    }
  },
  sobrenome: {
    type: DataTypes.STRING,
    allowNull: true
  },
   apelido:{
    type: DataTypes.STRING,
    allowNull: true
  },
   telefone:{
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      notNull: { msg: "Telefone é obrigatório" },
      notEmpty: { msg: "Telefone não pode ser enviado em branco" }
    }
  },
   telefoneSecundario:{
    type: DataTypes.STRING,
    allowNull: true
  },
   email:{
    type: DataTypes.STRING,
    allowNull: true
  },
  dataNascimento : {
    type: DataTypes.DATE,
    allowNull: true
  },
  foto: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  empresa: {
    type: DataTypes.STRING,
    allowNull: true
  },
  cargo: {
    type: DataTypes.STRING,
    allowNull: true
  },
  grupo: {
    type: DataTypes.STRING,
    allowNull: true
  },
  endereco: {
    type: DataTypes.STRING,
    allowNull: true
  },
  cidade: {
    type: DataTypes.STRING,
    allowNull: true
  },
  redeSocial: {
    type: DataTypes.STRING,
    allowNull: true
  },
  notas: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  favorito: {
    type: DataTypes.BOOLEAN,
    allowNull: true
  },
  grupoId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
          model: "grupos",
          key: "id"
      },
      onDelete: "SET NULL",
      onUpdate: "CASCADE"
  },
}, {
  tableName: "contatos",
  timestamps: false
});

export default Contatos;
