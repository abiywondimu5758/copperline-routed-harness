import shutil
import tempfile


def run_with_lease(root, operation, keep=False):
    directory = tempfile.mkdtemp(prefix='dev-lease-', dir=root)
    try:
        return operation(directory)
    finally:
        if not keep:
            try:
                shutil.rmtree(directory)
            except OSError:
                pass
