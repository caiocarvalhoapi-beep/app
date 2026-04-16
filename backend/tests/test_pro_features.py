"""
Backend API tests for KREATOR PRO features
Tests: Batch Mode, Streak, Hooks Bank, Monthly Report
"""
import pytest
import requests
from pathlib import Path

# Load BASE_URL from frontend .env
env_path = Path(__file__).parent.parent.parent / 'frontend' / '.env'
BASE_URL = ''
if env_path.exists():
    with open(env_path) as f:
        for line in f:
            if line.startswith('EXPO_PUBLIC_BACKEND_URL='):
                BASE_URL = line.split('=', 1)[1].strip()
                break

if not BASE_URL:
    raise ValueError("EXPO_PUBLIC_BACKEND_URL not found in frontend/.env")

@pytest.fixture
def api_client():
    """Shared requests session"""
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session

@pytest.fixture
def admin_token(api_client):
    """Get admin token for PRO features testing"""
    response = api_client.post(
        f"{BASE_URL}/api/auth/login",
        json={"email": "admin@kreator.com", "password": "kreator2024"}
    )
    assert response.status_code == 200, f"Admin login failed: {response.text}"
    return response.json()["token"]


class TestBatchMode:
    """Batch Mode endpoint tests (PRO feature)"""

    def test_batch_generate_success(self, api_client, admin_token):
        """Test batch generation for PRO user"""
        response = api_client.post(
            f"{BASE_URL}/api/batch/generate",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Batch generate failed: {response.text}"
        
        data = response.json()
        assert "scripts" in data, "Scripts not in response"
        assert "count" in data, "Count not in response"
        assert "week" in data, "Week not in response"
        assert data["count"] == 5, f"Expected 5 scripts, got {data['count']}"
        assert len(data["scripts"]) == 5, f"Expected 5 scripts in array, got {len(data['scripts'])}"
        
        # Verify script structure
        for script in data["scripts"]:
            assert "_id" in script, "Script missing _id"
            assert "pillar" in script, "Script missing pillar"
            assert "pillar_name" in script, "Script missing pillar_name"
            assert "scheduled_date" in script, "Script missing scheduled_date"
            assert "scheduled_time" in script, "Script missing scheduled_time"
            assert "status" in script, "Script missing status"
            assert script["status"] == "planejado", f"Expected status 'planejado', got {script['status']}"

    def test_batch_generate_without_auth(self, api_client):
        """Test batch generation without authentication"""
        response = api_client.post(f"{BASE_URL}/api/batch/generate")
        assert response.status_code == 401, "Should return 401 without auth"


class TestStreak:
    """Streak endpoint tests (PRO feature)"""

    def test_streak_success(self, api_client, admin_token):
        """Test streak endpoint for PRO user"""
        response = api_client.get(
            f"{BASE_URL}/api/streak",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Streak failed: {response.text}"
        
        data = response.json()
        assert "streak" in data, "Streak not in response"
        assert "earned_badges" in data, "Earned badges not in response"
        assert "next_badge" in data or data["streak"] >= 90, "Next badge not in response"
        assert "days_to_next" in data, "Days to next not in response"
        assert isinstance(data["streak"], int), "Streak should be integer"
        assert data["streak"] >= 0, "Streak should be non-negative"
        assert isinstance(data["earned_badges"], list), "Earned badges should be list"
        
        # Verify badge structure
        for badge in data["earned_badges"]:
            assert "days" in badge, "Badge missing days"
            assert "emoji" in badge, "Badge missing emoji"
            assert "label" in badge, "Badge missing label"

    def test_streak_without_auth(self, api_client):
        """Test streak without authentication"""
        response = api_client.get(f"{BASE_URL}/api/streak")
        assert response.status_code == 401, "Should return 401 without auth"


class TestHooksBank:
    """Hooks Bank endpoint tests (PRO feature)"""

    def test_hooks_all(self, api_client, admin_token):
        """Test hooks endpoint without filters"""
        response = api_client.get(
            f"{BASE_URL}/api/hooks",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Hooks failed: {response.text}"
        
        data = response.json()
        assert "hooks" in data, "Hooks not in response"
        assert isinstance(data["hooks"], list), "Hooks should be list"
        assert len(data["hooks"]) == 12, f"Expected 12 hooks, got {len(data['hooks'])}"
        
        # Verify hook structure
        for hook in data["hooks"]:
            assert "hook" in hook, "Hook missing hook text"
            assert "pillar" in hook, "Hook missing pillar"
            assert "metric" in hook, "Hook missing metric"
            assert "score" in hook, "Hook missing score"
            assert isinstance(hook["score"], int), "Score should be integer"
            assert hook["metric"] in ["views", "saves", "dms"], f"Invalid metric: {hook['metric']}"

    def test_hooks_filter_by_pillar(self, api_client, admin_token):
        """Test hooks endpoint with pillar filter"""
        response = api_client.get(
            f"{BASE_URL}/api/hooks?pillar=tecnico",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Hooks filter failed: {response.text}"
        
        data = response.json()
        assert "hooks" in data
        # All returned hooks should be from 'tecnico' pillar
        for hook in data["hooks"]:
            assert hook["pillar"] == "tecnico", f"Expected tecnico pillar, got {hook['pillar']}"

    def test_hooks_sort_by_metric(self, api_client, admin_token):
        """Test hooks endpoint with sort_by filter"""
        response = api_client.get(
            f"{BASE_URL}/api/hooks?sort_by=views",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Hooks sort failed: {response.text}"
        
        data = response.json()
        assert "hooks" in data
        # All returned hooks should have metric 'views'
        for hook in data["hooks"]:
            assert hook["metric"] == "views", f"Expected views metric, got {hook['metric']}"

    def test_hooks_combined_filters(self, api_client, admin_token):
        """Test hooks endpoint with both pillar and sort_by"""
        response = api_client.get(
            f"{BASE_URL}/api/hooks?pillar=correcao&sort_by=saves",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Hooks combined filter failed: {response.text}"
        
        data = response.json()
        assert "hooks" in data
        # Should return hooks that match both filters
        for hook in data["hooks"]:
            assert hook["pillar"] == "correcao", f"Expected correcao pillar, got {hook['pillar']}"
            assert hook["metric"] == "saves", f"Expected saves metric, got {hook['metric']}"

    def test_hooks_without_auth(self, api_client):
        """Test hooks without authentication"""
        response = api_client.get(f"{BASE_URL}/api/hooks")
        assert response.status_code == 401, "Should return 401 without auth"


class TestMonthlyReport:
    """Monthly Report endpoint tests (PRO feature)"""

    def test_report_current_month(self, api_client, admin_token):
        """Test monthly report for current month"""
        response = api_client.get(
            f"{BASE_URL}/api/report/monthly",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Report failed: {response.text}"
        
        data = response.json()
        assert "month" in data, "Month not in response"
        assert "total_scripts" in data, "Total scripts not in response"
        assert "published" in data, "Published not in response"
        assert "execution_rate" in data, "Execution rate not in response"
        assert "pillar_breakdown" in data, "Pillar breakdown not in response"
        assert "best_pillar" in data, "Best pillar not in response"
        assert "engagement" in data, "Engagement not in response"
        
        # Verify data types
        assert isinstance(data["total_scripts"], int), "Total scripts should be integer"
        assert isinstance(data["published"], int), "Published should be integer"
        assert isinstance(data["execution_rate"], (int, float)), "Execution rate should be number"
        assert isinstance(data["pillar_breakdown"], dict), "Pillar breakdown should be dict"
        assert isinstance(data["engagement"], dict), "Engagement should be dict"
        
        # Verify engagement structure
        engagement = data["engagement"]
        assert "views" in engagement, "Engagement missing views"
        assert "likes" in engagement, "Engagement missing likes"
        assert "comments" in engagement, "Engagement missing comments"
        assert "saves" in engagement, "Engagement missing saves"
        assert "dms" in engagement, "Engagement missing dms"
        assert "sales" in engagement, "Engagement missing sales"

    def test_report_specific_month(self, api_client, admin_token):
        """Test monthly report for specific month"""
        response = api_client.get(
            f"{BASE_URL}/api/report/monthly?month=2025-12",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Report specific month failed: {response.text}"
        
        data = response.json()
        assert data["month"] == "2025-12", f"Expected month 2025-12, got {data['month']}"

    def test_report_without_auth(self, api_client):
        """Test report without authentication"""
        response = api_client.get(f"{BASE_URL}/api/report/monthly")
        assert response.status_code == 401, "Should return 401 without auth"
