from enum import IntEnum

class Order(IntEnum):
    NATURAL = 0
    RANKED = 1
    RECENT = 2


def collect(provider, limit):
    """Collect items from a paginated provider.

    Parameters
    ----------
    provider : callable
        A function that accepts a token (or ``None`` for the first page) and
        returns a mapping with keys ``items`` (a list) and ``next`` (a token
        string or ``None``).
    limit : int
        Maximum number of items to collect. Must be a non‑negative integer.

    Returns
    -------
    list
        A list of collected items, in the order returned by the provider.

    Raises
    ------
    ValueError
        If ``limit`` is not a non‑negative integer.
    RuntimeError
        If the provider returns the same continuation token twice, which
        would cause an infinite loop.
    """
    # Validate limit: must be int, not bool, and non‑negative
    if type(limit) is not int or limit < 0:
        raise ValueError("limit must be a non‑negative integer")
    if limit == 0:
        return []

    result = []
    token = None
    seen_tokens = set()
    while len(result) < limit:
        if token in seen_tokens:
            raise RuntimeError("provider returned a repeated continuation token")
        seen_tokens.add(token)
        resp = provider(token)
        # Ensure we do not mutate provider's data
        items = resp.get("items", [])
        next_token = resp.get("next")
        # Append up to remaining quota
        remaining = limit - len(result)
        result.extend(items[:remaining])
        if next_token is None:
            break
        token = next_token
    return result
