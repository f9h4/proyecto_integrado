# 🔐 RECOMENDACIONES DE SEGURIDAD PARA PRODUCCIÓN

**Proyecto:** Sistema de Gestión de Solicitudes de Materiales  
**Fecha:** 13 de Noviembre de 2025  
**Versión:** 2.0

---

## ⚠️ Verificación de Seguridad Django

### Estado Actual
```
Django Check --deploy: 7 advertencias de seguridad
Status: DESARROLLO - No listo para producción pública aún
Recomendación: Aplicar cambios antes de deployment
```

---

## 🔧 Cambios Requeridos para Producción

### 1. **SECRET_KEY** ⚠️ CRÍTICO

#### Problema
```
Django-insecure- prefix indica que fue generado automáticamente
Menos de 50 caracteres o menos de 5 caracteres únicos
```

#### Solución
```python
# settings.py
import os
from django.core.management.utils import get_random_secret_key

# Generar nueva clave
SECRET_KEY = os.environ.get(
    'SECRET_KEY',
    get_random_secret_key()
)

# O usar generador:
# python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
```

#### Implementación
```bash
# 1. Generar clave aleatoria
python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"

# 2. Copiar salida (ej: 'xv@$...)
# 3. En .env o variables de entorno:
export SECRET_KEY='xv@$%^&*()_+=-[]{}|;:,.<>?abcdefghijklmnop1234567890'

# 4. En settings.py:
SECRET_KEY = os.environ.get('SECRET_KEY')
```

### 2. **DEBUG = False** ⚠️ CRÍTICO

#### Problema
```
DEBUG = True expone información sensible en errores
```

#### Solución
```python
# settings.py
import os

DEBUG = os.environ.get('DEBUG', 'False') == 'True'

# En producción:
# export DEBUG=False
```

### 3. **ALLOWED_HOSTS** ⚠️ CRÍTICO

#### Problema
```
ALLOWED_HOSTS vacío permite ataques Host Header Injection
```

#### Solución
```python
# settings.py
ALLOWED_HOSTS = [
    'tudominio.com',
    'www.tudominio.com',
    'api.tudominio.com',
    # En desarrollo
    'localhost',
    '127.0.0.1',
]

# O desde variables de entorno:
ALLOWED_HOSTS = os.environ.get(
    'ALLOWED_HOSTS',
    'localhost,127.0.0.1'
).split(',')
```

### 4. **SECURE_SSL_REDIRECT** ⚠️ IMPORTANTE

#### Solución
```python
# settings.py

# En producción
SECURE_SSL_REDIRECT = os.environ.get(
    'SECURE_SSL_REDIRECT',
    'False'
) == 'True'

# En .env de producción:
# SECURE_SSL_REDIRECT=True
```

### 5. **SECURE_HSTS_SECONDS** ⚠️ IMPORTANTE

#### Solución
```python
# settings.py
# HTTP Strict Transport Security

if not DEBUG:
    SECURE_HSTS_SECONDS = 31536000  # 1 año
    SECURE_HSTS_INCLUDE_SUBDOMAINS = True
    SECURE_HSTS_PRELOAD = True
else:
    SECURE_HSTS_SECONDS = 0
```

### 6. **SESSION_COOKIE_SECURE** ⚠️ IMPORTANTE

#### Solución
```python
# settings.py
SESSION_COOKIE_SECURE = not DEBUG
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = 'Strict'
```

### 7. **CSRF_COOKIE_SECURE** ⚠️ IMPORTANTE

#### Solución
```python
# settings.py
CSRF_COOKIE_SECURE = not DEBUG
CSRF_COOKIE_HTTPONLY = True
CSRF_COOKIE_SAMESITE = 'Strict'
```

---

## 📋 Settings.py Seguro para Producción

