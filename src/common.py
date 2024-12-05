import logging
import os

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(levelname)s: %(message)s')
logger = logging.getLogger(__name__)


def checkfile_exist(file_path: str):
    if not os.path.exists(file_path):
        logger.error(f"File not found: {file_path}")
        return False
    return True