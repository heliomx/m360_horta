"""Captura multi-serial somente leitura com linha do tempo unificada.
Uso: python multicap.py <segundos> <saida.log> COM4[=ROTULO] COM5[=ROTULO] ...
"""
import sys, threading, time, datetime, serial

dur = float(sys.argv[1]); out = sys.argv[2]; specs = sys.argv[3:]
lock = threading.Lock()
fh = open(out, "a", encoding="utf-8")
stop = time.time() + dur

def ts():
    return datetime.datetime.now().strftime("%H:%M:%S.%f")[:-3]

def emit(tag, text):
    line = f"[{ts()}] [{tag}] {text}"
    with lock:
        print(line, flush=True); fh.write(line + "\n"); fh.flush()

def worker(port, tag):
    try:
        s = serial.Serial()
        s.port = port; s.baudrate = 115200; s.timeout = 0.2
        s.dsrdtr = False; s.rtscts = False
        s.dtr = False; s.rts = False  # não resetar a placa ao abrir
        s.open()
    except Exception as e:
        emit(tag, f"!! falha ao abrir: {e}"); return
    buf = b""
    while time.time() < stop:
        buf += s.read(256)
        while b"\n" in buf:
            ln, buf = buf.split(b"\n", 1)
            t = ln.decode("utf-8", "replace").rstrip("\r")
            if t: emit(tag, t)
    s.close()

th = []
for sp in specs:
    port, _, lbl = sp.partition("=")
    t = threading.Thread(target=worker, args=(port, f"{lbl or '?'} {port}"), daemon=True)
    t.start(); th.append(t)
for t in th: t.join()
emit("CAP", "fim da captura")
