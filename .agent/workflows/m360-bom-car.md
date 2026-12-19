# Workflow: Lista de Materiais de Campo por CAR

## Objetivo

Produzir, a partir do número do CAR, a **lista de materiais a comprar** para instalar o M360
numa propriedade: hidráulica (válvulas solenoides, sensor de vazão, filtro, tubos, fitas,
conexões), elétrica (fonte, step-down, relés, cabos, caixa) e eletrônica (placas M360, rádio,
sensores). A entrega é uma **planilha Google Sheets** em que cada quantidade diz de onde veio.

Este workflow é o irmão do `.agent/workflows/m360-node-factory.md`: aquele cria o firmware de
um nó; este lista o que precisa existir no campo para esse firmware ter o que acionar e medir.

---

# Regras Obrigatórias

## R1 — STOP & WAIT

O agente **não monta a planilha** sem as respostas do Passo 2. Pergunta não respondida vira
linha na aba `Pendências`, nunca um número inventado na aba `Materiais`.

## R2 — Toda quantidade tem origem

Cada linha da aba `Materiais` preenche a coluna **Origem** com um destes valores, e a coluna
**Base de cálculo** com a conta:

| Origem | Quando |
|---|---|
| `firmware` | Contada no `nodeConfig.h` da propriedade (ex.: 4 solenoides = children 31–34) |
| `resposta` | O usuário informou (ex.: canteiro de 12 m) |
| `foto` | Medida ou contada numa imagem, citando o arquivo |
| `regra` | Saiu de uma regra do Passo 4 (ex.: 1 conector inicial por linha de fita) |
| `estimativa` | Faltou dado e o agente supôs. **Toda estimativa também vai para `Pendências`** |

## R3 — O firmware manda no número de atuadores e sensores

Se o CAR já tem pasta em `src/DRY/horta/cars/<UF>-<CAR>/`, o número de solenoides, bomba,
sensor de vazão, sondas de solo e sensores de clima **sai do `nodeConfig.h`**, não da conversa.
Se o usuário descrever outro número, apontar a divergência e perguntar qual dos dois muda; a
correção do firmware segue o `m360-node-factory.md` e o `inventario.md` (R12 daquele workflow).

## R4 — Sem preço inventado

As colunas de preço e fornecedor ficam **vazias** até o usuário preencher ou pedir uma
pesquisa. Preço pesquisado leva o link e a data da consulta na coluna `Fornecedor / link`.

## R5 — Imagem é evidência, não medida

Dimensão tirada de foto só vale com referência de escala visível (trena, régua, tijolo,
pessoa) e entra como `foto` com a incerteza na observação ("≈ 12 m, pela trena no chão").
Sem referência, a foto serve para **contar** (canteiros, linhas, curvas, pontos de água) e
para **identificar** (rosca, diâmetro escrito no tubo, tipo de registro), não para medir.

> **Vídeo:** o agente não assiste vídeo nem ouve o áudio. Extrair um quadro a cada 2 s para a
> pasta temporária e montar pranchas de 12 quadros, que cabem numa leitura só:
> `ffmpeg -i video.mp4 -vf "fps=1/2,scale=960:-1" q_%03d.jpg` e depois
> `ffmpeg -framerate 1 -i q_%03d.jpg -vf "scale=300:-1,tile=6x2:padding=4" prancha_%02d.jpg`.
> O `ffmpeg` não está no PATH; o do pacote Python serve:
> `python -c "import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())"`. Ampliar só os
> quadros que importam. O que foi **falado** no vídeo, perguntar ao usuário.
>
> **Imagens fora do repositório:** se o usuário as puser na pasta do CAR, movê-las (com o
> consentimento dele) para `Documentos/M360-campo/<UF>-<CAR>-<nome>/`.

---

# Passo 0 — Identificar o CAR

```
UF e número do CAR (ex.: DF-0003):
Nome da propriedade (opcional):
```

1. Existe `src/DRY/horta/cars/<UF>-<CAR>/`?
   - **Sim:** ler `no99/nodeConfig.h` (setores = solenoides 31–37 apresentadas; bomba = child
     38; vazão = child 21; hidroponia = child 39), `no01/nodeConfig.h` e demais `no<NN>/`
     (sondas `LP_SRC_SOIL`, `LP_HAS_DHT`, `LP_HAS_ONEWIRE`, `LP_POWER_FIXED_5V` /
     `LP_POWER_BATTERY`) e a linha do CAR em `src/DRY/horta/inventario.md` §1.1 (rádio).
     Apresentar o resumo ao usuário para confirmar antes do Passo 1.
   - **Não:** CAR novo. Perguntar **nRF24 ou LoRa** (regra do `CLAUDE.md`) e quantos setores,
     sondas e sensores de clima a propriedade vai ter. Avisar que o firmware desse CAR ainda não
     existe: a lista sai das respostas, e o `m360-node-factory.md` cria os nós depois.

