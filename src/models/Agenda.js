import { DataTypes } from "sequelize";
import sequelize from "../config/dbConexao.js";

const Agenda = sequelize.define("Agenda", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  titulo: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      notNull: { msg: "Título é obrigatório" },
      notEmpty: { msg: "Título não pode ser enviado em branco" }
    }
  },
  data: {
    type: DataTypes.DATE,
    allowNull: false,
    validate: {
      notNull: { msg: "Data é obrigatória" },
      notEmpty: { msg: "Data não pode ser enviado em branco" }
    }
  },
  categoriaId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      notNull: { msg: "ID identificador da categoria é obrigatória" },
      notEmpty: { msg: "ID não pode ser enviado em branco" }
    }
  },
  statusId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      notNull: { msg: "ID identificador do status é obrigatório" },
      notEmpty: { msg: "ID não pode ser enviado em branco" }
    }
  },
  tipoId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      notNull: { msg: "ID identificador do tipo é obrigatório" },
      notEmpty: { msg: "ID não pode ser enviado em branco" }
    }
  },
  recorrente: {
    type: DataTypes.BOOLEAN
  },
  periodicidade: {
    type: DataTypes.STRING
  },
  contatos : {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      notNull: { msg: "ID identificador do status é obrigatório" },
      notEmpty: { msg: "ID não pode ser enviado em branco" }
    }
  },
  contatosIds : { type: DataTypes.INTEGER, allowNull: false,
        validate: {
        notNull: { msg: "Contatos é obrigatório" },
        notEmpty: { msg: "Contatos não pode ser enviado em branco" } 
        }
    },
  descricao: {
    type: DataTypes.STRING,
    allowNull: true
  },
  local: {
    type: DataTypes.STRING,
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
  tableName: "agendas",
  timestamps: false
});

export default Agenda;
