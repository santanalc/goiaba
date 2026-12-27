-- O diário só cresce: corrigir cria outro registro e o antigo fica.
-- A única saída é apagar o diário inteiro, com `set local goiaba.apagar = 'sim'` na mesma transação.
create function so_cresce() returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' and current_setting('goiaba.apagar', true) = 'sim' then return old; end if;
  raise exception 'O diário só cresce: % em % não é permitido', tg_op, tg_table_name;
end $$;
--> statement-breakpoint
create trigger registro_so_cresce before update or delete on registro for each row execute function so_cresce();
--> statement-breakpoint
create trigger fechamento_so_cresce before update or delete on fechamento for each row execute function so_cresce();
--> statement-breakpoint
create trigger linha_so_cresce before update or delete on linha for each row execute function so_cresce();
