import csv
import io
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session, joinedload

from app.auth import ensure_owner_or_elevated, get_current_user, require_roles
from app.database import get_db
from app.models import Deal, User
from app.schemas import DealCreate, DealOut, DealUpdate

router = APIRouter(prefix="/api/deals", tags=["Deals"])


def _to_deal_out(d: Deal) -> DealOut:
    contact_name = f"{d.contact.first_name} {d.contact.last_name}" if d.contact else None
    return DealOut(
        id=d.id,
        title=d.title,
        value=d.value,
        stage=d.stage,
        probability=d.probability,
        expected_close_date=d.expected_close_date,
        company_id=d.company_id,
        contact_id=d.contact_id,
        owner_id=d.owner_id,
        owner_name=d.owner.full_name if d.owner else None,
        company_name=d.company.name if d.company else None,
        contact_name=contact_name,
        created_at=d.created_at,
    )


@router.get("", response_model=list[DealOut])
def list_deals(
    stage: Optional[str] = Query(default=None),
    q: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    query = db.query(Deal).options(
        joinedload(Deal.owner),
        joinedload(Deal.company),
        joinedload(Deal.contact),
    )
    if stage:
        query = query.filter(Deal.stage == stage)
    if q:
        query = query.filter(Deal.title.ilike(f"%{q.strip()}%"))
    return [_to_deal_out(d) for d in query.order_by(Deal.created_at.desc()).all()]


@router.post("", response_model=DealOut, status_code=status.HTTP_201_CREATED)
def create_deal(
    payload: DealCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "sales_manager", "sales_rep")),
):
    deal = Deal(**payload.model_dump(), owner_id=current_user.id)
    db.add(deal)
    db.commit()
    db.refresh(deal)
    return _to_deal_out(deal)


@router.put("/{deal_id}", response_model=DealOut)
def update_deal(
    deal_id: int,
    payload: DealUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "sales_manager", "sales_rep")),
):
    deal = db.query(Deal).filter(Deal.id == deal_id).first()
    if not deal:
        raise HTTPException(status_code=404, detail="Deal not found")
    ensure_owner_or_elevated(deal.owner_id, current_user)

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(deal, field, value)
    db.commit()
    db.refresh(deal)
    return _to_deal_out(deal)


@router.delete("/{deal_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_deal(
    deal_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "sales_manager", "sales_rep")),
):
    deal = db.query(Deal).filter(Deal.id == deal_id).first()
    if not deal:
        raise HTTPException(status_code=404, detail="Deal not found")
    ensure_owner_or_elevated(deal.owner_id, current_user)
    db.delete(deal)
    db.commit()


@router.get("/export")
def export_deals_csv(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    deals = (
        db.query(Deal)
        .options(joinedload(Deal.owner), joinedload(Deal.company), joinedload(Deal.contact))
        .order_by(Deal.id.asc())
        .all()
    )
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        ["ID", "Title", "Value", "Stage", "Probability (%)", "Expected Close", "Company", "Contact", "Owner"]
    )
    for d in deals:
        writer.writerow(
            [
                d.id,
                d.title,
                d.value,
                d.stage,
                d.probability,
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
        headers={"Content-Disposition": "attachment; filename=deals_export.csv"},
    )
