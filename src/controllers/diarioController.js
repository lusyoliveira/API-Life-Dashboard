import Controller from "./Controller.js";
import DiarioServices from "../servicos/diarioService.js";
import { Etiquetas } from "../models/associacoes.js";

const diarioServices = new DiarioServices();

class DiarioController extends Controller {
    constructor() {
        super(diarioServices);

        this.populate = [
            {
                model: Etiquetas,
                as: "etiquetas",
                through: { attributes: [] }
            }
        ];
    }

    listarDiario = async (req, res, next) => {
        try {
            const filtro = await this.entidadeservice.buscarporFiltro(req.query);

            if (filtro === null) {
                return res.status(200).json([]);
            }

            const include = this.populate.map((item) => {
                if (item.as === "etiquetas" && filtro.includeEtiquetaWhere) {
                    return {
                        ...item,
                        where: filtro.includeEtiquetaWhere
                    };
                }
                return item;
            });

            const resultado = await this.entidadeservice.model.findAll({
                where: filtro.where,
                include,
                order: [
                    ["dataOcorrido", "DESC"],
                    ["dataCriacao", "DESC"],
                    ["id", "DESC"]
                ]
            });

            res.status(200).json(resultado);
        } catch (erro) {
            next(erro);
        }
    };

    listarDiarioporFiltro = async (req, res, next) => {
        return this.listarDiario(req, res, next);
    };

    listarEtiquetas = async (req, res, next) => {
        try {
            const tipo = req.query.tipo || "Diario";
            const resultado = await this.entidadeservice.listarEtiquetasComContagem(tipo);
            res.status(200).json(resultado);
        } catch (erro) {
            next(erro);
        }
    };

    listarArquivo = async (_req, res, next) => {
        try {
            const resultado = await this.entidadeservice.listarArquivoPorMesAno();
            res.status(200).json(resultado);
        } catch (erro) {
            next(erro);
        }
    };


}

export default new DiarioController();