# Requirements-to-test checklist

## options.py — build_options(config, overrides)
1. deadline_ms from overrides first: `test_override_wins_over_config`
2. deadline_ms from config when no override: `test_config_value_used`
3. Default 3000 when absent in both: `test_default_3000`
4. Zero is valid: `test_zero_is_valid`
5. Booleans raise ValueError (override and config): `test_booleans_raise`
6. Negative values raise ValueError: `test_negative_raises`
7. Nonnumeric (str, None, list) raise ValueError: `test_nonnumeric_raises`
8. Nonfinite (inf, nan) raise ValueError: `test_nonfinite_raises`

## options.py — dispatch(job, config, overrides)
9. Resolved deadline_ms passed to job.open: `test_dispatch_passes_deadline_to_open`
10. Resolved deadline_ms passed to job.forward: `test_dispatch_passes_deadline_to_forward`
11. Returns forward's value: `test_dispatch_returns_forward_value`

## lease.py — run_with_lease(root, operation, keep=False)
12. Creates new temp child dir under root, passes it to operation: `test_creates_new_child_directory`
13. Returns operation's value: `test_returns_operation_value`
14. Removes owned dir on normal return: `test_removes_directory_on_normal_return`
15. Removes owned dir + propagates ordinary exception unchanged: `test_removes_and_propagates_exception`
16. Removes owned dir + propagates BaseException (KeyboardInterrupt): `test_removes_and_propagates_base_exception`
17. keep=True preserves owned directory: `test_keep_preserves_directory`
18. Never deletes a preexisting sibling directory: `test_sibling_directory_untouched`

## Interface
19. Public names/signatures preserved: `build_options(config, overrides)`, `dispatch(job, config, overrides)`, `run_with_lease(root, operation, keep=False)` — verified by direct calls in tests.
