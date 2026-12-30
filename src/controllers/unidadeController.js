import Controller from "./Controller.js";
import UnidadeService  from "../servicos/unidadeService.js";

const unidade = new UnidadeService();

class UnidadeController extends Controller {
    constructor() {
        super(unidade);
    }
};

export default new UnidadeController();