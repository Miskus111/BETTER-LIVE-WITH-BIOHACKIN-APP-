-- Give a reserved AI call back when the model never answered (API error / overload), so a provider outage
-- doesn't eat the user's daily allowance. Called only by the server with the service role. Safe to re-run.

create or replace function public.release_ai_call(p_user uuid, p_day date)
returns void
language sql
security definer
set search_path = public
as $$
  update public.ai_usage
     set messages = messages - 1
   where user_id = p_user and day = p_day and messages > 0;
$$;

revoke all on function public.release_ai_call(uuid, date) from public, anon, authenticated;
grant execute on function public.release_ai_call(uuid, date) to service_role;
