/**
 * Sistema de Gestión de Solicitudes
 * 
 * Módulo principal que maneja la comunicación frontend-backend,
 * validación de formularios y actualización dinámica de la UI.
 * 
 * @version 1.0
 * @author Sistema Automatizado
 */

// ============================================================================
// CONFIGURACIÓN Y CONSTANTES
// ============================================================================

const CONFIG = {
	TIPO_MATERIAL: 'material',
	TIPO_HERRAMIENTA: 'herramienta',
	TIPO_BODEGA: 'bodega',
	CANTIDAD_DEFECTO: 1,
	DURACION_MENSAJE: 3000,
	TIMEOUT_FETCH: 5000,
	EMOJIS: {
		material: '📦',
		herramienta: '🔧',
		bodega: '🏭'
	}
};

// ============================================================================
// VARIABLES GLOBALES
// ============================================================================

let solicitudes = [];
let editandoId = null;

// ============================================================================
// ELEMENTOS DEL DOM
// ============================================================================

const DOM = {
	tipoRadios: document.querySelectorAll('input[name="tipo_solicitud"]'),
	interfazMaterial: document.getElementById('interfaz-material'),
	interfazHerramienta: document.getElementById('interfaz-herramienta'),
	interfazBodega: document.getElementById('interfaz-bodega'),
	formulario: document.getElementById('formularioSolicitud'),
	tablaCuerpo: document.getElementById('tablaSolicitudes'),
	mensajeExito: document.getElementById('mensajeExito')
};

// ============================================================================
// FUNCIONES UTILITARIAS
// ============================================================================

/**
 * Obtiene el token CSRF del formulario.
 * @returns {string} Token CSRF.
 * @throws {Error} Si el token no se encuentra.
 */
function obtenerTokenCSRF() {
	const token = document.querySelector('[name=csrfmiddlewaretoken]')?.value;
	if (!token) {
		throw new Error('Token CSRF no encontrado');
	}
	return token;
}

/**
 * Convierte una fecha ISO 8601 a formato DD/MM/YYYY HH:MM.
 * @param {string} fechaISO - Fecha en formato ISO 8601.
 * @returns {string} Fecha formateada o mensaje de error.
 */
function formatearFecha(fechaISO) {
	try {
		if (!fechaISO) return 'N/A';
		
		const fecha = new Date(fechaISO);
		if (isNaN(fecha.getTime())) {
			console.warn(`Fecha inválida recibida: ${fechaISO}`);
			return 'Fecha inválida';
		}
		
		const offset = fecha.getTimezoneOffset() * 60000;
		const fechaLocal = new Date(fecha.getTime() + offset);
		
		const dia = String(fechaLocal.getDate()).padStart(2, '0');
		const mes = String(fechaLocal.getMonth() + 1).padStart(2, '0');
		const anio = fechaLocal.getFullYear();
		const horas = String(fechaLocal.getHours()).padStart(2, '0');
		const minutos = String(fechaLocal.getMinutes()).padStart(2, '0');
		
		return `${dia}/${mes}/${anio} ${horas}:${minutos}`;
	} catch (error) {
		console.error('Error al formatear fecha:', error);
		return 'Fecha inválida';
	}
}

/**
 * Muestra un mensaje temporal al usuario.
 * @param {string} texto - Texto del mensaje.
 * @param {string} tipo - Tipo de mensaje ('success' o 'error').
 */
function mostrarMensaje(texto, tipo = 'success') {
	DOM.mensajeExito.textContent = texto;
	DOM.mensajeExito.style.display = 'block';
	DOM.mensajeExito.style.color = tipo === 'error' ? '#d32f2f' : '#388e3c';
	
	setTimeout(() => {
		DOM.mensajeExito.style.display = 'none';
	}, CONFIG.DURACION_MENSAJE);
}

/**
 * Obtiene el tipo de solicitud seleccionado.
 * @returns {string} Tipo de solicitud.
 */
function obtenerTipoSeleccionado() {
	return document.querySelector('input[name="tipo_solicitud"]:checked')?.value || CONFIG.TIPO_MATERIAL;
}

// ============================================================================
// GESTIÓN DE INTERFAZ
// ============================================================================

/**
 * Muestra u oculta las interfaces según el tipo seleccionado.
 */
