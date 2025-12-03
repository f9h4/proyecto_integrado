# GUÍA DE CONTRIBUCIÓN Y ESTÁNDARES DE CÓDIGO

**Proyecto:** Sistema de Gestión de Solicitudes de Materiales  
**Versión:** 2.0  
**Última Actualización:** 13 de Noviembre de 2025

---

## 1. Antes de Comenzar

### 1.1 Verificar que el Proyecto Funciona

```bash
# Verificar setup de Django
python manage.py check

# Cargar datos de prueba si es necesario
python manage.py loaddata fixtures.json

# Ejecutar servidor localmente
python manage.py runserver
```

### 1.2 Familiarizarse con la Estructura

```
ProyectoEV/
├── ProyectoApp/
│   ├── models.py          # Modelos de datos con docstrings
│   ├── views.py           # Vistas API con logging
│   ├── admin.py           # Admin personalizado con badges
│   ├── urls.py            # Rutas API
│   ├── static/
│   │   ├── script.js      # JavaScript modular
│   │   └── styles.css     # Estilos organizados
│   └── templates/
│       └── index.html     # Plantilla principal
├── MEJORES_PRACTICAS_CODIGO.md
├── PLAN_DE_PRUEBAS.md
└── manage.py
```

---

## 2. Estándares Python

### 2.1 Estilo de Código

- **PEP 8:** Seguir guía de estilo oficial
- **Indentación:** 4 espacios (no tabs)
- **Línea máxima:** 100 caracteres
- **Importes:** Ordenar alfabéticamente

```python
# ✅ CORRECTO
import json
import logging
from typing import Dict, Any

from django.http import JsonResponse
from django.shortcuts import get_object_or_404

from .models import Solicitud

# ❌ INCORRECTO
import logging, json
from .models import *
import django
```

### 2.2 Nombres de Variables y Funciones

```python
# ✅ CORRECTO - Descriptivo y snake_case
numero_de_solicitudes = 5
def crear_solicitud_material():
    pass

# ❌ INCORRECTO
n = 5
def crearSolicitudMaterial():
    pass
```

### 2.3 Docstrings

**Formato:** Google style docstrings

```python
def crear_solicitud(request: HttpRequest, solicitud_id: int) -> JsonResponse:
    """Crea una nueva solicitud en el sistema.
    
    Valida los datos ingresados y almacena en la base de datos.
    Se registra el evento en logs automáticamente.
    
    Args:
        request: Objeto HttpRequest con JSON body.
        solicitud_id: ID de la solicitud a asociar.
        
    Returns:
        JsonResponse: Respuesta con éxito/error y datos.
        
    Raises:
        Solicitud.DoesNotExist: Si la solicitud no existe.
        json.JSONDecodeError: Si el JSON es inválido.
        
    Example:
        >>> crear_solicitud(request, 1)
        {'success': True, 'id': 1}
    """
```

### 2.4 Type Hints

```python
from typing import Dict, Any, Optional, List

# ✅ CORRECTO
def procesar_datos(datos: Dict[str, Any]) -> Optional[str]:
    """Procesa datos y retorna resultado."""
    pass

def obtener_solicitudes() -> List[Solicitud]:
    """Retorna lista de solicitudes."""
    pass

# ❌ INCORRECTO
def procesar_datos(datos):
    pass
```

### 2.5 Constantes

```python
# ✅ CORRECTO - MAYÚSCULAS y agrupadas
TIPO_SOLICITUD_MATERIAL = 'material'
TIPO_SOLICITUD_HERRAMIENTA = 'herramienta'
CANTIDAD_DEFECTO = 1
TIMEOUT_SEGUNDOS = 30

# ❌ INCORRECTO
tipo = 'material'
cantidad = 1
```

---

## 3. Estándares Django

### 3.1 Modelos

```python
class Solicitud(models.Model):
    """Docstring de clase."""
    
    # Constantes
    TIPO_CHOICES = [
        ('material', 'Material'),
        ('herramienta', 'Herramienta'),
    ]
    
    # Campos
    tipo = models.CharField(
        max_length=20,
        choices=TIPO_CHOICES,
        db_index=True
    )
    bodega = models.ForeignKey(
        Bodega,
        on_delete=models.CASCADE,
        related_name='solicitudes'
    )
    
    class Meta:
        verbose_name = "Solicitud"
        verbose_name_plural = "Solicitudes"
        ordering = ['-fecha_creacion']
        indexes = [
            models.Index(fields=['tipo', '-fecha_creacion']),
        ]
    
    def __str__(self) -> str:
        """Retorna representación legible."""
        return f"Solicitud {self.id}"
```

### 3.2 Vistas

