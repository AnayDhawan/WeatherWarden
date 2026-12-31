from pathlib import Path
import hashlib,json, math
import numpy as np,pandas as pd
from scipy.spatial import Delaunay,QhullError,distance
ROOT=Path(__file__).parent
CANDS=['median','nearest','idw1','idw2','idw3','lapse','ok015','ok050','ok150']
def load():
    m=json.loads((ROOT/'manifest.json').read_text()); assert len(m)==40 and all('sha256' in x for x in m)
    ss=[]; ys=[]; index=pd.date_range('2025-01-01','2026-01-01',freq='h',inclusive='left')
    for s in m:
        p=ROOT/'raw'/s['file'];assert hashlib.sha256(p.read_bytes()).hexdigest()==s['sha256']
        df=pd.read_csv(p); cols=['Latitude','Longitude','Elevation (m)','Type']; assert all(df[c].nunique(dropna=False)==1 for c in cols)
        a,b,z,typ=df[cols].iloc[0];t=pd.to_datetime(df.Datetime); assert not t.duplicated().any()
        if typ.lower()!='ground':continue
        v=pd.to_numeric(df['AirTemp Ave (C)'],errors='coerce'); v=v.where(v.between(0,50));ss.append((s['id'],a,b,z));ys.append(pd.Series(v.to_numpy(),index=t).reindex(index).to_numpy())
    xy=np.array([(111.195*(s[2]-ss[0][2])*math.cos(math.radians(ss[0][1])),111.195*(s[1]-ss[0][1])) for s in ss]); z=np.array([s[3] for s in ss])/1000
    return ss,index,xy,z,np.stack(ys,axis=1)
def hull(src,q):
    if len(src)<3:return np.zeros(len(q),bool)
    try:return Delaunay(src).find_simplex(q,tol=1e-9)>=0
    except QhullError:return np.zeros(len(q),bool)
def weight(src,q,method,floor=.01):
    d=distance.cdist(q,src)
    if method=='nearest':return np.eye(len(src))[d.argmin(1)]
    if method.startswith('ok'):
        L=int(method[2:])/100; K=np.exp(-distance.cdist(src,src)/L)+.1*np.eye(len(src)); k=np.exp(-d/L);one=np.ones(len(src));a=np.linalg.solve(K,k.T).T;b=np.linalg.solve(K,one);return a+((1-a.sum(1))/b.sum())[:,None]*b
    p=int(method[-1]) if method.startswith('idw') else 2
    w=np.maximum(d,floor)**(-p);return w/w.sum(1,keepdims=True)
def predict(y,xy,z,q,qz,methods,chain=False,thin=None,floor=.01):
    out={m:np.full((len(y),len(q)),np.nan) for m in methods};chainout=np.full((len(y),len(q)),np.nan)
    masks,ix=np.unique(np.isfinite(y),axis=0,return_inverse=True)
    for k,mask in enumerate(masks):
        a=np.flatnonzero(mask); r=np.flatnonzero(ix==k)
        if thin:
            kept=[]
            for j in a:
                if all(np.linalg.norm(xy[j]-xy[i])>=thin for i in kept):kept.append(j)
            a=np.array(kept,dtype=int)
        support=hull(xy[a],q)
        if not support.any():continue
        data=y[np.ix_(r,a)];target=q[support];j=np.flatnonzero(support)
        for m in methods:
            if m=='median':v=np.broadcast_to(np.median(data,axis=1)[:,None],(len(r),len(j)))
            else:
                w=weight(xy[a],target,m,floor)
                v=(data+6.5*z[a])@w.T-6.5*qz[support] if m=='lapse' else data@w.T
            out[m][np.ix_(r,j)]=v
        if chain:
            grid=np.array([(x,y) for x in np.arange(-3,3,.4) for y in np.arange(-3,3,.4)])
            g=grid[hull(xy[a],grid)]
            supp=hull(g,target)
            if supp.any():
                # the chained prediction is a product of two row-stochastic matrices
                w=weight(g,target[supp],'idw2')@weight(xy[a],g,'idw2')
                chainout[np.ix_(r,j[supp])]=data@w.T
    return out,chainout
def anchors(xy,n,seed):
    start=[np.argmin(xy[:,0]),np.argmax(xy[:,0]),np.argmin(xy[:,1]),np.argmax(xy[:,1])][seed]; selected=[start]
    while len(selected)<n:
        d=distance.cdist(xy,xy[selected]).min(1);d[selected]=-1;selected.append(int(d.argmax()))
    return np.array(sorted(selected))
def loo(y,xy,z,a,rows,methods):
    out={m:np.full((rows.sum(),len(a)),np.nan) for m in methods}
    for i,tar in enumerate(a):
        s=a[a!=tar];p,_=predict(y[rows][:,s],xy[s],z[s],xy[[tar]],z[[tar]],methods)
        for m in methods:out[m][:,i]=p[m][:,0]
    return out
def metrics(p,t):
    e=p-t;v=np.isfinite(e);e=e[v]
    return {'pairs':int(len(e)),'hours':int(v.any(1).sum()),'sites':int(v.any(0).sum()),'mae':float(np.abs(e).mean()),'rmse':float(np.sqrt(np.mean(e**2))),'bias':float(e.mean()),'p90':float(np.quantile(np.abs(e),.9))} if len(e) else {'pairs':0,'hours':0,'sites':0}
