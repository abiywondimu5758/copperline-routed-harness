def build_options(config, overrides):
    return {'deadline_ms': overrides.get('deadline_ms', 3000)}

def dispatch(job, config, overrides):
    options = build_options(config, overrides)
    job.open(**options)
    return job.forward()
