"""
Backend API tests for KREATOR app
Tests: Auth endpoints, Dashboard, Scripts, Calendar, Metrics
"""
import pytest
import requests
import uuid

class TestAuth:
    """Authentication endpoint tests"""

    def test_login_success(self, api_client, base_url, admin_credentials):
        """Test admin login with correct credentials"""
        response = api_client.post(
            f"{base_url}/api/auth/login",
            json=admin_credentials
        )
        assert response.status_code == 200, f"Login failed: {response.text}"
        
        data = response.json()
        assert "token" in data, "Token not in response"
        assert "email" in data, "Email not in response"
        assert "name" in data, "Name not in response"
        assert data["email"] == admin_credentials["email"]
        assert len(data["token"]) > 20, "Token seems invalid"

    def test_login_wrong_password(self, api_client, base_url):
        """Test login with wrong password"""
        response = api_client.post(
            f"{base_url}/api/auth/login",
            json={"email": "admin@kreator.com", "password": "wrongpassword"}
        )
        assert response.status_code == 401, "Should return 401 for wrong password"

    def test_login_nonexistent_user(self, api_client, base_url):
        """Test login with non-existent email"""
        response = api_client.post(
            f"{base_url}/api/auth/login",
            json={"email": "nonexistent@test.com", "password": "test123"}
        )
        assert response.status_code == 401, "Should return 401 for non-existent user"

    def test_register_new_user(self, api_client, base_url):
        """Test user registration"""
        unique_email = f"test_user_{uuid.uuid4().hex[:8]}@test.com"
        response = api_client.post(
            f"{base_url}/api/auth/register",
            json={
                "name": "Test User",
                "email": unique_email,
                "password": "testpass123"
            }
        )
        assert response.status_code == 200, f"Registration failed: {response.text}"
        
        data = response.json()
        assert "token" in data
        assert "id" in data
        assert data["email"] == unique_email.lower()
        assert data["name"] == "Test User"

    def test_register_duplicate_email(self, api_client, base_url, admin_credentials):
        """Test registration with existing email"""
        response = api_client.post(
            f"{base_url}/api/auth/register",
            json={
                "name": "Duplicate",
                "email": admin_credentials["email"],
                "password": "test123"
            }
        )
        assert response.status_code == 400, "Should return 400 for duplicate email"

    def test_get_me_with_token(self, api_client, base_url, admin_token):
        """Test /auth/me endpoint with valid token"""
        response = api_client.get(
            f"{base_url}/api/auth/me",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Get me failed: {response.text}"
        
        data = response.json()
        assert "email" in data
        assert "name" in data
        assert data["email"] == "admin@kreator.com"

    def test_get_me_without_token(self, api_client, base_url):
        """Test /auth/me without token"""
        response = api_client.get(f"{base_url}/api/auth/me")
        assert response.status_code == 401, "Should return 401 without token"


class TestDashboard:
    """Dashboard endpoint tests"""

    def test_dashboard_with_auth(self, api_client, base_url, admin_token):
        """Test dashboard endpoint with authentication"""
        response = api_client.get(
            f"{base_url}/api/dashboard",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Dashboard failed: {response.text}"
        
        data = response.json()
        assert "total_scripts" in data
        assert "published" in data
        assert "today_items" in data
        assert "sales_mode" in data
        assert "current_week" in data
        assert "week_label" in data
        assert "user_name" in data
        assert isinstance(data["total_scripts"], int)
        assert isinstance(data["current_week"], int)
        assert 1 <= data["current_week"] <= 4

    def test_dashboard_without_auth(self, api_client, base_url):
        """Test dashboard without authentication"""
        response = api_client.get(f"{base_url}/api/dashboard")
        assert response.status_code == 401, "Should return 401 without auth"


class TestScripts:
    """Scripts endpoint tests"""

    def test_get_scripts_list(self, api_client, base_url, admin_token):
        """Test getting scripts list"""
        response = api_client.get(
            f"{base_url}/api/scripts",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Get scripts failed: {response.text}"
        
        data = response.json()
        assert isinstance(data, list), "Scripts should be a list"

    def test_get_scripts_without_auth(self, api_client, base_url):
        """Test getting scripts without auth"""
        response = api_client.get(f"{base_url}/api/scripts")
        assert response.status_code == 401, "Should return 401 without auth"

    def test_generate_script_tecnico(self, api_client, base_url, admin_token):
        """Test AI script generation for Técnico pillar"""
        response = api_client.post(
            f"{base_url}/api/scripts/generate",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "pillar": "tecnico",
                "topic": "Biomecânica do agachamento",
                "sales_mode": False
            }
        )
        assert response.status_code == 200, f"Script generation failed: {response.text}"
        
        data = response.json()
        assert "_id" in data
        assert "pillar" in data
        assert "content" in data
        assert "status" in data
        assert data["pillar"] == "tecnico"
        assert len(data["content"]) > 50, "Generated content seems too short"
        assert data["status"] == "planejado"

    def test_generate_script_with_sales_mode(self, api_client, base_url, admin_token):
        """Test script generation with sales mode ON"""
        response = api_client.post(
            f"{base_url}/api/scripts/generate",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "pillar": "venda",
                "topic": "Consultoria online",
                "sales_mode": True,
                "weekly_goal": "10 vendas"
            }
        )
        assert response.status_code == 200, f"Sales script generation failed: {response.text}"
        
        data = response.json()
        assert data["sales_mode"] == True
        assert "content" in data


class TestCalendar:
    """Calendar endpoint tests"""

    def test_get_calendar_items(self, api_client, base_url, admin_token):
        """Test getting calendar items"""
        response = api_client.get(
            f"{base_url}/api/calendar",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Get calendar failed: {response.text}"
        
        data = response.json()
        assert isinstance(data, list), "Calendar items should be a list"

    def test_create_calendar_item(self, api_client, base_url, admin_token):
        """Test creating a calendar item"""
        response = api_client.post(
            f"{base_url}/api/calendar",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "title": "TEST_Gravar tutorial agachamento",
                "date": "2026-04-20",
                "pillar": "tutorial",
                "status": "planejado"
            }
        )
        assert response.status_code == 200, f"Create calendar item failed: {response.text}"
        
        data = response.json()
        assert "_id" in data
        assert data["title"] == "TEST_Gravar tutorial agachamento"
        assert data["date"] == "2026-04-20"
        assert data["pillar"] == "tutorial"
        assert data["status"] == "planejado"

    def test_get_calendar_without_auth(self, api_client, base_url):
        """Test calendar without auth"""
        response = api_client.get(f"{base_url}/api/calendar")
        assert response.status_code == 401, "Should return 401 without auth"


class TestMetrics:
    """Metrics endpoint tests"""

    def test_get_metrics_summary(self, api_client, base_url, admin_token):
        """Test metrics summary endpoint"""
        response = api_client.get(
            f"{base_url}/api/metrics/summary",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Metrics summary failed: {response.text}"
        
        data = response.json()
        assert "total_scripts" in data
        assert "by_status" in data
        assert "execution_rate" in data
        assert "publication_rate" in data
        assert "pillar_counts" in data
        assert "engagement" in data
        
        # Verify structure
        assert isinstance(data["total_scripts"], int)
        assert isinstance(data["by_status"], dict)
        assert isinstance(data["execution_rate"], (int, float))
        assert isinstance(data["publication_rate"], (int, float))
        assert isinstance(data["engagement"], dict)

    def test_get_metrics_without_auth(self, api_client, base_url):
        """Test metrics without auth"""
        response = api_client.get(f"{base_url}/api/metrics/summary")
        assert response.status_code == 401, "Should return 401 without auth"


class TestProfile:
    """Profile endpoint tests"""

    def test_toggle_sales_mode(self, api_client, base_url, admin_token):
        """Test sales mode toggle"""
        response = api_client.put(
            f"{base_url}/api/profile/sales-toggle",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Sales toggle failed: {response.text}"
        
        data = response.json()
        assert "sales_mode" in data
        assert isinstance(data["sales_mode"], bool)