2. Existe `src/DRY/horta/cars/<UF>-<CAR>/materiais/levantamento.md`?
   - **Sim:** é uma revisão. Ler as respostas anteriores e perguntar só o que mudou.

---

# Passo 1 — Material do local (imagens e vídeos)

Pedir, antes das perguntas, porque as fotos respondem várias delas:

```
[ ] Vista geral da área, de um ponto alto se possível
[ ] Cada canteiro/setor, com trena esticada ao longo do comprimento
[ ] Ponto de água: torneira, caixa d'água ou poço, mostrando a rosca/diâmetro do cano
[ ] Caminho do ponto de água até os canteiros (vídeo andando, ou fotos em sequência)
[ ] Local previsto para o quadro elétrico e a tomada 220 V mais próxima
[ ] Local previsto para o gateway (onde chega o Wi-Fi)
[ ] Croqui à mão com as distâncias, se o usuário tiver
```

Para cada imagem recebida, registrar em `levantamento.md` (Passo 5) o nome do arquivo e o que
se tirou dela. As imagens **não** entram no repositório: ficam com o usuário (Drive ou celular).

---

# Passo 2 — Elicitação (STOP & WAIT)

Perguntar só o que o Passo 0 e o Passo 1 não responderam. Agrupar por bloco e mostrar, ao lado
de cada pergunta, o valor que o agente já deduziu das fotos, para o usuário só confirmar.

## 2.0 Tipo de instalação

Decidir antes das outras perguntas, porque muda a lista inteira:

```
[ ] Nova: não há irrigação; a lista inclui emissores, linhas e conexões de tudo
[ ] Automação de um sistema existente: já há gotejamento (com timer, registro manual ou nada);
    perguntar o que se reaproveita (emissores, linhas, filtro) e o que o M360 substitui
Plantio: [ ] canteiros no chão  [ ] floreiras/vasos (emissor pontual por vaso)  [ ] misto
```

No sistema existente com uma linha só, separar em setores exige uma linha nova (ou um corte na
existente) do cabeçal até cada setor: é aí que está a maior parte da hidráulica a comprar.
Exemplo: `cars/DF-0003/materiais/levantamento.md` (terraço, timer substituído, gotejadores
reaproveitados).

## 2.1 Água

```
Origem: [ ] rede pressurizada  [ ] caixa d'água elevada  [ ] poço/cisterna com bomba
Diâmetro e tipo do cano no ponto de água (ex.: PVC soldável 25 mm, rosca 3/4"):
Pressão disponível (se souber; senão, altura da caixa em relação aos canteiros):
Já existe filtro? Registro geral?
Bomba: já existe? (potência, 220 V ou 127 V)  — só se não houver pressão
```

## 2.2 Setores e canteiros

Para **cada** setor (um setor = uma solenoide):

```
Nº de canteiros no setor:
Comprimento × largura de cada canteiro (m):
Linhas de gotejo por canteiro:
Cultura e espaçamento entre plantas (se o emissor ainda não foi escolhido):
```

## 2.3 Emissor

```
[ ] Fita gotejadora (16 mm)     espaçamento entre gotejadores: ___ cm   vazão: ___ L/h
[ ] Mangueira gotejadora (16 mm) espaçamento: ___ cm                    vazão: ___ L/h
[ ] Microaspersor / outro
```

Sem escolha do usuário, propor fita 16 mm, gotejador a 20 cm, 1,6 L/h, e registrar como
`estimativa`.

## 2.4 Traçado e distâncias (metros)

```
Ponto de água → cabeçal de válvulas:
Cabeçal → início de cada setor (uma distância por setor):
As válvulas ficam juntas num cabeçal, ou cada uma no seu setor?
Mudanças de direção da linha principal e das derivações (nº de curvas):
Quadro elétrico → cabeçal (ou → cada válvula, se espalhadas):
Tomada 220 V → quadro:
Quadro → local do gateway:
```

## 2.5 Energia e abrigo

```
O quadro fica abrigado da chuva e do sol direto?
O gateway terá fonte própria ou sai do quadro?
Nó de sensores (LP): fonte fixa 5 V ou bateria + painel solar?  — se o firmware já diz, só confirmar
```

## 2.6 O que já existe

