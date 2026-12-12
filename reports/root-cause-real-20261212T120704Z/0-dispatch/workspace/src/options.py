"""Options handling for the dispatch library.

This module provides a small helper to merge configuration values and
validate the ``deadline_ms`` option.  The implementation is intentionally
minimal to keep the runtime lightweight.
"""

from __future__ import annotations

from typing import Any, Dict
import math

# Default deadline in milliseconds
DEFAULT_DEADLINE_MS = 3000


def _validate_deadline(value: Any) -> int:
    """Validate that *value* is an integer >= 0.

    Raises
    ------
    ValueError
        If *value* is not an int, is a bool, or is negative.
    """
    # Reject bools explicitly – they are subclasses of int but not acceptable
    if isinstance(value, bool):
        raise ValueError("deadline_ms must be an integer")
    if not isinstance(value, int):
        raise ValueError("deadline_ms must be an integer")
    if value < 0:
        raise ValueError("deadline_ms must be non‑negative")
    return value


def build_options(config: Dict[str, Any], overrides: Dict[str, Any]) -> Dict[str, Any]:
    """Build the final options dictionary.

    Parameters
    ----------
    config
        Base configuration dictionary.
    overrides
        Dictionary of values that override ``config``.

    Returns
    -------
    dict
        A new dictionary containing the merged options.
    """
    # Start with defaults
    options: Dict[str, Any] = {"deadline_ms": DEFAULT_DEADLINE_MS}
    # Merge config
    for key, value in config.items():
        if key == "deadline_ms":
            options[key] = _validate_deadline(value)
        else:
            options[key] = value
    # Merge overrides
    for key, value in overrides.items():
        if key == "deadline_ms":
            options[key] = _validate_deadline(value)
        else:
            options[key] = value
    return options


def dispatch(job: Any, config: Dict[str, Any], overrides: Dict[str, Any]) -> Any:
    """Dispatch a job using the provided configuration.

    The function simply forwards the deadline to the job's ``open`` and
    ``forward`` methods and returns whatever ``forward`` returns.
    """
    opts = build_options(config, overrides)
    deadline = opts["deadline_ms"]
    job.open(deadline_ms=deadline)
    return job.forward(deadline_ms=deadline)


__all__ = ["build_options", "dispatch", "DEFAULT_DEADLINE_MS"]
