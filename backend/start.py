import os
import subprocess
import sys

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')


def ensure_btree_gist():
    import django
    from django.db import connection

    django.setup()
    try:
        with connection.cursor() as cursor:
            cursor.execute('CREATE EXTENSION IF NOT EXISTS btree_gist;')
    except Exception as exc:  # noqa: BLE001
        print(f'Skipping btree_gist creation: {exc}', file=sys.stderr)


def run_manage(*args):
    subprocess.run([sys.executable, 'manage.py', *args], check=True)


def main():
    ensure_btree_gist()
    run_manage('migrate', '--noinput')

    seed_mode = os.environ.get('SEED_DEMO', '').lower()
    if seed_mode == 'refresh':
        run_manage('seed_demo', '--refresh-photos')
    elif seed_mode == 'true':
        run_manage('seed_demo')

    port = os.environ.get('PORT', '8000')
    workers = os.environ.get('WEB_CONCURRENCY', '2')
    os.execvp(
        'gunicorn',
        [
            'gunicorn',
            'config.wsgi:application',
            '--bind',
            f'0.0.0.0:{port}',
            '--workers',
            workers,
            '--timeout',
            '120',
        ],
    )


if __name__ == '__main__':
    main()
