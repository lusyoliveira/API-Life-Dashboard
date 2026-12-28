import { DataTypes } from "sequelize";
import sequelize from "../config/dbConexao.js";

const Configuracao = sequelize.define("Configuracao", {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    ativaMAL: { type: DataTypes.BOOLEAN,
        allowNull: false,
        validate: {
            notNull: { msg: "Ativa MyAnimeList é obrigatório" },
            notEmpty: { msg: "Ativa MyAnimeList não pode ser enviado em branco" }
        } 
    },
    chaveMAL: { type: DataTypes.STRING },
    usuarioMAL: { type: DataTypes.STRING },
    ultimaSincronizacaoMAL: { type: DataTypes.DATE, allowNull: true },
    primeiraSincronizacaoMALConcluida: { type: DataTypes.DATE, allowNull: true },
    ativaOutlook: { type: DataTypes.BOOLEAN,
        allowNull: false,
        validate: {
            notNull: { msg: "Ativa outlook é obrigatório" },
            notEmpty: { msg: "Ativa outlook não pode ser enviado em branco" }
        } 
    },
    chaveOutlook: { type: DataTypes.STRING },
    ativaGoogle: { type: DataTypes.BOOLEAN,
        allowNull: false,
        validate: {
            notNull: { msg: "Ativar google é obrigatório" },
            notEmpty: { msg: "Ativar google não pode ser enviado em branco" }
        } 
    },
    chaveGoogle: { type: DataTypes.STRING },
    cidade: { type: DataTypes.STRING },
    latitude: { type: DataTypes.STRING },
    longitude: { type: DataTypes.STRING },
    ativaClima: { type: DataTypes.BOOLEAN,
        allowNull: false,
        validate: {
            notNull: { msg: "Ativar clima é obrigatório" },
            notEmpty: { msg: "Ativar clima não pode ser enviado em branco" }
        } 
    },
    atualizaClima: { type: DataTypes.NUMBER },
    dataContagem: { type: DataTypes.DATE },
    descricaoContagem: { type: DataTypes.STRING },
    ativaTMDB: { type: DataTypes.BOOLEAN,
        allowNull: false,
        validate: {
            notNull: { msg: "Ativa TMDB é obrigatório" },
            notEmpty: { msg: "Ativa TMDB não pode ser enviado em branco" }
        } 
    },
    chaveTMDB: { type: DataTypes.STRING },
    salvarImagemCatalogo: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        validate: {
            notNull: { msg: "Salvar Imagem é obrigatório" },
            notEmpty: { msg: "Salvar Imagem não pode ser enviado em branco" }
        }
    },
    ultimaAtualizacaoClima: { type: DataTypes.DATE, allowNull: true },
    usuarioId: { type: DataTypes.INTEGER, ref: 'usuarios', allowNull: false,
        validate: {
        notNull: { msg: "Usuário é obrigatório" },
        notEmpty: { msg: "Usuário não pode ser enviado em branco" } 
        }
    }
}, {
    tableName: "configuracoes",
    timestamps: false
});

export default Configuracao;