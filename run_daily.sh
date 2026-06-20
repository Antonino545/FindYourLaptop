#!/bin/bash
# FindYourLaptop daily automatic update script
# This script is intended to be run by cron once a day.

# Navigate to project directory
PROJECT_DIR="/Users/antonino54/Documents/Project/Personal Project/FindYourLaptop"
cd "$PROJECT_DIR" || exit 1

# Ensure logs directory exists
mkdir -p logs

# Run pipeline with the update-specs option
# Using absolute path to Python environment (if standard python3 is available)
# Feel free to change this path to your virtual environment python if needed, e.g. .venv/bin/python3
PYTHON_BIN="python3"

echo "[$(date)] Starting daily pipeline update..." >> logs/daily_pipeline.log
"$PYTHON_BIN" Python/pipeline/run_pipeline.py --update-specs >> logs/daily_pipeline.log 2>&1
EXIT_CODE=$?

if [ $EXIT_CODE -eq 0 ]; then
    echo "[$(date)] Daily pipeline update completed successfully." >> logs/daily_pipeline.log
else
    echo "[$(date)] Daily pipeline update failed with exit code $EXIT_CODE." >> logs/daily_pipeline.log
fi
exit $EXIT_CODE
