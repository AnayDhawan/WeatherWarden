import io
import unittest
from email.message import Message
from urllib.error import HTTPError

from weatherwarden import WeatherWarden, WeatherWardenError


class ClientTest(unittest.TestCase):
    def test_paths_and_key(self):
        seen = []

        def opener(request, timeout):
            seen.append(request)
            return io.BytesIO(b'{"attribution": []}')

        WeatherWarden("http://x/", opener=opener).air_quality("singapore", "openaq")
        WeatherWarden(api_key="k", opener=opener).ward("mumbai", "F-S")
        self.assertEqual(seen[0].full_url, "http://x/api/v1/city/singapore/aq?source=openaq")
        self.assertEqual(seen[1].full_url, "https://weather-warden.vercel.app/api/v1/city/mumbai/ward/F-S")
        self.assertIsNone(seen[0].get_header("Authorization"))
        self.assertEqual(seen[1].get_header("Authorization"), "Bearer k")

    def test_error_answer(self):
        def opener(request, timeout):
            headers = Message()
            headers["Retry-After"] = "7"
            raise HTTPError(request.full_url, 429, "Too Many", headers, io.BytesIO(b'{"error": "rate-limited"}'))

        with self.assertRaises(WeatherWardenError) as caught:
            WeatherWarden(opener=opener).city("mumbai")
        error = caught.exception
        self.assertEqual((error.code, error.status, error.retry_after_seconds), ("rate-limited", 429, 7))


if __name__ == "__main__":
    unittest.main()
