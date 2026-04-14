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


class TestNewFeatures:
    """Tests for v2.0 new features: inspirations, best-time, day-counts"""

    def test_get_inspirations_tecnico(self, api_client, base_url, admin_token):
        """Test inspirations endpoint for tecnico pillar"""
        response = api_client.get(
            f"{base_url}/api/inspirations/tecnico",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Inspirations failed: {response.text}"
        
        data = response.json()
        assert "inspirations" in data
        assert "pillar" in data
        assert isinstance(data["inspirations"], list)
        assert len(data["inspirations"]) == 3, "Should return exactly 3 inspirations"
        assert data["pillar"] == "tecnico"
        for insp in data["inspirations"]:
            assert isinstance(insp, str)
            assert len(insp) > 10, "Inspiration text should be meaningful"

    def test_get_inspirations_all_pillars(self, api_client, base_url, admin_token):
        """Test inspirations for all 7 pillars"""
        pillars = ["tecnico", "engracado", "motivacional", "tutorial", "correcao", "venda", "prova_social"]
        for pillar in pillars:
            response = api_client.get(
                f"{base_url}/api/inspirations/{pillar}",
                headers={"Authorization": f"Bearer {admin_token}"}
            )
            assert response.status_code == 200, f"Inspirations failed for {pillar}: {response.text}"
            data = response.json()
            assert len(data["inspirations"]) == 3, f"Should return 3 inspirations for {pillar}"

    def test_get_best_time_weekday(self, api_client, base_url, admin_token):
        """Test best time endpoint for weekday"""
        response = api_client.get(
            f"{base_url}/api/best-time?date=2026-04-20",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Best time failed: {response.text}"
        
        data = response.json()
        assert "suggested_time" in data
        assert "all_times" in data
        assert "weekday" in data
        assert isinstance(data["all_times"], list)
        assert len(data["all_times"]) == 4, "Should return 4 time options"
        assert data["suggested_time"] in data["all_times"]
        # Monday (weekday=0) should have weekday times
        assert "18:00" in data["all_times"]

    def test_get_best_time_saturday(self, api_client, base_url, admin_token):
        """Test best time endpoint for Saturday"""
        response = api_client.get(
            f"{base_url}/api/best-time?date=2026-04-18",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Best time failed: {response.text}"
        
        data = response.json()
        assert data["weekday"] == 5, "April 18, 2026 is Saturday (weekday=5)"
        assert "09:00" in data["all_times"], "Saturday should have 09:00"
        assert "19:00" in data["all_times"], "Saturday should have 19:00"

    def test_get_best_time_sunday(self, api_client, base_url, admin_token):
        """Test best time endpoint for Sunday"""
        response = api_client.get(
            f"{base_url}/api/best-time?date=2026-04-19",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Best time failed: {response.text}"
        
        data = response.json()
        assert data["weekday"] == 6, "April 19, 2026 is Sunday (weekday=6)"
        assert "10:00" in data["all_times"], "Sunday should have 10:00"
        assert "20:00" in data["all_times"], "Sunday should have 20:00"

    def test_get_day_counts(self, api_client, base_url, admin_token):
        """Test calendar day counts endpoint"""
        response = api_client.get(
            f"{base_url}/api/calendar/day-counts?month=2026-04",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Day counts failed: {response.text}"
        
        data = response.json()
        assert isinstance(data, dict), "Day counts should be a dictionary"
        # Verify structure: keys are dates, values are counts
        for date_key, count in data.items():
            assert isinstance(count, int), f"Count for {date_key} should be integer"
            assert count >= 0, f"Count for {date_key} should be non-negative"

    def test_inspirations_without_auth(self, api_client, base_url):
        """Test inspirations without authentication"""
        response = api_client.get(f"{base_url}/api/inspirations/tecnico")
        assert response.status_code == 401, "Should return 401 without auth"

    def test_best_time_without_auth(self, api_client, base_url):
        """Test best time without authentication"""
        response = api_client.get(f"{base_url}/api/best-time")
        assert response.status_code == 401, "Should return 401 without auth"

    def test_day_counts_without_auth(self, api_client, base_url):
        """Test day counts without authentication"""
        response = api_client.get(f"{base_url}/api/calendar/day-counts")
        assert response.status_code == 401, "Should return 401 without auth"