```python
@require_http_methods(["POST"])
@transaction.atomic
def crear_solicitud(request: HttpRequest) -> JsonResponse:
    """Crea una nueva solicitud."""
    
    try:
        data = json.loads(request.body)
        
        # Validación
        if not data.get('bodega'):
            return JsonResponse(
                {'error': 'Bodega requerida'},
                status=400
            )
        
        # Procesamiento
        solicitud = Solicitud.objects.create(**data)
        logger.info(f"Solicitud {solicitud.id} creada")
        
        return JsonResponse({
            'success': True,
            'id': solicitud.id
        })
        
    except json.JSONDecodeError:
        logger.error("JSON inválido en crear_solicitud")
        return JsonResponse(
            {'error': 'JSON inválido'},
            status=400
        )
    except Exception as e:
        logger.error(f"Error: {str(e)}")
        return JsonResponse(
            {'error': str(e)},
            status=500
        )
```

### 3.3 Admin

```python
@admin.register(Solicitud)
class SolicitudAdmin(admin.ModelAdmin):
    """Administración de solicitudes."""
    
    list_display = ('id', 'tipo', 'bodega', 'fecha_creacion')
    list_filter = ('tipo', 'bodega')
    search_fields = ('bodega__nombre',)
    readonly_fields = ('fecha_creacion',)
    
    fieldsets = (
        ('General', {
            'fields': ('tipo', 'bodega')
        }),
        ('Detalles', {
            'fields': ('descripcion',)
        }),
    )
```

---

## 4. Estándares JavaScript

### 4.1 Estilo de Código

- **Indentación:** 4 espacios o tabs (mantener consistencia)
- **Semicolons:** Siempre usar punto y coma
- **Comillas:** Usar comillas simples
- **Línea máxima:** 100 caracteres

```javascript
// ✅ CORRECTO
const CONFIG = {
	API_URL: '/api/solicitudes/',
	TIMEOUT: 5000
};

function procesarDatos(datos) {
	console.log('Procesando', datos);
	return datos.map(d => d.id);
}

// ❌ INCORRECTO
const config = {API_URL: "/api/solicitudes/"}
function procesarDatos(datos){console.log(datos)}
```

### 4.2 Nombres Descriptivos

```javascript
// ✅ CORRECTO
const usuarioActivo = true;
function obtenerSolicitudesActivas() { }
const CANTIDAD_MAXIMA_RETENTO = 3;

// ❌ INCORRECTO
const activo = true;
function getData() { }
const max = 3;
```

### 4.3 JSDoc

```javascript
/**
 * Obtiene todas las solicitudes del servidor.
 * 
 * Realiza una petición GET al endpoint de solicitudes
 * y actualiza la tabla con los resultados.
 * 
 * @returns {Promise<void>} Promesa que se resuelve cuando
 *                          las solicitudes se cargan y muestran.
 * @throws {Error} Si hay error en la petición.
 * 
 * @example
 * // Cargar solicitudes al inicio
 * cargarSolicitudes();
 */
async function cargarSolicitudes() {
	try {
		const respuesta = await fetch('/api/solicitudes/');
		const datos = await respuesta.json();
		actualizarTabla(datos);
	} catch (error) {
		console.error('Error:', error);
		mostrarMensaje('Error al cargar', 'error');
	}
}
```

### 4.4 Error Handling

```javascript
// ✅ CORRECTO
try {
	const datos = JSON.parse(respuesta);
	procesar(datos);
} catch (error) {
	console.error('Error al parsear JSON:', error);
	mostrarMensaje('Datos inválidos', 'error');
}

// ❌ INCORRECTO
const datos = JSON.parse(respuesta); // Puede fallar
```

### 4.5 Async/Await

```javascript
// ✅ CORRECTO - Moderno
async function crearSolicitud(datos) {
	try {
		const respuesta = await fetch('/api/solicitudes/', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(datos)
		});
		return await respuesta.json();
	} catch (error) {
		console.error('Error:', error);
	}
}

// ⚠️ Aceptable pero menos legible
function crearSolicitud(datos) {
	return fetch('/api/solicitudes/', { /* ... */ })
		.then(r => r.json())
		.catch(e => console.error(e));
}
```

---

## 5. Testing

### 5.1 Pruebas Unitarias - Python

```python
# tests/test_models.py
from django.test import TestCase
from ProyectoApp.models import Bodega, Solicitud

class BodegaTestCase(TestCase):
    """Pruebas para el modelo Bodega."""
    
    def setUp(self):
        """Configuración antes de cada prueba."""
        self.bodega = Bodega.objects.create(
            nombre='Bodega Principal',
            direccion='Calle 123'
        )
    
    def test_bodega_creada(self):
        """Verifica que la bodega se crea correctamente."""
        self.assertEqual(self.bodega.nombre, 'Bodega Principal')
        self.assertEqual(str(self.bodega), 'Bodega Principal')
    
    def test_bodega_str(self):
        """Verifica la representación de string."""
        self.assertEqual(str(self.bodega), 'Bodega Principal')
```

