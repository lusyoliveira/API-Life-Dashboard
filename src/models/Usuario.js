import { DataTypes } from "sequelize";
import sequelize from "../config/dbConexao.js";

const Usuario = sequelize.define(
  "Usuario",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    login: {
      type: DataTypes.STRING(32),
      allowNull: false,
      unique: true,
      validate: {
        notNull: { msg: "Login é obrigatório" },
        notEmpty: { msg: "Login não pode ser enviado em branco" },
        is: { args: /^[a-z0-9._-]{3,32}$/, msg: "Login inválido (use 3 a 32 caracteres: letras, números, ., _, -)" }
      }
    },
    nome: {
      type: DataTypes.STRING(120),
      allowNull: false,
      validate: {
        notNull: { msg: "Nome é obrigatório" },
        notEmpty: { msg: "Nome não pode ser enviado em branco" }
      }
    },
    email: {
      type: DataTypes.STRING(180),
      allowNull: false,
      unique: true,
      validate: {
        notNull: { msg: "Email é obrigatório" },
        notEmpty: { msg: "Email não pode ser enviado em branco" },
        isEmail: { msg: "Informe um endereço de e-mail válido" }
      }
    },
    senha: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: {
        notNull: { msg: "Senha é obrigatório" },
        notEmpty: { msg: "Senha não pode ser enviado em branco" }
      }
    },
    ativo: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      validate: {
        notNull: { msg: "Status ativo é obrigatório" }
      }
    },
    cadastro: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      validate: {
        notNull: { msg: "Data de cadastro é obrigatória" }
      }
    },
    alteracao: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      validate: {
        notNull: { msg: "Data de alteração é obrigatória" }
      }
    },

    // --- Campos adicionados para perfil, segurança e presença online ---
    bio: {
      type: DataTypes.STRING(400),
      allowNull: true,
      defaultValue: ""
    },
    fotoPerfil: {
      type: DataTypes.TEXT("long"),
      allowNull: true,
      field: "foto_perfil"
    },
    role: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "user"
    },
    emailVerificado: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: "email_verificado"
    },
    online: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    },
    estadoPresenca: {
      type: DataTypes.STRING(16),
      allowNull: false,
      defaultValue: "offline",
      field: "estado_presenca"
    },
    ultimoAcesso: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "ultimo_acesso"
    },
    ultimoLogin: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "ultimo_login"
    },
    senhaAlteradaEm: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "senha_alterada_em"
    },
    tentativasFalhas: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      field: "tentativas_falhas"
    },
    bloqueadoAte: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "bloqueado_ate"
    }
  },
  {
    tableName: "usuarios",
    timestamps: false,
    defaultScope: {
      // Oculta o hash da senha em todas as consultas padrão
      attributes: { exclude: ["senha"] }
    },
    scopes: {
      comCredenciais: {
        attributes: { include: ["senha"] }
      }
    }
  }
);

export default Usuario;