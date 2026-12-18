#!/usr/bin/env python3
"""
inventario_car.py — gera o inventário de cada propriedade (CAR) a partir dos BINÁRIOS.

Para cada pasta src/DRY/horta/cars/<pasta>/ lê os envs do platformio.ini dela, pega a
configuração já resolvida pelo PlatformIO (`pio project config --json-output`) e extrai o
NODE_ITEMS[] (ou nodeItems[], nos nós legados) direto do firmware.elf de cada env. O que
sai é o que foi compilado: os #ifdef de cada env já estão resolvidos, e não há parser de
C++ para ficar defasado.

Escreve cars/<pasta>/inventario-gerado.md. Não editar esse arquivo à mão.

Uso (na raiz do repositório):
  python src/DRY/horta/tools/inventario_car.py            # gera (compila antes os envs sem .elf)
  python src/DRY/horta/tools/inventario_car.py --build    # recompila todos os envs antes
  python src/DRY/horta/tools/inventario_car.py --check    # não escreve; falha (código 1) se algum
                                                          # inventario-gerado.md estiver defasado
                                                          # ou se um rótulo não constar de
                                                          # src/DRY/horta/inventario.md

Layout de M360ItemDef no AVR (lib/M360-DRY/src/M360Node.h), 14 bytes, sem preenchimento:
  childId u8 | kind enum (2 B) | presentationType u8 | valueType u8 | pin int16 |
  reportIntervalMin u16 | readSamples u8 | label ptr16 (Flash) | wakeOnRadio u8 | flags u8
"""

import json
import os
import re
import struct
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[4]
CARS = RAIZ / "src" / "DRY" / "horta" / "cars"
INVENTARIO = RAIZ / "src" / "DRY" / "horta" / "inventario.md"
SAIDA = "inventario-gerado.md"
ITEM_FMT = "<BhBBhHBHBB"          # 14 bytes, ver docstring
ITEM_TAM = struct.calcsize(ITEM_FMT)
# Nome no ELF: static em C++ sai decorado (_ZL10NODE_ITEMS); em C ou global, sem decoração.
SIMBOLO_RE = re.compile(r"(?:_ZL\d+)?(NODE_ITEMS|nodeItems)")
KIND = {0: "SENSOR", 1: "ACTUATOR"}


def pio_exe():
    exe = Path(os.environ["USERPROFILE"] if os.name == "nt" else os.environ["HOME"]) / ".platformio" / "penv"
    exe = exe / ("Scripts/pio.exe" if os.name == "nt" else "bin/pio")
    return str(exe) if exe.exists() else "pio"


def config_resolvida():
    out = subprocess.run([pio_exe(), "project", "config", "--json-output"], cwd=RAIZ,
                         capture_output=True, text=True, check=True).stdout
    secoes = {}
    for nome, pares in json.loads(out):
        secoes[nome] = {k: v for k, v in pares}
    return secoes


def workspace(secoes):
    ws = secoes["platformio"]["workspace_dir"]
    return Path(ws if os.path.isabs(ws) else RAIZ / ws)


def libdeps(secoes, ws):
    # libdeps_dir fica no projeto (.pio/libdeps), fora do workspace no %TEMP%.
    ld = secoes["platformio"].get("libdeps_dir")
    if not ld:
        return ws / "libdeps"
    return Path(ld if os.path.isabs(ld) else RAIZ / ld)


def envs_da_pasta(pasta):
    ini = (pasta / "platformio.ini").read_text(encoding="utf-8")
    return re.findall(r"^\[env:([^\]]+)\]", ini, re.M)


def flag(build_flags, nome):
    for f in build_flags:
        m = re.match(r"-D\s*" + nome + r"(?:=(\S+))?$", f.strip())
        if m:
            return m.group(1) or "1"
    return None


# ---------- ELF32 mínimo (little-endian) ----------

def ler_elf(caminho):
    b = Path(caminho).read_bytes()
    if b[:4] != b"\x7fELF" or b[4] != 1:
        raise ValueError(f"{caminho}: não é ELF32")
    shoff, = struct.unpack_from("<I", b, 0x20)
    shentsize, shnum, shstrndx = struct.unpack_from("<HHH", b, 0x2E)
    secs = []
    for i in range(shnum):
        nome, tipo, _f, addr, off, tam, link, _i, _a, entsize = struct.unpack_from("<IIIIIIIIII", b, shoff + i * shentsize)
        secs.append(dict(nome=nome, tipo=tipo, addr=addr, off=off, tam=tam, link=link, entsize=entsize))
    return b, secs


