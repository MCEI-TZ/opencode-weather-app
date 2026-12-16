## Weather CLI APP

El objetivo de esta aplicación es que creemos una aplicación de consola que pida que ingresemos la ciudad, Al final, generaremos un binario ejecutable.

### Opciones:

- Ingresar el nombre de una ciudad.
- Guardar la ciudad por defecto.
- Registrar varias otras ciudades para buscar el clima en esas otras ciudades.

## Stack

- Bun.js
- OpenMeteo

## Ejemplo de petición http:

1. Paso 1: Geocoding API.
2. Paso 2: OpenMeteo API.

```
https://geocoding-api.open-meteo.com/v1/search?name=Ottawa&count=1&language=es&format=json
https://api.open-meteo.com/v1/forecast?latitude=45.41117&longitude=-75.69812&current=temperature_2m
```

## Inicializar proyecto

```bash
bun init
bun install
bun run index.ts
```

## Build y binarios

```bash
bun run build          # tests + binario local en dist/weather + lanzador .desktop
bun run build:release  # tests + binarios multiplataforma en dist/
```

`bun run build:release` genera 7 ejecutables independientes (no requieren Bun instalado):

- `weather-linux-x64` / `weather-linux-arm64` — Linux glibc (Ubuntu, Debian, Fedora, RHEL…)
- `weather-linux-x64-musl` / `weather-linux-arm64-musl` — Alpine y distros con musl
- `weather-darwin-x64` / `weather-darwin-arm64` — macOS Intel y Apple Silicon
- `weather-windows-x64.exe` — Windows x64

## Releases (GitHub Actions)

El workflow `.github/workflows/release.yml` crea el tag `v{version}` y un GitHub Release con los 7 binarios:

1. Incrementa `version` en `package.json` (p. ej. `1.0.0` → `1.1.0`).
2. Haz push a `main` (el workflow se dispara cuando cambia `package.json`) o ejecútalo manualmente desde la pestaña **Actions → Release → Run workflow**.
3. Si el tag `v{version}` ya existe, el workflow termina con un aviso sin crear un release duplicado.

En Linux/macOS, tras descargar un binario: `chmod +x weather-linux-x64 && ./weather-linux-x64`.

### Ejemplo del menú

Esta es la apariencia que deseamos crear

```bash
════════════════════════════════════════
         WEATHER CLI
════════════════════════════════════════
  1. Clima de ciudad default
  2. Clima de todas las ciudades (1)
  3. Buscar y agregar ciudad
  4. Eliminar ciudad
  5. Establecer ciudad default
  8. Ajustes (°C)
  9. Salir
════════════════════════════════════════
  Selecciona una opción: 5
```
