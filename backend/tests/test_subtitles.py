"""
Backend tests for Subtitle/Legendas endpoints (Iteration 9)
Tests: POST /api/subtitles/transcribe, GET /api/subtitles, DELETE /api/subtitles/{id}
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('EXPO_PUBLIC_BACKEND_URL', 'https://biblia-verde-preta.preview.emergentagent.com').rstrip('/')

class TestSubtitles:
    """Subtitle generation and management tests"""

    def test_login_admin(self):
        """Login as admin to get token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@kreator.com",
            "password": "kreator2024"
        })
        assert response.status_code == 200
        data = response.json()
        assert "token" in data
        assert data["email"] == "admin@kreator.com"
        # Store token for other tests
        TestSubtitles.token = data["token"]
        print(f"✅ Admin login successful, token: {data['token'][:20]}...")

    def test_transcribe_text_basic(self):
        """Test POST /api/subtitles/transcribe with basic text"""
        response = requests.post(
            f"{BASE_URL}/api/subtitles/transcribe",
            json={
                "text": "Olá pessoal hoje vamos falar sobre agachamento profundo e como fazer corretamente para evitar lesões",
                "duration": 30,
                "style": "basico"
            },
            headers={"Authorization": f"Bearer {TestSubtitles.token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "_id" in data
        assert data["text"] == "Olá pessoal hoje vamos falar sobre agachamento profundo e como fazer corretamente para evitar lesões"
        assert data["duration"] == 30
        assert data["style"] == "basico"
        assert "segments" in data
        assert len(data["segments"]) > 0
        assert "srt" in data
        # Verify SRT format
        assert "-->" in data["srt"]
        # Store ID for later tests
        TestSubtitles.subtitle_id = data["_id"]
        print(f"✅ Transcribe basic text: {len(data['segments'])} segments generated")
        print(f"   SRT preview: {data['srt'][:100]}...")

    def test_transcribe_text_karaoke_style(self):
        """Test POST /api/subtitles/transcribe with karaoke style"""
        response = requests.post(
            f"{BASE_URL}/api/subtitles/transcribe",
            json={
                "text": "Treino de pernas é fundamental para hipertrofia completa",
                "duration": 15,
                "style": "karaoke"
            },
            headers={"Authorization": f"Bearer {TestSubtitles.token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert data["style"] == "karaoke"
        assert data["duration"] == 15
        assert len(data["segments"]) > 0
        # Verify segments have timestamps
        seg = data["segments"][0]
        assert "start" in seg
        assert "end" in seg
        assert "text" in seg
        assert "start_srt" in seg
        assert "end_srt" in seg
        print(f"✅ Transcribe karaoke style: {len(data['segments'])} segments")
        print(f"   First segment: {seg['start_srt']} --> {seg['end_srt']} | {seg['text']}")

    def test_transcribe_text_long_duration(self):
        """Test POST /api/subtitles/transcribe with longer video"""
        response = requests.post(
            f"{BASE_URL}/api/subtitles/transcribe",
            json={
                "text": "Este é um roteiro mais longo para testar a geração de legendas com duração maior e verificar se os timestamps são calculados corretamente ao longo de todo o vídeo",
                "duration": 90,
                "style": "bold"
            },
            headers={"Authorization": f"Bearer {TestSubtitles.token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert data["duration"] == 90
        # Verify last segment ends near 90 seconds
        last_seg = data["segments"][-1]
        assert last_seg["end"] <= 90
        assert last_seg["end"] > 80  # Should be close to 90
        print(f"✅ Transcribe long duration (90s): {len(data['segments'])} segments")
        print(f"   Last segment ends at: {last_seg['end']}s")

    def test_transcribe_text_missing_text(self):
        """Test POST /api/subtitles/transcribe without text (should fail)"""
        response = requests.post(
            f"{BASE_URL}/api/subtitles/transcribe",
            json={
                "text": "",
                "duration": 60,
                "style": "basico"
            },
            headers={"Authorization": f"Bearer {TestSubtitles.token}"}
        )
        assert response.status_code == 400
        data = response.json()
        assert "detail" in data
        print(f"✅ Transcribe without text: 400 error as expected - {data['detail']}")

    def test_transcribe_text_no_auth(self):
        """Test POST /api/subtitles/transcribe without authentication"""
        response = requests.post(
            f"{BASE_URL}/api/subtitles/transcribe",
            json={
                "text": "Test text",
                "duration": 60,
                "style": "basico"
            }
        )
        assert response.status_code == 401
        print(f"✅ Transcribe without auth: 401 as expected")

    def test_get_subtitles_list(self):
        """Test GET /api/subtitles returns list"""
        response = requests.get(
            f"{BASE_URL}/api/subtitles",
            headers={"Authorization": f"Bearer {TestSubtitles.token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 3  # We created 3 subtitles in previous tests
        # Verify structure
        if len(data) > 0:
            sub = data[0]
            assert "_id" in sub
            assert "text" in sub
            assert "duration" in sub
            assert "style" in sub
            assert "segments" in sub
            assert "srt" in sub
        print(f"✅ Get subtitles list: {len(data)} subtitles found")

    def test_get_subtitles_no_auth(self):
        """Test GET /api/subtitles without authentication"""
        response = requests.get(f"{BASE_URL}/api/subtitles")
        assert response.status_code == 401
        print(f"✅ Get subtitles without auth: 401 as expected")

    def test_get_subtitle_by_id(self):
        """Test GET /api/subtitles/{id} returns specific subtitle"""
        response = requests.get(
            f"{BASE_URL}/api/subtitles/{TestSubtitles.subtitle_id}",
            headers={"Authorization": f"Bearer {TestSubtitles.token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert data["_id"] == TestSubtitles.subtitle_id
        assert "text" in data
        assert "segments" in data
        assert "srt" in data
        print(f"✅ Get subtitle by ID: {data['_id']}")

    def test_delete_subtitle(self):
        """Test DELETE /api/subtitles/{id}"""
        response = requests.delete(
            f"{BASE_URL}/api/subtitles/{TestSubtitles.subtitle_id}",
            headers={"Authorization": f"Bearer {TestSubtitles.token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        # Verify it's deleted
        get_response = requests.get(
            f"{BASE_URL}/api/subtitles/{TestSubtitles.subtitle_id}",
            headers={"Authorization": f"Bearer {TestSubtitles.token}"}
        )
        assert get_response.status_code == 404
        print(f"✅ Delete subtitle: {TestSubtitles.subtitle_id} deleted successfully")

    def test_delete_subtitle_no_auth(self):
        """Test DELETE /api/subtitles/{id} without authentication"""
        response = requests.delete(f"{BASE_URL}/api/subtitles/fake_id")
        assert response.status_code == 401
        print(f"✅ Delete subtitle without auth: 401 as expected")

    def test_srt_format_validation(self):
        """Test that generated SRT follows proper format"""
        response = requests.post(
            f"{BASE_URL}/api/subtitles/transcribe",
            json={
                "text": "Primeiro segmento. Segundo segmento. Terceiro segmento.",
                "duration": 20,
                "style": "basico"
            },
            headers={"Authorization": f"Bearer {TestSubtitles.token}"}
        )
        assert response.status_code == 200
        data = response.json()
        srt = data["srt"]
        # SRT format: index, timestamp, text, blank line
        lines = srt.split('\n')
        # First segment should start with "1"
        assert lines[0] == "1"
        # Second line should have timestamp with -->
        assert "-->" in lines[1]
        # Timestamp format: HH:MM:SS,mmm
        assert ":" in lines[1]
        assert "," in lines[1]
        print(f"✅ SRT format validation passed")
        print(f"   Sample SRT:\n{srt[:200]}")
