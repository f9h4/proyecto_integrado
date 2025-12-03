"""Configuración del panel administrativo de Django.

Personaliza la interfaz de administración para modelos de solicitudes,
bodegas, materiales y herramientas con vistas mejoradas.
"""

from django.contrib import admin
from django.utils.html import format_html

from .models import Bodega, Material, Herramienta, Solicitud


@admin.register(Bodega)
class BodegaAdmin(admin.ModelAdmin):
	"""Configuración de administración para el modelo Bodega."""
	
	list_display = ('nombre', 'direccion', 'cantidad_solicitudes')
	search_fields = ('nombre', 'direccion')
	ordering = ('nombre',)
	
	def cantidad_solicitudes(self, obj) -> str:
		"""Muestra la cantidad de solicitudes asociadas a la bodega."""
		count = obj.solicitudes.count()
		return format_html(
			'<span style="background-color: #e3f2fd; padding: 3px 8px; border-radius: 3px;">{}</span>',
			count
		)
	cantidad_solicitudes.short_description = 'Solicitudes'


@admin.register(Material)
class MaterialAdmin(admin.ModelAdmin):
	"""Configuración de administración para el modelo Material."""
	
	list_display = ('nombre', 'descripcion', 'cantidad_solicitudes')
	search_fields = ('nombre',)
	ordering = ('nombre',)
	
	def cantidad_solicitudes(self, obj) -> str:
		"""Muestra la cantidad de solicitudes para este material."""
		count = obj.solicitudes.count()
		return format_html(
			'<span style="background-color: #f3e5f5; padding: 3px 8px; border-radius: 3px;">{}</span>',
			count
		)
	cantidad_solicitudes.short_description = 'Solicitudes'


@admin.register(Herramienta)
class HerramientaAdmin(admin.ModelAdmin):
	"""Configuración de administración para el modelo Herramienta."""
	
	list_display = ('nombre', 'variante_badge', 'descripcion', 'cantidad_solicitudes')
	list_filter = ('variante',)
	search_fields = ('nombre',)
	ordering = ('nombre',)
	
	def variante_badge(self, obj) -> str:
		"""Muestra la variante con un badge de color."""
		color = '#fff3e0' if obj.variante == 'electrica' else '#e0f2f1'
		emoji = '⚡' if obj.variante == 'electrica' else '🔨'
		return format_html(
			'<span style="background-color: {}; padding: 3px 8px; border-radius: 3px;">{} {}</span>',
			color,
			emoji,
			obj.get_variante_display()
		)
	variante_badge.short_description = 'Variante'
	
	def cantidad_solicitudes(self, obj) -> str:
		"""Muestra la cantidad de solicitudes para esta herramienta."""
		count = obj.solicitudes.count()
		return format_html(
			'<span style="background-color: #e8f5e9; padding: 3px 8px; border-radius: 3px;">{}</span>',
			count
		)
	cantidad_solicitudes.short_description = 'Solicitudes'


@admin.register(Solicitud)
class SolicitudAdmin(admin.ModelAdmin):
	"""Configuración de administración para el modelo Solicitud."""
	
	list_display = (
		'id',
		'tipo_badge',
		'bodega',
		'detalle_solicitud',
		'cantidad',
		'fecha_creacion_formateada',
		'estado_actualizado'
	)
	list_filter = ('tipo', 'bodega', 'fecha_creacion')
	search_fields = ('material__nombre', 'herramienta__nombre', 'bodega__nombre')
	readonly_fields = ('fecha_creacion', 'fecha_actualizacion', 'detalles_solicitud')
	date_hierarchy = 'fecha_creacion'
	ordering = ('-fecha_creacion',)
	
	fieldsets = (
		('Información General', {
			'fields': ('tipo', 'bodega', 'cantidad')
		}),
		('Detalles por Tipo', {
			'fields': ('material', 'herramienta', 'variante', 'detalle_bodega', 'descripcion')
		}),
		('Timestamps', {
			'fields': ('fecha_creacion', 'fecha_actualizacion'),
			'classes': ('collapse',)
		}),
		('Detalles', {
			'fields': ('detalles_solicitud',),
			'classes': ('collapse',)
		}),
	)
	
	def tipo_badge(self, obj) -> str:
		"""Muestra el tipo de solicitud con un badge de color."""
		colores = {
			'material': '#bbdefb',
			'herramienta': '#ffe0b2',
			'bodega': '#c8e6c9'
		}
		emojis = {
			'material': '📦',
			'herramienta': '🔧',
			'bodega': '🏭'
		}
		color = colores.get(obj.tipo, '#e0e0e0')
		emoji = emojis.get(obj.tipo, '')
		return format_html(
			'<span style="background-color: {}; padding: 5px 10px; border-radius: 3px;">{} {}</span>',
			color,
			emoji,
			obj.get_tipo_display()
		)
	tipo_badge.short_description = 'Tipo'
	
	def detalle_solicitud(self, obj) -> str:
		"""Muestra un resumen de los detalles de la solicitud."""
		if obj.tipo == 'material':
			return obj.material.nombre if obj.material else '-'
		elif obj.tipo == 'herramienta':
			return f"{obj.herramienta.nombre if obj.herramienta else '-'}"
		return obj.get_detalle_bodega_display() if obj.detalle_bodega else '-'
	detalle_solicitud.short_description = 'Detalle'
	
	def fecha_creacion_formateada(self, obj) -> str:
		"""Muestra la fecha de creación en formato legible."""
		return obj.fecha_creacion.strftime('%d/%m/%Y %H:%M')
	fecha_creacion_formateada.short_description = 'Creada'
	
	def estado_actualizado(self, obj) -> str:
		"""Indica si la solicitud fue actualizada después de su creación."""
		if obj.fecha_actualizacion != obj.fecha_creacion:
			return format_html(
				'<span style="color: #ff9800;">✓ Actualizado</span>'
			)
		return format_html(
			'<span style="color: #4caf50;">✓ Original</span>'
		)
	estado_actualizado.short_description = 'Estado'
	
	def detalles_solicitud(self, obj) -> str:
		"""Muestra información completa de la solicitud."""
		return str(obj)
	detalles_solicitud.short_description = 'Información Completa'
