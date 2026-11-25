# Ateliê Íris Estética — Agendamento e equipe de maquiagem

Sistema para clínica de estética com duas frentes: **agendamento de procedimentos** e **reserva de equipe de maquiagem profissional** para eventos.

![Prévia do sistema](preview.png)

## Funcionalidades

### Procedimentos
- Catálogo com **filtro por categoria** (pele, sobrancelhas, cílios e maquiagem).
- Mostra **só as profissionais habilitadas** para o procedimento escolhido.
- Datas e horários livres, considerando a duração de cada procedimento.

### Equipe para eventos
- Tipos de evento: casamento, formatura, 15 anos, ensaio e corporativo.
- **Cálculo automático da equipe:** quantas maquiadoras e cabeleireiras são necessárias para todas ficarem prontas no horário.
- **Horário de chegada da equipe** calculado a partir da hora em que todas precisam estar prontas.
- Orçamento em tempo real: penteado, cílios, pacote noiva, **desconto para grupos** e taxa de deslocamento.
- **Disponibilidade por data:** avisa quando a equipe está nas últimas vagas ou lotada.
- Valor do sinal de 30% para garantir a data.

### Geral
- Minha agenda com procedimentos e reservas, com cancelamento.
- Confirmação com mensagem pronta para o WhatsApp do ateliê.
- Layout responsivo.

## Como rodar

Não precisa instalar nada. Baixe o projeto e abra o `index.html` no navegador.

Para publicar, envie a pasta para a **Netlify** (arraste e solte) ou ative o **GitHub Pages** em *Settings → Pages*.

## Personalizar

- **WhatsApp:** troque o número na constante do início do `js/script.js` (formato `5551999999999`).
- **Serviços, preços e equipe:** ficam em listas no topo do `js/script.js`.
- **Cores:** variáveis CSS no início do `css/style.css`.

## Tecnologias

HTML5 · CSS3 (Grid, Flexbox, variáveis, `:has()`) · JavaScript puro (sem frameworks) · `localStorage`

---
Feito por **Vinicius Lima** · [viniciuslimadev.netlify.app](https://viniciuslimadev.netlify.app)
