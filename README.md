# Arise Calculator — interfaz simplificada

Versión mejorada basada en `arise_calculator-main.zip` y los archivos `Monster.lua`, `Monster_2.lua` a `Monster_7.lua` y `MapMonsterSpawn.lua`.

## Uso rápido

1. Abre `index.html` en tu navegador, o usa el archivo HTML autónomo.
2. Escoge **Mapas** (se abre por defecto). Escribe un nombre o ID en la búsqueda, o selecciona **Mapa → Monstruo → Grado**. El grado inicial siempre se presenta como **E**, tanto si el archivo Lua lleva `[E]` como si el nombre no lleva sufijo.
3. La vida total aparece al instante. El texto grande representa el mismo valor del `HealthValue` original, reescrito con exponentes múltiplos de tres, por ejemplo `2.93e122 = 293e120`.
4. Introduce tu daño por ronda y la duración de una ronda. Selecciona 1% o 100%, y pulsa **Calcular**.
5. Opcional: ajusta el límite de tiempo (14 minutos por defecto), consulta apariciones/propiedades del monstruo, abre la lista de ese mapa, compara grados, exporta CSV o configura una alarma.

## Ejemplo verificado

Búsqueda por ID `67224` → **Mapa 21 → NanamiKento → G**:

- HP mostrado: **293e120**.
- `HealthValue` original de `Monster_7.lua`: **2.93e122**.
- `MonsterType`: 2.
- `Tower`: 249 (campo original de Lua; no confundir con el número de mapa).
- Mapa 21: asociación por familia/modelo, cuyo monstruo base aparece en `MapMonsterSpawn.lua`; el ID específico `67224` no figura allí directamente.
- Con daño `1e120` por ronda, 1% exige **3 rondas** y 100% **293 rondas**. Se corrige el error de redondeo flotante que ocasionalmente producía una ronda extra.

## Procedencia de los datos

- **Todos los HP** se toman de `HealthValue` en los archivos Lua; los grados explícitos también se leen de sus nombres. Como regla de presentación acordada, los registros sin sufijo se etiquetan como **E**. El registro original sigue intacto.
- Cuando un mismo modelo tiene varios registros para **E**, cada registro permanece disponible con su **propio ID y HP**; no se sobrescriben ni se unen al comparar grados.
- `MonsterType` se oculta de los filtros y de la lista principal, pero sigue visible en «Ver datos originales y apariciones», y en la exportación CSV técnica.
- **MapMonsterSpawn.lua** contiene los IDs y pesos de apariciones que sí están explícitamente registrados.
- Para ofrecer un catálogo navegable por mapa, **las variantes de grado del mismo modelo** se muestran junto al monstruo de ese mapa incluso si la variante exacta no consta en la tabla de apariciones. Esto no garantiza la aparición de esa variante.
- El campo `Tower` se muestra cuando está registrado, sin interpretarlo como número de mapa.
- Los registros sin `HealthValue` aparecen como `Sin dato`.
- Las vidas pueden contener exponentes superiores a 100. Para los cálculos, JavaScript emplea coma flotante (`Number`); las rondas y estimaciones son aproximadas cuando intervienen magnitudes extremas. La cifra original se conserva como texto de Lua.

## Archivos

- `index.html`: estructura y controles.
- `styles.css`: interfaz responsive.
- `script.js`: cálculo, modos manual/Torre, comparaciones y alarma.
- `catalog-data.js`: 2.609 registros de monstruos y referencias de aparición.
- `catalog.js`: selector simple, búsqueda, equivalencia HP, vistas y CSV.
- `monsters.js`: datos preexistentes de Torre y mapas anteriores.

No requiere servidor ni dependencias. El audio de la alarma original depende de una URL externa.

## Raid Analyzer (nueva versión)
Abre index.html para el dashboard; calculadora.html conserva la interfaz anterior. Mapa 22 se asocia manualmente a Maki, Jogo, Mahito, Toji, AwakenedGojo y Sukuna (jefe), sin afirmar apariciones registradas. El cálculo usa ataques completos disponibles en el tiempo efectivo de ataque; cada objetivo se evalúa independientemente. e120 en modo grupo busca HP de 1e120 hasta menos de 1e123. Los filtros no cambian los HP originales. El estado verde indica que el objetivo elegido (1% o 100%) cabe en el presupuesto de daño teórico. No garantiza recompensas. Sin dependencias externas para el dashboard.
