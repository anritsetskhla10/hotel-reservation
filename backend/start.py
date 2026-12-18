import os
import sys

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')


def ensure_btree_gist():
    from django.db import connection

    try:
        with connection.cursor() as cursor:
            cursor.execute('CREATE EXTENSION IF NOT EXISTS btree_gist;')
    except Exception as exc:  # noqa: BLE001
        print(f'Skipping btree_gist creation: {exc}', file=sys.stderr)


def resolve_seed_mode():
    # RUN_DEMO_SEED ნაგულისხმევად გამორთულია; თუ არ არის მითითებული, ითვალისწინებს ძველ SEED_DEMO-საც
    if 'RUN_DEMO_SEED' in os.environ:
        return os.environ.get('RUN_DEMO_SEED', 'false').strip().lower()
    return os.environ.get('SEED_DEMO', 'false').strip().lower()


def maybe_run_demo_seed():
    from django.core.management import call_command

    from hotels.models import Hotel

    mode = resolve_seed_mode()
    if mode == 'refresh':
        call_command('seed_demo', refresh_photos=True)
    elif mode == 'force':
        call_command('seed_demo')
    elif mode == 'true':
        if Hotel.objects.exists():
            print('Demo data already present; skipping seed_demo.')
        else:
            call_command('seed_demo', only_if_empty=True)


def main():
    import django
    from django.core.management import call_command
    from django.db import connections

    django.setup()
    ensure_btree_gist()
    call_command('migrate', interactive=False)
    maybe_run_demo_seed()
    connections.close_all()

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
