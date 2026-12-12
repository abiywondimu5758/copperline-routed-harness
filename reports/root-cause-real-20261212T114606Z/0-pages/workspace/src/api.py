from enum import IntEnum


class Order(IntEnum):
    NATURAL = 0
    RANKED = 1
    RECENT = 2


def collect(provider, limit):
    """Collect up to `limit` items from a paginated provider.

    provider(token) -> {'items': list, 'next': token or None}, starting token None.
    """
    if isinstance(limit, bool) or not isinstance(limit, int):
        raise ValueError("limit must be a nonnegative integer")
    if limit < 0:
        raise ValueError("limit must be a nonnegative integer")
    if limit == 0:
        return []

    collected = []
    token = None
    seen = set()
    while len(collected) < limit:
        page = provider(token)
        page_items = page['items']
        collected.extend(page_items[: limit - len(collected)])
        token = page['next']
        if token is None:
            break
        if token in seen:
            raise RuntimeError("repeated continuation token")
        seen.add(token)
    return collected