### 5.2 Pruebas de Vistas

```python
# tests/test_views.py
from django.test import Client, TestCase
import json

class SolicitudViewTestCase(TestCase):
    """Pruebas para vistas de solicitudes."""
    
    def setUp(self):
        self.client = Client()
        # Crear datos de prueba
    
    def test_crear_solicitud(self):
        """Prueba creación de solicitud."""
        respuesta = self.client.post(
            '/api/solicitudes/crear/',
            json.dumps({'tipo': 'material', 'bodega': 1}),
            content_type='application/json'
        )
        self.assertEqual(respuesta.status_code, 200)
        data = json.loads(respuesta.content)
        self.assertTrue(data['success'])
```

### 5.3 Ejecutar Pruebas

```bash
# Todas las pruebas
pytest

# Con cobertura
pytest --cov=ProyectoApp --cov-report=html

# Pruebas específicas
pytest tests/test_models.py::BodegaTestCase::test_bodega_creada
```

---

## 6. Commits y Mensajes

### 6.1 Formato de Commit

```
<tipo>(<alcance>): <mensaje corto>

<descripción detallada si es necesario>

<referencias a issues si aplica>
```

### 6.2 Tipos de Commit

- **feat:** Nueva funcionalidad
- **fix:** Corrección de bug
- **docs:** Cambios en documentación
- **style:** Cambios de formato/linting
- **refactor:** Refactorización de código
- **test:** Agregar/actualizar pruebas
- **perf:** Mejoras de rendimiento
- **chore:** Tareas de mantenimiento

### 6.3 Ejemplos

```bash
# ✅ CORRECTO
git commit -m "feat(solicitudes): agregar filtro por fecha"
git commit -m "fix(admin): corregir visualización de tabla"
git commit -m "docs(api): actualizar documentación de endpoints"

# ❌ INCORRECTO
git commit -m "cambios"
git commit -m "WIP"
git commit -m "arreglé todo"
```

---

## 7. Code Review Checklist

Antes de hacer push:

- [ ] Código sigue PEP 8 (Python) o Airbnb (JavaScript)
- [ ] Docstrings en todas las funciones públicas
- [ ] Type hints en Python
- [ ] JSDoc en JavaScript
- [ ] Sin hardcoding de valores
- [ ] Manejo exhaustivo de errores
- [ ] Logging en operaciones importantes
- [ ] Pruebas unitarias para nuevas funciones
- [ ] Sin console.log() en producción
- [ ] Variables/funciones con nombres descriptivos
- [ ] Código DRY (Don't Repeat Yourself)
- [ ] Funciones con responsabilidad única

---

## 8. Workflow de Desarrollo

### 8.1 Crear Feature

```bash
# 1. Actualizar rama principal
git checkout develop
git pull origin develop

# 2. Crear rama de feature
git checkout -b feature/nombre-funcionalidad

# 3. Realizar cambios
# ... editar archivos ...

# 4. Verificar calidad
python manage.py check
pytest
flake8 ProyectoApp/
pylint ProyectoApp/

# 5. Commit
git add .
git commit -m "feat(module): descripción del cambio"

# 6. Push
git push origin feature/nombre-funcionalidad
```

### 8.2 Pull Request

1. Crear PR en GitHub/GitLab
2. Completar descripción con:
   - Qué cambia
   - Por qué cambia
   - Cómo probar
3. Esperar aprobación de al menos 1 revisor
4. Resolver conflictos si hay
5. Hacer merge

---

## 9. Troubleshooting Común

### Problema: Errores de formato

```bash
# Solución: Usar black para formatear automáticamente
black ProyectoApp/
isort ProyectoApp/
```

### Problema: Migraciones faltantes

```bash
# Solución: Crear y aplicar migraciones
python manage.py makemigrations
python manage.py migrate
```

### Problema: JavaScript no se actualiza

```bash
# Solución: Limpiar caché del navegador
# Ctrl+Shift+Delete en Chrome
# Cmd+Shift+Delete en Firefox
# Ctrl+H en Edge
```

---

## 10. Recursos Útiles

### Documentación
- [PEP 8 Style Guide](https://www.python.org/dev/peps/pep-0008/)
- [Django Documentation](https://docs.djangoproject.com/)
- [MDN JavaScript Guide](https://developer.mozilla.org/es/docs/Web/JavaScript)

### Herramientas
- [Black Code Formatter](https://github.com/psf/black)
- [Pylint](https://www.pylint.org/)
- [ESLint](https://eslint.org/)
- [Pytest](https://pytest.org/)

---

**Última Actualización:** 13 de Noviembre de 2025  
**Mantenedor:** Equipo de Desarrollo
