-- Sesión 046 · Agente de búsqueda (CU-52, RN-42, RNF-38, RF-121, RF-122; docs/05 §9.39).
--
-- El agente no es una persona ni un administrador: entra por /api/agente con
-- una clave propia y el servidor escribe con el cliente de servicio. Para que
-- guardar_convocatoria y publicar_convocatoria apliquen las mismas reglas
-- (RN-01, RN-39, RN-40) también a ese camino, aceptan la sesión de servicio
-- además del administrador con MFA. Para cualquier sesión de usuario no cambia
-- nada: authenticated nunca tiene role = service_role en su JWT.

-- ---------------------------------------------------------------------------
-- privado.es_servicio
-- ---------------------------------------------------------------------------
create or replace function privado.es_servicio()
returns boolean
language sql
stable
set search_path = ''
as $$
  -- PostgREST cambia al rol service_role con la clave secreta (sea JWT o sb_secret);
  -- la función es security invoker, así que current_role es el de la petición.
  select current_role = 'service_role';
$$;

revoke all on function privado.es_servicio() from public, anon;
grant execute on function privado.es_servicio() to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Marca de lo que creó el agente y registro de sus entregas
-- ---------------------------------------------------------------------------
alter table public.convocatorias add column if not exists cargada_por_agente_at timestamptz;

create table public.entregas_agente (
  id           uuid primary key default gen_random_uuid(),
  recibida_at  timestamptz not null default now(),
  recibidas    int not null default 0 check (recibidas >= 0),
  publicadas   int not null default 0 check (publicadas >= 0),
  borradores   int not null default 0 check (borradores >= 0),
  duplicadas   int not null default 0 check (duplicadas >= 0),
  rechazadas   int not null default 0 check (rechazadas >= 0),
  detalle      jsonb not null default '[]'::jsonb
);

alter table public.entregas_agente enable row level security;

create policy entregas_agente_lectura_admin on public.entregas_agente
  for select to authenticated
  using ((select privado.es_admin()));

revoke all on public.entregas_agente from anon;
grant select on public.entregas_agente to authenticated;
grant all on public.entregas_agente to service_role;

create index entregas_agente_recibida_idx on public.entregas_agente (recibida_at desc);

