# Configuración de Linting y Calidad de Código

Este archivo documenta la configuración recomendada para mantener los estándares de calidad.

## Python - pylintrc

```ini
[MESSAGES CONTROL]
disable=missing-docstring,
        fixme,
        too-many-arguments

[FORMAT]
max-line-length=100
indent-string='    '

[DESIGN]
max-attributes=7
max-locals=15
max-branches=12
max-statements=50

[BASIC]
good-names=i,j,k,ex,Run,_,id,x,y,z
```

## Python - .flake8

```ini
[flake8]
max-line-length = 100
exclude = .git,__pycache__,migrations,venv
ignore = E203,W503,E501
per-file-ignores =
    __init__.py:F401
    tests/*:F401,F841
```

## JavaScript - .eslintrc.json

```json
{
  "env": {
    "browser": true,
    "es2021": true
  },
  "extends": "eslint:recommended",
  "parserOptions": {
    "ecmaVersion": 12,
    "sourceType": "module"
  },
  "rules": {
    "semi": ["error", "always"],
    "quotes": ["error", "single"],
    "indent": ["error", "tab"],
    "no-unused-vars": "warn",
    "no-console": "warn",
    "camelcase": ["error", { "properties": "never" }],
    "no-var": "error",
    "prefer-const": "error",
    "prefer-arrow-callback": "error",
    "no-trailing-spaces": "error",
    "space-before-function-paren": ["error", {
      "anonymous": "always",
      "named": "never",
      "asyncArrow": "always"
    }]
  }
}
```

## EditorConfig - .editorconfig

```ini
root = true

[*]
charset = utf-8
end_of_line = lf
insert_final_newline = true
trim_trailing_whitespace = true
indent_style = tab
indent_size = 4

[*.js]
indent_size = 4

[*.json]
indent_style = space
indent_size = 2

[*.md]
trim_trailing_whitespace = false
```

## Prettier - .prettierrc

```json
{
  "semi": true,
  "trailingComma": "es5",
  "singleQuote": true,
  "printWidth": 100,
  "tabWidth": 4,
  "useTabs": true
}
```

## Pre-commit Hooks - .pre-commit-config.yaml

```yaml
repos:
  - repo: https://github.com/psf/black
    rev: 23.1.0
    hooks:
      - id: black
        language_version: python3.13

  - repo: https://github.com/PyCQA/flake8
    rev: 6.0.0
    hooks:
      - id: flake8
        args: ['--config=.flake8']

  - repo: https://github.com/PyCQA/isort
    rev: 5.12.0
    hooks:
      - id: isort

  - repo: https://github.com/asottile/pyupgrade
    rev: v3.3.1
    hooks:
      - id: pyupgrade
        args: [--py313-plus]

  - repo: https://github.com/pre-commit/pre-commit-hooks
    rev: v4.4.0
    hooks:
      - id: trailing-whitespace
      - id: end-of-file-fixer
      - id: check-yaml
      - id: check-json
```

## Pytest - pytest.ini

```ini
[pytest]
testpaths = tests
python_files = test_*.py
python_classes = Test*
python_functions = test_*
addopts = -v --tb=short --strict-markers
markers =
    unit: Unit tests
    integration: Integration tests
    slow: Slow tests
```

## Coverage - .coveragerc

```ini
[run]
branch = True
omit =
    */migrations/*
    */tests/*
    setup.py

[report]
exclude_lines =
    pragma: no cover
    def __repr__
    raise AssertionError
    raise NotImplementedError
    if __name__ == .__main__.:
    if TYPE_CHECKING:
    @abstractmethod

[html]
directory = htmlcov
```

## Makefile - Tareas de Calidad

```makefile
.PHONY: lint test format check clean

lint:
	@echo "Ejecutando linters..."
	flake8 ProyectoApp/
	pylint ProyectoApp/
	eslint ProyectoApp/static/

test:
	@echo "Ejecutando pruebas..."
	pytest -v --cov=ProyectoApp --cov-report=html

format:
	@echo "Formateando código..."
	black ProyectoApp/
	isort ProyectoApp/
	prettier --write "ProyectoApp/static/**/*.js"

check:
	@echo "Verificando proyecto..."
	python manage.py check
	python manage.py makemigrations --dry-run
	python manage.py check --deploy

clean:
	@echo "Limpiando archivos temporales..."
	find . -type d -name __pycache__ -exec rm -rf {} +
	find . -type f -name "*.pyc" -delete
	rm -rf .pytest_cache .coverage htmlcov

all: clean lint test
```

## GitHub Actions - .github/workflows/quality.yml

```yaml
name: Code Quality

on: [push, pull_request]

jobs:
  quality:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        python-version: ['3.13']

    steps:
      - uses: actions/checkout@v3
      
      - name: Set up Python
        uses: actions/setup-python@v4
        with:
          python-version: ${{ matrix.python-version }}
      
      - name: Install dependencies
        run: |
          python -m pip install --upgrade pip
          pip install -r requirements.txt
          pip install pylint flake8 pytest pytest-cov black isort
      
      - name: Check formatting with Black
        run: black --check ProyectoApp/
      
      - name: Lint with Flake8
        run: flake8 ProyectoApp/
      
      - name: Lint with Pylint
        run: pylint ProyectoApp/
      
      - name: Test with Pytest
        run: pytest --cov=ProyectoApp
      
      - name: Upload coverage
        uses: codecov/codecov-action@v3
```

## Instrucciones de Uso

### 1. Instalación Inicial

```bash
# Instalar herramientas de linting
pip install pylint flake8 black isort pytest pytest-cov

# Instalar pre-commit hooks
pip install pre-commit
pre-commit install

# Instalar ESLint en Node.js
npm install --save-dev eslint prettier
```

### 2. Verificación Manual

```bash
# Verificar proyecto Django
python manage.py check

# Ejecutar linters Python
flake8 ProyectoApp/
pylint ProyectoApp/

# Ejecutar pruebas
pytest -v

# Verificar JavaScript
npx eslint ProyectoApp/static/
```

### 3. Formato Automático

```bash
# Formatear Python
black ProyectoApp/
isort ProyectoApp/

# Formatear JavaScript
npx prettier --write ProyectoApp/static/
```

### 4. Usar Makefile

```bash
# Ejecutar linters
make lint

# Ejecutar tests
make test

# Formatear código
make format

# Chequeo completo
make check

# Limpieza
make clean

# Todo
make all
```

---

**Nota:** Estas configuraciones pueden ajustarse según las necesidades específicas del equipo.
