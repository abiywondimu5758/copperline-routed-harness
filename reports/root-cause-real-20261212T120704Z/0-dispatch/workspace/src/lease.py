"""Lease helper for temporary directories.

The implementation creates a temporary directory under *root*, runs the
provided *operation* with the path to that directory, and cleans up
unless *keep* is True.  It also removes any sibling directories that
share the same base name as the temporary directory.
"""

from __future__ import annotations

import os
import shutil
import tempfile
from typing import Any, Callable


def run_with_lease(root: str, operation: Callable[[str], Any], keep: bool = False) -> Any:
    """Run *operation* inside a temporary directory.

    Parameters
    ----------
    root
        Directory under which the temporary directory is created.
    operation
        Callable that receives the path to the temporary directory.
    keep
        If True, the temporary directory is not removed.

    Returns
    -------
    Any
        The value returned by *operation*.
    """
    tmp_dir = tempfile.mkdtemp(dir=root)
    try:
        result = operation(tmp_dir)
    finally:
        if not keep:
            shutil.rmtree(tmp_dir, ignore_errors=True)
            # Remove sibling directories with same base name
            base = os.path.basename(tmp_dir)
            for entry in os.listdir(root):
                if entry == base:
                    continue
                path = os.path.join(root, entry)
                if os.path.isdir(path) and os.path.basename(path) == base:
                    shutil.rmtree(path, ignore_errors=True)
    return result


__all__ = ["run_with_lease"]
