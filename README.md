## Observação de conexão nos models

Em `models/Diario.js` e `models/Etiquetas.js`, ajuste o import `../config/db.js` para o mesmo caminho usado em `Agenda.js` no seu projeto backend.

## Registro de rotas no seu `routes/index.js`

```js
import diarioRoutes from "./diarioRoutes.js";
import etiquetasRoutes from "./etiquetasRoutes.js";

app.use(express.json(), diarioRoutes, etiquetasRoutes);
```
