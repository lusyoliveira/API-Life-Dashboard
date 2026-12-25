import Controller from "./Controller.js";
import GruposTarefasService from "../servicos/GruposTarefasService.js";

const gruposTarefasService = new GruposTarefasService();

class GruposTarefasController extends Controller {
    constructor() {
        super(gruposTarefasService);
    }
}

export default new GruposTarefasController();