import concurrent.futures as cf, subprocess, hashlib, json
from pathlib import Path
ROOT=Path(__file__).parent; RAW=ROOT/'raw'
BASE='https://raw.githubusercontent.com/City-Syntax/nus-campus-weather-paper/main/'
def get(n):
 name=f'WS{n:02d}'; p=RAW/f'{name}.csv'; url=BASE+f'data/raw/NUS_CAMPUS_{name}_2025_Hourly.csv'
 if not p.exists():
  tmp=p.with_suffix('.tmp')
  r=subprocess.run(['curl','-fsSL','--connect-timeout','10','--max-time','60',url,'-o',str(tmp)],capture_output=True,text=True)
  if r.returncode:return {'id':name,'url':url,'error':r.stderr.strip()}
  tmp.replace(p)
 b=p.read_bytes()
 if not b.startswith(b'Datetime,Latitude,Longitude,'):return {'id':name,'url':url,'error':'unexpected body'}
 return {'id':name,'url':url,'file':p.name,'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest()}
if (ROOT/'manifest.json').exists():
 raise SystemExit('Frozen manifest exists; acquire only in a new directory. Recover exact matching raw files separately.')
with cf.ThreadPoolExecutor(max_workers=6) as pool:
 results=list(pool.map(get,range(1,41)))
(ROOT/'manifest.json').write_text(json.dumps(results,indent=2)+'\n')
print('files acquired',sum('sha256' in r for r in results),'of',len(results))
for r in results:
 if 'error' in r:print(r)
