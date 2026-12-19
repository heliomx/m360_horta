# Materiais DF-0003 — Horta Daí

Planilha: https://docs.google.com/spreadsheets/d/1_1_JKxTAhHGjV5ecRltDTIz_J9BSI7GTDPlViA-22TM/edit  ·  Versão: 2026-12-18
(no Drive: `Meu Drive/Meus Documentos/Projetos/ViridIoTech/Projetos/Manejo360/mvp/Dai/`)

Terraço de condomínio com gotejamento já instalado, alimentado por um timer de torneira. O M360
substitui o timer e divide a irrigação em 4 setores. Workflow: `.agent/workflows/m360-bom-car.md`.

## Do firmware

| Item | Valor | Fonte |
|---|---|---|
| Setores (solenoides) | 4, children 31–34 | `no99/nodeConfig.h` |
| Vazão | 1, child 21 (YF-S201) | `no99/nodeConfig.h` |
| Bomba | não (água pressurizada da rua) | `no99/nodeConfig.h` |
| Sondas de solo | 7 (setor 1: 10 cm; setores 2–4: 10 + 30 cm) | `no01/nodeConfig.h` |
| DHT11, DS18B20 | 1 de cada | `no01/nodeConfig.h` |
| Alimentação do Nó 1 | bateria + painel solar | `no01/nodeConfig.h` |
| Rádio | LoRa, 918,4 MHz | `inventario.md` §1.1 |

## Respostas (2026-12-18)

- **Setores:** 1 = painel de vasos pequenos superiores; 2 = floreiras abaixo do painel;
  3 = floreiras de alface; 4 = demais vasos e jardineiras.
- **Água:** rede da rua. O aparelho verde na torneira é o timer atual, que o M360 substitui.
- **Existente:** só os gotejadores são reaproveitados. Quatro linhas novas de mangueira 20,6 mm,
  uma por setor.
- **Distâncias (linha de cada setor, depois da válvula):** 5, 5, 10 e 15 m (desenho das linhas).
- **Cabeçal (desenho das linhas):** torneira → redutor de pressão → adaptador → sensor de vazão →
  adaptador rosca × espigão → tronco de mangueira dividido por um tê em dois pares de válvulas; em
  cada par, um tê no meio e um joelho em cada ponta alimentam uma válvula. Conexões de espigão para
  a mangueira 20,6 mm; sem registros. O filtro não aparece no desenho e ficou como recomendação.
- **Tomada 220 V:** a cerca de 4 m. Quadro junto à torneira (decisão da lista).
- **Wi-Fi:** chega ao terraço. Gateway dentro do quadro (decisão da lista).
- **Nó 1:** no meio do percurso, equidistante dos setores, estimado pelas medidas das linhas.
- **Não comprar:** gotejadores e conectores de microtubo, já adquiridos (2026-12-19).

## Fotos usadas

| Arquivo | O que se tirou |
|---|---|
| `HortaDai 1.mp4` (35 s) | Tipo de local (terraço), floreiras de alface, painel vertical de vasos, vasos grandes |
| `hortaDai 2.mp4` (68 s) | Torneira com divisor de engate rápido e timer; gotejadores de estaca com microtubo; mangueira preta existente |

Os vídeos ficam fora do repositório, em `Documentos/M360-campo/DF-0003-HortaDai/videos/`. Sem
referência de escala: serviram para contar e identificar, não para medir.

## Conferências (Passo 3)

| Conferência | Resultado |
|---|---|
| Setores × firmware | 4 = 4 |
| Uma válvula por vez | Fonte 12 V 2 A (mínimo da regra) |
| Pressão para a solenoide de diafragma | Rede da rua, com redutor: suficiente se a saída do redutor atender a pressão mínima da válvula |
| Tensão da válvula | **12 V DC** (decisão do usuário, 2026-12-18): fonte de 12 V do quadro. Conferir a bobina na compra, porque muitas válvulas deste formato são 24 V AC |
| Vazão do setor × YF-S201 (1–30 L/min) | Teste no local (decisão do usuário, 2026-12-19). Setor abaixo de 1 L/min: sensor de vazão baixa e novo fator de pulsos no firmware |
| Queda de tensão no cabo da solenoide | Desprezível (≈ 1 m por válvula) |

## Pendências abertas

As 8 da aba `Pendências` da planilha. As que mudam quantidade: roscas do redutor, do sensor e da
válvula (adaptadores) e posição do Nó 1 (cabo CAT5e).
