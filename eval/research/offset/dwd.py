"""Frozen DWD hourly reference normalization, extracted from the spatial benchmark."""
import json, zipfile, hashlib
from pathlib import Path
from dataclasses import dataclass
import numpy as np
import pandas as pd
ROOT=Path(__file__).parent; RAW=ROOT/'raw'
@dataclass
class City:
    name:str; stations:list; ts:pd.DatetimeIndex; y:np.ndarray; split:np.ndarray; tz:str; omissions:list

def unique_sites(city,stations,series):
    ordered=sorted(zip(stations,series),key=lambda p:p[0]['id']); kept=[]; ys=[];om=[]
    for s,y in ordered:
        a=np.deg2rad([s['lat'],s['lon']]);same=False
        for k in kept:
            b=np.deg2rad([k['lat'],k['lon']]);d=12742*np.arcsin(np.sqrt(np.sin((a[0]-b[0])/2)**2+np.cos(a[0])*np.cos(b[0])*np.sin((a[1]-b[1])/2)**2))
            if d<.3:om.append({'id':s['id'],'reason':'co-located','kept':k['id']});same=True;break
        if not same:kept.append(s);ys.append(y)
    return kept,ys,om

def load_dwd(year=2026, spring=False):
    manifest=json.loads((ROOT/'dwd_manifest.json').read_text()); checks={x['path']:x['sha256'] for x in manifest if 'path' in x};out=[]
    ts=pd.date_range(f'{year}-07-01',f'{year}-12-01',freq='h',inclusive='left',tz='UTC');split=np.where(ts.month<=8,'train',np.where(ts.month==9,'cal','test'))
    if spring:
        ts=pd.date_range(f'{year}-01-01',f'{year}-07-01',freq='h',inclusive='left',tz='UTC');split=np.where(ts.month<=2,'train',np.where(ts.month==3,'cal','test'))
    start,end=ts[0].strftime('%Y%m%d'),ts[-1].strftime('%Y%m%d')
    for city,stations in json.loads((ROOT/'station_plan.json').read_text()).items():
        st=[];ys=[];om=[]
        for s in stations:
            p=RAW/f'dwd-{s["id"]}.zip'
            if not p.exists():om.append({'id':s['id'],'reason':'download missing'});continue
            assert hashlib.sha256(p.read_bytes()).hexdigest()==checks[str(p.relative_to(ROOT))]
            with zipfile.ZipFile(p) as z:
                geo=next(n for n in z.namelist() if n.startswith('Metadaten_Geographie') and n.endswith('.txt'))
                coords=[]
                for line in z.read(geo).decode('latin1').splitlines()[1:]:
                    row=[x.strip() for x in line.split(';')]
                    if len(row)<6 or row[4]>end or (row[5] and row[5]<start):continue
                    coords.append(tuple(float(v) for v in row[1:4]))
                if not coords or len(set(coords))>1:om.append({'id':s['id'],'reason':'missing or changed station geography during study','coords':coords});continue
                h,lat,lon=coords[0];s={**s,'elev':h,'lat':lat,'lon':lon}
                member=next(n for n in z.namelist() if n.startswith('produkt_tu_stunde'))
                with z.open(member) as f:d=pd.read_csv(f,sep=';',skipinitialspace=True)
            d.columns=d.columns.str.strip();assert set(d.STATIONS_ID.astype(int))=={int(s['id'])};t=pd.to_datetime(d.MESS_DATUM.astype(str),format='%Y%m%d%H',utc=True);assert not t.duplicated().any()
            v=pd.to_numeric(d.TT_TU,errors='coerce');q=d.QN_9.isin([3,5,7,8,9,10]);v=v.where(q & v.between(-60,60));series=pd.Series(v.to_numpy(),index=t).reindex(ts).to_numpy();st.append(s);ys.append(series)
        st,ys,extra=unique_sites(city,st,ys);out.append(City(city,st,ts,np.stack(ys,axis=1),split,'Europe/Berlin',om+extra))
    return out
