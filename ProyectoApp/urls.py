from django.urls import path
from ProyectoApp import views

urlpatterns = [
    path('', views.index, name='index'),
    path('api/solicitudes/crear/', views.crear_solicitud, name='crear_solicitud'),
    path('api/solicitudes/', views.obtener_solicitudes, name='obtener_solicitudes'),
    path('api/solicitudes/<int:id>/actualizar/', views.actualizar_solicitud, name='actualizar_solicitud'),
    path('api/solicitudes/<int:id>/eliminar/', views.eliminar_solicitud, name='eliminar_solicitud'),
]