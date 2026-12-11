"""Harbor 0.28.0 adapter for A/B/Best on the exact zero-charge local pool."""
from pathlib import Path
import json,shlex
from harbor.agents.installed.pi import Pi,PiOptions
from typing import Any,Literal
from pydantic import Field
from harbor.agents.agent_auth_resolution import ResolvedModelConnection
from copperline_harbor.privacy import private_settings
ROOT=Path(__file__).resolve().parents[1]
class CopperlineEvaluationOptions(PiOptions):
    configuration: Literal["A","B","Best"]="Best"
    parameters: dict[str,Any]=Field(default_factory=dict)
    fixture: bool=False

class CopperlineEvaluationPi(Pi):
    options_model=CopperlineEvaluationOptions
    MODEL_CONNECTION=None
    def __init__(self,*args,configuration='Best',parameters=None,fixture=False,**kwargs):
        if configuration not in ('A','B','Best'):raise ValueError('Unknown configuration')
        self.configuration=configuration;self.parameters=parameters;self.fixture=fixture
        super().__init__(*args,configuration=configuration,parameters=parameters or {},fixture=fixture,**kwargs)
    async def exec_as_agent(self,environment,command,env=None,cwd=None,timeout_sec=None):
        # Every Harbor exec is a fresh shell; load the pinned installation's NVM PATH.
        bootstrap='if [ -s "$HOME/.nvm/nvm.sh" ]; then . "$HOME/.nvm/nvm.sh"; fi; '
        return await super().exec_as_agent(environment,command=bootstrap+command,env=env,cwd=cwd,timeout_sec=timeout_sec)

    @staticmethod
    def name():return 'copperline-evaluation-pi'
    @property
    def model_connection(self):
        base=str(self.environment_logs_dir/'copperline')
        return ResolvedModelConnection(provider='copperline-local',env={'PI_CODING_AGENT_DIR':base,'COPPERLINE_CONFIG':base+'/config.json','COPPERLINE_RECEIPTS':base+'/parent.jsonl','COPPERLINE_TRACE':base+'/trace.jsonl'})
    async def configure(self,environment):
        if not self.parameters or self.parameters.get('cashBudgetUsd')!=0:raise ValueError('Explicit zero-cash parameters required')
        version=await self.exec_as_agent(environment,command='pi --version')
        if version.stdout.strip()!='1.8.0':raise ValueError('Pinned Pi 1.8.0 required')
        if self.fixture:
            check='const fs=require("fs"),os=require("os");if(Object.values(os.networkInterfaces()).flat().some(a=>!a.internal)||fs.readFileSync("/proc/net/route","utf8").trim().split("\\n").length>1)throw Error("Offline fixture requires no external network");'
            await self.exec_as_agent(environment,command='node -e '+shlex.quote(check))
        cwd=(await self.exec_as_agent(environment,command='pwd')).stdout.strip()
        if not cwd.startswith('/') or cwd=='/':raise ValueError('Task workspace must be a non-root absolute directory')
        await environment.upload_dir(ROOT/'src','/copperline/src');await environment.upload_dir(ROOT/'scripts','/copperline/scripts');await environment.upload_file(ROOT/'package.json','/copperline/package.json');await environment.upload_file(ROOT/'policy.json','/copperline/policy.json')
        base=str(self.environment_logs_dir/'copperline');q=shlex.quote(base)
        await self.exec_as_agent(environment,command=f'mkdir -p {q} && chmod 700 {q}')
        request={'configuration':self.configuration,'parameters':self.parameters,'fixture':self.fixture,'workspace':cwd}
        await self._upload_config_text(environment,content=json.dumps(request),remote_path=base+'/request.json',filename='request.json')
        env={}
        if not self.fixture:
            settings=private_settings();env={'COPPERLINE_OLLAMA_URL':settings['containerBaseUrl'],'COPPERLINE_OLLAMA_HOST_BRIDGE':'1' if settings.get('allowHostBridge') else '0','COPPERLINE_OLLAMA_TAILNET_HTTP':'1' if settings.get('allowTailnetHttp') else '0'}
            if settings.get('token'):env['COPPERLINE_OLLAMA_TOKEN']=settings['token']
        await self.exec_as_agent(environment,command=f'nohup node /copperline/scripts/harbor-ollama-runtime.mjs {q} {q}/request.json > {q}/gateway.log 2>&1 & echo $! > {q}/gateway.pid',env=env)
        wait='const fs=require("fs");let n=0;const t=setInterval(()=>{if(fs.existsSync('+repr(base+'/startup-error.json')+'))process.exit(1);if(fs.existsSync('+repr(base+'/ready')+')){clearInterval(t);process.exit(0);}if(++n>400)process.exit(1);},50);'
        await self.exec_as_agent(environment,command='node -e '+shlex.quote(wait))
    async def run(self,instruction,environment,context):
        try:await super().run(instruction,environment,context)
        finally:
            base=str(self.environment_logs_dir/'copperline');q=shlex.quote(base)
            await self.exec_as_agent(environment,command=f'kill -TERM "$(cat {q}/gateway.pid)"')
            wait='const fs=require("fs");let n=0;const t=setInterval(()=>{if(fs.existsSync('+repr(base+'/cleanup.json')+')){const r=JSON.parse(fs.readFileSync('+repr(base+'/cleanup.json')+'));process.exit(r.status==="passed"?0:1);}if(++n>800)process.exit(1);},50);'
            await self.exec_as_agent(environment,command='node -e '+shlex.quote(wait))
