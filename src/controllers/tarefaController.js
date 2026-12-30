import Controller from "./Controller.js";
import TarefaServices  from "../servicos/tarefaService.js";
import { Grupos } from "../models/associacoes.js";

const tarefa = new TarefaServices();

class TarefaController extends Controller {
    constructor() {
        super(tarefa);
         this.populate = [
            { model: Grupos, as: "Grupo" }
        ];
    }
};

export default new TarefaController();