"""Pinned Harbor 0.28.0 Pi subclass. Local fixture only; zero external inference.
Uses upstream Pi.run/session/trajectory conversion. Overrides preparation and
connection env to install our extension and supply an isolated loopback fixture.
"""
from pathlib import Path
import shlex
from harbor.agents.installed.pi import Pi
from harbor.agents.agent_auth_resolution import ResolvedModelConnection

ROOT=Path(__file__).resolve().parents[1]
class CopperlineFixturePi(Pi):
    MODEL_CONNECTION=None
    @staticmethod
    def name():return "copperline-fixture-pi"
    def get_version_command(self):return "pi --version"
    @property
    def model_connection(self):
        base=str(self.environment_logs_dir / 'copperline')
        return ResolvedModelConnection(provider='offline',env={
            'PI_CODING_AGENT_DIR':base,
            'COPPERLINE_CONFIG':base+'/config.json',
            'COPPERLINE_RECEIPTS':base+'/parent.jsonl',
            'COPPERLINE_TRACE':base+'/trace.jsonl',
        })
    async def configure(self,environment):
        check = 'const fs=require("fs"),os=require("os");const n=os.networkInterfaces();if(Object.values(n).flat().some(a=>!a.internal))throw Error("External address denied");if(fs.readFileSync("/proc/net/route","utf8").trim().split("\\n").length>1)throw Error("External route denied");console.log(JSON.stringify({interfaces:n,externalRoutes:0}));'
        network = await self.exec_as_agent(environment,command='node -e '+shlex.quote(check))

        await environment.upload_dir(ROOT/'src','/copperline/src')
        await environment.upload_dir(ROOT/'scripts','/copperline/scripts')
        await environment.upload_file(ROOT/'package.json','/copperline/package.json')
        base=str(self.environment_logs_dir/'copperline');q=shlex.quote(base)
        await self._upload_config_text(environment,content=network.stdout or '',remote_path=base+'/network-verification.json',filename='network-verification.json')
        await self.exec_as_agent(environment,command=f"mkdir -p {q} /app/docs; COPPERLINE_FIXTURE_ROOT={q} nohup node /copperline/scripts/mock-runtime.mjs > {q}/fixture.log 2>&1 & echo $! > {q}/fixture.pid")
        await self.exec_as_agent(environment,command=f"node -e {shlex.quote('const fs=require(\"fs\");let n=0;const t=setInterval(()=>{if(fs.existsSync('+repr(base+'/ready')+')){clearInterval(t);process.exit(0);}if(++n>100)process.exit(1);},50);')}")
        await self.exec_as_agent(environment,command=f"node -e {shlex.quote('require(\"fs\").writeFileSync('+repr(base+'/settings.json')+',JSON.stringify({extensions:[\"/copperline/src/extension.js\"]}))')}")
    async def run(self,instruction,environment,context):
        try:
            await super().run(instruction,environment,context)
        finally:
            pid=shlex.quote(str(self.environment_logs_dir/'copperline/fixture.pid'))
            await self.exec_as_agent(environment,command=f'kill -TERM "$(cat {pid})"')
