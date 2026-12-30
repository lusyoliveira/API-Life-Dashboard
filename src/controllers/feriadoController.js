import Controller from "./Controller.js";
import FeriadoService  from "../servicos/feriadoService.js";

const feriado = new FeriadoService();

class FeriadoController extends Controller {
    constructor() {
        super(feriado);
    }

    obterFeriadoCalDays  = async (req, res, next) => {
        try {
            const resultado = await this.entidadeservice.obterFeriado(1);

            if (resultado) {
                res.status(200).json({ 
                message: `${resultado.atualizados} registros atualizados com sucesso! (Falhas: ${resultado.erros})`, 
                detalhes: resultado 
            });
            } else {
                next(new NaoEncontrado("Não foi possível atualizar ou salvar os feriados."))
            }
        } catch (error) {
            console.error(error);
            next(error);
        }
    };
};

export default new FeriadoController();