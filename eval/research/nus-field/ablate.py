"""Exploratory NUS ablation: held-out sites, held-out months, no target meteorology."""
import sys,json,hashlib,math
from pathlib import Path
import numpy as np,pandas as pd,rasterio
from rasterio.windows import from_bounds
from scipy.ndimage import label,distance_transform_edt
ROOT=Path(__file__).parent
import bench
GROUPS=['elevation','coast_proxy','vegetation','built_up','wind']
CANDIDATES={'idw2':[],'full':GROUPS,**{'minus_'+g:[h for h in GROUPS if h!=g] for g in GROUPS},**{'only_'+g:[g] for g in GROUPS}}
RASTER_SHA256='24f5c220bc195e2d9e136666901cafad26b8e16790ac19a9a6d7016199c1bfdf'

def covariates(sites):
    assert hashlib.sha256((ROOT/'raw/worldcover.tif').read_bytes()).hexdigest()==RASTER_SHA256
    with rasterio.open(ROOT/'raw/worldcover.tif') as ds:
        lon,lat=np.array([(s[2],s[1]) for s in sites]).T
        w=from_bounds(lon.min()-.045,lat.min()-.045,lon.max()+.045,lat.max()+.045,ds.transform).round_offsets().round_lengths()
        a=ds.read(1,window=w);tr=ds.window_transform(w)
        # Ocean proxy: largest permanent-water connected component touching south edge.
        lab,n=label(a==80);counts=np.bincount(lab.ravel()); ids=np.unique(lab[-1]);ids=ids[ids!=0];assert len(ids)
        sea=lab==ids[counts[ids].argmax()]
        d=distance_transform_edt(~sea,sampling=(abs(tr.e)*111195,tr.a*111195))
        r,c=rasterio.transform.rowcol(tr,lon,lat);out=[]
        for i,(j,k) in enumerate(zip(r,c)):
            ry=int(np.ceil(200/(abs(tr.e)*111195)));rx=int(np.ceil(200/(tr.a*111195)))
            patch=a[j-ry:j+ry+1,k-rx:k+rx+1]; yy,xx=np.mgrid[-ry:ry+1,-rx:rx+1];circle=(yy*abs(tr.e)*111195)**2+(xx*tr.a*111195)**2<=200**2
            v=patch[circle];assert (v!=0).all()
            out.append([sites[i][3]/1000,d[j,k]/1000,np.isin(v,[10,20,30,40,90,95,100]).mean(),(v==50).mean()])
        return np.array(out)
def winds(sites,ts):
    arr=[]
    for s in sites:
        df=pd.read_csv(bench.ROOT/'raw'/f'{s[0]}.csv').set_index('Datetime');df.index=pd.to_datetime(df.index)
        ws=pd.to_numeric(df['WindSpeed Ave (m/s)'],errors='coerce').reindex(ts).to_numpy();wd=pd.to_numeric(df['WindDir Ave (degrees)'],errors='coerce').reindex(ts).to_numpy()
        valid=(ws>=0)&(ws<=40)&(wd>=0)&(wd<=360)
        wd=np.deg2rad(wd);arr.append(np.where(valid[:,None],np.stack([-ws*np.sin(wd),-ws*np.cos(wd)],1),np.nan))
    return np.stack(arr,1)
def samples(y,wind,xy,xc,ts,src,tgt,rows):
    y=y[rows];wind=wind[rows];ts=ts[rows]
    b=np.full((len(y),len(tgt)),np.nan);f=np.full((*b.shape,14),np.nan)
    masks,ix=np.unique(np.isfinite(y[:,src])&np.isfinite(wind[:,src]).all(2),axis=0,return_inverse=True)
    for k,mask in enumerate(masks):
        a=src[mask];r=np.flatnonzero(ix==k);support=bench.hull(xy[a],xy[tgt]);j=np.flatnonzero(support);q=tgt[j]
        if not len(q):continue
        w=bench.weight(xy[a],xy[q],'idw2'); b[np.ix_(r,j)]=y[np.ix_(r,a)]@w.T
        dx=xc[q]-w@xc[a];dxy=xy[q]-w@xy[a];h=ts[r].hour.to_numpy()*2*np.pi/24
        # Each static contrast has diurnal modulation, so shared weather cancels.
        static=(dx[None,:,:,None]*np.stack([np.ones(len(r)),np.sin(h),np.cos(h)],1)[:,None,None,:]).reshape(len(r),len(q),12)
        uv=wind[np.ix_(r,a)].mean(1)
        adv=uv@dxy.T; cross=uv[:,0,None]*dxy[None,:,1]-uv[:,1,None]*dxy[None,:,0]
        f[np.ix_(r,j)]=np.concatenate([static,adv[:,:,None],cross[:,:,None]],axis=2)
    return b,f,y[:,tgt]
