#!/usr/bin/env bash
# exit on error
set -o errexit

pip install -r requirements.txt

python manage.py collectstatic --no-input
python manage.py migrate
python manage.py createcachetable
python manage.py lock_default_passwords
python manage.py create_superuser_auto
python manage.py create_manager_user
