"""Vistas para la API de solicitudes de materiales y herramientas.

Contiene todas las vistas necesarias para gestionar operaciones CRUD
de solicitudes incluyendo validación, seguridad y manejo de errores.
"""

import json
import logging
from typing import Dict, Any, Optional

from django.shortcuts import render, get_object_or_404
from django.http import JsonResponse
from django.views.decorators.http import require_http_methods
from django.views.decorators.csrf import csrf_exempt
from django.db import transaction

from .models import Material, Herramienta, Bodega, Solicitud

# Configurar logger
logger = logging.getLogger(__name__)

# Constantes
TIPO_SOLICITUD_MATERIAL = 'material'
TIPO_SOLICITUD_HERRAMIENTA = 'herramienta'
TIPO_SOLICITUD_BODEGA = 'bodega'
CANTIDAD_POR_DEFECTO = 1


def index(request):
	"""Renderiza la página principal del sistema.
	
	Args:
		request: Objeto HttpRequest.
		
	Returns:
		HttpResponse: Plantilla HTML con contexto de bodegas, materiales,
					  herramientas y solicitudes.
	"""
	bodegas = Bodega.objects.all()
	materiales = Material.objects.all()
	herramientas = Herramienta.objects.all()
	solicitudes = Solicitud.objects.all()

	context = {
		'bodegas': bodegas,
		'materiales': materiales,
		'herramientas': herramientas,
		'solicitudes': solicitudes,
	}
	return render(request, 'index.html', context)


def _crear_solicitud_material(data: Dict[str, Any], bodega: Bodega) -> Solicitud:
	"""Crea una solicitud de material.
	
	Args:
		data: Diccionario con datos de la solicitud.
		bodega: Instancia de Bodega.
		
	Returns:
		Instancia de Solicitud creada.
		
	Raises:
		Solicitud.DoesNotExist: Si el material no existe.
	"""
	material_id = data.get('material')
	cantidad = data.get('cantidad', CANTIDAD_POR_DEFECTO)
	material = get_object_or_404(Material, id=material_id)
	
	return Solicitud.objects.create(
		tipo=TIPO_SOLICITUD_MATERIAL,
		bodega=bodega,
		material=material,
		cantidad=cantidad
	)


def _crear_solicitud_herramienta(data: Dict[str, Any], bodega: Bodega) -> Solicitud:
	"""Crea una solicitud de herramienta.
	
	Args:
		data: Diccionario con datos de la solicitud.
		bodega: Instancia de Bodega.
		
	Returns:
		Instancia de Solicitud creada.
		
	Raises:
		Herramienta.DoesNotExist: Si la herramienta no existe.
	"""
	herramienta_id = data.get('herramienta')
	variante = data.get('variante')
	cantidad = data.get('cantidad', CANTIDAD_POR_DEFECTO)
	herramienta = get_object_or_404(Herramienta, id=herramienta_id)
	
	return Solicitud.objects.create(
		tipo=TIPO_SOLICITUD_HERRAMIENTA,
		bodega=bodega,
		herramienta=herramienta,
		variante=variante,
		cantidad=cantidad
	)


def _crear_solicitud_bodega(data: Dict[str, Any], bodega: Bodega) -> Solicitud:
	"""Crea una solicitud de servicio de bodega.
	
	Args:
		data: Diccionario con datos de la solicitud.
		bodega: Instancia de Bodega.
		
	Returns:
		Instancia de Solicitud creada.
	"""
	detalle = data.get('detalle_bodega')
	descripcion = data.get('descripcion', '')
	
	return Solicitud.objects.create(
		tipo=TIPO_SOLICITUD_BODEGA,
		bodega=bodega,
		detalle_bodega=detalle,
		descripcion=descripcion
	)


