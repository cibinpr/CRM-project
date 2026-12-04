import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app
from app.seed import seed_demo_data

SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"
engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(autouse=True)
def setup_db():
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    seed_demo_data(db)
    db.close()
    yield
    Base.metadata.drop_all(bind=engine)


client = TestClient(app)


def _login(email: str) -> dict[str, str]:
    res = client.post("/api/auth/login", json={"email": email, "password": "DemoPass123!"})
    assert res.status_code == 200
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_health():
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_rbac_viewer_cannot_mutate():
    headers = _login("viewer@pulsecrm.local")
    assert client.get("/api/analytics/dashboard", headers=headers).status_code == 200
    assert (
        client.post(
            "/api/contacts",
            headers=headers,
            json={"first_name": "Jane", "last_name": "Doe", "email": "jane@example.com"},
        ).status_code
        == 403
    )


def test_csv_import_and_export():
    headers = _login("manager@pulsecrm.local")
    csv_data = "first_name,last_name,email,company,status\nSam,Rivera,sam@acme.io,Acme Corp,active\n"
    res = client.post(
        "/api/contacts/import",
        headers=headers,
        files={"file": ("contacts.csv", csv_data, "text/csv")},
    )
    assert res.status_code == 200
    assert res.json()["created"] == 1

    exp = client.get("/api/contacts/export", headers=headers)
    assert exp.status_code == 200
    assert "sam@acme.io" in exp.text


def test_analytics_reports_and_export():
    headers = _login("admin@pulsecrm.local")
    dash = client.get("/api/analytics/dashboard", headers=headers)
    assert dash.status_code == 200
    assert dash.json()["kpis"]["won_revenue"] > 0

    rep = client.get("/api/analytics/reports?stage=closed_won", headers=headers)
    assert rep.status_code == 200
    assert rep.json()["summary"]["count"] >= 1

    rep_csv = client.get("/api/analytics/reports/export", headers=headers)
    assert rep_csv.status_code == 200
    assert "Deal ID" in rep_csv.text