```
Materiais que o usuário já tem e não precisam ser comprados (vão com Status "em estoque"):
```

⚠️ Não prosseguir enquanto as respostas não estiverem confirmadas. O que faltar vai para
`Pendências` como `estimativa` (R2).

---

# Passo 3 — Conferências antes de calcular

| Conferência | Regra | Se falhar |
|---|---|---|
| Vazão do setor × sensor de vazão | Vazão do setor (L/min) = nº de gotejadores × vazão do gotejador (L/h) ÷ 60. O YF-S201 (½") mede de **1 a 30 L/min** | Acima de 30 L/min: sensor de 1" (YF-DN25 ou equivalente) e avisar que o fator de pulsos do firmware muda. Abaixo de 1 L/min: avisar que a medida fica no ruído |
| Vazão do setor × solenoide | Solenoide ½" até ~25 L/min; acima, ¾" ou 1" | Trocar o diâmetro da válvula e das conexões dela |
| Pressão × solenoide | A solenoide comum de diafragma precisa de pressão para abrir (tipicamente 0,2–0,5 bar; conferir no modelo). Rede da rua atende; caixa d'água pouco acima dos canteiros (alguns metros de coluna) pode não atender | Solenoide de ação direta (abre sem pressão) ou bomba |
| Emissores pontuais (vasos) | Vazão do setor = nº de gotejadores × vazão de cada um: com poucos gotejadores ela fica abaixo de 1 L/min e o YF-S201 não mede | Contar os gotejadores por setor antes de escolher o sensor de vazão |
| Setores × firmware | Nº de setores = nº de solenoides do `nodeConfig.h` (R3) | Parar e perguntar |
| Uma válvula por vez | O Nó 99 aciona **um canal MUX por vez** (`inventario.md` §7.2): a fonte de 12 V dimensiona para **uma** solenoide aberta | — |
| Comprimento da linha de gotejo | Fita 16 mm com gotejador a 20 cm: não passar de ~50–80 m por linha sem conferir o catálogo do fabricante (perda de uniformidade) | Dividir a linha, alimentar pelo meio ou anotar em `Pendências` |
| Queda de tensão no cabo da solenoide | ΔV = 2 × L × I × 0,0178 ÷ S (L em m, só ida; I em A; S em mm²). Manter ΔV ≤ 1,2 V (10 % de 12 V) | Aumentar a bitola |

Mostrar o resultado das conferências ao usuário antes do Passo 4.

---

# Passo 4 — Regras de cálculo

Quantidades sempre arredondadas **para cima**, na unidade em que o item é vendido (rolo, barra
de 6 m, metro, peça). Folga padrão: **+10 %** em tubos, fitas e cabos; **+1 peça** por tipo de
conexão pequena (ou +10 %, o que for maior).

## 4.1 Hidráulica

| Item | Regra |
|---|---|
| Fita/mangueira gotejadora | Σ (linhas × comprimento do canteiro) × 1,10, em rolos do tamanho escolhido |
| Linha por setor (sistema existente ou vasos) | Σ (distância cabeçal → fim de cada setor) × 1,10, no tubo que o usuário escolher. Mangueira flexível dispensa joelho nas curvas |
| Conector de microtubo (vasos) | 1 por gotejador religado à linha nova, + vazador para furar a mangueira. Sem a contagem, quantidade vazia e pendência |
| Coletor das solenoides no cabeçal | Tês = setores − 1, 1 joelho no último, niples entre peças (estimar e abrir pendência das roscas macho/fêmea) |
| Conector inicial de fita (com anel de vedação) | 1 por linha de gotejo |
| Final de linha (anel/tampão de fita) | 1 por linha de gotejo |
| Derivação (PE 16/20 mm ou PVC 25 mm) | Largura somada dos canteiros do setor + distância cabeçal → setor, × 1,10 |
| Tampão/final da derivação | 1 por derivação |
| Linha principal | Distância ponto de água → cabeçal × 1,10, no diâmetro do ponto de água |
| Joelho 90° | Nº de curvas informado ou contado nas fotos |
| Tê | 1 por saída do cabeçal para setor (menos 1 no último, que usa joelho) + 1 por derivação que alimente canteiros dos dois lados |
| Luva de emenda | 1 por emenda de barra/rolo (comprimento ÷ tamanho da barra ou rolo) |
| Válvula solenoide 12 V DC, NF | 1 por setor, no diâmetro do Passo 3 |
| Adaptadores da solenoide (rosca × soldável ou × espigão) | 2 por solenoide |
| Registro manual de esfera | 1 geral + 1 por setor (para isolar uma válvula em manutenção) |
| Filtro de disco 120 mesh | 1 na entrada, antes do sensor de vazão e das válvulas |
| Sensor de vazão (YF-S201 ou o do Passo 3) | 1 por entrada de água (child 21 do Nó 99), depois do filtro e antes do cabeçal |
| Adaptadores do sensor de vazão | 2 (rosca ½" do sensor × tubo da linha) |
| Fita veda-rosca | 1 rolo por cabeçal |
| Bomba de irrigação | Só se o `nodeConfig.h` apresentar o child 38, ou se a origem for poço/cisterna |

## 4.2 Elétrica do quadro (M360-ACT, `hardware/ARQUITETURA_FAMILIA.md` §5.1)

| Item | Regra |
|---|---|
| Fonte slim 220 V → 12 V | Corrente ≥ 1,5 × (1 solenoide + cargas de 12 V simultâneas) e **no mínimo 2 A**. A corrente da bobina vem da etiqueta da solenoide; sem ela, supor 0,5 A e pôr em `Pendências` |
| Conversor DC-DC step-down ajustável (tipo LM2596) | 1 para o barramento de **5,0 V** (máx. 5,1 V: limite da ACT e da GW). Um segundo, de 3,3 V, só se alguma carga do quadro usar: a ACT e a GW geram o próprio 3,3 V |
| Módulo de relé 5 V com opto e JD-VCC | As solenoides A–D saem juntas pela porta **J3** da ACT (um RJ45, `ARQUITETURA_FAMILIA.md` §7): até 4 setores, **um módulo de 4 canais**. Bomba (J4): módulo à parte, que aguente a partida em 220 V. Retirar o jumper JD-VCC/VCC |
| Cabo de rede CAT5e externo + conectores RJ45 | Um RJ45 por porta usada (ACT: J3 relés, J5 vazão; LP: J1 solo, J2 clima e ch6) + 2 de folga. Na LP, uma porta atende sensores em lugares diferentes (J1 = três estacas): um cabo por estaca até a caixa do nó e emenda do VCC/GND com conector Wago dentro dela |
| Cabo PP 2 vias | Σ (distância quadro → cada válvula) × 1,10, na bitola da conferência de queda de tensão; com cabeçal junto ao quadro, um trecho curto por válvula |
| Conector de emenda à prova d'água (gel ou Wago em caixinha) | 2 por solenoide (uma emenda por fio) |
| Caixa hermética IP65 | 1 para o quadro, com espaço para fonte, 2 conversores, relés e a ACT |
| Prensa-cabo | 1 por cabo que sai da caixa (alimentação + 1 por válvula ou por cabo multivias + bomba + vazão) |
| Cabo de alimentação 220 V + plugue | Distância tomada → quadro × 1,10 |
| Cabo do sensor de vazão (3 vias) | Distância cabeçal → quadro × 1,10 |
| Disjuntor/fusível de entrada | 1 no 220 V do quadro |

## 4.3 Eletrônica

| Item | Regra |
|---|---|
| Placa M360-GW + D1 mini | 1 por CAR, mais fonte 5 V/1 A se não sair do quadro (Passo 2.5) |
| Placa M360-ACT + Pro Mini 3,3 V | 1 por Nó 99 |
| Placa M360-LP + Pro Mini 3,3 V | 1 por nó de sensores (`no01`, `no02`…) |
| Rádio | LoRa: 1 RFM95W 915 MHz (mezanino M360-RF) + antena 915 MHz por placa. nRF24: 1 nRF24L01+ por placa. **Mesmo rádio em todas** (um rádio por CAR) |
| Sonda de solo resistiva | 1 por `LP_SRC_SOIL` do `nodeConfig.h` |
| DHT11 / DS18B20 | 1 se `LP_HAS_DHT` / `LP_HAS_ONEWIRE` = 1 |
| Nó LP a bateria (`LP_POWER_BATTERY`) | Célula 18650 + suporte + painel solar 6 V (TP4056 já está na placa) |
| Nó LP em fonte fixa (`LP_POWER_FIXED_5V`) | Fonte 5 V ou cabo do barramento de 5 V do quadro |
| Caixa IP65 do nó LP | 1 por nó LP, com prensa-cabos para as sondas |

> As placas M360 têm BOM própria de fabricação em `hardware/<placa>/fabricacao/`: aqui entram
> como **uma linha por placa montada**, não peça a peça.

---

# Passo 5 — Entregáveis

## 5.1 Planilha Google Sheets

Título: `M360 — Materiais <UF>-<CAR> — <nome da propriedade> — <AAAA-MM-DD>`.
Antes de criar, carregar a skill `anthropic-skills:google-workspace` (conector Google Sheets).
Sem o conector disponível, gerar `materiais.csv` na pasta do Passo 5.2 para o usuário importar
no Google Sheets (Arquivo → Importar).

**Aba `Resumo`:** CAR, propriedade, rádio, data, nº de setores, vazão por setor, fonte de
água, total estimado (soma da aba `Materiais`, fórmula), nº de pendências abertas.

**Aba `Materiais`** — uma linha por item, agrupada por seção (Hidráulica, Elétrica, Eletrônica):

| Coluna | Conteúdo |
|---|---|
| Seção | Hidráulica / Elétrica / Eletrônica |
| Item | Nome comercial curto (ex.: "Válvula solenoide 12 V DC NF ½\"") |
| Especificação | O que importa na compra: diâmetro, tensão, rosca, bitola, mesh |
| Qtd | Número, já arredondado para a unidade de venda |
| Unidade | peça, m, rolo, barra 6 m |
| Base de cálculo | A conta (ex.: "4 setores × 1") |
| Origem | `firmware` / `resposta` / `foto` / `regra` / `estimativa` (R2) |
| Status | a comprar / em estoque / comprado |
| Preço unit. (R$) | Vazio (R4) |
| Total (R$) | Fórmula `=Qtd × Preço unit.` |
| Fornecedor / link | Vazio, ou link com data da consulta |
| Obs. | Incertezas, alternativas |

Congelar a linha de cabeçalho; formato de moeda nas colunas de preço; filtro ligado.

**Quantidades como fórmula:** distâncias, nº de setores, folga e as demais entradas ficam na
aba `Premissas`, e a `Qtd` das linhas derivadas é fórmula sobre elas (`=Premissas!B2` para as
solenoides, `ROUNDUP(...)` para metros). Mudar uma medida recalcula a lista.

> ⚠️ **Planilha em português (`locale` pt_BR): separador `;` nas fórmulas.** Com a planilha
> em pt_BR, o conector interpreta a fórmula no padrão do idioma: `=ROUNDUP(x,0)` vira
> `#ERROR!` e só `=ROUNDUP(x;0)` funciona (visto em 2026-12-18). Ou se troca o `locale` antes
> de escrever as fórmulas e escreve com `;`, ou se escreve com `,` e só então se troca o
> `locale`, regravando as fórmulas com mais de um argumento. Conferir com `get_values` no fim.

**Aba `Premissas`:** cada resposta do Passo 2 e cada valor tirado de foto, com o arquivo.

**Aba `Pendências`:** cada `estimativa` e cada conferência do Passo 3 que ficou em aberto,
com a pergunta que a resolve.

## 5.2 Registro no repositório

`src/DRY/horta/cars/<UF>-<CAR>/materiais/levantamento.md`, curto:

```markdown
# Materiais <UF>-<CAR> — <propriedade>

Planilha: <link>  ·  Versão: <AAAA-MM-DD>

## Respostas
(blocos 2.1 a 2.6, como o usuário respondeu)

## Fotos usadas
| Arquivo | O que se tirou |

## Conferências (Passo 3)
| Conferência | Resultado |

## Pendências abertas
```

Serve para a próxima revisão (Passo 0, item 2) partir das respostas anteriores. Não guarda
imagens, preços nem dados pessoais do proprietário.

---

# Passo 6 — Checklist pré-entrega

| # | Verificação |
|---|---|
| 1 | Nº de solenoides, relés e adaptadores de válvula bate com os setores do `nodeConfig.h` (R3) |
| 2 | Nº de conectores iniciais = nº de finais de linha = nº de linhas de gotejo |
| 3 | Sensor de vazão dentro da faixa para a vazão de cada setor (Passo 3) |
| 4 | Fonte de 12 V com folga para uma solenoide aberta + demais cargas de 12 V |
| 5 | Barramento de 5 V anotado como "ajustar em 5,0 V" na Obs. do step-down |
| 6 | Mesmo rádio em todas as placas do CAR |
| 7 | Nenhuma linha sem `Origem` e `Base de cálculo`; toda `estimativa` está em `Pendências` |
| 8 | Nenhum preço preenchido sem link e data (R4) |
| 9 | `levantamento.md` criado/atualizado com o link da planilha |

Ao final, apresentar ao usuário: o link da planilha, o número de itens por seção, as
conferências do Passo 3 e a lista de pendências — o que ele precisa responder ou medir no
local para a lista ficar fechada.
