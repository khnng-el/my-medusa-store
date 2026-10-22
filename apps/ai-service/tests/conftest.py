import socket

import pytest


@pytest.fixture(autouse=True)
def no_external_network(monkeypatch):
    """Offline tests must not export transcripts or contact real tools/providers."""
    attempts = []

    def denied(*args, **kwargs):
        attempts.append("network-attempt")
        raise AssertionError("Network is disabled in Python offline tests")

    monkeypatch.setattr(socket, "getaddrinfo", denied)
    monkeypatch.setattr(socket.socket, "connect", denied)
    yield
    assert not attempts, "Offline execution attempted external network access"
