import csv
import io
from collections import defaultdict
from typing import Optional

from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session, joinedload

from app.auth import get_current_user
from app.database import get_db
from app.models import Activity, Company, Contact, Deal, User

router = APIRouter(prefix="/api/analytics", tags=["Analytics & Reports"])

STAGES = ("qualified", "proposal", "negotiation", "closed_won", "closed_lost")


@router.get("/dashboard")
def get_dashboard_analytics(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    deals = db.query(Deal).options(joinedload(Deal.owner)).all()
    contacts = db.query(Contact).all()
    companies_count = db.query(Company).count()
    activities = (
        db.query(Activity)
        .options(joinedload(Activity.owner))
        .order_by(Activity.created_at.desc())
        .limit(8)
        .all()
    )

    open_stages = {"qualified", "proposal", "negotiation"}
    pipeline_value = sum(d.value for d in deals if d.stage in open_stages)
    weighted_pipeline = sum(d.value * (d.probability / 100.0) for d in deals if d.stage in open_stages)
    won_deals = [d for d in deals if d.stage == "closed_won"]
    lost_deals = [d for d in deals if d.stage == "closed_lost"]
    won_revenue = sum(d.value for d in won_deals)
    closed_total = len(won_deals) + len(lost_deals)
    win_rate = round((len(won_deals) / closed_total) * 100, 1) if closed_total > 0 else 0.0

    stage_summary = []
    for st in STAGES:
        st_deals = [d for d in deals if d.stage == st]
        stage_summary.append(
            {
                "stage": st,
                "count": len(st_deals),
                "total_value": round(sum(d.value for d in st_deals), 2),
            }
        )

    rep_stats: dict[str, dict] = {}
    for d in deals:
        owner_name = d.owner.full_name if d.owner else "Unassigned"
        if owner_name not in rep_stats:
            rep_stats[owner_name] = {
                "owner_name": owner_name,
                "deals_count": 0,
                "won_value": 0.0,
                "pipeline_value": 0.0,
            }
        rep_stats[owner_name]["deals_count"] += 1
        if d.stage == "closed_won":
            rep_stats[owner_name]["won_value"] += d.value
        elif d.stage in open_stages:
            rep_stats[owner_name]["pipeline_value"] += d.value

    leaderboard = sorted(
        rep_stats.values(), key=lambda x: (x["won_value"], x["pipeline_value"]), reverse=True
    )

    contact_sources: dict[str, int] = defaultdict(int)
    for c in contacts:
        contact_sources[c.source or "Other"] += 1

    return {
        "kpis": {
            "pipeline_value": round(pipeline_value, 2),
            "weighted_pipeline": round(weighted_pipeline, 2),
            "won_revenue": round(won_revenue, 2),
            "win_rate": win_rate,
            "total_contacts": len(contacts),
            "active_contacts": sum(1 for c in contacts if c.status == "active"),
            "total_companies": companies_count,
            "total_deals": len(deals),
        },
        "stage_breakdown": stage_summary,
        "leaderboard": leaderboard,
        "contact_sources": [
            {"source": k, "count": v} for k, v in sorted(contact_sources.items(), key=lambda x: -x[1])
        ],
        "recent_activities": [
            {
                "id": a.id,
                "type": a.type,
                "subject": a.subject,
                "completed": a.completed,
                "due_date": a.due_date,
                "owner_name": a.owner.full_name if a.owner else None,
            }
            for a in activities
        ],
    }


def _query_filtered_deals(
    db: Session,
    stage: Optional[str],
    owner_id: Optional[int],
):
    query = db.query(Deal).options(
        joinedload(Deal.owner),
        joinedload(Deal.company),
        joinedload(Deal.contact),
    )
    if stage:
        query = query.filter(Deal.stage == stage)
    if owner_id:
        query = query.filter(Deal.owner_id == owner_id)
    return query.order_by(Deal.created_at.desc()).all()


@router.get("/reports")
def get_pipeline_report(
    stage: Optional[str] = Query(default=None),
    owner_id: Optional[int] = Query(default=None),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    deals = _query_filtered_deals(db, stage, owner_id)
    total_value = sum(d.value for d in deals)
    avg_deal_size = round(total_value / len(deals), 2) if deals else 0.0
    weighted_value = sum(d.value * (d.probability / 100.0) for d in deals)

    return {
        "summary": {
            "count": len(deals),
            "total_value": round(total_value, 2),
            "weighted_value": round(weighted_value, 2),
            "average_deal_size": avg_deal_size,
        },
        "rows": [
            {
                "id": d.id,
                "title": d.title,
                "stage": d.stage,
                "value": d.value,
                "probability": d.probability,
                "expected_close_date": d.expected_close_date,
                "company_name": d.company.name if d.company else None,
                "contact_name": f"{d.contact.first_name} {d.contact.last_name}" if d.contact else None,
                "owner_name": d.owner.full_name if d.owner else None,
            }
            for d in deals
        ],
    }


@router.get("/reports/export")
def export_pipeline_report_csv(
    stage: Optional[str] = Query(default=None),
    owner_id: Optional[int] = Query(default=None),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    deals = _query_filtered_deals(db, stage, owner_id)
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        ["Deal ID", "Title", "Stage", "Value", "Probability (%)", "Weighted Value", "Expected Close", "Company", "Contact", "Owner"]
    )
    for d in deals:
        writer.writerow(
            [
                d.id,
                d.title,
                d.stage,
                d.value,
                d.probability,
                round(d.value * (d.probability / 100.0), 2),
                d.expected_close_date or "",
                d.company.name if d.company else "",
                f"{d.contact.first_name} {d.contact.last_name}" if d.contact else "",
                d.owner.full_name if d.owner else "",
            ]
        )
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=pipeline_report.csv"},
    )
