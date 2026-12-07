# LIB-d2ff92930a already true

The Python worker binds to 127.0.0.1 and serves GET /health in worker/pulse_worker/serve_health.py. The desk fetchWorkerHealth client defaults to that loopback address in src/lib/workerClient.ts.
