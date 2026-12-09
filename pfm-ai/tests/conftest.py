import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture(scope="session")
def client():
    # Le contexte "with" lance les événements de démarrage (chargement du modèle).
    with TestClient(app) as c:
        yield c
