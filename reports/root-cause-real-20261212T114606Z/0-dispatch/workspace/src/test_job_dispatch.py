import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from options import build_options, dispatch
from lease import run_with_lease


class FakeJob:
    def __init__(self, forward_result='forwarded'):
        self.open_kwargs = None
        self.forward_kwargs = None
        self.forward_result = forward_result

    def open(self, **kwargs):
        self.open_kwargs = kwargs

    def forward(self, **kwargs):
        self.forward_kwargs = kwargs
        return self.forward_result


class BuildOptionsTests(unittest.TestCase):
    def test_default_3000(self):
        self.assertEqual(build_options({}, {}), {'deadline_ms': 3000})

    def test_config_value_used(self):
        self.assertEqual(
            build_options({'deadline_ms': 1234}, {}), {'deadline_ms': 1234})

    def test_override_wins_over_config(self):
        self.assertEqual(
            build_options({'deadline_ms': 1}, {'deadline_ms': 2}),
            {'deadline_ms': 2})

    def test_zero_is_valid(self):
        self.assertEqual(
            build_options({}, {'deadline_ms': 0}), {'deadline_ms': 0})
        self.assertEqual(
            build_options({'deadline_ms': 0}, {}), {'deadline_ms': 0})

    def test_booleans_raise(self):
        for bad in (True, False):
            with self.assertRaises(ValueError):
                build_options({}, {'deadline_ms': bad})
            with self.assertRaises(ValueError):
                build_options({'deadline_ms': bad}, {})

    def test_negative_raises(self):
        with self.assertRaises(ValueError):
            build_options({}, {'deadline_ms': -1})
        with self.assertRaises(ValueError):
            build_options({'deadline_ms': -0.5}, {})

    def test_nonnumeric_raises(self):
        for bad in ('3000', None, [3000], {'deadline_ms': 1}):
            with self.assertRaises(ValueError):
                build_options({}, {'deadline_ms': bad})
            with self.assertRaises(ValueError):
                build_options({'deadline_ms': bad}, {})

    def test_nonfinite_raises(self):
        for bad in (float('inf'), float('-inf'), float('nan')):
            with self.assertRaises(ValueError):
                build_options({}, {'deadline_ms': bad})
            with self.assertRaises(ValueError):
                build_options({'deadline_ms': bad}, {})


class DispatchTests(unittest.TestCase):
    def test_dispatch_passes_deadline_to_open_and_forward(self):
        job = FakeJob(forward_result='ok')
        result = dispatch(job, {'deadline_ms': 111}, {'deadline_ms': 222})
        self.assertEqual(job.open_kwargs, {'deadline_ms': 222})
        self.assertEqual(job.forward_kwargs, {'deadline_ms': 222})
        self.assertEqual(result, 'ok')

    def test_dispatch_returns_forward_value(self):
        job = FakeJob(forward_result=42)
        self.assertEqual(dispatch(job, {}, {}), 42)
        self.assertEqual(job.open_kwargs, {'deadline_ms': 3000})
        self.assertEqual(job.forward_kwargs, {'deadline_ms': 3000})

    def test_dispatch_propagates_validation_error(self):
        job = FakeJob()
        with self.assertRaises(ValueError):
            dispatch(job, {}, {'deadline_ms': 'nope'})
        self.assertIsNone(job.open_kwargs)
        self.assertIsNone(job.forward_kwargs)


class RunWithLeaseTests(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.root = self._tmp.name

    def tearDown(self):
        self._tmp.cleanup()

    def _sibling(self):
        path = os.path.join(self.root, 'sibling')
        os.mkdir(path)
        with open(os.path.join(path, 'keep.txt'), 'w') as fh:
            fh.write('sibling data')
        return path

    def test_creates_new_child_directory(self):
        seen = {}

        def operation(directory):
            seen['directory'] = directory
            return None

        run_with_lease(self.root, operation)
        directory = seen['directory']
        self.assertTrue(directory.startswith(self.root + os.sep))
        self.assertNotEqual(directory, self.root)
        self.assertTrue(directory.startswith('dev-lease-') or
                        os.path.basename(directory).startswith('dev-lease-'))

    def test_returns_operation_value(self):
        self.assertEqual(run_with_lease(self.root, lambda d: 'value'), 'value')

    def test_removes_directory_on_normal_return(self):
        def operation(directory):
            with open(os.path.join(directory, 'file.txt'), 'w') as fh:
                fh.write('x')
            return directory

        directory = run_with_lease(self.root, operation)
        self.assertFalse(os.path.exists(directory))

    def test_removes_and_propagates_exception(self):
        class CustomError(Exception):
            pass

        def operation(directory):
            raise CustomError('boom')

        with self.assertRaises(CustomError) as ctx:
            run_with_lease(self.root, operation)
        self.assertEqual(str(ctx.exception), 'boom')
        self.assertEqual(len(os.listdir(self.root)), 0)

    def test_removes_and_propagates_base_exception(self):
        def operation(directory):
            raise KeyboardInterrupt

        with self.assertRaises(KeyboardInterrupt):
            run_with_lease(self.root, operation)
        self.assertEqual(len(os.listdir(self.root)), 0)

    def test_keep_preserves_directory(self):
        def operation(directory):
            with open(os.path.join(directory, 'file.txt'), 'w') as fh:
                fh.write('x')
            return directory

        directory = run_with_lease(self.root, operation, keep=True)
        self.assertTrue(os.path.isdir(directory))
        self.assertTrue(os.path.exists(os.path.join(directory, 'file.txt')))

    def test_sibling_directory_untouched(self):
        sibling = self._sibling()

        def operation(directory):
            with open(os.path.join(directory, 'file.txt'), 'w') as fh:
                fh.write('x')
            return None

        run_with_lease(self.root, operation)
        self.assertTrue(os.path.isdir(sibling))
        with open(os.path.join(sibling, 'keep.txt')) as fh:
            self.assertEqual(fh.read(), 'sibling data')
        # only the sibling remains; the owned dir was removed
        self.assertEqual(os.listdir(self.root), ['sibling'])


if __name__ == '__main__':
    unittest.main()