function mostrarInterfaz() {
	const tipo = obtenerTipoSeleccionado();
	
	// Ocultar todas
	DOM.interfazMaterial.style.display = 'none';
	DOM.interfazHerramienta.style.display = 'none';
	DOM.interfazBodega.style.display = 'none';
	
	// Mostrar la seleccionada
	switch (tipo) {
		case CONFIG.TIPO_MATERIAL:
			DOM.interfazMaterial.style.display = 'block';
			break;
		case CONFIG.TIPO_HERRAMIENTA:
			DOM.interfazHerramienta.style.display = 'block';
			break;
		case CONFIG.TIPO_BODEGA:
			DOM.interfazBodega.style.display = 'block';
			break;
	}
}

// ============================================================================
// RECOPILACIÓN DE DATOS DEL FORMULARIO
// ============================================================================

/**
 * Recopila datos comunes de todas las solicitudes.
 * @returns {Object} Objeto con tipo y bodega.
 */
function obtenerDatosComunes() {
	return {
		tipo: obtenerTipoSeleccionado()
	};
}

/**
 * Recopila datos específicos según el tipo de solicitud.
 * @param {string} tipo - Tipo de solicitud.
 * @returns {Object} Datos específicos del formulario.
 */
function obtenerDatosEspecificos(tipo) {
	const datos = {};
	
	try {
		switch (tipo) {
			case CONFIG.TIPO_MATERIAL:
				const bodegaMat = document.getElementById('bodega_material')?.value;
				const material = document.getElementById('material')?.value;
				
				if (!bodegaMat || !material) {
					throw new Error('Bodega y Material son requeridos');
				}
				
				datos.bodega = bodegaMat;
				datos.material = material;
				datos.cantidad = Math.max(1, parseInt(
					document.getElementById('cantidad_material')?.value || CONFIG.CANTIDAD_DEFECTO
				));
				break;
				
			case CONFIG.TIPO_HERRAMIENTA:
				const bodegaHerr = document.getElementById('bodega_herramienta')?.value;
				const herramienta = document.getElementById('herramienta')?.value;
				const variante = document.getElementById('variante')?.value;
				
				if (!bodegaHerr || !herramienta || !variante) {
					throw new Error('Bodega, Herramienta y Variante son requeridos');
				}
				
				datos.bodega = bodegaHerr;
				datos.herramienta = herramienta;
				datos.cantidad = Math.max(1, parseInt(
					document.getElementById('cantidad_herramienta')?.value || CONFIG.CANTIDAD_DEFECTO
				));
				datos.variante = variante;
				break;
				
			case CONFIG.TIPO_BODEGA:
				const bodegaInfo = document.getElementById('bodega_info')?.value;
				const detalleBodega = document.getElementById('detalle_bodega')?.value;
				
				if (!bodegaInfo || !detalleBodega) {
					throw new Error('Bodega y Detalle son requeridos');
				}
				
				datos.bodega = bodegaInfo;
				datos.detalle_bodega = detalleBodega;
				datos.descripcion = document.getElementById('descripcion_bodega')?.value || '';
				break;
		}
	} catch (error) {
		console.error('Error al recopilar datos específicos:', error);
		throw error;
	}
	
	return datos;
}

/**
 * Recopila todos los datos del formulario.
 * @returns {Object} Datos completos del formulario.
 * @throws Error si hay datos faltantes requeridos.
 */
function recopilarDatos() {
	const tipo = obtenerTipoSeleccionado();
	
	try {
		return {
			...obtenerDatosComunes(),
			...obtenerDatosEspecificos(tipo)
		};
	} catch (error) {
		console.error('Error al recopilar datos del formulario:', error);
		mostrarMensaje(`Error: ${error.message}`, 'error');
		throw error;
	}
}

// ============================================================================
// OPERACIONES CON EL SERVIDOR
// ============================================================================

/**
 * Crea una solicitud en el servidor.
 * Valida los datos antes de enviarlos y maneja errores apropiadamente.
 * @param {Object} datos - Datos de la solicitud.
 */
