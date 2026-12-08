-- Sesión 047 · Ajustes tras la primera prueba con el modelo real: cada apartado
-- del proyecto en su propia sección, marcadores con contenido concreto y sin
-- copiar el monto buscado como presupuesto total. Las versiones no se editan
-- (docs/05 §9.27 y §9.30): se crea la siguiente y se activa.

with base as (
  update public.plantillas_generacion set activa = false where activa returning *
)
insert into public.plantillas_generacion
  (nombre, version, contenido, activa, activada_at, modelo, precio_entrada_usd_mtok, precio_salida_usd_mtok, tope_caracteres_tdr)
select b.nombre, (select max(version) + 1 from public.plantillas_generacion),
  replace(replace(b.contenido,
    '3. El proyecto. Sigue la estructura',
    '3. El proyecto, repartido en varias secciones del documento (3.1, 3.2, 3.3, …), una por tema; nunca lo juntes en una sola sección llamada "El proyecto". Sigue la estructura'),
    'Usa los marcadores exactamente con esas formas, entre corchetes y con dos puntos.',
    'Usa los marcadores exactamente con esas formas, entre corchetes y con dos puntos. Después de los dos puntos escribe lo concreto (la pregunta, el dato, la fuente), nunca la descripción del formato.'),
  true, now(), b.modelo, b.precio_entrada_usd_mtok, b.precio_salida_usd_mtok, b.tope_caracteres_tdr
from base b;

with base as (
  update public.plantillas_proyecto set activa = false where activa returning *
)
insert into public.plantillas_proyecto
  (version, contenido, activa, activada_at, modelo, precio_entrada_usd_mtok, precio_salida_usd_mtok)
select (select max(version) + 1 from public.plantillas_proyecto),
  replace(b.contenido,
    'presupuestoEstimado: el costo total que dice.',
    'presupuestoEstimado: el costo total del proyecto solo si la empresa lo dice como tal; si solo dice cuánto busca, es null (no copies montoBuscado).'),
  true, now(), b.modelo, b.precio_entrada_usd_mtok, b.precio_salida_usd_mtok
from base b;
