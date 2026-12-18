import os
import signal
import subprocess
import sys


def main() -> int:
    env = os.environ.copy()
    env.setdefault('PORT', '5000')
    env.setdefault('CLIENT_URL', 'http://localhost:3000')

    server_process = subprocess.Popen(
        ['node', 'src/server.js'],
        cwd=os.path.dirname(__file__),
        env=env,
    )

    def shutdown(_signum, _frame):
        if server_process.poll() is None:
          server_process.terminate()
        sys.exit(0)

    signal.signal(signal.SIGINT, shutdown)
    signal.signal(signal.SIGTERM, shutdown)

    return server_process.wait()


if __name__ == '__main__':
    raise SystemExit(main())