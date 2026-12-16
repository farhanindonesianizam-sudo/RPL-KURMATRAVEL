from tests.base import BaseAppTestCase


class TestStaf(BaseAppTestCase):
    def test_staf_list_in_public_content(self):
        response = self.client.get("/api/content")
        self.assertEqual(response.status_code, 200)
        data = response.get_json()
        self.assertIsInstance(data.get("staff"), list)

    def test_staf_requires_admin_auth(self):
        response = self.client.post("/api/admin/content/staff", json={"name": "Ustadz Ahmad"})
        self.assertEqual(response.status_code, 401)

    def test_staf_crud_flow(self):
        login_res = self.login_admin()
        self.assertEqual(login_res.status_code, 200)

        create_res = self.client.post(
            "/api/admin/content/staff",
            json={
                "name": "Ustadz Ahmad",
                "role": "Pembimbing Ibadah",
                "bio": "Berpengalaman membimbing jamaah umrah.",
            },
        )
        self.assertEqual(create_res.status_code, 201)
        item_id = create_res.get_json()["id"]

        update_res = self.client.put(
            f"/api/admin/content/staff/{item_id}",
            json={
                "name": "Ustadz Ahmad Fauzi",
                "role": "Pembimbing Utama",
                "bio": "Berpengalaman membimbing jamaah umrah dan haji.",
            },
        )
        self.assertEqual(update_res.status_code, 200)
        self.assertEqual(update_res.get_json()["name"], "Ustadz Ahmad Fauzi")

        delete_res = self.client.delete(f"/api/admin/content/staff/{item_id}")
        self.assertEqual(delete_res.status_code, 200)
        self.assertTrue(delete_res.get_json()["ok"])
