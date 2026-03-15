"""
Background worker for processing 3D model tasks.
Uses a simple threading-based queue system backed by the database.
"""

import threading
import time
import logging
from datetime import datetime, timezone
from sqlalchemy.orm import Session

from .database import SessionLocal
from .models import ProcessingTask, Project, TaskStatus
from .services.model_processor import analyze_model

logger = logging.getLogger(__name__)

# Worker state
_worker_thread = None
_stop_event = threading.Event()


def process_task(task_id: int):
    """Process a single task"""
    db = SessionLocal()
    try:
        task = db.query(ProcessingTask).filter(ProcessingTask.id == task_id).first()
        if not task:
            logger.error(f"Task {task_id} not found")
            return

        project = db.query(Project).filter(Project.id == task.project_id).first()
        if not project:
            logger.error(f"Project {task.project_id} not found for task {task_id}")
            task.status = TaskStatus.ERROR.value
            task.error_message = "Project not found"
            db.commit()
            return

        # Mark as processing
        task.status = TaskStatus.PROCESSING.value
        task.started_at = datetime.now(timezone.utc)
        project.model_status = TaskStatus.PROCESSING.value
        db.commit()

        logger.info(f"Processing task {task_id} for project {project.id}: {project.model_filepath}")

        try:
            # Analyze the model
            result = analyze_model(project.model_filepath)

            # Update project with results
            project.dimension_x = result["dimension_x"]
            project.dimension_y = result["dimension_y"]
            project.dimension_z = result["dimension_z"]
            project.volume = result["volume"]
            project.polygon_count = result["polygon_count"]
            project.model_status = TaskStatus.COMPLETED.value
            project.model_error = None

            # Mark task as completed
            task.status = TaskStatus.COMPLETED.value
            task.completed_at = datetime.now(timezone.utc)

            db.commit()
            logger.info(f"Task {task_id} completed successfully")

        except Exception as e:
            error_msg = str(e)
            logger.error(f"Task {task_id} failed: {error_msg}")

            project.model_status = TaskStatus.ERROR.value
            project.model_error = error_msg

            task.status = TaskStatus.ERROR.value
            task.error_message = error_msg
            task.completed_at = datetime.now(timezone.utc)

            db.commit()

    except Exception as e:
        logger.error(f"Unexpected error processing task {task_id}: {str(e)}")
    finally:
        db.close()


def worker_loop():
    """Main worker loop that polls for pending tasks"""
    logger.info("Worker started")
    while not _stop_event.is_set():
        db = SessionLocal()
        try:
            # Find pending tasks
            task = (
                db.query(ProcessingTask)
                .filter(ProcessingTask.status == TaskStatus.PENDING.value)
                .order_by(ProcessingTask.created_at.asc())
                .first()
            )

            if task:
                task_id = task.id
                db.close()
                process_task(task_id)
            else:
                db.close()
                # Sleep before next poll
                _stop_event.wait(2)  # Check every 2 seconds

        except Exception as e:
            logger.error(f"Worker loop error: {str(e)}")
            try:
                db.close()
            except:
                pass
            _stop_event.wait(5)

    logger.info("Worker stopped")


def start_worker():
    """Start the background worker thread"""
    global _worker_thread
    if _worker_thread is not None and _worker_thread.is_alive():
        logger.info("Worker already running")
        return

    _stop_event.clear()
    _worker_thread = threading.Thread(target=worker_loop, daemon=True, name="model-worker")
    _worker_thread.start()
    logger.info("Worker thread started")


def stop_worker():
    """Stop the background worker thread"""
    global _worker_thread
    _stop_event.set()
    if _worker_thread:
        _worker_thread.join(timeout=10)
        _worker_thread = None
    logger.info("Worker thread stopped")
