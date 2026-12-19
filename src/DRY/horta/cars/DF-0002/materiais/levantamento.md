# Materiais DF-0002

Planilha: no Drive do projeto (link fora do repositório, que é público)  ·  Versão: 2026-12-19

Horta com gotejamento já instalado e bomba ligada por chave
manual. O M360 automatiza o sistema existente: uma solenoide, vazão, bomba e umidade do solo.
Workflow: `.agent/workflows/m360-bom-car.md`.

## Do firmware

| Item | Valor | Fonte |
|---|---|---|
| Setores (solenoides) | 1, child 31 | `no99/nodeConfig.h` |
| Vazão | 1, child 21 | `no99/nodeConfig.h` |
| Bomba | 1, child 38 (incluída em 2026-12-19, intertravada com a válvula) | `no99/nodeConfig.h` |
| Sondas de solo | 6 (3 pontos, 10 e 30 cm) | `no01/nodeConfig.h` |
| Alimentação do Nó 1 | bateria + painel solar | `no01/nodeConfig.h` |
| Rádio | LoRa, 916,8 MHz | `inventario.md` §1.1 |

## Respostas (2026-12-19)

- **Tipo:** automação de sistema existente. Tubos, conexões, fitas e gotejadores reaproveitados.
- **Água:** poço com bomba. Tubo PVC soldável azul de 50 mm. Já há filtro, registro e regulador de
  pressão (o regulador foi entendido de um áudio transcrito; confirmar).
- **Setor:** uma linha de água dividida em 4 canteiros de 1,20 × 30 m, 2 linhas de gotejo em cada.
- **Emissor:** o já instalado; espaçamento e vazão não informados.
- **Distâncias:** água → válvula 20 m; válvula → canteiros 1 a 7 m; quadro → válvula 20 m;
  tomada → quadro 0,25 m; Nó 1 → Nó 99 25 m; Nó 99 → gateway 100 m.
- **Sondas:** primeiro foram descritos 2 pares a 15 m; depois o usuário mandou considerar 6.
- **Bomba:** o M360 deve ligá-la, por um relé que usa a estrutura do quadro existente.
- **Uso manual da bomba:** o agricultor deve poder ligá-la para irrigar outros setores, fora do
  escopo da válvula e do sensor de vazão. Chave de 3 posições no quadro (manual, desligado,
  automático): em manual, o contator não depende do M360. A válvula e o sensor ficam **depois** da
  derivação dos outros setores, só no ramal dos 4 canteiros.
- **Rega:** na primeira semana o sistema só mede quanto dura a rega atual; depois o firmware assume.
- **Quadro:** a ACT vai dentro do quadro existente, sem caixa IP65 própria.
- **Gateway:** na sede, junto ao Wi-Fi, com fonte de 5 V própria.
- **Nó 1:** junto ao primeiro canteiro, com bateria e painel solar.
- **Estoque:** nada (placas, rádios, solenoide, sondas, fontes, bateria e painel a comprar).

## Fotos usadas

| Arquivo | O que se tirou |
|---|---|
| `62cc44f0….jpg` | Bomba Famac FGN-3, 1 CV, 2,6 a 15,4 m³/h, até 30 mca, sucção 1½", recalque 1" |
| `4cdba7a5….jpg` | Motor WEG monofásico, 4,95 a 5,35 A em 220 a 254 V |
| `fda29d70….jpg`, `aff01648….jpg`, `7819eb73….jpg` | Quadro: C32, DR 40 A 30 mA, C10, 2× C16, JPF-1, 2 contatores, bornes |
| `e269633e….jpg` | Contatores CJX2-18 e relés térmicos; as faixas parecem 2,5–4 A e 7–10 A |
| `72636ad2….jpg`, `754b6067….jpg` | Bornes, barramentos de neutro e terra, ligação do JPF-1 |

Fora do repositório, na pasta de campo do DF-0002. Não há foto dos
canteiros, do ponto de água nem do caminho da tubulação.

## Conferências (Passo 3)

| Conferência | Resultado |
|---|---|
| Setores × firmware | 1 = 1 |
| Vazão do setor | ≈ 32 L/min, **supondo** gotejador a 20 cm e 1,6 L/h (240 m de fita) |
| Vazão × sensor | YF-S201 (até 30 L/min, ½") não serve. YF-DN40 (1½", 5 a 150 L/min) |
| Vazão × solenoide | Válvula de irrigação de 1½" pede mais vazão (Hunter PGV-151: 75 a 450 L/min). Especificada ação direta, 0 bar |
| Tubo × rosca | Azul DN 50 tem DE 50,5 mm (catálogo Tigre Irrigação 2020); rosca de 1½", não 2" |
| Queda de tensão, 20 m | 0,91 V com 2,5 mm² e bobina de 38 W (pior caso); limite de 1,2 V |
| Fonte de 12 V | Mínimo calculado de 5,3 A; especificada 6,3 A |
| Vazão × bomba | 32 L/min fica abaixo da vazão mínima da etiqueta (43 L/min): medir no local |
| Antena | O quadro parece metálico: antena da ACT do lado de fora |

## Firmware a ajustar

1. Feito em 2026-12-19, sem teste em placa: bomba no Nó 99 (child 38, saída A0, porta J4),
   intertravada com a válvula (`inventario.md` §7.6).
2. Nó 99: `FLOW_K_FACTOR` (7,5, do YF-S201) para o sensor de 1½", calibrado com volume conhecido.
   Hoje a constante é comum a todas as propriedades (`nos/99nodeReles/sensorDrivers.h`).
3. Nó 99: rever o failsafe de 10 min da solenoide depois da semana de medição.
4. `act99_0002_lora` e `lp01_0002_lora`: trocar a configuração de Pro Mini 16 MHz por 3,3 V / 8 MHz.

Os itens 2 e 3 exigem atualizar `inventario.md` §7.6 na mesma entrega.

## Pendências abertas

As 13 da aba `Pendências` da planilha. As que mudam a compra: vazão real do setor, roscas da válvula
e do sensor, potência da bobina e posição dos pontos de medição.

**Cuidado na instalação:** a válvula é normalmente fechada. Na semana de medição, ligar a bomba pela
chave com a válvula instalada e fechada deixa os 4 canteiros sem rega, e a bomba sem saída de água se
os registros dos outros setores também estiverem fechados.
