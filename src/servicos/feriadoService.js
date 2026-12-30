import Service from './Services.js';
import Feriado from "../models/Feriado.js";
import ConfiguracaoServices from './configuracoesService.js';

const configuracaoService = new ConfiguracaoServices();

class FeriadoService extends Service {
    constructor() {
        super(Feriado);
    }

    //Obtem feriados do pais configurado no sistema da API CalDays
    async obterFeriado(usuarioId) {
        const config = await configuracaoService.buscarPorId(1);
 
        if (!config?.siglaPais) {
            console.log("Não há um país definido");
            return { atualizados: 0, erros: 0, mensagem: "Não há um país definido." };
        } 

        const pais = config?.siglaPais;

        if (!pais) {
            throw new Error("Não há um pais definido!");
        }

        try {
            const url = `https://caldays.com/api/holidays/${pais}`;
            const resposta = await fetch(url);

            if (!resposta.ok) {
                throw new Error(`Resposta HTTP inválida: ${resposta.status}`);
            }

            const dados = await resposta.json();
            const anoExistente = await Feriado.findOne({ where: { ano: dados.year, usuarioId } });
            if (anoExistente) {
                await anoExistente.update(
                    {
                        ano: dados.year,
                        data: dados.holidays.date,
                        descricao: dados.holidays.name
                    }
                );
            } else {
                await Feriado.create(
                    {
                        ano: dados.year,
                        data: dados.holidays.date,
                        descricao: dados.holidays.name
                    }
                );
            }          
        }  catch (erro) {
            console.error('Falha ao registrar os feriados:', erro?.message);
        }
    }
}

export default FeriadoService;