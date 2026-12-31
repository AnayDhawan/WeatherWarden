import unittest
import numpy as np
import pandas as pd
import ablate
class AblationTests(unittest.TestCase):
    def test_target_weather_never_enters_estimator(self):
        xy=np.array([[0,0],[1,0],[0,1],[.3,.3]])
        xc=np.arange(16,dtype=float).reshape(4,4)
        y=np.array([[21,22,23,24],[24,25,26,27]],float)
        w=np.ones((2,4,2));ts=pd.date_range('2025-01-01',periods=2,freq='h')
        a=np.array([0,1,2]);h=np.array([3]);rows=np.ones(2,bool)
        b,x,t=ablate.samples(y,w,xy,xc,ts,a,h,rows)
        y[:,3]+=100;w[:,3]+=100
        b2,x2,t2=ablate.samples(y,w,xy,xc,ts,a,h,rows)
        np.testing.assert_array_equal(b,b2);np.testing.assert_array_equal(x,x2)
        np.testing.assert_array_equal(t+100,t2)
    def test_no_extrapolation(self):
        xy=np.array([[0,0],[1,0],[0,1],[2,2]])
        y=np.ones((2,4));w=np.ones((2,4,2));xc=np.zeros((4,4))
        b,x,_=ablate.samples(y,w,xy,xc,pd.date_range('2025-01-01',periods=2,freq='h'),np.array([0,1,2]),np.array([3]),np.ones(2,bool))
        self.assertTrue(np.isnan(b).all());self.assertTrue(np.isnan(x).all())
    def test_baseline_unchanged(self):
        b=np.ones((2,1));x=np.zeros((2,1,14));t=b.copy()
        np.testing.assert_array_equal(ablate.pred((b,x,t),ablate.fit((b,x,t),[])),b)
if __name__=='__main__':unittest.main()
