import Service from "./Services.js";
import Grupos from "../models/Grupo.js";

class GruposService extends Service {
    constructor() {
        super(Grupos);
    }
}

export default GruposService;