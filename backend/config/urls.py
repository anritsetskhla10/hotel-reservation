from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.http import FileResponse, Http404, JsonResponse
from django.urls import include, path, re_path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

admin.site.site_header = 'დარჩი — ადმინისტრირება'
admin.site.site_title = 'დარჩი'
admin.site.index_title = 'მართვის პანელი'


# სერვისის სტატუსის შემოწმება (Health Check)
def health_check(request):
    return JsonResponse({'status': 'ok'})


# Production რეჟიმში აწყობილი React SPA-ს დაბრუნება
def spa_index(request):
    index_path = settings.FRONTEND_DIST / 'index.html'
    if not index_path.is_file():
        raise Http404
    response = FileResponse(index_path.open('rb'), content_type='text/html; charset=utf-8')
    response['Cache-Control'] = 'no-cache'
    return response


urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/health/', health_check, name='api-health'),
    path('api/schema/', SpectacularAPIView.as_view(), name='api-schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='api-schema'), name='api-docs'),
    path('api/auth/', include('accounts.urls')),
    path('api/', include('hotels.urls')),
    path('api/bookings/', include('bookings.urls')),
]

if settings.DEBUG:
    urlpatterns += static(
        settings.MEDIA_URL,
        document_root=settings.MEDIA_ROOT,
    )

if (settings.FRONTEND_DIST / 'index.html').is_file():
    urlpatterns += [
        re_path(r'^(?!api/|admin/|media/|static/).*$', spa_index, name='spa-index'),
    ]
