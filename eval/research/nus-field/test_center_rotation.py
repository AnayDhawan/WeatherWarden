import unittest
import numpy as np
from center_rotation import rotation, COMMON


class CenterRotationTest(unittest.TestCase):
    def setUp(self):
        self.xy = np.array([(x,y) for x in range(3) for y in range(3)], dtype=float)
        self.z = np.zeros(9)
        self.ids = [str(i) for i in range(9)]
        t = np.arange(720)
        self.y = 25 + np.sin(t[:,None]/12) + self.xy[:,0]*.2
        self.splits = (t<240, (t>=240)&(t<480), t>=480)

    def run_rotation(self, y):
        return rotation(self.ids,self.xy,self.z,y,*self.splits,COMMON)

    def test_target_history_cannot_change_its_selection_or_calibration(self):
        a = self.run_rotation(self.y)
        y = self.y.copy()
        y[:480,4] += 8
        b = self.run_rotation(y)
        self.assertEqual(a['site_results'][4], b['site_results'][4])
        self.assertEqual(a['site_results'][0]['status'], 'outside_hull')
        self.assertEqual(a['all_possible'],9*240)
        self.assertEqual(a['site_results'][4]['pairs'],240)

    def test_bad_time_split_rejected(self):
        with self.assertRaises(ValueError):
            rotation(self.ids,self.xy,self.z,self.y,self.splits[1],self.splits[0],
                     self.splits[2],COMMON)


if __name__ == '__main__':
    unittest.main()
