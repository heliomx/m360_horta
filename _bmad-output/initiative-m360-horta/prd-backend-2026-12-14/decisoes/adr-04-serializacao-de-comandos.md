---
title: "ADR-04 — Serialização de comandos de atuação"
template: decision-record
status: draft
created: 2026-12-14
updated: 2026-12-14
parent: _bmad-output/initiative-m360-horta/prd-backend-2026-12-14/PRD-Backend.md
---

# ADR-04 — Serialização de comandos de atuação

## Status

**Proposto.** Decide: épico 5. Necessário antes da história 5.3 (serialização do MUX e eco não pedido).

## Context

Hoje o Node-RED mantém **uma fila de ACK por gateway**: só um comando de relé em voo por instalação, e o resto espera (CB-10). A v1.3 pedia **fila por nó**, com o `mux99` serializado como grupo (RF-CMD-08).

As forças:

- O eco só identifica nó, child e payload. Dois comandos ao mesmo child em voo não se distinguem.
- O MUX do Nó 99 liga um canal só. Dois ONs no grupo em voo produzem preempção, e a ordem dos ecos decide o estado final.
- A estufa tem um nó atuador por instalação. A fila por gateway e a fila por nó hoje se comportam igual.
- A retentativa leva até ~35 s. Com fila por gateway, um nó mudo atrasa o OFF de outro nó da mesma instalação pelo mesmo tempo.
- O failsafe não rearma com ON repetido (AD-2).

## Decision drivers

1. Um OFF nunca espera atrás de um comando que vai falhar.
2. A confirmação nunca casa com o eco do comando errado (INV-1).
3. O grupo `mux99` nunca tem dois comandos em voo.
4. Simplicidade.

## Options considered

| Opção | A favor | Contra |
|---|---|---|
| **Por gateway (como o Node-RED)** | Simples; comportamento provado em produção | Nó atuador mudo atrasa todos os outros da instalação; não escala quando houver dois nós atuadores |
| **Por nó, com um comando de atuação em voo por nó** | Isola nós; o `mux99` fica serializado de graça, porque é um nó só | Grupo que atravesse nós (não existe hoje) precisaria de regra própria |
| **Por grupo físico (AD-6)** | Mais paralelismo: bomba 38 em voo junto com solenóide 31 | Dois comandos ao mesmo nó em voo; o gateway envia em série de qualquer jeito |

## Decision

We will serialize por **nó**: no máximo um comando de atuação em voo por `(instalação, nó)`, fila FIFO por nó, e o `mux99` herda a serialização por estar num nó só. OFF de segurança (reconciliador, failsafe do backend) entra na **frente** da fila do nó. [ASSUMPTION: proposta da análise reversa; não confirmada]

## Consequences

- Mais fácil: um nó mudo não atrasa outro; a confirmação é inequívoca por nó.
- Mais difícil: OFF na frente da fila é uma regra a testar (cenário: OFF do reconciliador com ON do usuário em retentativa).
- Diferença de paridade esperada contra o Node-RED na fase 3, registrada no catálogo (CB-10).

## Confirmation

Cenário de aceite no simulador: Nó 99 sem eco em retentativa e Nó 98 simulado recebendo comando no mesmo instante; o do 98 confirma sem esperar os 35 s.
