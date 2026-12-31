import unittest
import numpy as np
from bench import hull, weight, predict, anchors, metrics
class BenchmarkTests(unittest.TestCase):
 def setUp(self):
  self.xy=np.array([[0,0],[1,0],[0,1],[1,1.]])
  self.q=np.array([[.25,.25],[.5,.5],[1.5,.5]])
  self.z=np.zeros(4)
 def test_weights(self):
  for m in ['idw1','idw2','idw3','ok015','ok050','ok150','nearest']:
   np.testing.assert_allclose(weight(self.xy,self.q,m).sum(1),1)
 def test_hull(self):
  np.testing.assert_array_equal(hull(self.xy,self.q),[True,True,False])
  self.assertFalse(hull(self.xy[:2],self.q).any())
 def test_constant_and_missing(self):
  y=np.array([[30,30,30,30],[30,np.nan,np.nan,30]])
  p,_=predict(y,self.xy,self.z,self.q,np.zeros(3),['median','idw2','ok015','lapse'])
  for v in p.values():
   np.testing.assert_allclose(v[0,:2],30)
   self.assertTrue(np.isnan(v[0,2]) and np.isnan(v[1]).all())
 def test_chain_is_not_new_evidence(self):
  middle=np.array([[.2,.2],[.8,.2],[.5,.8]])
  a=weight(self.xy,middle,'idw2'); b=weight(middle,self.q[:2],'idw2')
  t=np.array([25,29,30,33.])
  np.testing.assert_allclose(b@(a@t),(b@a)@t)
  np.testing.assert_allclose((b@a).sum(1),1)
 def test_target_never_input(self):
  a=anchors(self.xy,3,0);h=[i for i in range(4) if i not in a]; y=np.array([[25,29,30,33.]])
  p,_=predict(y[:,a],self.xy[a],self.z[a],self.xy[h],self.z[h],['idw2'])
  y[:,h]=9999
  new,_=predict(y[:,a],self.xy[a],self.z[a],self.xy[h],self.z[h],['idw2'])
  np.testing.assert_allclose(p['idw2'],new['idw2'],equal_nan=True)
 def test_error_on_common_support(self):
  t=np.array([[20.,21.],[22.,23.]])
  p=np.array([[19.,np.nan],[24.,23.]])
  self.assertEqual(metrics(p,t)['pairs'],3)
  self.assertAlmostEqual(metrics(p,t)['mae'],1)
if __name__=='__main__':unittest.main()
