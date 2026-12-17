from tests.base import BaseAppTestCase


class TestBeranda(BaseAppTestCase):
    def test_beranda_root_route(self):
        response = self.client.get("/")
        self.assertIn(response.status_code, (200, 503))
        if response.status_code == 503:
            data = response.get_json()
            self.assertIn("error", data)

    def test_beranda_public_content_api(self):
        response = self.client.get("/api/content")
        self.assertEqual(response.status_code, 200)
        data = response.get_json()
        for key in ("packages", "gallery", "articles", "information", "staff", "contacts", "theme"):
            self.assertIn(key, data)

    def test_simulasi_gagal(self):
        self.fail('Simulasi unit test gagal')
