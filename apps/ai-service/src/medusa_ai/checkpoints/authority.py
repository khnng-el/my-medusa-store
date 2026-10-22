import hashlib
import hmac
import json
import time
from collections.abc import Callable
from dataclasses import dataclass, field

from pydantic import ValidationError

from .contracts import CheckpointError, ExecutionBinding


def epoch_ms() -> int:
    return time.time_ns() // 1_000_000


def canonical(value: dict[str, object]) -> bytes:
    return json.dumps(value, sort_keys=True, separators=(",", ":"), allow_nan=False,
                      ensure_ascii=False).encode()


def binding_digest(binding: ExecutionBinding) -> str:
    fields = binding.model_dump(by_alias=True)
    fields.pop("sessionRevision")
    return hashlib.sha256(canonical(fields)).hexdigest()


def session_digest(session_id: str) -> str:
    return hashlib.sha256(session_id.encode()).hexdigest()


@dataclass(frozen=True)
class AuthorityProof:
    binding: ExecutionBinding
    issued_at: int
    expires_at: int
    signature: str = field(repr=False)


class AuthorityIssuer:
    """Internal server capability. Never expose issue() to model or public callers."""

    def __init__(self, key: bytes, *, clock: Callable[[], int] = epoch_ms) -> None:
        if not isinstance(key, bytes) or len(key) < 32:
            raise ValueError("Invalid authority key")
        self._key = key
        self._clock = clock

    def _sign(self, binding: ExecutionBinding, issued: int, expires: int) -> str:
        payload = canonical(
            {
                "version": "checkpoint-authority-v1",
                "binding": binding.model_dump(by_alias=True),
                "issuedAt": issued,
                "expiresAt": expires,
            }
        )
        return hmac.new(self._key, payload, hashlib.sha256).hexdigest()

    def issue(self, binding: ExecutionBinding, expires_at: int) -> AuthorityProof:
        binding = ExecutionBinding.model_validate(binding)
        issued = self._clock()
        if (
            type(expires_at) is not int
            or not 0 < expires_at - issued <= 20000
            or expires_at > binding.session_expires_at
        ):
            raise CheckpointError("unauthorized")
        return AuthorityProof(binding, issued, expires_at, self._sign(binding, issued, expires_at))

    def verify(self, proof: AuthorityProof, *, now_ms: int | None = None) -> ExecutionBinding:
        try:
            if type(proof) is not AuthorityProof:
                raise ValueError("Proof type")
            binding = ExecutionBinding.model_validate(proof.binding)
            now = self._clock() if now_ms is None else now_ms
            if (
                type(proof.issued_at) is not int
                or type(proof.expires_at) is not int
                or not 0 < proof.expires_at - proof.issued_at <= 20000
                or proof.issued_at > now
                or proof.expires_at <= now
                or proof.expires_at > binding.session_expires_at
                or not isinstance(proof.signature, str)
                or not hmac.compare_digest(
                    self._sign(binding, proof.issued_at, proof.expires_at), proof.signature
                )
            ):
                raise ValueError("Proof invalid")
            return binding
        except (ValueError, TypeError, ValidationError):
            raise CheckpointError("unauthorized") from None
