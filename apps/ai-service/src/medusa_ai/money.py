from typing import Any

from pydantic import TypeAdapter

from .contracts import Amount, Budget, Quantity


def scaled(amount: str) -> int:
    TypeAdapter(Amount).validate_python(amount, strict=True)
    whole, _, fraction = amount.partition(".")
    return int(whole) * 10000 + int(fraction.ljust(4, "0"))


def within_budget(amount: str | None, quantity: int, value: dict[str, Any] | Budget) -> bool:
    budget = Budget.model_validate(value)
    TypeAdapter(Quantity).validate_python(quantity, strict=True)
    if amount is None:
        return False
    left = scaled(amount)
    right = scaled(budget.amount) * (1 if budget.scope == "total" else quantity)
    return left < right if budget.operator == "lt" else left <= right