def run():
    ss,ts,xy,z,y=load(); print('sites',len(ss),'valid',int(np.isfinite(y).sum()),flush=True)
    tr=ts.month<=4;ca=(ts.month>=5)&(ts.month<=8);te=ts.month>=9;results=[]; boot=[]
    designs=[(f'{n}-{seed}',anchors(xy,n,seed)) for n in [4,8,16] for seed in range(4)]
    mid=np.median(xy,axis=0); quadrants=(xy[:,0]>=mid[0]).astype(int)+2*(xy[:,1]>=mid[1])
    designs += [(f'block-{q}',np.flatnonzero(quadrants!=q)) for q in range(4)]
    # Multiple extreme seeds can produce identical anchor sets; count each design once.
    seen=set(); designs=[(name,a) for name,a in designs if tuple(a) not in seen and not seen.add(tuple(a))]
    for name,a in designs:
        h=np.array([i for i in range(len(ss)) if i not in a]);truth=y[te][:,h]
        ps=loo(y,xy,z,a,tr,CANDS); truth_tr=y[tr][:,a]; common=np.isfinite(truth_tr)&np.all(np.isfinite(list(ps.values())),axis=0)
        e={m:float(np.abs(ps[m][common]-truth_tr[common]).mean()) for m in CANDS} if common.sum() else {}
        chosen=min(e,key=e.get) if e else 'idw2'
        pc=loo(y,xy,z,a,ca,[chosen])[chosen]; er=np.abs(pc-y[ca][:,a]);v=np.isfinite(er); vals=np.sort(er[v]);q80=float(vals[min(len(vals)-1,math.ceil(.8*(len(vals)+1))-1)]) if v.any(1).sum()>=200 else None
        p,ch=predict(y[te][:,a],xy[a],z[a],xy[h],z[h],CANDS,chain=True)
        old,_=predict(y[te][:,a],xy[a],z[a],xy[h],z[h],['lapse'],thin=.3,floor=.1)
        p['selected']=p[chosen]; common=np.isfinite(truth)&np.all(np.isfinite(list(p.values())),axis=0);t=np.where(common,truth,np.nan)
        ms={m:metrics(x,t) for m,x in p.items()}; cm=common&np.isfinite(ch); ct=np.where(cm,truth,np.nan)
        chain={'direct':metrics(p['idw2'],ct),'chain':metrics(ch,ct),'coverage_of_direct':float(cm.sum()/common.sum()) if common.any() else None}
        col=common&np.isfinite(old['lapse']); oldt=np.where(col,truth,np.nan); thinning={'old':metrics(old['lapse'],oldt),'dense':metrics(p['lapse'],oldt),'coverage_of_dense':float(col.sum()/common.sum()) if common.any() else None}
        agg_t=[];agg_p={m:[] for m in p};cells=np.floor(xy[h]/.4).astype(int)
        for cell in np.unique(cells,axis=0):
            j=np.flatnonzero((cells==cell).all(1))
            if len(j)<2:continue
            ok=common[:,j].all(1);agg_t.append(np.where(ok,truth[:,j].mean(1),np.nan))
            for m in p:agg_p[m].append(np.where(ok,p[m][:,j].mean(1),np.nan))
        agg={m:metrics(np.array(x).T,np.array(agg_t).T) for m,x in agg_p.items()} if agg_t else {}
        cov=float((np.abs(p['selected'][common]-truth[common])<=q80).mean()) if q80 is not None and common.any() else None
        possible=int(np.isfinite(truth).sum())
        r={'design':name,'anchors':[ss[i][0] for i in a],'heldout':[ss[i][0] for i in h],'selection':e,'chosen':chosen,'inner_pairs':int(np.isfinite(ps[chosen]-truth_tr).sum()),'cal_hours':int(v.any(1).sum()),'radius80':q80,'coverage80':cov,'eligible_fraction':float(common.sum()/possible),'point':ms,'chain':chain,'thinning':thinning,'aggregate_proxy':agg}
        if name.startswith('8-'):
            err=np.where(cm,np.abs(p['idw2']-truth)-np.abs(ch-truth),np.nan);boot.append((np.nansum(err,axis=1),np.isfinite(err).sum(1)))
        results.append(r);print(name,chosen,'pairs',ms['selected']['pairs'],'mae',ms['selected'].get('mae'),'cov',cov,'chain',chain,'agg',agg.get('selected'),flush=True)
    # pool daily sums across 8-anchor repeated designs; do not count repetitions as independent samples
    n=np.sum([x[1] for x in boot],axis=0);e=np.sum([x[0] for x in boot],axis=0);n=n.reshape(-1,24).sum(1);e=e.reshape(-1,24).sum(1)
    rng=np.random.default_rng(20261231); nd=len(n);idx=(rng.integers(0,nd-6,(2000,math.ceil(nd/7)))[:,:,None]+np.arange(7)).reshape(2000,-1)[:,:nd];delta=e[idx].sum(1)/n[idx].sum(1)
    result={'stations':ss,'valid_observations':int(np.isfinite(y).sum()),'designs':results,'bootstrap8_direct_minus_chain':{'delta':float(e.sum()/n.sum()),'ci95':np.quantile(delta,[.025,.975]).tolist(),'days':nd},'protocol_sha256':hashlib.sha256((ROOT/'PROTOCOL.md').read_bytes()).hexdigest()}
    (ROOT/'results.json').write_text(json.dumps(result,indent=2,allow_nan=False)+'\n')
if __name__=='__main__':run()
