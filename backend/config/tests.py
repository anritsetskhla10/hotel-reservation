from django.test import SimpleTestCase

from .hosts import platform_hosts


class PlatformHostsTests(SimpleTestCase):
    def test_local_environment_has_no_platform_hosts(self):
        self.assertEqual(platform_hosts({}), [])
        self.assertEqual(platform_hosts({'VERCEL_URL': '  '}), [])

    def test_reads_render_and_vercel_hosts_without_duplicates(self):
        self.assertEqual(
            platform_hosts({'RENDER_EXTERNAL_HOSTNAME': ' darchi.onrender.com '}),
            ['darchi.onrender.com'],
        )
        self.assertEqual(
            platform_hosts({
                'VERCEL_PROJECT_PRODUCTION_URL': 'darchi-hotel.vercel.app',
                'VERCEL_URL': 'darchi-hotel.vercel.app',
            }),
            ['darchi-hotel.vercel.app'],
        )

    def test_ignores_hosts_from_unrelated_variables(self):
        self.assertEqual(platform_hosts({'HOST': 'evil.com', 'VERCEL_BRANCH_URL': 'x.vercel.app'}), [])
