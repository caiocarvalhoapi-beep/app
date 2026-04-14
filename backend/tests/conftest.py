import pytest
import requests
import os

@pytest.fixture
def api_client():
    """Shared requests session with JSON headers"""
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session

@pytest.fixture
def base_url():
    """Base URL from environment"""
    url = os.environ.get('EXPO_PUBLIC_BACKEND_URL', '').rstrip('/')
    if not url:
        pytest.fail("EXPO_PUBLIC_BACKEND_URL not set in environment")
    return url

@pytest.fixture
def admin_credentials():
    """Admin credentials for testing"""
    return {
        "email": "admin@kreator.com",
        "password": "kreator2024"
    }

@pytest.fixture
def admin_token(api_client, base_url, admin_credentials):
    """Get admin auth token"""
    response = api_client.post(
        f"{base_url}/api/auth/login",
        json=admin_credentials
    )
    if response.status_code != 200:
        pytest.skip(f"Admin login failed: {response.text}")
    return response.json()["token"]