@require_http_methods(["POST"])
@csrf_exempt
@transaction.atomic
def crear_solicitud(request):
	"""Crea una nueva solicitud basada en el tipo especificado.
	
	Args:
		request: Objeto HttpRequest con JSON body.
		
	Returns:
		JsonResponse: Respuesta con éxito/error y detalles.
		
	Status codes:
		200: Solicitud creada exitosamente.
		400: Datos inválidos o tipo no reconocido.
		500: Error interno del servidor.
	"""
	try:
		data = json.loads(request.body)
		tipo = data.get('tipo')
		bodega_id = data.get('bodega') or data.get('bodega_id')
		
		if not bodega_id:
			logger.warning("Intento de crear solicitud sin especificar bodega")
			return JsonResponse(
				{'error': 'Bodega es requerida'},
				status=400
			)
		
		bodega = get_object_or_404(Bodega, id=bodega_id)
		
		# Mapeo de funciones para crear solicitudes por tipo
		creadores = {
			TIPO_SOLICITUD_MATERIAL: _crear_solicitud_material,
			TIPO_SOLICITUD_HERRAMIENTA: _crear_solicitud_herramienta,
			TIPO_SOLICITUD_BODEGA: _crear_solicitud_bodega,
		}
		
		if tipo not in creadores:
			logger.warning(f"Intento de crear solicitud con tipo inválido: {tipo}")
			return JsonResponse(
				{'error': 'Tipo de solicitud inválido'},
				status=400
			)
		
		solicitud = creadores[tipo](data, bodega)
		logger.info(f"Solicitud {solicitud.id} creada exitosamente del tipo {tipo}")
		
		return JsonResponse({
			'success': True,
			'id': solicitud.id,
			'message': 'Solicitud creada correctamente'
		})
		
	except json.JSONDecodeError:
		logger.error("Error decodificando JSON en crear_solicitud")
		return JsonResponse({'error': 'JSON inválido'}, status=400)
	except Exception as e:
		logger.error(f"Error en crear_solicitud: {str(e)}")
		return JsonResponse({'error': str(e)}, status=400)


@require_http_methods(["GET"])
def obtener_solicitudes(request):
	"""Obtiene todas las solicitudes en formato JSON.
	
	Args:
		request: Objeto HttpRequest.
		
	Returns:
		JsonResponse: Lista de solicitudes con todos sus campos.
	"""
	try:
		solicitudes = Solicitud.objects.values(
			'id', 'tipo', 'bodega__nombre', 'material__nombre',
			'herramienta__nombre', 'cantidad', 'variante', 'detalle_bodega',
			'descripcion', 'fecha_creacion', 'fecha_actualizacion'
		)
		return JsonResponse(list(solicitudes), safe=False)
	except Exception as e:
		logger.error(f"Error en obtener_solicitudes: {str(e)}")
		return JsonResponse({'error': str(e)}, status=400)


@require_http_methods(["PUT"])
@transaction.atomic
def actualizar_solicitud(request, id: int) -> JsonResponse:
	"""Actualiza una solicitud existente.
	
	Args:
		request: Objeto HttpRequest con JSON body.
		id: ID de la solicitud a actualizar.
		
	Returns:
		JsonResponse: Respuesta con éxito/error.
		
	Status codes:
		200: Solicitud actualizada exitosamente.
		400: Datos inválidos.
		404: Solicitud no encontrada.
	"""
	try:
		solicitud = get_object_or_404(Solicitud, id=id)
		data = json.loads(request.body)
		
		# Actualizar solo campos permitidos
		if 'cantidad' in data and data['cantidad'] is not None:
			solicitud.cantidad = data['cantidad']
		if 'variante' in data and data['variante']:
			solicitud.variante = data['variante']
		
		solicitud.save()
		logger.info(f"Solicitud {id} actualizada exitosamente")
		
		return JsonResponse({
			'success': True,
			'message': 'Solicitud actualizada correctamente'
		})
	except json.JSONDecodeError:
		logger.error("Error decodificando JSON en actualizar_solicitud")
		return JsonResponse({'error': 'JSON inválido'}, status=400)
	except Exception as e:
		logger.error(f"Error en actualizar_solicitud: {str(e)}")
		return JsonResponse({'error': str(e)}, status=400)


@require_http_methods(["DELETE"])
@transaction.atomic
def eliminar_solicitud(request, id: int) -> JsonResponse:
	"""Elimina una solicitud existente.
	
	Args:
		request: Objeto HttpRequest.
		id: ID de la solicitud a eliminar.
		
	Returns:
		JsonResponse: Respuesta con éxito/error.
		
	Status codes:
		200: Solicitud eliminada exitosamente.
		404: Solicitud no encontrada.
	"""
	try:
		solicitud = get_object_or_404(Solicitud, id=id)
		solicitud_id = solicitud.id
		solicitud.delete()
		logger.info(f"Solicitud {solicitud_id} eliminada exitosamente")
		
		return JsonResponse({
			'success': True,
			'message': 'Solicitud eliminada correctamente'
		})
	except Exception as e:
		logger.error(f"Error en eliminar_solicitud: {str(e)}")
		return JsonResponse({'error': str(e)}, status=400)
