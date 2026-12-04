from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.auth import ensure_owner_or_elevated, get_current_user, require_roles
from app.database import get_db
from app.models import Activity, User
from app.schemas import ActivityCreate, ActivityOut, ActivityUpdate

router = APIRouter(prefix="/api/activities", tags=["Activities"])


def _to_activity_out(a: Activity) -> ActivityOut:
    return ActivityOut(
        id=a.id,
        type=a.type,
        subject=a.subject,
        description=a.description,
        due_date=a.due_date,
        completed=a.completed,
        contact_id=a.contact_id,
        deal_id=a.deal_id,
        owner_id=a.owner_id,
        owner_name=a.owner.full_name if a.owner else None,
        created_at=a.created_at,
    )


@router.get("", response_model=list[ActivityOut])
def list_activities(
    completed: Optional[bool] = Query(default=None),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    query = db.query(Activity).options(joinedload(Activity.owner))
    if completed is not None:
        query = query.filter(Activity.completed == completed)
    return [_to_activity_out(a) for a in query.order_by(Activity.created_at.desc()).all()]


@router.post("", response_model=ActivityOut, status_code=status.HTTP_201_CREATED)
def create_activity(
    payload: ActivityCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "sales_manager", "sales_rep")),
):
    activity = Activity(**payload.model_dump(), owner_id=current_user.id)
    db.add(activity)
    db.commit()
    db.refresh(activity)
    return _to_activity_out(activity)


@router.put("/{activity_id}", response_model=ActivityOut)
def update_activity(
    activity_id: int,
    payload: ActivityUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "sales_manager", "sales_rep")),
):
    activity = db.query(Activity).filter(Activity.id == activity_id).first()
    if not activity:
        raise HTTPException(status_code=404, detail="Activity not found")
    ensure_owner_or_elevated(activity.owner_id, current_user)

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(activity, field, value)
    db.commit()
    db.refresh(activity)
    return _to_activity_out(activity)


@router.delete("/{activity_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_activity(
    activity_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "sales_manager", "sales_rep")),
):
    activity = db.query(Activity).filter(Activity.id == activity_id).first()
    if not activity:
        raise HTTPException(status_code=404, detail="Activity not found")
    ensure_owner_or_elevated(activity.owner_id, current_user)
    db.delete(activity)
    db.commit()