-- ---------------------------------------------------------------------------
-- guardar_convocatoria: igual a 20261028100000, con la sesión de servicio
-- ---------------------------------------------------------------------------
create or replace function public.guardar_convocatoria(
  p_id          uuid,
  p_datos       jsonb,
  p_categorias  uuid[],
  p_requisitos  jsonb
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_actual      public.convocatorias%rowtype;
  v_fuente      uuid;
  v_req         jsonb;
  v_req_id      uuid;
  v_orden       int := 0;
  v_conservados uuid[] := '{}';
  v_nacional    boolean := coalesce((p_datos ->> 'cobertura_nacional')::boolean, false);
  v_deptos      text[];
  v_todos       boolean;
  v_paises      text[];
  v_moneda      text;
begin
  if not ((select privado.es_admin()) or (select privado.es_servicio())) then
    raise exception 'Solo un administrador con MFA guarda convocatorias' using hint = 'no_es_admin';
  end if;

  select * into v_actual from public.convocatorias where id = p_id for update;
  if not found then
    raise exception 'La convocatoria no existe' using hint = 'no_existe';
  end if;

  -- La comprobacion de RN-01 va al final, sobre lo que quede escrito.

  -- Fuente: activa, o la que ya tenía (CU-02).
  v_fuente := nullif(p_datos ->> 'fuente_id', '')::uuid;
  if v_fuente is not null
     and v_fuente is distinct from v_actual.fuente_id
     and not exists (select 1 from public.fuentes f where f.id = v_fuente and f.activa) then
    raise exception 'La fuente no existe o está inactiva' using hint = 'fuente_invalida';
  end if;

  -- RN-40 · La moneda debe existir en la lista ISO 4217.
  v_moneda := coalesce(nullif(upper(btrim(p_datos ->> 'moneda')), ''), v_actual.moneda);
  if not exists (select 1 from public.monedas m where m.codigo = v_moneda) then
    raise exception 'La moneda no existe' using hint = 'moneda_invalida';
  end if;

  update public.convocatorias set
    fuente_id           = v_fuente,
    nombre              = p_datos ->> 'nombre',
    entidad_convocante  = p_datos ->> 'entidad_convocante',
    descripcion         = nullif(p_datos ->> 'descripcion', ''),
    monto_min           = nullif(p_datos ->> 'monto_min', '')::numeric,
    monto_max           = nullif(p_datos ->> 'monto_max', '')::numeric,
    ubicacion_cobertura = nullif(p_datos ->> 'ubicacion_cobertura', ''),
    cobertura_nacional  = v_nacional,
    fecha_apertura      = nullif(p_datos ->> 'fecha_apertura', '')::date,
    fecha_cierre        = (p_datos ->> 'fecha_cierre')::date,
    url_postulacion     = nullif(p_datos ->> 'url_postulacion', ''),
    -- RF-102: tipo y origen; si no llegan, se conservan los que tenía.
    tipo_convocatoria   = coalesce(nullif(p_datos ->> 'tipo_convocatoria', ''), v_actual.tipo_convocatoria),
    origen              = coalesce(nullif(p_datos ->> 'origen', ''), v_actual.origen),
    -- RN-40: moneda del monto; si no llega, se conserva la que tenía.
    moneda              = v_moneda
  where id = p_id;

  -- Categorías (RF-06): activas, o ya asignadas a esta convocatoria.
  if exists (
    select 1 from unnest(coalesce(p_categorias, '{}')) as c(id)
    where not exists (select 1 from public.categorias k where k.id = c.id and k.activa)
      and not exists (select 1 from public.convocatoria_categoria cc
                      where cc.convocatoria_id = p_id and cc.categoria_id = c.id)
  ) then
    raise exception 'Hay una categoría inexistente o inactiva' using hint = 'categoria_invalida';
  end if;

  delete from public.convocatoria_categoria
  where convocatoria_id = p_id and categoria_id <> all (coalesce(p_categorias, '{}'));

  insert into public.convocatoria_categoria (convocatoria_id, categoria_id)
  select distinct p_id, c.id from unnest(coalesce(p_categorias, '{}')) as c(id)
  on conflict do nothing;

  -- Cobertura (RN-34): nacional, o los departamentos recibidos.
  v_deptos := case when v_nacional then '{}'::text[] else coalesce(
    (select array_agg(distinct d) from jsonb_array_elements_text(coalesce(p_datos -> 'departamentos', '[]'::jsonb)) d),
    '{}') end;

  if exists (select 1 from unnest(v_deptos) d(codigo)
             where not exists (select 1 from public.departamentos x where x.codigo = d.codigo)) then
    raise exception 'Hay un departamento que no existe' using hint = 'departamento_invalido';
  end if;

  delete from public.convocatoria_departamento
  where convocatoria_id = p_id and departamento_codigo <> all (v_deptos);

  insert into public.convocatoria_departamento (convocatoria_id, departamento_codigo)
  select p_id, d from unnest(v_deptos) d
  on conflict do nothing;

  -- RN-39 · Países elegibles: todos, o la lista recibida. Si no llegan, se
  -- conservan los que tenía (un cliente anterior a la sesión 032 no los manda).
  if p_datos ? 'todos_los_paises' or p_datos ? 'paises' then
    v_todos := coalesce((p_datos ->> 'todos_los_paises')::boolean, false);
    v_paises := case when v_todos then '{}'::text[] else coalesce(
      (select array_agg(distinct upper(btrim(x))) from jsonb_array_elements_text(coalesce(p_datos -> 'paises', '[]'::jsonb)) x),
      '{}') end;

    if exists (select 1 from unnest(v_paises) p(codigo)
               where not exists (select 1 from public.paises x where x.codigo = p.codigo)) then
      raise exception 'Hay un país que no existe' using hint = 'pais_invalido';
    end if;

    update public.convocatorias set todos_los_paises = v_todos where id = p_id;

    delete from public.convocatoria_pais
    where convocatoria_id = p_id and pais_codigo <> all (v_paises);

    insert into public.convocatoria_pais (convocatoria_id, pais_codigo)
    select p_id, p from unnest(v_paises) p
    on conflict do nothing;
  end if;

  -- Requisitos (RF-08): el orden es la posición en la lista.
  for v_req in select * from jsonb_array_elements(coalesce(p_requisitos, '[]'::jsonb)) loop
    v_orden := v_orden + 1;
    v_req_id := nullif(v_req ->> 'id', '')::uuid;

    if v_req_id is not null then
      update public.requisitos_convocatoria set
        descripcion = v_req ->> 'descripcion',
        tipo        = v_req ->> 'tipo',
        obligatorio = coalesce((v_req ->> 'obligatorio')::boolean, true),
        orden       = v_orden
      where id = v_req_id and convocatoria_id = p_id;
      if not found then
        raise exception 'El requisito % no pertenece a esta convocatoria', v_req_id using hint = 'requisito_ajeno';
      end if;
    else
      insert into public.requisitos_convocatoria (convocatoria_id, descripcion, tipo, obligatorio, orden)
      values (p_id, v_req ->> 'descripcion', v_req ->> 'tipo',
              coalesce((v_req ->> 'obligatorio')::boolean, true), v_orden)
      returning id into v_req_id;
    end if;

    v_conservados := v_conservados || v_req_id;
  end loop;

  -- Los checklists ya copiados no cambian (RN-04: requisito_id on delete set null).
  delete from public.requisitos_convocatoria
  where convocatoria_id = p_id and id <> all (v_conservados);

  -- RN-01 · una convocatoria ya publicada no puede quedar incompleta.
  if v_actual.estado = 'publicada' and not (select privado.ficha_publicable(p_id)) then
    raise exception 'Una convocatoria publicada no puede quedar incompleta' using hint = 'publicada_incompleta';
  end if;
end;
$$;

grant execute on function public.guardar_convocatoria(uuid, jsonb, uuid[], jsonb) to service_role;

-- ---------------------------------------------------------------------------
-- publicar_convocatoria: igual a 20260922100000, con la sesión de servicio.
-- publicado_por queda null cuando publica el agente (no es una persona).
-- ---------------------------------------------------------------------------
create or replace function public.publicar_convocatoria(
  p_id       uuid,
  p_publicar boolean
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_actual public.convocatorias%rowtype;
begin
  if not ((select privado.es_admin()) or (select privado.es_servicio())) then
    raise exception 'Solo un administrador con MFA publica convocatorias' using hint = 'no_es_admin';
  end if;

  select * into v_actual from public.convocatorias where id = p_id for update;
  if not found then
    raise exception 'La convocatoria no existe' using hint = 'no_existe';
  end if;

  if not p_publicar then
    if v_actual.estado <> 'publicada' then
      raise exception 'Solo se despublica una convocatoria publicada' using hint = 'no_publicada';
    end if;
    -- Se conservan publicada_at y publicado_por: son el rastro de que estuvo
    -- publicada. Nada se borra (RN-07).
    update public.convocatorias set estado = 'despublicada' where id = p_id;
    return;
  end if;

  if v_actual.estado = 'publicada' then
    raise exception 'La convocatoria ya está publicada' using hint = 'ya_publicada';
  end if;

  -- RN-01 · la ficha entera, incluidos categoría, adjunto y 2 requisitos.
  if not (select privado.ficha_publicable(p_id)) then
    raise exception 'La ficha está incompleta para publicar' using hint = 'publicada_incompleta';
  end if;

  -- No se publica lo que ya cerró: el job de RF-10 lo cerraría esa misma noche
  -- y RN-03 prohíbe postular o generar sobre ello.
  if v_actual.fecha_cierre < current_date then
    raise exception 'La fecha de cierre ya pasó' using hint = 'vencida';
  end if;

  -- Se publica desde cualquier estado que no sea 'publicada', incluido
  -- 'cerrada': quien corrija la fecha de cierre debe poder volver a publicarla.
  update public.convocatorias set
    estado        = 'publicada',
    publicada_at  = now(),
    publicado_por = (select auth.uid())
  where id = p_id;
end;
$$;

grant execute on function public.publicar_convocatoria(uuid, boolean) to service_role;
