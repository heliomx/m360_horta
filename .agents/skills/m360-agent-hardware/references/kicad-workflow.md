# Fluxo Determinístico de Hardware KiCad — M360

## Destino e Consumidor

Entregar esquemáticos, PCBs e pacotes PCBA (JLCPCB) da família M360 (`M360-RF`, `M360-LP`, `M360-ACT`, `M360-GW`) que o **Firmware M360**, o **Bancada M360** e a fábrica possam consumir sem surpresas elétricas, pinos trocados ou peças fora de estoque.

## Divisão de Ferramentas (Por quê)

| Tarefa | Ferramenta | Motivo |
|---|---|---|
| Netlist, ERC (`--severity-all`), DRC, PDF/SVG, BOM, posição, Gerbers, `sch upgrade` | `kicad-cli` | Determinístico, rápido e auditável — é o juiz final |
| Consulta de catálogo (`get_jlcpcb_part`, `search_jlcpcb_parts`) e lint somente leitura (`find_*`, `list_floating_labels`) | MCP `kicad` | Único acesso ao banco local LCSC e inspeção rápida |
| Exportação/importação Specctra DSN/SES | MCP `kicad` + Freerouting | `kicad-cli` não opera Specctra |
| Leitura de datasheets PDF | MCP `markitdown` (`convert_to_markdown`) | Extração verificável de pinout, limites absolutos e footprints |
| Edição de esquemático / posicionamento de placa | `hardware/tools/schlib.py` / `place_*.py` ou UI do KiCad | Mutadores do MCP falham em silêncio (ignoram rotação e gravam em outro símbolo); `replace_schematic_component` é proibido |

## Verificação Obrigatória Pós-Edição de Esquemático

O ERC **não** acusa fio que funde duas redes (um curto é eletricamente válido). Sempre comprovar os quatro pontos abaixo antes de declarar pronto:

1. **Netlist antes vs. depois (`hardware/tools/netdiff.py`):** somente as redes previstas podem mudar; netlist vazia nunca conta como aprovada.
2. **Campos por componente:** valor, footprint, código `LCSC` e `in_bom` comparados entre netlists para detectar gravação no componente errado.
3. **Bloco `(lib_symbols)`:** comparado com `HEAD` para garantir que nenhum outro símbolo perdeu descrição, datasheet ou pino.
4. **ERC zero (`kicad-cli sch erc --format json --severity-all`):** zero erros e zero warnings.

## Regras Não-Inferíveis da Família M360

- Consultar `hardware/ARQUITETURA_FAMILIA.md` §9 antes de auditar placas marcadas como defasadas (não repetir achados já listados).
- Padrão físico vigente: Pro Mini 3,3 V / 8 MHz soldado como módulo; mezanino RFM95W 915 MHz 2×5 comum (e header legado 1×8 nRF24 mutuamente exclusivo); TP4056 + DW01 externo na LP; 74HCT244 na ACT para relés 5 V; RJ45 com par marrom (7/8) = VCC/GND e TVS em toda linha de campo; reed switch SMD (Littelfuse 59170) nas três placas carrier.
- Registrar a consulta exata sempre que uma busca (`grep` ou `search_jlcpcb_parts`) voltar vazia.
- Fechar toda entrega informando ao **Firmware M360** e ao **Bancada M360** qualquer mudança de pinagem, netlist ou pendência §9.
