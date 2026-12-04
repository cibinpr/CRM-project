import csv
import io
from typing import Optional

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from fastapi.responses import StreamingResponse
from pydantic import EmailStr, TypeAdapter, ValidationError
from sqlalchemy.orm import Session, joinedload

from app.auth import ensure_owner_or_elevated, get_current_user, require_roles
from app.database import get_db
from app.models import Company, Contact, User
from app.schemas import ContactCreate, ContactOut, ContactUpdate, CsvImportSummary

router = APIRouter(prefix="/api/contacts", tags=["Contacts"])
email_adapter = TypeAdapter(EmailStr)


def _to_contact_out(c: Contact) -> ContactOut:
    return ContactOut(
        id=c.id,
        first_name=c.first_name,
        last_name=c.last_name,
        email=c.email,
        phone=c.phone,
        job_title=c.job_title,
        status=c.status,
        source=c.source,
        company_id=c.company_id,
        owner_id=c.owner_id,
        company_name=c.company.name if c.company else None,
        created_at=c.created_at,
    )


@router.get("", response_model=list[ContactOut])
def list_contacts(
    q: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    query = db.query(Contact).options(joinedload(Contact.company))
    if q:
        pattern = f"%{q.strip()}%"
        query = query.filter(
            (Contact.first_name.ilike(pattern))
            | (Contact.last_name.ilike(pattern))
            | (Contact.email.ilike(pattern))
            | (Contact.job_title.ilike(pattern))
        )
    if status_filter:
        query = query.filter(Contact.status == status_filter)
    return [_to_contact_out(c) for c in query.order_by(Contact.created_at.desc()).all()]


@router.post("", response_model=ContactOut, status_code=status.HTTP_201_CREATED)
def create_contact(
    payload: ContactCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "sales_manager", "sales_rep")),
):
    if db.query(Contact).filter(Contact.email == payload.email.lower()).first():
        raise HTTPException(status_code=400, detail="Contact email already exists")

    data = payload.model_dump()
    data["email"] = data["email"].lower()
    contact = Contact(**data, owner_id=current_user.id)
    db.add(contact)
    db.commit()
    db.refresh(contact)
    return _to_contact_out(contact)


@router.put("/{contact_id}", response_model=ContactOut)
def update_contact(
    contact_id: int,
    payload: ContactUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "sales_manager", "sales_rep")),
):
    contact = db.query(Contact).filter(Contact.id == contact_id).first()
    if not contact:
        raise HTTPException(status_code=404, detail="Contact not found")
    ensure_owner_or_elevated(contact.owner_id, current_user)

    updates = payload.model_dump(exclude_unset=True)
    if "email" in updates and updates["email"]:
        updates["email"] = updates["email"].lower()
        dup = (
            db.query(Contact)
            .filter(Contact.email == updates["email"], Contact.id != contact_id)
            .first()
        )
        if dup:
            raise HTTPException(status_code=400, detail="Contact email already exists")

    for field, value in updates.items():
        setattr(contact, field, value)
    db.commit()
    db.refresh(contact)
    return _to_contact_out(contact)


@router.delete("/{contact_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_contact(
    contact_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "sales_manager", "sales_rep")),
):
    contact = db.query(Contact).filter(Contact.id == contact_id).first()
    if not contact:
        raise HTTPException(status_code=404, detail="Contact not found")
    ensure_owner_or_elevated(contact.owner_id, current_user)
    db.delete(contact)
    db.commit()


@router.post("/import", response_model=CsvImportSummary)
async def import_contacts_csv(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "sales_manager", "sales_rep")),
):
    raw = await file.read()
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        raise HTTPException(status_code=400, detail="CSV file must be UTF-8 encoded")

    reader = csv.DictReader(io.StringIO(text))
    if not reader.fieldnames:
        raise HTTPException(status_code=400, detail="CSV file is empty or missing headers")

    created = 0
    skipped = 0
    errors: list[str] = []

    for idx, row in enumerate(reader, start=2):
        norm = {(k or "").strip().lower(): (v or "").strip() for k, v in row.items()}
        first_name = norm.get("first_name") or norm.get("firstname")
        last_name = norm.get("last_name") or norm.get("lastname")
        email = norm.get("email", "").lower()

        if not first_name or not last_name or not email:
            skipped += 1
            errors.append(f"Row {idx}: first_name, last_name, and email are required")
            continue

        try:
            email_adapter.validate_python(email)
        except ValidationError:
            skipped += 1
            errors.append(f"Row {idx}: invalid email '{email}'")
            continue

        if db.query(Contact).filter(Contact.email == email).first():
            skipped += 1
            errors.append(f"Row {idx}: duplicate email '{email}'")
            continue

        company_id = None
        company_name = norm.get("company") or norm.get("company_name")
        if company_name:
            company = db.query(Company).filter(Company.name.ilike(company_name)).first()
            if not company:
                company = Company(name=company_name, owner_id=current_user.id)
                db.add(company)
                db.flush()
            company_id = company.id

        status_val = norm.get("status", "lead").lower()
        if status_val not in ("lead", "active", "inactive"):
            status_val = "lead"

        db.add(
            Contact(
                first_name=first_name,
                last_name=last_name,
                email=email,
                phone=norm.get("phone") or None,
                job_title=norm.get("job_title") or norm.get("title") or None,
                status=status_val,
                source=norm.get("source") or "CSV Import",
                company_id=company_id,
                owner_id=current_user.id,
            )
        )
        created += 1

    db.commit()
    return CsvImportSummary(created=created, skipped=skipped, errors=errors[:25])


@router.get("/export")
def export_contacts_csv(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    contacts = db.query(Contact).options(joinedload(Contact.company)).order_by(Contact.id.asc()).all()
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        ["ID", "First Name", "Last Name", "Email", "Phone", "Job Title", "Status", "Source", "Company"]
    )
    for c in contacts:
        writer.writerow(
            [
                c.id,
                c.first_name,
                c.last_name,
                c.email,
                c.phone or "",
                c.job_title or "",
                c.status,
                c.source or "",
                c.company.name if c.company else "",
            ]
        )
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=contacts_export.csv"},
    )
