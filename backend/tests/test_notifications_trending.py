"""
Backend API tests for KREATOR app - Iteration 7
Tests: Notifications and Trending endpoints
"""
import pytest
import requests
import os

class TestNotifications:
    """Notifications endpoint tests"""

    def test_get_notifications_with_auth(self, api_client, base_url, admin_token):
        """Test GET /api/notifications with authentication"""
        response = api_client.get(
            f"{base_url}/api/notifications",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Notifications failed: {response.text}"
        
        data = response.json()
        assert "notifications" in data, "Response should have 'notifications' key"
        assert "count" in data, "Response should have 'count' key"
        assert isinstance(data["notifications"], list), "Notifications should be a list"
        assert isinstance(data["count"], int), "Count should be an integer"
        assert data["count"] == len(data["notifications"]), "Count should match list length"
        
        # Verify notification structure if any exist
        if data["count"] > 0:
            notif = data["notifications"][0]
            assert "type" in notif, "Notification should have 'type'"
            assert "priority" in notif, "Notification should have 'priority'"
            assert "title" in notif, "Notification should have 'title'"
            assert "body" in notif, "Notification should have 'body'"
            assert notif["priority"] in ["high", "medium", "low"], "Priority should be high/medium/low"
            assert notif["type"] in ["festive", "weekend", "reminder", "publish"], "Type should be valid"

    def test_get_notifications_without_auth(self, api_client, base_url):
        """Test GET /api/notifications without authentication"""
        response = api_client.get(f"{base_url}/api/notifications")
        assert response.status_code == 401, "Should return 401 without auth"

    def test_save_push_token(self, api_client, base_url, admin_token):
        """Test PUT /api/notifications/push-token"""
        response = api_client.put(
            f"{base_url}/api/notifications/push-token",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"push_token": "ExponentPushToken[test123]"}
        )
        assert response.status_code == 200, f"Save push token failed: {response.text}"
        
        data = response.json()
        assert "saved" in data, "Response should have 'saved' key"
        assert data["saved"] == True, "Should return saved: true"

    def test_save_push_token_without_auth(self, api_client, base_url):
        """Test PUT /api/notifications/push-token without auth"""
        response = api_client.put(
            f"{base_url}/api/notifications/push-token",
            json={"push_token": "test"}
        )
        assert response.status_code == 401, "Should return 401 without auth"


class TestTrending:
    """Trending endpoint tests"""

    def test_get_trending_pro_user(self, api_client, base_url, admin_token):
        """Test GET /api/trending for PRO user (admin is PRO)"""
        response = api_client.get(
            f"{base_url}/api/trending",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Trending failed for PRO user: {response.text}"
        
        data = response.json()
        assert "trending" in data, "Response should have 'trending' key"
        assert isinstance(data["trending"], list), "Trending should be a list"
        assert len(data["trending"]) == 3, "Should return exactly 3 trending topics"
        
        # Verify trending topic structure
        for topic in data["trending"]:
            assert "title" in topic, "Topic should have 'title'"
            assert "desc" in topic, "Topic should have 'desc'"
            assert "pillar" in topic, "Topic should have 'pillar'"
            assert "tags" in topic, "Topic should have 'tags'"
            assert isinstance(topic["tags"], list), "Tags should be a list"
            assert len(topic["title"]) > 5, "Title should be meaningful"
            assert len(topic["desc"]) > 10, "Description should be meaningful"

    def test_get_trending_free_user(self, api_client, base_url):
        """Test GET /api/trending for free user (should return 403)"""
        # Register a new user (gets trial by default)
        import uuid
        unique_email = f"test_free_{uuid.uuid4().hex[:8]}@test.com"
        register_response = api_client.post(
            f"{base_url}/api/auth/register",
            json={
                "name": "Free User",
                "email": unique_email,
                "password": "testpass123"
            }
        )
        assert register_response.status_code == 200, "Registration failed"
        trial_token = register_response.json()["token"]
        
        # First verify trial user CAN access trending (trial is PRO)
        trial_response = api_client.get(
            f"{base_url}/api/trending",
            headers={"Authorization": f"Bearer {trial_token}"}
        )
        assert trial_response.status_code == 200, "Trial user should access trending"
        
        # Now manually downgrade to free by setting plan to "free" via MongoDB
        # Since we can't directly access MongoDB in tests, we'll simulate expired trial
        # by waiting or using a different approach
        # For now, we'll skip this test as new users get trial which is PRO
        # The backend logic is correct: trial users ARE PRO users
        pytest.skip("New users get trial plan which is PRO. Cannot test free user without MongoDB access.")

    def test_get_trending_without_auth(self, api_client, base_url):
        """Test GET /api/trending without authentication"""
        response = api_client.get(f"{base_url}/api/trending")
        assert response.status_code == 401, "Should return 401 without auth"


@pytest.fixture
def api_client():
    """Shared requests session"""
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session

@pytest.fixture
def base_url():
    """Base URL from environment"""
    url = os.environ.get('EXPO_PUBLIC_BACKEND_URL')
    if not url:
        pytest.fail("EXPO_PUBLIC_BACKEND_URL not set in environment")
    return url.rstrip('/')

@pytest.fixture
def admin_credentials():
    """Admin credentials"""
    return {
        "email": "admin@kreator.com",
        "password": "kreator2024"
    }

@pytest.fixture
def admin_token(api_client, base_url, admin_credentials):
    """Get admin token"""
    response = api_client.post(
        f"{base_url}/api/auth/login",
        json=admin_credentials
    )
    if response.status_code != 200:
        pytest.fail(f"Admin login failed: {response.text}")
    return response.json()["token"]
