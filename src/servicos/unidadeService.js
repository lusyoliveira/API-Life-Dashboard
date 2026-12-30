import Service from './Services.js';
import Unidade from "../models/Unidade.js";

class UnidadeService extends Service {
    constructor() {
        super(Unidade);
    }

}

export default UnidadeService;