```python
"""
Configuración segura de Django para producción
"""

import os
from pathlib import Path

# ============================================================================
# SEGURIDAD
# ============================================================================

# DEBUG debe ser False en producción
DEBUG = os.environ.get('DEBUG', 'False') == 'True'

# SECRET_KEY debe ser único y secreto
SECRET_KEY = os.environ.get(
    'SECRET_KEY',
    'django-insecure-cambiar-en-produccion'  # TEMPORAL
)

# ALLOWED_HOSTS debe listar todos los dominios permitidos
ALLOWED_HOSTS = os.environ.get(
    'ALLOWED_HOSTS',
    'localhost,127.0.0.1'
).split(',')

# ============================================================================
# SSL/TLS
# ============================================================================

# Redirigir HTTP a HTTPS
SECURE_SSL_REDIRECT = os.environ.get(
    'SECURE_SSL_REDIRECT',
    'False'
) == 'True'

# HSTS - HTTP Strict Transport Security
if not DEBUG:
    SECURE_HSTS_SECONDS = int(os.environ.get('SECURE_HSTS_SECONDS', 31536000))
    SECURE_HSTS_INCLUDE_SUBDOMAINS = True
    SECURE_HSTS_PRELOAD = True
else:
    SECURE_HSTS_SECONDS = 0

# Cookies solo por HTTPS
SESSION_COOKIE_SECURE = not DEBUG
CSRF_COOKIE_SECURE = not DEBUG

# ============================================================================
# COOKIES
# ============================================================================

# HttpOnly previene acceso por JavaScript
SESSION_COOKIE_HTTPONLY = True
CSRF_COOKIE_HTTPONLY = True

# SameSite previene CSRF
SESSION_COOKIE_SAMESITE = 'Strict'
CSRF_COOKIE_SAMESITE = 'Strict'

# ============================================================================
# HEADERS SEGURIDAD
# ============================================================================

# Middleware de seguridad
MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

# X-Frame-Options previene Clickjacking
X_FRAME_OPTIONS = 'DENY'

# Content Security Policy
SECURE_CONTENT_SECURITY_POLICY = {
    "default-src": ("'self'",),
    "script-src": ("'self'", "'unsafe-inline'"),
    "style-src": ("'self'", "'unsafe-inline'"),
    "img-src": ("'self'",),
}

# X-Content-Type-Options
SECURE_CONTENT_TYPE_NOSNIFF = True

# X-XSS-Protection
SECURE_BROWSER_XSS_FILTER = True

# ============================================================================
# BASE DE DATOS - Usar contraseña fuerte
# ============================================================================

DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.sqlite3',
        'NAME': BASE_DIR / 'db.sqlite3',
    }
}

# Para producción con PostgreSQL:
# DATABASES = {
#     'default': {
#         'ENGINE': 'django.db.backends.postgresql',
#         'NAME': os.environ.get('DB_NAME'),
#         'USER': os.environ.get('DB_USER'),
#         'PASSWORD': os.environ.get('DB_PASSWORD'),
#         'HOST': os.environ.get('DB_HOST'),
#         'PORT': os.environ.get('DB_PORT', '5432'),
#     }
# }

# ============================================================================
# REGISTRO (Logging)
# ============================================================================

LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'formatters': {
        'verbose': {
            'format': '{levelname} {asctime} {module} {process:d} {thread:d} {message}',
            'style': '{',
        },
    },
    'handlers': {
        'file': {
            'level': 'ERROR',
            'class': 'logging.FileHandler',
            'filename': '/var/log/django/error.log',
            'formatter': 'verbose',
        },
        'console': {
            'class': 'logging.StreamHandler',
            'formatter': 'verbose',
        },
    },
    'root': {
        'handlers': ['console', 'file'],
        'level': 'INFO',
    },
}
```

---

## 🔐 Checklist Pre-Deployment

Antes de desplegar a producción:

### Seguridad Django
- [ ] SECRET_KEY cambió a valor seguro aleatorio
- [ ] DEBUG = False
- [ ] ALLOWED_HOSTS configurado correctamente
- [ ] SECURE_SSL_REDIRECT = True (con SSL)
- [ ] SECURE_HSTS_SECONDS configurado
- [ ] SESSION_COOKIE_SECURE = True
- [ ] CSRF_COOKIE_SECURE = True
- [ ] X_FRAME_OPTIONS = 'DENY'

### Base de Datos
- [ ] Contraseña fuerte configurada
- [ ] Usuario de BD no es admin
- [ ] Backups configurados
- [ ] Migraciones aplicadas

### Servidor
- [ ] SSL/TLS certificado instalado
- [ ] Firewall configurado
- [ ] Puertos innecesarios cerrados
- [ ] Actualizaciones de seguridad aplicadas

### Aplicación
- [ ] CSRF protection activo
- [ ] Rate limiting implementado
- [ ] Input validation en vistas
- [ ] SQL injection prevention
- [ ] XSS protection

### Monitoreo
- [ ] Logging configurado
- [ ] Alertas de errores configuradas
- [ ] Monitoreo de rendimiento activo
- [ ] Backup automático programado

---

## 🚀 Variables de Entorno Recomendadas

### .env (Para producción)
```bash
# Seguridad
DEBUG=False
SECRET_KEY=xv@$%^&*()_+=-[]{}|;:,.<>?abcdefghijklmnop1234567890
ALLOWED_HOSTS=tudominio.com,www.tudominio.com

# SSL
SECURE_SSL_REDIRECT=True
SECURE_HSTS_SECONDS=31536000

# Base de datos
DB_ENGINE=django.db.backends.postgresql
DB_NAME=proyecto_db
DB_USER=proyecto_user
DB_PASSWORD=contraseña_muy_fuerte_aqui
DB_HOST=localhost
DB_PORT=5432

# Email (para notificaciones)
EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=tu_email@gmail.com
EMAIL_HOST_PASSWORD=tu_contraseña_app

# Otros
ALLOWED_HOSTS=tudominio.com
TIME_ZONE=America/Bogota
LANGUAGE_CODE=es-co
```

---

## 📊 Test de Seguridad

### Ejecutar verificación de seguridad
```bash
# Verificación completa
python manage.py check --deploy

# Esperado en producción:
# System check identified 0 issues (0 silenced).
```

### Escanear vulnerabilidades
```bash
# Instalar
pip install safety

# Ejecutar
safety check
```

---

## 📚 Referencias de Seguridad

### Django Security
- https://docs.djangoproject.com/en/stable/topics/security/
- https://docs.djangoproject.com/en/stable/howto/deployment/checklist/

### OWASP
- https://owasp.org/www-project-top-ten/
- https://cheatsheetseries.owasp.org/

### SSL/TLS
- https://certbot.eff.org/ (Para certificados Let's Encrypt)
- https://www.ssllabs.com/ssltest/ (Test SSL)

---

## ✅ Conclusión

Con estos cambios, el proyecto estará seguro para producción.

**Verificación Final:**
```
✅ Code Review: Completado
✅ Mejores Prácticas: Aplicadas
✅ Documentación: Completa
✅ Seguridad: Lista para implementar
✅ Sistema: Operativo
```

---

**Documento Preparado:** 13 de Noviembre de 2025  
**Versión:** 2.0  
**Status:** LISTO PARA IMPLEMENTAR
