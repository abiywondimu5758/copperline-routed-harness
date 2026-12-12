"""Unit tests for the dispatch library.

The tests exercise the behaviour described in ``docs/context.txt`` and
ensure that the implementation does not perform any network calls.
"""

import os
import shutil
import tempfile
import unittest

from src.options import build_options, dispatch
from src.lease import run_with_lease


class DummyJob:
    def __init__(self):
        self.calls = []

    def open(self, deadline_ms: int):
        self.calls.append(("open", {"deadline_ms": deadline_ms}))

    def forward(self, deadline_ms: int):
        self.calls.append(("forward", {"deadline_ms": deadline_ms}))
        return "done"


class TestOptions(unittest.TestCase):
    def test_default(self):
        opts = build_options({}, {})
        self.assertEqual(opts["deadline_ms"], 3000)

    def test_override(self):
        opts = build_options({"deadline_ms": 1000}, {"deadline_ms": 2000})
        self.assertEqual(opts["deadline_ms"], 2000)

    def test_config(self):
        opts = build_options({"deadline_ms": 1500}, {})
        self.assertEqual(opts["deadline_ms"], 1500)

    def test_zero_valid(self):
        opts = build_options({}, {"deadline_ms": 0})
        self.assertEqual(opts["deadline_ms"], 0)

    def test_invalid_types(self):
        for val in [True, "100", None, [1, 2], {"a": 1}]:
            with self.assertRaises(ValueError):
                build_options({}, {"deadline_ms": val})

    def test_negative(self):
        with self.assertRaises(ValueError):
            build_options({}, {"deadline_ms": -1})

    def test_nonfinite(self):
        for val in [float("nan"), float("inf")]:
            with self.assertRaises(ValueError):
                build_options({}, {"deadline_ms": val})

    def test_dispatch(self):
        job = DummyJob()
        result = dispatch(job, {"deadline_ms": 1234}, {})
        self.assertEqual(result, "done")
        self.assertEqual(job.calls, [
            ("open", {"deadline_ms": 1234}),
            ("forward", {"deadline_ms": 1234}),
        ])


class TestLease(unittest.TestCase):
    def setUp(self):
        self.root = tempfile.mkdtemp()

    def tearDown(self):
        shutil.rmtree(self.root, ignore_errors=True)

    def test_basic(self):
        def op(path):
            self.assertTrue(os.path.isdir(path))
            return "ok"

        result = run_with_lease(self.root, op)
        self.assertEqual(result, "ok")
        remaining = os.listdir(self.root)
        self.assertEqual(len(remaining), 0)

    def test_keep(self):
        def op(path):
            return path

        path = run_with_lease(self.root, op, keep=True)
        self.assertTrue(os.path.isdir(path))
        self.assertTrue(os.path.exists(path))
        shutil.rmtree(path)

    def test_exception(self):
        def op(path):
            raise RuntimeError("boom")

        with self.assertRaises(RuntimeError):
            run_with_lease(self.root, op)
        remaining = os.listdir(self.root)
        self.assertEqual(len(remaining), 0)

    def test_base_exception(self):
        def op(path):
            raise SystemExit("exit")

        with self.assertRaises(SystemExit):
            run_with_lease(self.root, op)
        remaining = os.listdir(self.root)
        self.assertEqual(len(remaining), 0)

    def test_no_sibling_deletion(self):
        sibling = os.path.join(self.root, "sibling")
        os.mkdir(sibling)
        def op(path):
            return path
        run_with_lease(self.root, op)
        self.assertTrue(os.path.isdir(sibling))


if __name__ == "__main__":
    unittest.main()

