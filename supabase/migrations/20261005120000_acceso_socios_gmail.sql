-- Los Hansen no pudieron entrar con sus mails de cenforgastro.com: ese dominio
-- no tiene cuentas de Google. Se suman sus Gmail (pedido de Daniela,
-- 05/10/2026). Los mails de cenforgastro.com quedan cargados: no molestan y
-- sirven si algún día les crean una cuenta de Google.

insert into public.emails_autorizados (email, nota)
select v.email, v.nota
from (values
  ('hansenbenjamin89@gmail.com', 'Benjamín Hansen · dueño y socio de CENFOR (Gmail)'),
  ('tomashansen94@gmail.com', 'Tomás Hansen · dueño y socio de CENFOR (Gmail)')
) as v(email, nota)
where not exists (
  select 1 from public.emails_autorizados a where lower(a.email) = lower(v.email)
);
