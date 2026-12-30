import Controller from "./Controller.js";
import GrupoService from "../servicos/grupoService.js";

const grupo = new GrupoService();

class GrupoController extends Controller {
    constructor() {
        super(grupo);
    }
}

export default new GrupoController();