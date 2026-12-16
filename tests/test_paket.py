from tests.base import BaseAppTestCase


class TestPaket(BaseAppTestCase):
    def test_paket_list_in_public_content(self):
        response = self.client.get("/api/content")
        self.assertEqual(response.status_code, 200)
        data = response.get_json()
        self.assertIsInstance(data.get("packages"), list)

    def test_paket_requires_admin_auth(self):
        response = self.client.post("/api/admin/content/packages", json={"title": "Paket Uji"})
        self.assertEqual(response.status_code, 401)

    def test_paket_crud_flow(self):
        login_res = self.login_admin()
        self.assertEqual(login_res.status_code, 200)

        create_res = self.client.post(
            "/api/admin/content/packages",
            json={
                "title": "Umrah Syawal 9 Hari",
                "category": "PERJALANAN IBADAH",
                "badge": "PAKET UMRAH",
                "description": "Paket uji coba untuk unit test.",
                "price": "Rp 28.000.000",
            },
        )
        self.assertEqual(create_res.status_code, 201)
        created = create_res.get_json()
        item_id = created["id"]

        update_res = self.client.put(
            f"/api/admin/content/packages/{item_id}",
            json={
                "title": "Umrah Syawal 12 Hari",
                "category": "PERJALANAN IBADAH",
                "badge": "PAKET UMRAH",
                "description": "Paket diperbarui.",
                "price": "Rp 32.000.000",
            },
        )
        self.assertEqual(update_res.status_code, 200)
        self.assertEqual(update_res.get_json()["title"], "Umrah Syawal 12 Hari")

        delete_res = self.client.delete(f"/api/admin/content/packages/{item_id}")
        self.assertEqual(delete_res.status_code, 200)
        self.assertTrue(delete_res.get_json()["ok"])
