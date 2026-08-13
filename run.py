import uvicorn
import socket
import sys

# Ensure UTF-8 output encoding for terminal
if sys.stdout.encoding.lower() != 'utf-8':
    sys.stdout.reconfigure(encoding='utf-8')

def get_local_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(('8.8.8.8', 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return '127.0.0.1'

if __name__ == '__main__':
    local_ip = get_local_ip()
    port = 5000
    print("=" * 65)
    print(" KAYU Cream Questionnaire & Body Map App Running!")
    print(f" Local Access:    http://localhost:{port}")
    print(f" Shareable Link:  http://{local_ip}:{port}")
    print(f" Admin Dashboard: http://{local_ip}:{port}/admin (Password: kayu2026)")
    print("=" * 65)
    uvicorn.run("app:app", host="0.0.0.0", port=port, reload=True)
