import os
import shutil
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.orm import Session
from typing import List

from ..database import get_db
from ..models import User, Project, ProcessingTask, TaskStatus
from ..schemas import ProjectCreate, ProjectUpdate, ProjectResponse, AIGenerateResponse
from ..auth import get_current_user
from ..services.calculator import calculate_costs
from ..services.ai_service import generate_description

router = APIRouter(prefix="/api/projects", tags=["projects"])

UPLOAD_DIR = os.path.join("data", "uploads")
ALLOWED_EXTENSIONS = {".stl", ".obj", ".3mf"}


def ensure_upload_dir():
    os.makedirs(UPLOAD_DIR, exist_ok=True)


@router.get("/", response_model=List[ProjectResponse])
def list_projects(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    projects = (
        db.query(Project)
        .filter(Project.user_id == current_user.id)
        .order_by(Project.updated_at.desc())
        .all()
    )
    return projects


@router.post("/", response_model=ProjectResponse)
def create_project(
    project_data: ProjectCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = Project(
        user_id=current_user.id,
        title=project_data.title,
        client_name=project_data.client_name,
        client_contact=project_data.client_contact,
        notes=project_data.notes,
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return project


@router.get("/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.user_id == current_user.id)
        .first()
    )
    if not project:
        raise HTTPException(status_code=404, detail="Проект не найден")
    return project


@router.put("/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: int,
    project_data: ProjectUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.user_id == current_user.id)
        .first()
    )
    if not project:
        raise HTTPException(status_code=404, detail="Проект не найден")

    # Update only provided fields
    update_data = project_data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(project, key, value)

    # Recalculate costs
    calc_result = calculate_costs(project)
    for key, value in calc_result.items():
        setattr(project, key, value)

    db.commit()
    db.refresh(project)
    return project


@router.delete("/{project_id}")
def delete_project(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.user_id == current_user.id)
        .first()
    )
    if not project:
        raise HTTPException(status_code=404, detail="Проект не найден")

    # Delete uploaded file
    if project.model_filepath and os.path.exists(project.model_filepath):
        os.remove(project.model_filepath)

    # Delete associated tasks
    db.query(ProcessingTask).filter(ProcessingTask.project_id == project_id).delete()

    db.delete(project)
    db.commit()
    return {"detail": "Проект удалён"}


@router.post("/{project_id}/upload", response_model=ProjectResponse)
async def upload_model(
    project_id: int,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.user_id == current_user.id)
        .first()
    )
    if not project:
        raise HTTPException(status_code=404, detail="Проект не найден")

    # Validate file extension
    filename = file.filename or "model.stl"
    ext = os.path.splitext(filename)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Неподдерживаемый формат файла. Допустимые: {', '.join(ALLOWED_EXTENSIONS)}",
        )

    ensure_upload_dir()

    # Save file
    safe_filename = f"project_{project_id}_{filename}"
    filepath = os.path.join(UPLOAD_DIR, safe_filename)

    # Remove old file if exists
    if project.model_filepath and os.path.exists(project.model_filepath):
        os.remove(project.model_filepath)

    with open(filepath, "wb") as f:
        content = await file.read()
        f.write(content)

    # Update project
    project.model_filename = filename
    project.model_filepath = filepath
    project.model_status = TaskStatus.PENDING.value
    project.model_error = None
    project.dimension_x = None
    project.dimension_y = None
    project.dimension_z = None
    project.volume = None
    project.polygon_count = None

    # Create processing task
    task = ProcessingTask(
        project_id=project.id,
        status=TaskStatus.PENDING.value,
    )
    db.add(task)
    db.commit()
    db.refresh(project)

    return project


@router.get("/{project_id}/model-file")
def get_model_file(
    project_id: int,
    token: str = None,
    db: Session = Depends(get_db),
):
    """Serve model file. Accepts token as query param for Three.js loader."""
    from jose import JWTError, jwt
    from ..auth import SECRET_KEY, ALGORITHM

    if not token:
        raise HTTPException(status_code=401, detail="Токен не предоставлен")

    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = int(payload.get("sub"))
    except (JWTError, ValueError, TypeError):
        raise HTTPException(status_code=403, detail="Невалидный токен")

    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.user_id == user_id)
        .first()
    )
    if not project:
        raise HTTPException(status_code=404, detail="Проект не найден")

    if not project.model_filepath or not os.path.exists(project.model_filepath):
        raise HTTPException(status_code=404, detail="Файл модели не найден")

    from fastapi.responses import FileResponse
    return FileResponse(
        project.model_filepath,
        filename=project.model_filename,
        media_type="application/octet-stream",
    )


@router.post("/{project_id}/calculate", response_model=ProjectResponse)
def recalculate(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.user_id == current_user.id)
        .first()
    )
    if not project:
        raise HTTPException(status_code=404, detail="Проект не найден")

    calc_result = calculate_costs(project)
    for key, value in calc_result.items():
        setattr(project, key, value)

    db.commit()
    db.refresh(project)
    return project


@router.post("/{project_id}/ai-generate", response_model=AIGenerateResponse)
def ai_generate(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.user_id == current_user.id)
        .first()
    )
    if not project:
        raise HTTPException(status_code=404, detail="Проект не найден")

    # Ensure calculations are up to date
    calc_result = calculate_costs(project)
    for key, value in calc_result.items():
        setattr(project, key, value)

    # Generate AI content
    ai_result = generate_description(project)

    # Save to project
    project.ai_description = ai_result["description"]
    project.ai_commercial_text = ai_result["commercial_text"]

    db.commit()
    db.refresh(project)

    return {
        "description": ai_result["description"],
        "commercial_text": ai_result["commercial_text"],
    }
