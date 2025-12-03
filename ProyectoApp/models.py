
"""Models para la aplicación de gestión de solicitudes.

Contiene los modelos de datos para gestionar bodegas, materiales,
herramientas y solicitudes en el sistema.
"""

from django.db import models


class Bodega(models.Model):
	"""Modelo para almacenar información de bodegas.
	
	Attributes:
		nombre (str): Nombre identificador de la bodega.
		direccion (str): Dirección física de la bodega (opcional).
	"""
	
	nombre = models.CharField(max_length=100, unique=True, db_index=True)
	direccion = models.CharField(max_length=200, blank=True, null=True)
	
	class Meta:
		verbose_name = "Bodega"
		verbose_name_plural = "Bodegas"
		ordering = ['nombre']
	
	def __str__(self) -> str:
		"""Retorna el nombre de la bodega."""
		return self.nombre

class Material(models.Model):
	"""Modelo para almacenar tipos de materiales disponibles.
	
	Attributes:
		nombre (str): Nombre del material.
		descripcion (str): Descripción adicional del material (opcional).
	"""
	
	nombre = models.CharField(max_length=100, unique=True, db_index=True)
	descripcion = models.CharField(max_length=200, blank=True, null=True)
	
	class Meta:
		verbose_name = "Material"
		verbose_name_plural = "Materiales"
		ordering = ['nombre']
	
	def __str__(self) -> str:
		"""Retorna el nombre del material."""
		return self.nombre

class Herramienta(models.Model):
	"""Modelo para almacenar herramientas disponibles.
	
	Attributes:
		nombre (str): Nombre de la herramienta.
		variante (str): Tipo de herramienta (Eléctrica o Manual).
		descripcion (str): Descripción adicional de la herramienta (opcional).
	"""
	
	VARIANTE_CHOICES = [
		('electrica', 'Eléctrica'),
		('manual', 'Manual'),
	]
	
	nombre = models.CharField(max_length=100, unique=True, db_index=True)
	variante = models.CharField(max_length=20, choices=VARIANTE_CHOICES)
	descripcion = models.CharField(max_length=200, blank=True, null=True)
	
	class Meta:
		verbose_name = "Herramienta"
		verbose_name_plural = "Herramientas"
		ordering = ['nombre']
	
	def __str__(self) -> str:
		"""Retorna el nombre y variante de la herramienta."""
		return f"{self.nombre} ({self.get_variante_display()})"

class Solicitud(models.Model):
	"""Modelo central para gestionar solicitudes de materiales, herramientas y bodegas.
	
	Attributes:
		tipo (str): Tipo de solicitud (material, herramienta o bodega).
		bodega (ForeignKey): Bodega a la que se asocia la solicitud.
		material (ForeignKey): Material solicitado (si aplica).
		herramienta (ForeignKey): Herramienta solicitada (si aplica).
		cantidad (int): Cantidad solicitada.
		variante (str): Variante de herramienta (si aplica).
		detalle_bodega (str): Tipo de solicitud de bodega (si aplica).
		descripcion (str): Notas adicionales de la solicitud.
		fecha_creacion (DateTime): Fecha de creación automática.
		fecha_actualizacion (DateTime): Fecha de última actualización.
	"""
	
	TIPO_CHOICES = [
		('material', 'Material'),
		('herramienta', 'Herramienta'),
		('bodega', 'Bodega'),
	]
	
	DETALLE_BODEGA_CHOICES = [
		('inventario', 'Ver Inventario'),
		('mantenimiento', 'Solicitar Mantenimiento'),
		('limpieza', 'Solicitar Limpieza'),
	]
	
	tipo = models.CharField(max_length=20, choices=TIPO_CHOICES, db_index=True)
	bodega = models.ForeignKey(Bodega, on_delete=models.CASCADE, related_name='solicitudes')
	material = models.ForeignKey(Material, on_delete=models.CASCADE, null=True, blank=True, related_name='solicitudes')
	herramienta = models.ForeignKey(Herramienta, on_delete=models.CASCADE, null=True, blank=True, related_name='solicitudes')
	cantidad = models.PositiveIntegerField(default=1, null=True, blank=True)
	variante = models.CharField(max_length=20, choices=Herramienta.VARIANTE_CHOICES, null=True, blank=True)
	detalle_bodega = models.CharField(max_length=20, choices=DETALLE_BODEGA_CHOICES, null=True, blank=True)
	descripcion = models.TextField(null=True, blank=True)
	fecha_creacion = models.DateTimeField(auto_now_add=True, db_index=True)
	fecha_actualizacion = models.DateTimeField(auto_now=True)
	
	class Meta:
		verbose_name = "Solicitud"
		verbose_name_plural = "Solicitudes"
		ordering = ['-fecha_creacion']
		indexes = [
			models.Index(fields=['tipo', '-fecha_creacion']),
		]
	
	def __str__(self) -> str:
		"""Retorna una representación descriptiva de la solicitud."""
		if self.tipo == 'material':
			return f"Solicitud Material - {self.material.nombre} ({self.cantidad} bolsas)"
		elif self.tipo == 'herramienta':
			return f"Solicitud Herramienta - {self.herramienta.nombre} ({self.get_variante_display()})"
		return f"Solicitud Bodega - {self.bodega.nombre} ({self.get_detalle_bodega_display()})"
