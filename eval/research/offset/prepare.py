"""Align official station observations with archived fixed lead offsets; never create fake timestamps."""
import sys,json,hashlib
from pathlib import Path
import numpy as np
R=Path(__file__).resolve().parent
from dwd import load_dwd
models=['best_match','ecmwf_ifs025','gfs_seamless','icon_seamless']
cs=load_dwd(2026,True)
manifest={x['id']:x for x in json.load(open(R/'manifest.json')) if x['kind']=='previous' and 'sha256' in x}
out=[]
for c in cs:
 times=[t.strftime('%Y-%m-%dT%H:%M') for t in c.ts];local=c.ts.tz_convert(c.tz)
 for i,s in enumerate(c.stations):
  if s['id'] not in manifest: continue
  m=manifest[s['id']]; b=(R/m['path']).read_bytes(); assert hashlib.sha256(b).hexdigest()==m['sha256']
  d=json.loads(b);assert d['utc_offset_seconds']==0 and abs(d['elevation']-s['elev'])<1 and d['hourly']['time']==times
  # The response grid position may differ from the requested station even after height correction; preserve both.
  rows={}
  for k in range(4):
   cols=[]
   for model in models:
    key='temperature_2m'+('_previous_day%d'%k if k else '')+'_'+model
    assert d['hourly_units'][key]=='°C'
    arr=d['hourly'][key];assert len(arr)==len(times)
    cols.append([float(v) if isinstance(v,(int,float)) and -90<=v<=60 else None for v in arr])
   rows[str(k*24)]=cols
  out.append({'city':c.name,'station':s['id'],'tz':c.tz,'time':[t+':00.000Z' for t in times],'hour':list(map(int,local.hour)),'observed':[float(v) if np.isfinite(v) else None for v in c.y[:,i]],'models':models,'forecast':rows,'requestLocation':s,'gridLocation':{'lat':d['latitude'],'lon':d['longitude'],'elevM':d['elevation']}})
(R/'paired-input.json').write_text(json.dumps(out,separators=(',',':')));print('station files',len(out),'rows',sum(len(x['time']) for x in out))