def inner(y,w,xy,xc,ts,a,rows):
    vals=[samples(y,w,xy,xc,ts,a[a!=j],np.array([j]),rows) for j in a]
    return tuple(np.concatenate([v[k] for v in vals],axis=1) for k in range(3))
def fit(data,groups):
    b,x,t=data;v=np.isfinite(b)&np.isfinite(t)&np.isfinite(x).all(2)
    idx=[i for g in groups for i in (range(3*GROUPS.index(g),3*GROUPS.index(g)+3) if g!='wind' else [12,13])]
    if not idx:return idx,np.array([]),np.array([])
    X=x[v][:,idx];z=(t-b)[v];scale=np.maximum(X.std(0),1e-8);X=X/scale
    beta=np.linalg.solve(X.T@X+len(X)*.01*np.eye(len(idx)),X.T@z)
    return idx,scale,beta
def pred(data,model):
    b,x,t=data;idx,scale,beta=model
    return b+(x[:,:,idx]/scale)@beta if idx else b.copy()
def main():
    s,ts,xy,z,y=bench.load();xc=covariates(s);w=winds(s,ts);print('covariates',xc.min(0),xc.max(0),flush=True)
    tr=ts.month<=4;ca=(ts.month>=5)&(ts.month<=8);te=ts.month>=9
    results=[];seen=set()
    for n in [8,16]:
      for seed in range(4):
        a=bench.anchors(xy,n,seed)
        if tuple(a) in seen:continue
        seen.add(tuple(a));h=np.array([i for i in range(len(s)) if i not in a])
        train=inner(y,w,xy,xc,ts,a,tr);cal=inner(y,w,xy,xc,ts,a,ca);test=samples(y,w,xy,xc,ts,a,h,te)
        model={k:fit(train,g) for k,g in CANDIDATES.items()};cp={k:pred(cal,m) for k,m in model.items()};tp={k:pred(test,m) for k,m in model.items()}
        # Calibration selects candidate and estimates uncertainty separately via chronological halving.
        ctruth=cal[2];valid=np.isfinite(ctruth)&np.all(np.isfinite(list(cp.values())),axis=0);half=len(ctruth)//2
        scores={k:float(np.abs(p[:half]-ctruth[:half])[valid[:half]].mean()) for k,p in cp.items()};chosen=min(scores,key=scores.get)
        err=np.abs(cp[chosen][half:]-ctruth[half:])[valid[half:]];q=float(np.sort(err)[min(len(err)-1,math.ceil(.8*(len(err)+1))-1)])
        truth=test[2];common=np.isfinite(truth)&np.all(np.isfinite(list(tp.values())),axis=0);t=np.where(common,truth,np.nan)
        metrics={k:bench.metrics(v,t) for k,v in tp.items()}
        coverage=float((np.abs(tp[chosen][common]-truth[common])<=q).mean())
        results.append(dict(n=n,seed=seed,anchors=[s[i][0] for i in a],heldout=[s[i][0] for i in h],selection=scores,chosen=chosen,radius80=q,coverage80=coverage,metrics=metrics,eligible_fraction=float(common.sum()/np.isfinite(truth).sum())))
        print(n,seed,chosen,metrics['idw2']['pairs'],round(metrics['idw2']['mae'],4),round(metrics['full']['mae'],4),round(metrics[chosen]['mae'],4),round(coverage,3),flush=True)
    out={'scope':'exploratory reuse of prior NUS benchmark, not independent confirmation or Mumbai evidence','raster_sha256':hashlib.sha256((ROOT/'raw/worldcover.tif').read_bytes()).hexdigest(),'covariates':{s[i][0]:xc[i].tolist() for i in range(len(s))},'results':results}
    (ROOT/'ablation-results.json').write_text(json.dumps(out,indent=2,allow_nan=False))
if __name__=='__main__':main()
