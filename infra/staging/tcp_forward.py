"""Loopback TCP forwarder (staging harness). The vector stores insist on a fixed loopback origin, so the sidecar that shares
the backend's network namespace exposes the internal Qdrant on 127.0.0.1. Usage: tcp_forward.py <listen-port> <host> <port>."""
import asyncio, sys

LISTEN, HOST, PORT = int(sys.argv[1]), sys.argv[2], int(sys.argv[3])


async def pipe(reader, writer):
    try:
        while data := await reader.read(65536):
            writer.write(data)
            await writer.drain()
    except (ConnectionError, OSError):
        pass
    finally:
        writer.close()


async def handle(client_r, client_w):
    try:
        up_r, up_w = await asyncio.wait_for(asyncio.open_connection(HOST, PORT), timeout=3)
    except (OSError, asyncio.TimeoutError):
        client_w.close()
        return
    await asyncio.gather(pipe(client_r, up_w), pipe(up_r, client_w))


async def main():
    server = await asyncio.start_server(handle, "127.0.0.1", LISTEN)
    async with server:
        await server.serve_forever()

asyncio.run(main())
