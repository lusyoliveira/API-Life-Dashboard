import Service from "./Services.js";
import GruposTarefas from "../models/GruposTarefas.js";

class GruposTarefasService extends Service {
    constructor() {
        super(GruposTarefas);
    }
}

export default GruposTarefasService;