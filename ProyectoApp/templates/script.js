// Array para almacenar solicitudes
let solicitudes = [];
let editandoId = null;

// Obtener token CSRF
function obtenerTokenCSRF() {
    return document.querySelector('[name=csrfmiddlewaretoken]').value;
}

// Referencias a elementos
const tipoSelect = document.getElementById('tipo_solicitud');
const interfazMaterial = document.getElementById('interfaz-material');
const interfazHerramienta = document.getElementById('interfaz-herramienta');
const formulario = document.getElementById('formularioSolicitud');
const tablaCuerpo = document.getElementById('tablaSolicitudes');
const mensajeExito = document.getElementById('mensajeExito');

// Mostrar/ocultar interfaces según tipo
tipoSelect.addEventListener('change', mostrarInterfaz);

function mostrarInterfaz() {
    const tipo = tipoSelect.value;
    if (tipo === 'material') {
        interfazMaterial.style.display = 'block';
        interfazHerramienta.style.display = 'none';
    } else {
        interfazMaterial.style.display = 'none';
        interfazHerramienta.style.display = 'block';
    }
}

// Manejar envío del formulario
formulario.addEventListener('submit', function(e) {
    e.preventDefault();
    
    const tipo = tipoSelect.value;
    const datos = {
        tipo: tipo
    };

    if (tipo === 'material') {
        datos.bodega = document.getElementById('bodega').value;
        datos.material = document.getElementById('material').value;
        datos.cantidad = parseInt(document.getElementById('cantidad_material').value) || 1;
    } else {
        datos.bodega = document.getElementById('bodega_h').value;
        datos.herramienta = document.getElementById('herramienta').value;
        datos.variante = document.getElementById('variante').value;
    }

    if (editandoId) {
        // Actualizar solicitud existente
        actualizarSolicitudServidor(editandoId, datos);
    } else {
        // Crear nueva solicitud
        crearSolicitudServidor(datos);
    }
});

// Crear solicitud en el servidor
function crearSolicitudServidor(datos) {
    fetch('/api/solicitudes/crear/', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': obtenerTokenCSRF()
        },
        body: JSON.stringify(datos)
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            mostrarMensaje('Solicitud agregada correctamente');
            formulario.reset();
            document.getElementById('cantidad_material').value = '1';
            editandoId = null;
            mostrarInterfaz();
            cargarSolicitudes();
        } else {
            mostrarMensaje('Error: ' + data.error, 'error');
        }
    })
    .catch(error => {
        console.error('Error:', error);
        mostrarMensaje('Error al crear la solicitud', 'error');
    });
}

// Cargar solicitudes desde el servidor
function cargarSolicitudes() {
    fetch('/api/solicitudes/')
    .then(response => response.json())
    .then(data => {
        solicitudes = data;
        actualizarTabla();
    })
    .catch(error => console.error('Error:', error));
}

// Actualizar tabla de solicitudes
function actualizarTabla() {
    if (solicitudes.length === 0) {
        tablaCuerpo.innerHTML = '<tr><td colspan="6" style="text-align:center; color:#666;">No hay solicitudes registradas.</td></tr>';
        return;
    }

    tablaCuerpo.innerHTML = '';
    solicitudes.forEach(sol => {
        const fila = document.createElement('tr');
        const material = sol.tipo === 'material' ? sol.material__nombre : '-';
        const herramienta = sol.tipo === 'herramienta' ? sol.herramienta__nombre : '-';
        const cantidad = sol.tipo === 'material' ? sol.cantidad : '-';
        const variante = sol.tipo === 'herramienta' ? sol.variante : '-';
        
        fila.innerHTML = `
            <td>${sol.bodega__nombre}</td>
            <td>${material}</td>
            <td>${cantidad}</td>
            <td>${herramienta}</td>
            <td>${variante}</td>
            <td>
                <div class="acciones">
                    <button class="btn-editar" onclick="editarSolicitud(${sol.id})">Editar</button>
                    <button class="btn-eliminar" onclick="eliminarSolicitudServidor(${sol.id})">Eliminar</button>
                </div>
            </td>
        `;
        tablaCuerpo.appendChild(fila);
    });
}

// Editar solicitud
function editarSolicitud(id) {
    const solicitud = solicitudes.find(s => s.id === id);
    if (!solicitud) return;
    
    editandoId = id;

    tipoSelect.value = solicitud.tipo;
    mostrarInterfaz();

    if (solicitud.tipo === 'material') {
        document.getElementById('bodega').value = solicitud.bodega__nombre;
        document.getElementById('material').value = solicitud.material__nombre;
        document.getElementById('cantidad_material').value = solicitud.cantidad;
    } else {
        document.getElementById('bodega_h').value = solicitud.bodega__nombre;
        document.getElementById('herramienta').value = solicitud.herramienta__nombre;
        document.getElementById('variante').value = solicitud.variante;
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Actualizar solicitud en el servidor
function actualizarSolicitudServidor(id, datos) {
    fetch(`/api/solicitudes/${id}/actualizar/`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': obtenerTokenCSRF()
        },
        body: JSON.stringify(datos)
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            mostrarMensaje('Solicitud actualizada correctamente');
            formulario.reset();
            document.getElementById('cantidad_material').value = '1';
            editandoId = null;
            mostrarInterfaz();
            cargarSolicitudes();
        } else {
            mostrarMensaje('Error: ' + data.error, 'error');
        }
    })
    .catch(error => {
        console.error('Error:', error);
        mostrarMensaje('Error al actualizar la solicitud', 'error');
    });
}

// Eliminar solicitud en el servidor
function eliminarSolicitudServidor(id) {
    if (confirm('¿Estás seguro de eliminar esta solicitud?')) {
        fetch(`/api/solicitudes/${id}/eliminar/`, {
            method: 'DELETE',
            headers: {
                'X-CSRFToken': obtenerTokenCSRF()
            }
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                mostrarMensaje('Solicitud eliminada correctamente');
                cargarSolicitudes();
            } else {
                mostrarMensaje('Error: ' + data.error, 'error');
            }
        })
        .catch(error => {
            console.error('Error:', error);
            mostrarMensaje('Error al eliminar la solicitud', 'error');
        });
    }
}

// Mostrar mensaje de éxito
function mostrarMensaje(texto, tipo = 'success') {
    mensajeExito.textContent = texto;
    mensajeExito.style.display = 'block';
    mensajeExito.style.color = tipo === 'error' ? '#d32f2f' : '#388e3c';
    setTimeout(() => {
        mensajeExito.style.display = 'none';
    }, 3000);
}

// Inicializar
document.addEventListener('DOMContentLoaded', function() {
    mostrarInterfaz();
    cargarSolicitudes();
});