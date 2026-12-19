# Esquema elétrico do Nó 99 — DF-0002

Para quem monta o quadro. Folhas em um arquivo só, para imprimir: [esquema-no99.pdf](esquema-no99.pdf).

**Ainda não montado nem testado.** Os pinos da placa vêm da netlist do `M360-ACT.kicad_sch` e as saídas, do
`nodeConfig.h` desta pasta. A parte do quadro que já existe foi deduzida das fotos: o eletricista confirma.

## Folha 1: 220 V e comando da bomba

![Folha 1](esquema-folha1-220v.svg)

## Folha 2: 12 V, 5 V e sinais

![Folha 2](esquema-folha2-12v-5v-sinais.svg)

## Lista de fios

### 220 V (fio 1,0 mm², pelo menos 750 V)

| # | De | Para | Observação |
|---|---|---|---|
| 1 | Fase, depois do DR | Q1 (C2), entrada | Não tirar da saída do JPF-1 |
| 2 | Q1, saída | G1, L | |
| 3 | Barramento azul (neutro) | G1, N | |
| 4 | Barramento verde (terra) | G1, PE | |
| 5 | JPF-1, borne 14 (fase de comando) | S1, 13 e 23 | Pelos bornes cinza, se o eletricista confirmar o uso deles |
| 6 | S1, 14 (manual) | FT1, 95 | |
| 7 | S1, 24 (automático) | Módulo relé, COM2 | |
| 8 | Módulo relé, NA2 | FT1, 95 | Mesmo ponto do fio 6 |
| 9 | FT1, 96 | KM1, A1 | Já deve existir |
| 10 | KM1, A2 | Neutro | Já existe (fio azul) |
| 11 | RC1 | KM1, A1 e A2 | Em paralelo com a bobina |

Se o térmico estiver hoje do lado do neutro (entre A2 e o barramento), deixar onde está e levar os fios 6 e 8
direto ao A1. O que importa é ele continuar em série com a bobina nos dois modos.

### 12 V e 5 V (dentro do quadro, fio 1,0 mm²)

| # | De | Para |
|---|---|---|
| 12 | G1, +12 V | X1-8 |
| 13 | G1, 0 V | X1-5 |
| 14 | X1-7 | U1, IN+ |
| 15 | X1-4 | U1, IN− |
| 16 | U1, OUT+ | X1-1 |
| 17 | U1, OUT− | X1-3 |
| 18 | X1-1 | ACT, J1-1 (5 V) |
| 19 | X1-3 | ACT, J1-2 (GND) |
| 20 | X1-2 | Módulo relé, JD-VCC |
| 21 | X1-4 | Módulo relé, GND |
| 22 | X1-7 | Módulo relé, COM1 |
| 23 | Módulo relé, NA1 | X1-9 |
| 24 | V1 (1N5408): faixa em X1-9 | outro lado em X1-6 |

Pontes entre bornes: 1–2 (5 V), 3–4–5–6 (0 V) e 7–8 (12 V). Não há ponte de trilho na lista de compras:
usar fio de 1,0 mm² com ilhós.

### Cabos de sinal e de campo

| # | De (ACT) | Cor T568B | Para |
|---|---|---|---|
| 25 | J3, pino 1 | branco-laranja | Módulo relé, IN1 (válvula, child 31) |
| 26 | J3, pino 7 | branco-marrom | Módulo relé, VCC |
| 27 | J4, pino 2 | laranja | Módulo relé, IN2 (bomba, child 38) |
| 28 | J5, pino 1 | branco-laranja | Sensor, sinal (amarelo) |
| 29 | J5, pino 7 | branco-marrom | Sensor, +5 V (vermelho) |
| 30 | J5, pino 8 | marrom | Sensor, GND (preto) |
| 31 | X1-9, cabo PP 2 × 2,5 mm² | — | Solenoide, fio + |
| 32 | X1-6, cabo PP 2 × 2,5 mm² | — | Solenoide, fio − |

- Isolar a ponta dos outros fios do CAT5e. O marrom do J3 e do J4 (pino 8) também fica isolado: o GND do
  módulo vem do fio 21, para a corrente das bobinas não passar pelo cabo de rede.
- As cores dos fios do sensor são as usuais. Conferir na folha do modelo comprado.
- O conector com gel da lista costuma ser para fio fino. Para o cabo de 2,5 mm², usar um que aceite essa bitola.
- Solenoide com eletrônica ou LED embutido tem polaridade: seguir + e −. Bobina simples liga dos dois jeitos.

## Segurança

- Só eletricista mexe no 220 V, com o disjuntor geral desligado e a ausência de tensão medida.
- O módulo relé tem 12 V no canal 1 e 220 V no canal 2, lado a lado. Fixar em suporte isolante, cobrir os
  bornes do canal 2 e levar os fios de 220 V por outro caminho.
- Nunca unir o 0 V ao neutro nem ao terra.
- O relé K2 comanda só a bobina do contator, nunca o motor.

## Ordem de teste

1. **Sem a placa, o módulo e o sensor:** ligar Q1, medir 12 V em X1-7/X1-5 e ajustar U1 até 5,0 V em X1-1/X1-3
   (máximo 5,1 V).
2. **Cabos de rede, desligados:** continuidade do branco-laranja com o pino 1 e do branco-marrom com o
   pino 7 da placa. Plugue espelhado põe 5 V nas linhas de sinal.
3. **Placa e módulo, sem a solenoide e com S1 em desligado:** ligar e esperar 1 minuto. Nenhum relé pode bater.
4. **Comando pelo Node-RED:** ligar a válvula (K1 fecha). Ligar a bomba (K1 e K2 fecham). Desligar a válvula
   (os dois abrem). KM1 continua parado, porque S1 está em desligado.
5. **S1 em manual:** KM1 fecha sem depender do Nó 99. Com água e registros abertos, conferir a bomba.
6. **S1 em automático:** repetir o teste 4 com a solenoide ligada e água. Medir a tensão na válvula: pelo
   menos 10,8 V.
7. **Sensor:** com água correndo, a vazão aparece no Node-RED. O valor só fica certo depois de calibrar o fator
   do YF-DN40 no firmware.

Na semana de medição a válvula ainda não está instalada: deixar S1 em manual ou desligado, nunca em automático.

## A confirmar no quadro

1. Qual dos dois contatores é o da bomba e o que o outro aciona.
2. Se o comando sai do C10 e passa pelo JPF-1 (11–14), e para que servem os 4 bornes cinza, que nas fotos
   estão sem fio embaixo.
3. Como a chave manual atual está ligada. A S1 a substitui; as duas não ficam em paralelo.
4. Se há 220 V entre fase e neutro (os contatores têm bobina de 220 V e as fotos mostram fio preto e azul).
5. Ajuste dos térmicos: as faixas das fotos (2,5–4 A e 7–10 A) não cobrem os ≈ 5 A do motor.
6. Tipo da S1: precisa de dois contatos NA, um para cada lado, e os dois abertos no centro.
