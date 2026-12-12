import unittest

from api import Order, collect


class OrderEnumTests(unittest.TestCase):
    def test_values(self):
        self.assertEqual(Order.NATURAL, 0)
        self.assertEqual(Order.RANKED, 1)
        self.assertEqual(Order.RECENT, 2)

    def test_is_int_enum(self):
        self.assertIsInstance(Order.NATURAL, int)
        self.assertEqual([x.value for x in Order], [0, 1, 2])


class CollectTests(unittest.TestCase):
    def make_provider(self, pages):
        calls = []

        def provider(token):
            calls.append(token)
            return pages[token]

        return provider, calls

    def test_single_page(self):
        provider, calls = self.make_provider({None: {'items': [1, 2, 3], 'next': None}})
        self.assertEqual(collect(provider, 10), [1, 2, 3])
        self.assertEqual(calls, [None])

    def test_follows_continuation_tokens_in_order(self):
        provider, calls = self.make_provider({
            None: {'items': ['a', 'b'], 'next': 't1'},
            't1': {'items': ['c'], 'next': 't2'},
            't2': {'items': ['d', 'e'], 'next': None},
        })
        self.assertEqual(collect(provider, 10), ['a', 'b', 'c', 'd', 'e'])
        self.assertEqual(calls, [None, 't1', 't2'])

    def test_returns_at_most_limit(self):
        provider, _ = self.make_provider({
            None: {'items': [1, 2, 3], 'next': 't1'},
            't1': {'items': [4, 5, 6], 'next': None},
        })
        self.assertEqual(collect(provider, 4), [1, 2, 3, 4])

    def test_limit_exactly_page_boundary(self):
        provider, _ = self.make_provider({
            None: {'items': [1, 2], 'next': 't1'},
            't1': {'items': [3, 4], 'next': 't2'},
        })
        self.assertEqual(collect(provider, 2), [1, 2])

    def test_zero_limit_no_provider_call(self):
        called = []

        def provider(token):
            called.append(token)
            return {'items': [1], 'next': None}

        self.assertEqual(collect(provider, 0), [])
        self.assertEqual(called, [])

    def test_invalid_limits_raise_value_error(self):
        for bad in (True, False, -1, 1.5, '3', None, [1]):
            with self.assertRaises(ValueError, msg=repr(bad)):
                collect(lambda token: {'items': [], 'next': None}, bad)

    def test_empty_intermediate_page_continues(self):
        provider, calls = self.make_provider({
            None: {'items': [], 'next': 't1'},
            't1': {'items': [], 'next': 't2'},
            't2': {'items': ['x'], 'next': None},
        })
        self.assertEqual(collect(provider, 5), ['x'])
        self.assertEqual(calls, [None, 't1', 't2'])

    def test_repeated_continuation_token_raises_runtime_error(self):
        provider, _ = self.make_provider({
            None: {'items': [1], 'next': 't1'},
            't1': {'items': [2], 'next': 't1'},
        })
        with self.assertRaises(RuntimeError):
            collect(provider, 10)

    def test_does_not_mutate_provider_owned_structures(self):
        items = [1, 2, 3]
        page = {'items': items, 'next': None}
        provider, _ = self.make_provider({None: page})
        result = collect(provider, 10)
        self.assertEqual(items, [1, 2, 3])
        self.assertEqual(page, {'items': [1, 2, 3], 'next': None})
        result.append(99)
        self.assertEqual(items, [1, 2, 3])

    def test_stops_when_next_is_none_even_if_limit_unreached(self):
        provider, calls = self.make_provider({None: {'items': [1], 'next': None}})
        self.assertEqual(collect(provider, 100), [1])
        self.assertEqual(calls, [None])


if __name__ == '__main__':
    unittest.main()
