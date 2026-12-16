import os
import tempfile
import unittest
from pathlib import Path

os.environ.setdefault("USE_SUPABASE", "false")
os.environ.setdefault("ADMIN_USERNAME", "admin")
os.environ.setdefault("ADMIN_PASSWORD", "admin123")

import app as app_module
import database


class BaseAppTestCase(unittest.TestCase):
    """Base test case with isolated temporary SQLite database."""

    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.original_db_file = app_module.DB_FILE
        self.original_use_supabase = app_module.USE_SUPABASE

        app_module.USE_SUPABASE = False
        app_module.DB_FILE = Path(self.temp_dir.name) / "test_kurmatravel.db"
        app_module.app.config["TESTING"] = True

        database.initialize_database(
            app_module.DB_FILE,
            Path(self.temp_dir.name) / "empty.json",
            app_module.default_content,
        )
        self.client = app_module.app.test_client()

    def tearDown(self):
        app_module.DB_FILE = self.original_db_file
        app_module.USE_SUPABASE = self.original_use_supabase
        self.temp_dir.cleanup()

    def login_admin(self):
        return self.client.post(
            "/api/admin/login",
            json={
                "username": os.environ.get("ADMIN_USERNAME", "admin"),
                "password": os.environ.get("ADMIN_PASSWORD", "admin123"),
            },
        )
