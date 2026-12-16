from tests.base import BaseAppTestCase


class TestGaleri(BaseAppTestCase):
    def test_galeri_list_in_public_content(self):
        response = self.client.get("/api/content")
        self.assertEqual(response.status_code, 200)
        data = response.get_json()
        self.assertIsInstance(data.get("gallery"), list)

    def test_galeri_requires_admin_auth(self):
        response = self.client.post("/api/admin/content/gallery", json={"title": "Foto Uji"})
        self.assertEqual(response.status_code, 401)

    def test_galeri_crud_and_restore_flow(self):
        login_res = self.login_admin()
        self.assertEqual(login_res.status_code, 200)

        create_res = self.client.post(
            "/api/admin/content/gallery",
            json={
                "title": "Dokumentasi Jamaah",
                "category": "UMRAH",
                "image": "/static/images/gallery/sample.jpg",
            },
        )
        self.assertEqual(create_res.status_code, 201)
        item_id = create_res.get_json()["id"]

        update_res = self.client.put(
            f"/api/admin/content/gallery/{item_id}",
            json={
                "title": "Dokumentasi Jamaah Madinah",
                "category": "UMRAH",
                "image": "/static/images/gallery/sample.jpg",
            },
        )
        self.assertEqual(update_res.status_code, 200)
        self.assertEqual(update_res.get_json()["title"], "Dokumentasi Jamaah Madinah")

        delete_res = self.client.delete(f"/api/admin/content/gallery/{item_id}")
        self.assertEqual(delete_res.status_code, 200)
        self.assertTrue(delete_res.get_json()["ok"])

        restore_res = self.client.post(f"/api/admin/gallery/{item_id}/restore")
        self.assertEqual(restore_res.status_code, 200)

        archive_again = self.client.delete(f"/api/admin/content/gallery/{item_id}")
        self.assertEqual(archive_again.status_code, 200)

        perm_delete = self.client.delete(f"/api/admin/gallery/{item_id}/permanent")
        self.assertEqual(perm_delete.status_code, 200)
        self.assertTrue(perm_delete.get_json()["ok"])
