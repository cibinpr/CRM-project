from sqlalchemy.orm import Session

from app.auth import hash_password
from app.models import Activity, Company, Contact, Deal, User


def seed_demo_data(db: Session) -> None:
    """Populate initial demo users and CRM records if database is empty."""
    if db.query(User).count() > 0:
        return

    demo_pw = hash_password("DemoPass123!")

    admin = User(
        email="admin@pulsecrm.local",
        full_name="Alex Mercer",
        hashed_password=demo_pw,
        role="admin",
    )
    manager = User(
        email="manager@pulsecrm.local",
        full_name="Priya Nair",
        hashed_password=demo_pw,
        role="sales_manager",
    )
    rep = User(
        email="rep@pulsecrm.local",
        full_name="Jordan Lee",
        hashed_password=demo_pw,
        role="sales_rep",
    )
    viewer = User(
        email="viewer@pulsecrm.local",
        full_name="Taylor Chen",
        hashed_password=demo_pw,
        role="viewer",
    )
    db.add_all([admin, manager, rep, viewer])
    db.flush()

    companies = [
        Company(
            name="Apex Cloud Systems",
            industry="Cloud Infrastructure",
            website="https://apexcloud.example.com",
            phone="+1-555-0101",
            address="San Francisco, CA",
            annual_revenue=4500000,
            owner_id=manager.id,
        ),
        Company(
            name="Northstar Logistics",
            industry="Supply Chain",
            website="https://northstar.example.com",
            phone="+1-555-0102",
            address="Chicago, IL",
            annual_revenue=2800000,
            owner_id=rep.id,
        ),
        Company(
            name="Vanguard BioTech",
            industry="Healthcare",
            website="https://vanguardbio.example.com",
            phone="+1-555-0103",
            address="Boston, MA",
            annual_revenue=6200000,
            owner_id=rep.id,
        ),
        Company(
            name="Helios FinTech",
            industry="Financial Services",
            website="https://heliosfin.example.com",
            phone="+1-555-0104",
            address="New York, NY",
            annual_revenue=8100000,
            owner_id=manager.id,
        ),
    ]
    db.add_all(companies)
    db.flush()

    contacts = [
        Contact(
            first_name="Elena",
            last_name="Rostova",
            email="elena@apexcloud.example.com",
            phone="+1-555-0201",
            job_title="VP of Engineering",
            status="active",
            source="Referral",
            company_id=companies[0].id,
            owner_id=manager.id,
        ),
        Contact(
            first_name="Marcus",
            last_name="Vance",
            email="marcus@northstar.example.com",
            phone="+1-555-0202",
            job_title="Director of Operations",
            status="active",
            source="Website",
            company_id=companies[1].id,
            owner_id=rep.id,
        ),
        Contact(
            first_name="Sophia",
            last_name="Alvarez",
            email="sophia@vanguardbio.example.com",
            phone="+1-555-0203",
            job_title="Head of Procurement",
            status="lead",
            source="Conference",
            company_id=companies[2].id,
            owner_id=rep.id,
        ),
        Contact(
            first_name="Liam",
            last_name="O'Connor",
            email="liam@heliosfin.example.com",
            phone="+1-555-0204",
            job_title="CTO",
            status="active",
            source="Outbound",
            company_id=companies[3].id,
            owner_id=manager.id,
        ),
        Contact(
            first_name="Nadia",
            last_name="Kowalski",
            email="nadia@apexcloud.example.com",
            phone="+1-555-0205",
            job_title="Product Lead",
            status="lead",
            source="LinkedIn",
            company_id=companies[0].id,
            owner_id=rep.id,
        ),
    ]
    db.add_all(contacts)
    db.flush()

    deals = [
        Deal(
            title="Apex Enterprise License",
            value=85000,
            stage="closed_won",
            probability=100,
            expected_close_date="2026-11-15",
            company_id=companies[0].id,
            contact_id=contacts[0].id,
            owner_id=manager.id,
        ),
        Deal(
            title="Northstar Fleet Analytics",
            value=42000,
            stage="negotiation",
            probability=75,
            expected_close_date="2026-12-20",
            company_id=companies[1].id,
            contact_id=contacts[1].id,
            owner_id=rep.id,
        ),
        Deal(
            title="Vanguard Lab Automation",
            value=115000,
            stage="proposal",
            probability=50,
            expected_close_date="2027-01-10",
            company_id=companies[2].id,
            contact_id=contacts[2].id,
            owner_id=rep.id,
        ),
        Deal(
            title="Helios Compliance Suite",
            value=64000,
            stage="closed_won",
            probability=100,
            expected_close_date="2026-11-28",
            company_id=companies[3].id,
            contact_id=contacts[3].id,
            owner_id=manager.id,
        ),
        Deal(
            title="Apex Security Add-on",
            value=28000,
            stage="qualified",
            probability=25,
            expected_close_date="2027-02-01",
            company_id=companies[0].id,
            contact_id=contacts[4].id,
            owner_id=rep.id,
        ),
        Deal(
            title="Northstar Legacy Migration",
            value=19000,
            stage="closed_lost",
            probability=0,
            expected_close_date="2026-10-30",
            company_id=companies[1].id,
            contact_id=contacts[1].id,
            owner_id=rep.id,
        ),
    ]
    db.add_all(deals)
    db.flush()

    activities = [
        Activity(
            type="call",
            subject="Contract review with Marcus",
            description="Walk through SLA clauses and Q1 rollout timeline.",
            due_date="2026-12-08",
            completed=False,
            contact_id=contacts[1].id,
            deal_id=deals[1].id,
            owner_id=rep.id,
        ),
        Activity(
            type="meeting",
            subject="Executive QBR with Apex Cloud",
            description="Quarterly business review and expansion roadmap.",
            due_date="2026-12-10",
            completed=False,
            contact_id=contacts[0].id,
            deal_id=deals[0].id,
            owner_id=manager.id,
        ),
        Activity(
            type="email",
            subject="Sent revised Vanguard proposal",
            description="Included multi-year volume discount options.",
            due_date="2026-12-03",
            completed=True,
            contact_id=contacts[2].id,
            deal_id=deals[2].id,
            owner_id=rep.id,
        ),
        Activity(
            type="task",
            subject="Prepare Helios onboarding checklist",
            description="Coordinate with implementation team.",
            due_date="2026-12-05",
            completed=True,
            contact_id=contacts[3].id,
            deal_id=deals[3].id,
            owner_id=manager.id,
        ),
    ]
    db.add_all(activities)
    db.commit()
