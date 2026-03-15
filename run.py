#!/usr/bin/env python3
"""
HEALTH-AI — Backend + Frontend tek komutla.
Kullanim:  python run.py
(.sh / .bat gerekmez; Windows, Mac, Linux'ta calisir.)
"""
import os
import sys
import subprocess
import time
import signal

ROOT = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.join(ROOT, "backend")
FRONTEND_DIR = os.path.join(ROOT, "frontend")

def ensure_backend_venv():
    """Backend .venv yoksa olusturur ve pip install yapar."""
    venv = os.path.join(BACKEND_DIR, ".venv")
    if sys.platform == "win32":
        exe = os.path.join(venv, "Scripts", "python.exe")
    else:
        exe = os.path.join(venv, "bin", "python")
    if os.path.isfile(exe):
        return exe
    print("Backend sanal ortam olusturuluyor (ilk calistirma)...")
    subprocess.run([sys.executable, "-m", "venv", venv], cwd=BACKEND_DIR, check=True)
    req = os.path.join(BACKEND_DIR, "requirements.txt")
    if os.path.isfile(req):
        subprocess.run([exe, "-m", "pip", "install", "-q", "-r", req], cwd=BACKEND_DIR, check=True)
    return exe

def main():
    # Backend: venv hazirla, sonra uvicorn
    backend_py = ensure_backend_venv()
    backend_cmd = [
        backend_py, "-m", "uvicorn", "main:app", "--reload", "--port", "8000"
    ]
    # Frontend: http.server
    frontend_cmd = [sys.executable, "-m", "http.server", "5500"]

    print("Backend: http://localhost:8000")
    print("Frontend: http://localhost:5500  →  Tarayicida index.html acin.")
    print("Durdurmak icin: CTRL+C\n")

    # Backend process
    backend_proc = subprocess.Popen(
        backend_cmd,
        cwd=BACKEND_DIR,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.STDOUT,
        creationflags=subprocess.CREATE_NEW_PROCESS_GROUP if sys.platform == "win32" else 0,
    )
    time.sleep(0.5)
    # Frontend process
    frontend_proc = subprocess.Popen(
        frontend_cmd,
        cwd=FRONTEND_DIR,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.STDOUT,
        creationflags=subprocess.CREATE_NEW_PROCESS_GROUP if sys.platform == "win32" else 0,
    )

    def stop(sig=None, frame=None):
        backend_proc.terminate()
        frontend_proc.terminate()
        backend_proc.wait()
        frontend_proc.wait()
        sys.exit(0)

    signal.signal(signal.SIGINT, stop)
    if sys.platform != "win32":
        signal.signal(signal.SIGTERM, stop)

    try:
        backend_proc.wait()
    except KeyboardInterrupt:
        pass
    stop()

if __name__ == "__main__":
    main()
