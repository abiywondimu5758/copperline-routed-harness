"""Redact deployment identifiers without changing measured evidence values."""
from pathlib import Path
import ipaddress,json,os,re,zipfile
ROOT=Path(__file__).resolve().parents[1]
SKIP={'.git','.venv','python','tool-cache','tooling','vendor-review','__pycache__'}
IP=re.compile(r'(?<![\d.])(?:\d{1,3}\.){3}\d{1,3}(?![\d.])')
SECRET=re.compile(r'-----BEGIN (?:OPENSSH|RSA|EC|PRIVATE).*KEY-----|(?:sk-[A-Za-z0-9_-]{24,}|ghp_[A-Za-z0-9]{24,})')
def private_settings():
 p=Path(os.environ['COPPERLINE_PRIVATE_CONFIG']).expanduser().resolve()
 if p.is_relative_to(ROOT) or 'outputs' in p.parts:raise ValueError('Private connection config must be outside repository and deliverables')
 if p.stat().st_mode&0o077:raise ValueError('Private connection config requires mode 0600')
 return json.loads(p.read_text())
def redact(text):
 text=text.replace(str(ROOT),'<PROJECT_ROOT>')
 text=re.sub('/'+'Users/'+r'[^/\s"\']+','<PRIVATE_HOME>',text)
 def ip(match):
  try:a=ipaddress.ip_address(match.group())
  except ValueError:return match.group()
  return '<PRIVATE_IP>' if not a.is_global and not a.is_loopback else match.group()
 text=IP.sub(ip,text)
 if os.environ.get('COPPERLINE_PRIVATE_CONFIG'):
  settings=private_settings()
  for key in ['sshHost','sshHostName','hostMetadataBaseUrl','containerBaseUrl','token']:
   value=settings.get(key)
   if value:text=text.replace(value,'<PRIVATE_'+key.upper()+'>')
  if settings.get('sshUser'):text=text.replace(settings['sshUser']+'@','<SSH_USER>@')
 return text

def scrub_tree(root):
 changed=0
 for p in Path(root).rglob('*'):
  if not p.is_file() or set(p.relative_to(root).parts)&SKIP:continue
  try:before=p.read_text()
  except (UnicodeError,OSError):continue
  after=redact(before)
  if before!=after:p.write_text(after);changed+=1
 return changed

def audit(root):
 failures=[]
 def check(name,data):
  try:text=data.decode()
  except UnicodeError:return
  if SECRET.search(text):failures.append({'file':name,'kind':'secret-marker'})
  if redact(text)!=text:failures.append({'file':name,'kind':'private-identifier'})
 for p in Path(root).rglob('*'):
  if not p.is_file() or set(p.relative_to(root).parts)&SKIP:continue
  if p.suffix=='.zip':
   with zipfile.ZipFile(p) as z:
    for name in z.namelist():check(str(p.relative_to(root))+':'+name,z.read(name))
  else:check(str(p.relative_to(root)),p.read_bytes())
 return failures
