# Conversor Acústico Pro (CSV a Excel Especializado)

Esta aplicación está diseñada específicamente para agrupar datos de múltiples ensayos acústicos organizados en carpetas.

## ¿Cuál es el problema que resolvemos?

Los sonómetros suelen descargar datos en una estructura de muchas carpetas (una por ensayo/punto). Dentro de cada carpeta hay un archivo **CSV**.
Para obtener un informe final, el usuario suele tener que:

1. Abrir cada CSV.
2. Ir a la **fila 12**.
3. Copiar los datos de las columnas **X hasta la AM** (las frecuencias).
4. Pegarlo en una tabla consolidada.

**Esta app lo hace automáticamente en segundos para cientos de archivos.**

## Cómo funciona

1. **Selección de Carpeta**: Seleccionas la carpeta raíz que contiene todas las subcarpetas del sonómetro.
2. **Escaneo Automático**: La app busca todos los archivos `.csv` en todas las subcarpetas.
3. **Extracción Precisa**: De cada CSV, extrae exclusivamente la **Fila 12**, columnas de la **X a la AM**.
4. **Informe en Excel**: El resultado se presenta en una tabla con:
   - Nombre de la Carpeta (Ensayo)
   - Nombre del Archivo
   - Los 16 valores de frecuencia (100Hz a 3150Hz)
5. **Descarga**: Exportas todo a un archivo Excel profesional.

## Configuración de Extracción

- **Fila de destino**: 12
- **Rango de Columnas**: 24 a 39 (X a AM)
- **Delimitadores soportados**: Coma (,) y Punto y coma (;)

## Requisitos

- Navegador moderno (Chrome, Firefox, Edge).
- No requiere internet después de la carga inicial.
- Los archivos deben ser `.csv`.

## Privacidad Total

Tus mediciones no se suben a ningún servidor. Todo ocurre localmente en tu navegador.