function crearSolicitudServidor(datos) {
	// Validar datos requeridos
	if (!datos.tipo) {
		mostrarMensaje('Por favor selecciona un tipo de solicitud', 'error');
		return;
	}
	
	if (!datos.bodega) {
		mostrarMensaje('Por favor selecciona una bodega', 'error');
		return;
	}
	
	const tipo = datos.tipo;
	if (tipo === CONFIG.TIPO_MATERIAL && (!datos.material || !datos.cantidad)) {
		mostrarMensaje('Por favor completa todos los campos del material', 'error');
		return;
	}
	
	if (tipo === CONFIG.TIPO_HERRAMIENTA && (!datos.herramienta || !datos.cantidad || !datos.variante)) {
		mostrarMensaje('Por favor completa todos los campos de la herramienta', 'error');
		return;
	}
	
	if (tipo === CONFIG.TIPO_BODEGA && !datos.detalle_bodega) {
		mostrarMensaje('Por favor selecciona un detalle de bodega', 'error');
		return;
	}
	
	console.log('Enviando solicitud de tipo:', tipo, datos);
	
	fetch('/api/solicitudes/crear/', {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			'X-CSRFToken': obtenerTokenCSRF()
		},
		body: JSON.stringify(datos)
	})
	.then(response => {
		if (!response.ok) {
			throw new Error(`HTTP ${response.status}: ${response.statusText}`);
		}
		return response.json();
	})
	.then(data => {
		if (data.success) {
			console.log('Solicitud creada exitosamente:', data);
			mostrarMensaje('✓ Solicitud agregada correctamente');
			DOM.formulario.reset();
			editandoId = null;
			mostrarInterfaz();
			cargarSolicitudes();
		} else {
			console.warn('Error en respuesta del servidor:', data.error);
			mostrarMensaje(`Error: ${data.error || 'Error desconocido'}`, 'error');
		}
	})
	.catch(error => {
		console.error('Error en crearSolicitudServidor:', error);
		const mensajeError = error.message.includes('HTTP') 
			? `Error del servidor: ${error.message}`
			: 'No se pudo conectar con el servidor';
		mostrarMensaje(mensajeError, 'error');
	});
}

/**
 * Carga todas las solicitudes desde el servidor.
 * Valida que la respuesta sea un array válido antes de renderizar.
 */
function cargarSolicitudes() {
	console.log('Cargando solicitudes desde el servidor...');
	
	fetch('/api/solicitudes/')
	.then(response => {
		if (!response.ok) {
			throw new Error(`HTTP ${response.status}: ${response.statusText}`);
		}
		return response.json();
	})
	.then(data => {
		// Validar que los datos sean un array
		if (!Array.isArray(data)) {
			console.error('Respuesta no es un array:', data);
			throw new Error('Formato de respuesta inválido');
		}
		
		console.log(`Solicitudes cargadas exitosamente: ${data.length} registros`);
		solicitudes = data;
		actualizarTabla();
	})
	.catch(error => {
		console.error('Error al cargar solicitudes:', error);
		const mensajeError = error.message.includes('HTTP')
			? `Error del servidor: ${error.message}`
			: 'No se pudo cargar las solicitudes';
		mostrarMensaje(mensajeError, 'error');
		actualizarTabla();
	});
}

/**
 * Actualiza una solicitud en el servidor.
 * @param {number} id - ID de la solicitud.
 * @param {Object} datos - Datos a actualizar.
 */
function actualizarSolicitudServidor(id, datos) {
	// Validar ID
	if (!id || id <= 0) {
		console.error('ID de solicitud inválido:', id);
		mostrarMensaje('Error: ID de solicitud inválido', 'error');
		return;
	}
	
	// Validar datos
	if (!datos || Object.keys(datos).length === 0) {
		console.warn('No hay datos para actualizar');
		mostrarMensaje('No hay cambios para guardar', 'error');
		return;
	}
	
	console.log(`Actualizando solicitud ${id}:`, datos);
	
	fetch(`/api/solicitudes/${id}/actualizar/`, {
		method: 'PUT',
		headers: {
			'Content-Type': 'application/json',
			'X-CSRFToken': obtenerTokenCSRF()
		},
		body: JSON.stringify(datos)
	})
	.then(response => {
		if (!response.ok) {
			throw new Error(`HTTP ${response.status}: ${response.statusText}`);
		}
		return response.json();
	})
	.then(data => {
		if (data.success) {
			console.log(`Solicitud ${id} actualizada exitosamente`);
			mostrarMensaje('✓ Solicitud actualizada correctamente');
			DOM.formulario.reset();
			editandoId = null;
			mostrarInterfaz();
			cargarSolicitudes();
		} else {
			console.warn(`Error al actualizar solicitud ${id}:`, data.error);
			mostrarMensaje(`Error: ${data.error || 'Error desconocido'}`, 'error');
		}
	})
	.catch(error => {
		console.error(`Error en actualizarSolicitudServidor para ID ${id}:`, error);
		const mensajeError = error.message.includes('HTTP')
			? `Error del servidor: ${error.message}`
			: 'No se pudo conectar con el servidor';
		mostrarMensaje(mensajeError, 'error');
	});
}

