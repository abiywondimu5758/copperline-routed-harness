import unittest
from src.api import collect, Order

class TestCollect(unittest.TestCase):
    def test_basic_pagination(self):
        calls = []
        def provider(token):
            calls.append(token)
            if token is None:
                return {"items": [1, 2], "next": "a"}
            if token == "a":
                return {"items": [3, 4], "next": None}
            return {"items": [], "next": None}
        result = collect(provider, 4)
        self.assertEqual(result, [1, 2, 3, 4])
        self.assertEqual(calls, [None, "a"])

    def test_zero_limit(self):
        def provider(token):
            raise AssertionError("Provider should not be called for zero limit")
        result = collect(provider, 0)
        self.assertEqual(result, [])

    def test_negative_limit(self):
        def provider(token):
            return {"items": [], "next": None}
        with self.assertRaises(ValueError):
            collect(provider, -1)

    def test_bool_limit(self):
        def provider(token):
            return {"items": [], "next": None}
        with self.assertRaises(ValueError):
            collect(provider, True)

    def test_limit_greater_than_total(self):
        def provider(token):
            if token is None:
                return {"items": [1, 2], "next": "a"}
            return {"items": [3], "next": None}
        result = collect(provider, 10)
        self.assertEqual(result, [1, 2, 3])

    def test_limit_smaller_than_total(self):
        def provider(token):
            if token is None:
                return {"items": [1, 2], "next": "a"}
            return {"items": [3, 4], "next": None}
        result = collect(provider, 3)
        self.assertEqual(result, [1, 2, 3])

    def test_empty_intermediate_page(self):
        def provider(token):
            if token is None:
                return {"items": [], "next": "a"}
            return {"items": [1], "next": None}
        result = collect(provider, 5)
        self.assertEqual(result, [1])

    def test_repeated_token(self):
        def provider(token):
            return {"items": [1], "next": "a"}
        with self.assertRaises(RuntimeError):
            collect(provider, 5)

    def test_provider_dict_not_mutated(self):
        provider_dict = {"items": [1, 2], "next": None}
        def provider(token):
            return provider_dict
        result = collect(provider, 5)
        self.assertEqual(result, [1, 2])
        # Ensure provider_dict unchanged
        self.assertEqual(provider_dict, {"items": [1, 2], "next": None})

    def test_order_enum(self):
        self.assertEqual(Order.NATURAL, 0)
        self.assertEqual(Order.RANKED, 1)
        self.assertEqual(Order.RECENT, 2)

if __name__ == "__main__":
    unittest.main()
