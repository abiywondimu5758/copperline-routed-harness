from enum import IntEnum
class Order(IntEnum):
    NATURAL=0
    RANKED=1

def collect(provider, limit):
    return provider(None)['items']