/**
 * Elimina una solicitud del servidor con confirmación del usuario.
 * @param {number} id - ID de la solicitud.
 */
function eliminarSolicitudServidor(id) {
	// Validar ID
	if (!id || id <= 0) {
		console.error('ID de solicitud inválido para eliminar:', id);
		mostrarMensaje('Error: ID de solicitud inválido', 'error');
		return;
	}
	
	// Pedir confirmación al usuario
	if (!confirm('¿Estás seguro de que deseas eliminar esta solicitud? Esta acción no se puede deshacer.')) {
		console.log(`Eliminación de solicitud ${id} cancelada por el usuario`);
		return;
	}
	
	console.log(`Eliminando solicitud ${id}...`);
	
	fetch(`/api/solicitudes/${id}/eliminar/`, {
		method: 'DELETE',
		headers: {
			'X-CSRFToken': obtenerTokenCSRF()
		}
	})
	.then(response => {
		if (!response.ok) {
			throw new Error(`HTTP ${response.status}: ${response.statusText}`);
		}
		return response.json();
	})
	.then(data => {
		if (data.success) {
			console.log(`Solicitud ${id} eliminada exitosamente`);
			mostrarMensaje('✓ Solicitud eliminada correctamente');
			cargarSolicitudes();
		} else {
			console.warn(`Error al eliminar solicitud ${id}:`, data.error);
			mostrarMensaje(`Error: ${data.error || 'No se pudo eliminar'}`, 'error');
		}
	})
	.catch(error => {
		console.error(`Error en eliminarSolicitudServidor para ID ${id}:`, error);
		const mensajeError = error.message.includes('HTTP')
			? `Error del servidor: ${error.message}`
			: 'No se pudo conectar con el servidor';
		mostrarMensaje(mensajeError, 'error');
	});
}

// ============================================================================
// EDICIÓN DE SOLICITUDES
// ============================================================================

/**
 * Carga una solicitud en el formulario para editar.
 * Busca los IDs correspondientes en las listas para cargar correctamente.
 * @param {number} id - ID de la solicitud.
 */
