"""ჰოსტინგის მიერ მინიჭებული დომენები (Render, Vercel)."""

from collections.abc import Mapping

PLATFORM_HOST_VARS = (
    'RENDER_EXTERNAL_HOSTNAME',
    'VERCEL_PROJECT_PRODUCTION_URL',
    'VERCEL_URL',
)


def platform_hosts(env: Mapping[str, str]) -> list[str]:
    """აბრუნებს დომენებს პროტოკოლის გარეშე, განმეორების გარეშე; ლოკალურად სია ცარიელია."""
    hosts = (env.get(name, '').strip() for name in PLATFORM_HOST_VARS)
    return list(dict.fromkeys(host for host in hosts if host))
