import math

_DEFAULT_DEADLINE_MS = 3000


def _resolve_deadline_ms(config, overrides):
    if 'deadline_ms' in overrides:
        value = overrides['deadline_ms']
    elif 'deadline_ms' in config:
        value = config['deadline_ms']
    else:
        value = _DEFAULT_DEADLINE_MS

    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ValueError(
            'deadline_ms must be a nonnegative finite number, got %r' % (value,))
    if not math.isfinite(value):
        raise ValueError('deadline_ms must be finite, got %r' % (value,))
    if value < 0:
        raise ValueError('deadline_ms must be nonnegative, got %r' % (value,))
    return value


def build_options(config, overrides):
    return {'deadline_ms': _resolve_deadline_ms(config, overrides)}


def dispatch(job, config, overrides):
    options = build_options(config, overrides)
    job.open(**options)
    return job.forward(**options)
