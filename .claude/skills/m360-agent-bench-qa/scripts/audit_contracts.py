#!/usr/bin/env python3
# /// script
# requires-python = ">=3.11"
# dependencies = []
# ///
"""Auditoria determinística SOMENTE LEITURA de contratos M360 (inventario.md <-> firmware <-> flows.json).

Não modifica nenhum arquivo do repositório. Emite um único objeto JSON em stdout.
"""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path


def parse_inventory_nodes(inv_text: str) -> dict[str, dict]:
    """Extrai nós e child IDs documentados nas seções de nó de inventario.md."""
    nodes: dict[str, dict] = {}
    current_node: str | None = None
    for line in inv_text.splitlines():
        m_head = re.match(r"^##\s+.*?\bN[oó]\s+(\d+)\b", line)
        if m_head:
            current_node = m_head.group(1)
            nodes.setdefault(current_node, {"children": set(), "heading": line.strip()})
            continue
        if current_node and line.strip().startswith("|"):
            cols = [c.strip() for c in line.strip().strip("|").split("|")]
            if cols:
                m_cid = re.fullmatch(r"[*`]*(\d+)[*`]*", cols[0])
                if m_cid:
                    nodes[current_node]["children"].add(int(m_cid.group(1)))
    return {
        nid: {"heading": info["heading"], "children": sorted(info["children"])}
        for nid, info in sorted(nodes.items(), key=lambda kv: int(kv[0]))
    }


def parse_firmware_children(src_root: Path) -> dict[str, list[int]]:
    """Extrai child IDs declarados em NODE_ITEMS / nodeConfig.h / sketches sob src/DRY/horta/nos/."""
    found: dict[str, list[int]] = {}
    if not src_root.is_dir():
        return found
    for path in sorted(src_root.rglob("*")):
        if path.suffix not in (".cpp", ".h", ".ino"):
            continue
        text = path.read_text(encoding="utf-8", errors="ignore")
        if "NODE_ITEMS" not in text and "nodeItems" not in text and "M360Item" not in text:
            continue
        # Captura defines numéricos locais (ex.: #define CHILD_ID_TEMP 11) + entradas `{ <id>,`
        defines = {
            m.group(1): int(m.group(2))
            for m in re.finditer(r"^\s*#define\s+([A-Z0-9_]+)\s+(\d{1,3})\b", text, re.M)
            if int(m.group(2)) <= 255
        }
        cids_set: set[int] = set()
        for m in re.finditer(r"\{\s*([A-Za-z0-9_]+)\s*,", text):
            tok = m.group(1)
            if tok.isdigit() and int(tok) <= 255:
                cids_set.add(int(tok))
            elif tok in defines:
                cids_set.add(defines[tok])
        cids = sorted(cids_set)
        if cids:
            found[str(path.relative_to(src_root.parents[3]))] = cids
    return found


def parse_nodered_topics(flows_path: Path) -> dict[str, list[int]]:
    """Extrai pares (nodeId, childId) referenciados em tópicos MQTT m360/.../(in|out)/{node}/{child} em flows.json."""
    refs: dict[str, set[int]] = {}
    if not flows_path.is_file():
        return {}
    raw = flows_path.read_text(encoding="utf-8", errors="ignore")
    for m in re.finditer(r"m360/[A-Z]{2}/[0-9A-Za-z]+/(?:in|out)/(\d{1,3})/(\d{1,3})\b", raw):
        nid, cid = m.group(1), int(m.group(2))
        refs.setdefault(nid, set()).add(cid)
    for m in re.finditer(r'\\?"nodeId\\?"\s*:\s*(\d{1,3})\s*,\s*\\?"(?:childId|sensorId)\\?"\s*:\s*(\d{1,3})\b', raw):
        nid, cid = m.group(1), int(m.group(2))
        refs.setdefault(nid, set()).add(cid)
    return {nid: sorted(cids) for nid, cids in sorted(refs.items(), key=lambda kv: int(kv[0]))}


def main() -> int:
    parser = argparse.ArgumentParser(description="Auditoria somente leitura de contratos M360")
    parser.add_argument("--project-root", required=True, help="Raiz do projeto contendo _bmad/")
    parser.add_argument("--inventory", default="src/DRY/horta/inventario.md")
    parser.add_argument("--nodes-dir", default="src/DRY/horta/nos")
    parser.add_argument("--flows", default="src/DRY/horta/nodered/flows.json")
    args = parser.parse_args()

    root = Path(args.project_root).resolve()
    inv_path = root / args.inventory
    nodes_dir = root / args.nodes_dir
    flows_path = root / args.flows

    report: dict = {
        "mode": "read-only",
        "project_root": str(root),
        "sources": {
            "inventory": {"path": str(inv_path), "exists": inv_path.is_file()},
            "nodes_dir": {"path": str(nodes_dir), "exists": nodes_dir.is_dir()},
            "flows": {"path": str(flows_path), "exists": flows_path.is_file()},
        },
        "inventory_nodes": {},
        "firmware_files": {},
        "nodered_topic_refs": {},
        "drift_findings": [],
    }

    if inv_path.is_file():
        report["inventory_nodes"] = parse_inventory_nodes(inv_path.read_text(encoding="utf-8", errors="ignore"))
    if nodes_dir.is_dir():
        report["firmware_files"] = parse_firmware_children(nodes_dir)
    if flows_path.is_file():
        report["nodered_topic_refs"] = parse_nodered_topics(flows_path)

    inv_nodes = report["inventory_nodes"]
    for nid, cids in report["nodered_topic_refs"].items():
        if nid == "0":
            continue
        if nid not in inv_nodes:
            report["drift_findings"].append(
                {"kind": "unknown_node_in_flows", "node_id": nid, "children": cids}
            )
            continue
        known = set(inv_nodes[nid]["children"]) | {0, 253, 254, 255}
        unknown_cids = [c for c in cids if c not in known]
        if unknown_cids:
            report["drift_findings"].append(
                {"kind": "unknown_child_in_flows", "node_id": nid, "unknown_children": unknown_cids}
            )

    report["ok"] = len(report["drift_findings"]) == 0
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
