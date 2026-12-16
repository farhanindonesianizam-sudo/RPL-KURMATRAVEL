from tests.base import BaseAppTestCase


class TestKontak(BaseAppTestCase):
    def test_kontak_list_in_public_content(self):
        response = self.client.get("/api/content")
        self.assertEqual(response.status_code, 200)
        data = response.get_json()
        self.assertIsInstance(data.get("contacts"), list)

    def test_kontak_requires_admin_auth(self):
        response = self.client.post("/api/admin/content/contacts", json={"label": "WhatsApp"})
        self.assertEqual(response.status_code, 401)

    def test_kontak_crud_flow(self):
        login_res = self.login_admin()
        self.assertEqual(login_res.status_code, 200)

        create_res = self.client.post(
            "/api/admin/content/contacts",
            json={
                "label": "WhatsApp Admin",
                "value": "+62 812-0000-0000",
                "type": "whatsapp",
            },
        )
        self.assertEqual(create_res.status_code, 201)
        item_id = create_res.get_json()["id"]

        update_res = self.client.put(
            f"/api/admin/content/contacts/{item_id}",
            json={
                "label": "WhatsApp Resmi",
                "value": "+62 812-1111-1111",
                "type": "whatsapp",
            },
        )
        self.assertEqual(update_res.status_code, 200)
        self.assertEqual(update_res.get_json()["label"], "WhatsApp Resmi")

        delete_res = self.client.delete(f"/api/admin/content/contacts/{item_id}")
        self.assertEqual(delete_res.status_code, 200)
        self.assertTrue(delete_res.get_json()["ok"])
