import Controller from "./Controller.js";
import TarefaServices  from "../servicos/tarefaService.js";
import { GruposTarefas } from "../models/associacoes.js";

const tarefa = new TarefaServices();

class TarefaController extends Controller {
    constructor() {
        super(tarefa);
         this.populate = [
            { model: GruposTarefas, as: "GrupoTarefa" }
        ];
    }
};

export default new TarefaController();