def simbolo(b, secs):
    for s in secs:
        if s["tipo"] != 2:      # SHT_SYMTAB
            continue
        strtab = secs[s["link"]]
        for i in range(s["tam"] // 16):
            st_name, valor, tam, _info, _o, _shndx = struct.unpack_from("<IIIBBH", b, s["off"] + i * 16)
            ini = strtab["off"] + st_name
            nome = b[ini:b.index(b"\0", ini)].decode()
            if tam and SIMBOLO_RE.fullmatch(nome):
                return valor, tam
    return None


def bytes_em(b, secs, endereco, n):
    for s in secs:
        if s["tipo"] in (1,) and s["addr"] <= endereco and endereco + n <= s["addr"] + s["tam"]:
            ini = s["off"] + endereco - s["addr"]
            return b[ini:ini + n]
    raise ValueError(f"endereço 0x{endereco:x} fora das seções com conteúdo")


def texto_flash(b, secs, endereco):
    for s in secs:
        if s["tipo"] == 1 and s["addr"] <= endereco < s["addr"] + s["tam"] and s["addr"] < 0x800000:
            ini = s["off"] + endereco - s["addr"]
            return b[ini:b.index(b"\0", ini)].decode("latin-1")
    return f"<0x{endereco:x}?>"


def itens_do_elf(caminho):
    b, secs = ler_elf(caminho)
    achado = simbolo(b, secs)
    if not achado:
        return None
    endereco, tam = achado
    if tam % ITEM_TAM:
        raise ValueError(f"{caminho}: {tam} B não é múltiplo de {ITEM_TAM} — M360ItemDef mudou?")
    bruto = bytes_em(b, secs, endereco, tam)
    itens = []
    for i in range(tam // ITEM_TAM):
        cid, kind, s_t, v_t, pin, intv, smp, lab, wake, flags = struct.unpack_from(ITEM_FMT, bruto, i * ITEM_TAM)
        itens.append((cid, KIND.get(kind, str(kind)), s_t, v_t, pin, intv, smp,
                      texto_flash(b, secs, lab), bool(wake), flags))
    return itens


# ---------- nomes dos enums da MySensors ----------

def enums_mysensors(libdeps):
    for h in libdeps.glob("*/MySensors/core/MyMessage.h"):
        txt = h.read_text(encoding="utf-8", errors="replace")
        mapas = {}
        for tipo in ("mysensors_sensor_t", "mysensors_data_t"):
            # O bloco é o "typedef enum {" mais próximo ANTES de "} <tipo>"; um re.search
            # com .*? começaria no primeiro enum do arquivo (mysensors_command_t).
            fim = re.search(r"\}\s*" + tipo + r"\s*;", txt).start()
            ini = txt.rindex("typedef enum", 0, fim)
            corpo = txt[txt.index("{", ini) + 1:fim]
            m = {}
            for nome, val, coment in re.findall(r"^\s*(\w+)\s*=\s*(\d+)\s*,?\s*(//.*)?$", corpo, re.M):
                if "deprecated" not in (coment or "") and int(val) not in m:
                    m[int(val)] = nome
            mapas[tipo] = m
        return mapas["mysensors_sensor_t"], mapas["mysensors_data_t"]
    raise FileNotFoundError("MyMessage.h não encontrado em libdeps: compile um env AVR antes")


def pino(pin, src_filter):
    if pin < 0:
        return "—"
    if "99nodeReles" in src_filter and 100 <= pin < 116:
        return f"MUX C{pin - 100}"
    if "nos/lp/" in src_filter:
        if 100 <= pin < 108:
            return f"solo ch{pin - 100}"
        return {120: "DHT temp", 121: "DHT umid", 130: "DS18B20"}.get(pin, str(pin))
    if 14 <= pin <= 21:
        return f"A{pin - 14}"
    return f"D{pin}"


# ---------- geração ----------

def gerar(pasta, secoes, ws, s_nomes, v_nomes, faltando, sem_itens):
    linhas = [
        f"# Inventário gerado — `{pasta.name}`",
        "",
        "> **Gerado por `src/DRY/horta/tools/inventario_car.py` a partir dos binários. Não editar.**",
        "> Regenerar depois de mudar um `nodeConfig.h`, um `.cpp` de nó ou um env desta pasta.",
        "> O contrato com o Node-RED, os porquês e o failsafe ficam em `src/DRY/horta/inventario.md`.",
        "",
    ]
    por_no = {}
    gateways = []
    for env in envs_da_pasta(pasta):
        cfg = secoes[f"env:{env}"]
        bf = cfg.get("build_flags", [])
        if flag(bf, "MY_GATEWAY_FEATURE"):
            gateways.append(env)
            continue
        elf = ws / "build" / env / "firmware.elf"
        if not elf.exists():
            faltando.append(env)
            continue
        itens = itens_do_elf(elf)
        if not itens:
            sem_itens.append(env)
            continue
        no = flag(bf, "MY_NODE_ID") or "?"
        src = " ".join(cfg.get("build_src_filter", []))
        chave = tuple(itens)
        por_no.setdefault(no, {}).setdefault((chave, src), []).append(env)

    if gateways:
        linhas += ["## Nó 0 — gateway", "", "Envs: " + ", ".join(f"`{e}`" for e in gateways) + " (sem itens).", ""]
    rotulos = []
    for no in sorted(por_no, key=lambda x: int(x) if x.isdigit() else 999):
        linhas.append(f"## Nó {no}")
        linhas.append("")
        for (itens, src), envs in por_no[no].items():
            linhas.append("Envs: " + ", ".join(f"`{e}`" for e in envs) + f" — {len(itens)} children")
            linhas.append("")
            linhas.append("| Child | Label | `kind` | `S_*` | `V_*` | Pino | `reportIntervalMin` | Amostras | `wakeOnRadio` | `flags` |")
            linhas.append("|---:|---|---|---|---|---|:---:|:---:|:---:|:---:|")
            for cid, kind, s_t, v_t, pin, intv, smp, lab, wake, flags in sorted(itens):
                rotulos.append(lab)
                linhas.append(f"| **{cid}** | `{lab}` | `M360_{kind}` | `{s_nomes.get(s_t, s_t)}` | "
                              f"`{v_nomes.get(v_t, v_t)}` ({v_t}) | {pino(pin, src)} | {intv} | {smp} | "
                              f"{str(wake).lower()} | {flags} |")
            linhas.append("")
    return "\n".join(linhas).rstrip() + "\n", rotulos


def main():
    build = "--build" in sys.argv
    check = "--check" in sys.argv
    secoes = config_resolvida()
    ws = workspace(secoes)
    pastas = sorted(p for p in CARS.iterdir() if (p / "platformio.ini").exists())

    if build:
        envs = [e for p in pastas for e in envs_da_pasta(p)]
        subprocess.run([pio_exe(), "run"] + sum((["-e", e] for e in envs), []), cwd=RAIZ, check=True)

    s_nomes, v_nomes = enums_mysensors(libdeps(secoes, ws))
    inventario = INVENTARIO.read_text(encoding="utf-8")
    erros = []
    for pasta in pastas:
        faltando, sem_itens = [], []
        texto, rotulos = gerar(pasta, secoes, ws, s_nomes, v_nomes, faltando, sem_itens)
        if faltando and not check:
            subprocess.run([pio_exe(), "run"] + sum((["-e", e] for e in faltando), []), cwd=RAIZ, check=True)
            faltando, sem_itens = [], []
            texto, rotulos = gerar(pasta, secoes, ws, s_nomes, v_nomes, faltando, sem_itens)
        if sem_itens:
            erros.append(f"{pasta.name}: NODE_ITEMS[] não achado no .elf de {', '.join(sem_itens)}")
            continue
        if faltando:
            erros.append(f"{pasta.name}: sem firmware.elf para {', '.join(faltando)} (rodar sem --check, ou --build)")
            continue
        for r in sorted(set(rotulos)):
            if f"`{r}`" not in inventario:
                erros.append(f"{pasta.name}: rótulo `{r}` não aparece em inventario.md")
        destino = pasta / SAIDA
        if check:
            atual = destino.read_text(encoding="utf-8") if destino.exists() else ""
            if atual != texto:
                erros.append(f"{pasta.name}: {SAIDA} defasado — regenerar")
        else:
            destino.write_text(texto, encoding="utf-8", newline="\n")
            print(f"escrito {destino.relative_to(RAIZ)}")

    for e in erros:
        print("ERRO:", e)
    if check and not erros:
        print("ok: inventários gerados em dia e rótulos presentes em inventario.md")
    return 1 if erros else 0


if __name__ == "__main__":
    sys.exit(main())
