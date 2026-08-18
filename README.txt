SOLAR FATURAS - VERSÃO HTML/CSS/JAVASCRIPT

1. Abra index.html no navegador.
2. Para leitura de PDF, é necessário internet para carregar a biblioteca PDF.js via CDN.
3. Os dados são salvos no localStorage do navegador.
4. O cálculo usa: (leitura atual - leitura anterior) x (TUSD + TE), aplica o desconto e soma o percentual configurado da conta original.
5. Limitação importante: HTML/CSS/JS puro não consegue entrar sozinho em portal autenticado da Coelba/Neoenergia quando o navegador está fechado, nem executar rotina 24h em servidor. Para isso, é necessário backend/API autorizada.
