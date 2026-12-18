"""Um passo do teste de relés: captura serial (GW+ACT) + MQTT out, publica UM comando.
Uso: python relay_step.py <child> <0|1> [segundos_escuta]
CAR fixo 0002 (bancada isolada, confirmado pelo usuário). Nunca 0001.
"""
import sys, threading, time, datetime, serial
import paho.mqtt.client as mqtt

CAR = "0002"; UF = "DF"; BROKER = "<broker>"; PORT = 1883
assert CAR != "0001"
child = int(sys.argv[1]); val = sys.argv[2]; dur = float(sys.argv[3]) if len(sys.argv) > 3 else 12
assert 31 <= child <= 39 and val in ("0", "1")
LOG = "relay_test.log"
lock = threading.Lock(); fh = open(LOG, "a", encoding="utf-8")
stop = time.time() + dur

def emit(tag, text):
    line = f"[{datetime.datetime.now().strftime('%H:%M:%S.%f')[:-3]}] [{tag}] {text}"
    with lock:
        print(line, flush=True); fh.write(line + "\n"); fh.flush()

def ser(port, tag):
    s = serial.Serial(); s.port = port; s.baudrate = 115200; s.timeout = 0.2
    s.dtr = False; s.rts = False
    try: s.open()
    except Exception as e: emit(tag, f"!! {e}"); return
    buf = b""
    while time.time() < stop:
        buf += s.read(256)
        while b"\n" in buf:
            ln, buf = buf.split(b"\n", 1)
            t = ln.decode("utf-8", "replace").rstrip("\r")
            if t and "SAN:OK" not in t: emit(tag, t)
    s.close()

for p, t in (("COM5", "GW"), ("COM4", "ACT")):
    threading.Thread(target=ser, args=(p, t), daemon=True).start()

c = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2)
c.on_message = lambda cl, u, m: emit("MQTT", f"{m.topic} = {m.payload.decode(errors='replace')}")
c.connect(BROKER, PORT, 30)
c.subscribe(f"m360/{UF}/{CAR}/out/#")
c.loop_start()
time.sleep(1.5)
topic = f"m360/{UF}/{CAR}/in/99/{child}/1/0/2"
emit("PUB", f"{topic} <- '{val}'")
c.publish(topic, val, qos=0)
while time.time() < stop: time.sleep(0.2)
c.loop_stop(); c.disconnect()
emit("CAP", f"fim passo child {child}={val}")
