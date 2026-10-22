from typing import Literal

ErrorCode = Literal[
    "invalid_input",
    "currency_mismatch",
    "budget_exceeded",
    "timeout",
    "auth",
    "rate_limit",
    "network",
    "upstream",
    "invalid_response",
    "truncated",
    "invalid_tool",
    "invalid_output",
    "configuration",
]


class AiError(Exception):
    def __init__(self, code: ErrorCode) -> None:
        self.code = code
        super().__init__(f"AI request failed: {code}")
