import Controller from "./Controller.js";
import EtiquetasServices from "../servicos/etiquetasService.js";
import NaoEncontrado from "../erros/NaoEncontrado.js";

const etiquetasServices = new EtiquetasServices();

class EtiquetasController extends Controller {
    constructor() {
        super(etiquetasServices);
        this.populate = [];
    }

    listarEtiquetasporFiltro = async (req, res, next) => {
        try {
            const where = await this.entidadeservice.buscarporFiltro(req.query);
            const resultado = await this.entidadeservice.model.findAll({
                where,
                order: [["nome", "ASC"]]
            });
            res.status(200).json(resultado);
        } catch (erro) {
            next(erro);
        }
    };
}

export default new EtiquetasController();