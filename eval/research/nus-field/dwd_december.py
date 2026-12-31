"""New time holdout for fixed station-only candidates, not an independent city."""
from pathlib import Path
import sys, hashlib, zipfile
import numpy as np,json,pandas as pd
ROOT=Path(__file__).parent
if len(sys.argv)!=2:
    raise SystemExit('usage: python dwd_december.py /path/to/frozen/spatial-research')
sys.path.insert(0,str(Path(sys.argv[1]).resolve()))
import benchmark as b
def load_dec(year=2025):
    manifest=json.loads((b.ROOT/'dwd_manifest.json').read_text()); checks={x['path']:x['sha256'] for x in manifest if 'path' in x};out=[]
    ts=pd.date_range(f'{year}-07-01',f'{year+1}-01-01',freq='h',inclusive='left',tz='UTC');split=np.where(ts.month<=9,'train',np.where(ts.month<=11,'cal','test'))
    start,end=ts[0].strftime('%Y%m%d'),ts[-1].strftime('%Y%m%d')
    for city,stations in json.loads((b.ROOT/'station_plan.json').read_text()).items():
        st=[];ys=[];om=[]
        for s in stations:
            p=b.RAW/f'dwd-{s["id"]}.zip'
            if not p.exists():om.append({'id':s['id'],'reason':'download missing'});continue
            assert hashlib.sha256(p.read_bytes()).hexdigest()==checks[str(p.relative_to(b.ROOT))]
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
        st,ys,extra=b.unique_sites(city,st,ys);out.append(b.City(city,st,ts,np.stack(ys,axis=1),split,'Europe/Berlin',om+extra))
    return out

methods=[('median',),('idw2',2.),('fixed_lapse_idw',2.)]
def valid(p,t,i):return np.isfinite(p)&np.isfinite(t)&i
def preds(city,sites,target,rows,m):
    p,_,i,_=b.predict(city,sites,target,rows,m,np.zeros(24));return p,city.y[rows,target],i
def main():
  res=[]
  for city in load_dec(2025):
    train=city.split=='train';cal=city.split=='cal';test=city.split=='test'
    for target in range(len(city.stations)):
      a=[i for i in range(len(city.stations)) if i!=target];scores={}
      for m in methods:
        e=[]
        for i in a:
          p,t,s=preds(city,[j for j in a if j!=i],i,train,m);v=valid(p,t,s);e.extend(np.abs(p[v]-t[v]))
        scores[m]=np.mean(e) if len(e) else np.inf
      if not np.isfinite(min(scores.values())):continue
      chosen=min(scores,key=scores.get);ce=[]
      for i in a:
        p,t,s=preds(city,[j for j in a if j!=i],i,cal,chosen);v=valid(p,t,s);ce.extend(np.abs(p[v]-t[v]))
      if not ce:continue
      q=b.radius80(ce);p,t,s=preds(city,a,target,test,chosen);v=valid(p,t,s)
      if not v.any():continue
      e=np.abs(p[v]-t[v]);r={'city':city.name,'station':city.stations[target]['id'],'chosen':chosen[0],'n':int(v.sum()),'radius80':q,'covered':int((e<=q).sum()),'selected_abs_error':float(e.sum())}
      for m in methods:
        p,_,s=preds(city,a,target,test,m);assert valid(p,t,s).tolist()==v.tolist();r[m[0]+'_abs_error']=float(np.abs(p[v]-t[v]).sum())
      res.append(r)
  n=sum(x['n'] for x in res);print(n,len(res),flush=True);print({k:sum(r[k] for r in res)/n for k in ['selected_abs_error','median_abs_error','idw2_abs_error','fixed_lapse_idw_abs_error','covered']},flush=True)
  (ROOT/'dwd-december-results.json').write_text(json.dumps(res,indent=2))
if __name__=='__main__':main()