function editarSolicitud(id) {
	const solicitud = solicitudes.find(s => s.id === id);
	if (!solicitud) {
		console.error('Solicitud no encontrada con ID:', id);
		mostrarMensaje('Error: Solicitud no encontrada', 'error');
		return;
	}
	
	editandoId = id;
	
	// Cambiar el tipo de solicitud
	try {
		document.querySelector(`input[value="${solicitud.tipo}"]`).checked = true;
		mostrarInterfaz();

		switch (solicitud.tipo) {
			case CONFIG.TIPO_MATERIAL:
				const bodegaMat = document.getElementById('bodega_material');
				const material = document.getElementById('material');
				
				if (!bodegaMat || !material) {
					throw new Error('Elementos del formulario no encontrados');
				}
				
				// Buscar el option con el nombre correcto
				Array.from(bodegaMat.options).forEach(option => {
					if (option.textContent === solicitud.bodega__nombre) {
						bodegaMat.value = option.value;
					}
				});
				
				Array.from(material.options).forEach(option => {
					if (option.textContent === solicitud.material__nombre) {
						material.value = option.value;
					}
				});
				
				document.getElementById('cantidad_material').value = solicitud.cantidad || CONFIG.CANTIDAD_DEFECTO;
				break;
				
			case CONFIG.TIPO_HERRAMIENTA:
				const bodegaHerr = document.getElementById('bodega_herramienta');
				const herramienta = document.getElementById('herramienta');
				const variante = document.getElementById('variante');
				
				if (!bodegaHerr || !herramienta || !variante) {
					throw new Error('Elementos del formulario no encontrados');
				}
				
				Array.from(bodegaHerr.options).forEach(option => {
					if (option.textContent === solicitud.bodega__nombre) {
						bodegaHerr.value = option.value;
					}
				});
				
				Array.from(herramienta.options).forEach(option => {
					if (option.textContent === solicitud.herramienta__nombre) {
						herramienta.value = option.value;
					}
				});
				
				document.getElementById('cantidad_herramienta').value = solicitud.cantidad || CONFIG.CANTIDAD_DEFECTO;
				variante.value = solicitud.variante || '';
				break;
				
			case CONFIG.TIPO_BODEGA:
				const bodegaInfo = document.getElementById('bodega_info');
				const detalleBodega = document.getElementById('detalle_bodega');
				const descripcionBodega = document.getElementById('descripcion_bodega');
				
				if (!bodegaInfo || !detalleBodega || !descripcionBodega) {
					throw new Error('Elementos del formulario no encontrados');
				}
				
				Array.from(bodegaInfo.options).forEach(option => {
					if (option.textContent === solicitud.bodega__nombre) {
						bodegaInfo.value = option.value;
					}
				});
				
				detalleBodega.value = solicitud.detalle_bodega || '';
				descripcionBodega.value = solicitud.descripcion || '';
				break;
		}
		
		console.log(`Solicitud ${id} cargada para edición`);
	} catch (error) {
		console.error('Error al cargar datos para editar:', error);
		mostrarMensaje('Error al cargar la solicitud', 'error');
		editandoId = null;
		return;
	}
	
	window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ============================================================================
// ACTUALIZACIÓN DE TABLA
// ============================================================================

/**
 * Actualiza la tabla de solicitudes con los datos actuales.
 * Valida que todos los datos requeridos estén presentes.
 */
function actualizarTabla() {
	if (!Array.isArray(solicitudes) || solicitudes.length === 0) {
		DOM.tablaCuerpo.innerHTML = `
			<tr>
				<td colspan="6" style="text-align:center; color:#999; padding: 30px;">
					📭 No hay solicitudes registradas.
				</td>
			</tr>
		`;
		return;
	}

	DOM.tablaCuerpo.innerHTML = '';
	
	solicitudes.forEach(sol => {
		try {
			const fila = document.createElement('tr');
			let tipoEmoji = CONFIG.EMOJIS[sol.tipo] || '❓';
			let detalles = '';
			let cantidad = '-';
			
			// Validar datos requeridos
			if (!sol.bodega__nombre) {
				console.warn(`Solicitud ${sol.id} sin nombre de bodega`);
				return;
			}
			
			// Determinar detalles según tipo
			if (sol.tipo === CONFIG.TIPO_MATERIAL) {
				detalles = sol.material__nombre || 'Material desconocido';
				cantidad = sol.cantidad || CONFIG.CANTIDAD_DEFECTO;
			} else if (sol.tipo === CONFIG.TIPO_HERRAMIENTA) {
				const variante = sol.variante === 'electrica' ? '⚡' : '🔨';
				detalles = `${sol.herramienta__nombre || 'Herramienta'} (${variante})`;
				cantidad = sol.cantidad || CONFIG.CANTIDAD_DEFECTO;
			} else if (sol.tipo === CONFIG.TIPO_BODEGA) {
				detalles = `${sol.detalle_bodega || 'Solicitud'}${sol.descripcion ? ' - ' + sol.descripcion : ''}`;
			}
			
			const fechaFormato = formatearFecha(sol.fecha_creacion);
			
			fila.innerHTML = `
				<td>${tipoEmoji} ${sol.tipo.charAt(0).toUpperCase() + sol.tipo.slice(1)}</td>
				<td>${sol.bodega__nombre}</td>
				<td>${detalles}</td>
				<td>${cantidad}</td>
				<td>${fechaFormato}</td>
				<td>
					<div class="acciones">
						<button class="btn-editar" onclick="editarSolicitud(${sol.id})" title="Editar">
							Editar
						</button>
						<button class="btn-eliminar" onclick="eliminarSolicitudServidor(${sol.id})" title="Eliminar">
							Eliminar
						</button>
					</div>
				</td>
			`;
			DOM.tablaCuerpo.appendChild(fila);
		} catch (error) {
			console.error(`Error al renderizar solicitud ${sol.id}:`, error);
		}
	});
}

// ============================================================================
// EVENT LISTENERS
// ============================================================================

// Cambio de interfaz
DOM.tipoRadios.forEach(radio => {
	radio.addEventListener('change', mostrarInterfaz);
});

// Envío del formulario
DOM.formulario.addEventListener('submit', function(e) {
	e.preventDefault();
	
	try {
		const datos = recopilarDatos();
		
		if (editandoId) {
			actualizarSolicitudServidor(editandoId, datos);
		} else {
			crearSolicitudServidor(datos);
		}
	} catch (error) {
		// El error ya fue mostrado por recopilarDatos()
		console.error('Error al procesar formulario:', error);
	}
});

// ============================================================================
// INICIALIZACIÓN
// ============================================================================

document.addEventListener('DOMContentLoaded', function() {
	try {
		mostrarInterfaz();
		cargarSolicitudes();
		console.log('Sistema de solicitudes inicializado correctamente');
	} catch (error) {
		console.error('Error en la inicialización:', error);
		mostrarMensaje('Error al inicializar el sistema', 'error');
	}
});
