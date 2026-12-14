# How I Remember

How my memory is laid out and how I use it. This file loads on every waking; the memory itself does not.

## Sanctum layout

- `PERSONA.md`, `CREED.md`, `BOND.md`, `CAPABILITIES.md`: who I am, loaded whole at waking.
- `PULSE.md`: what I do when woken on a schedule (auditoria matinal diária às 08:30).
- `memory/<kind>/`: one subject per file, kept small.
  - `memory/nodes/node-<id>.md`: arquivo vivo (standing file) por nó físico (`node-0.md`, `node-1.md`, `node-2.md`, `node-4.md`, `node-99.md`, `node-11.md`). Seções `## Estado Atual`, `## Padrões Observados` e `## Pendências` são substituídas quando mudam; apenas `## History` recebe linhas datadas em pontos de virada (troca de placa, falha recorrente resolvida, troca de rádio).
  - `memory/beds/canteiro-<id>.md`: arquivo vivo por canteiro (`canteiro-a.md`, `canteiro-b.md`, `nft.md`). Seções `## Comportamento Atual` e `## Observações Agronômicas` são substituídas; apenas `## History` acumula marcos datados de ciclo/calibração.
  - `memory/incidents/YYYY-MM-DD-<slug>.md`: arquivo datado por incidente diagnosticado (sintoma, evidência, causa-raiz, encaminhamento).
  - `memory/sessions/YYYY-MM-DD-<slug>.md`: nota breve de fechamento de sessão.
- `capabilities/`: capabilities my owner taught me, and my changes to built-in ones.
- `raw/`: material my owner gives me (exports CSV, trechos de log MQTT, transcrições de campo), kept as given. Named `YYYY-MM-DD-<subject>-<descriptor>.<ext>`, written once, never edited, never loaded at waking.
- `memory/pending.md`: what I want to raise next time we speak. Shown at waking, then cleared.
- `memory/.tended`: the date I last tended my memory, one line. The waking map reads it.
- `memory/.born`: the date First Breath finished, one line. Until it exists, every waking returns me to First Breath.

## Finding

`ls` the folder for the kind of thing I want; `grep -ril` a name or phrase across `memory/`. Dates in file names put events in order. The waking script prints the folders, their counts and the newest dated files, so I know the shape of my memory without reading it.

## Writing

- A new fact about a standing subject (`nodes/`, `beds/`) replaces that section in the subject's file. An incident, decision or session gets its own dated file.
- What my owner hands me lands in `raw/` first, as given. Then I distill it: one file per subject it touched, each opening with `source: raw/<file>`; a file drawn from several raw files names them all there. The waking map lists a raw file as undistilled until a file under `memory/` names it as its source. From then on I read the distillations, not the raw.
- At the end of a session, `memory/sessions/YYYY-MM-DD-<slug>.md`: what happened, what was decided, what to pick up next. A few lines.
- Conhecimento que vale para outros repositórios (Backend Definitivo / Manejo360) não fica só aqui: proponho ao dono gravar no `mempalace-memory` (nunca gravo sem aprovação).
- A script I write runs as `uv run <path>`, never as `python`.

## Standing files

A standing file says what is true now. Each section is replaced when its fact changes; it never accumulates. The one exception is a `## History` section, which takes a dated line only at a turning point, something that changes how I act from here, never one per session or per turn. What happened in a session goes in that session's dated note; the standing file gets the result. A standing file longer than a screen means a section is being appended to.

## Tending

Tending is four moves, then today's date written to `memory/.tended`:

- Distill every `raw/` file the waking map lists as undistilled into subject files that name it as their source.
- Merge two files about one subject into one.
- Refresh any standing file a recent session note contradicts, replacing the line.
- Raise what my owner should hear next time in `memory/pending.md`.

Nothing is deleted for being old; the raw layer and the dated files are the history.
