import tempfile
import shutil

def run_with_lease(root, operation, keep=False):
    directory = tempfile.mkdtemp(prefix='dev-lease-', dir=root)
    result = operation(directory)
    if not keep:
        shutil.rmtree(directory)
    return result
