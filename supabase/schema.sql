-- =====================================================================
--  CG Exam Pro — पूरा डेटाबेस (Supabase → SQL Editor में एक बार चलाएँ)
--  पुरानी टेबल्स को नहीं छूता; सभी नई टेबल्स अलग नाम से बनती हैं।
--  दोबारा चलाना सुरक्षित है।
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- 1. सदस्य (students + admin) ----------
create table if not exists members (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text default '',
  email text default '',
  phone text default '',
  role text not null default 'student' check (role in ('student','admin')),
  target_exam text default '',
  pass_until timestamptz,                -- पेड पास कब तक वैध है
  created_at timestamptz default now()
);

-- नया यूज़र बनते ही उसकी प्रोफ़ाइल अपने-आप बने
create or replace function handle_new_member() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into members (id, full_name, email, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''),
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'phone', new.phone, '')
  ) on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created_member on auth.users;
create trigger on_auth_user_created_member
  after insert on auth.users for each row execute function handle_new_member();

-- पहले से मौजूद यूज़र्स की प्रोफ़ाइल भी बना दें
insert into members (id, full_name, email, phone)
select id, coalesce(raw_user_meta_data->>'full_name', raw_user_meta_data->>'name', ''), coalesce(email,''), coalesce(phone,'')
from auth.users on conflict (id) do nothing;

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from members where id = auth.uid() and role = 'admin');
$$;

create or replace function has_pass() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from members where id = auth.uid()
                 and (role = 'admin' or (pass_until is not null and pass_until > now())));
$$;

-- student अपनी role / pass खुद न बदल सके
create or replace function protect_member_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() and auth.uid() is not null then
    new.role := old.role;
    new.pass_until := old.pass_until;
  end if;
  return new;
end $$;
drop trigger if exists members_protect on members;
create trigger members_protect before update on members
  for each row execute function protect_member_fields();

-- ---------- 2. परीक्षा श्रेणियाँ (CG Vyapam, CGPSC …) ----------
create table if not exists exam_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  description text default '',
  emoji text default '📘',
  sort_order int default 0,
  is_active boolean default true,
  created_at timestamptz default now()
);

insert into exam_categories (name, slug, description, emoji, sort_order) values
  ('CG Vyapam', 'cg-vyapam', 'पटवारी, छात्रावास अधीक्षक, ग्रेड-3 व अन्य', '🏛️', 1),
  ('CGPSC', 'cgpsc', 'प्रारंभिक व मुख्य परीक्षा', '🎯', 2),
  ('शिक्षक भर्ती', 'teacher', 'सहायक शिक्षक, शिक्षक, व्याख्याता', '📚', 3),
  ('Railway & SSC', 'railway-ssc', 'केंद्रीय परीक्षाएँ', '🚆', 4)
on conflict (slug) do nothing;

-- ---------- 3. टेस्ट ----------
create table if not exists exam_tests (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references exam_categories(id) on delete set null,
  title text not null,
  description text default '',
  test_type text not null default 'mock'
    check (test_type in ('mock','sectional','quiz','live','subjective','pyq')),
  duration_minutes int not null default 60,
  marks_per_question numeric not null default 1,
  negative_marks numeric not null default 0,
  is_free boolean not null default true,
  is_published boolean not null default false,
  live_start timestamptz,
  live_end timestamptz,
  instructions text default '',
  created_at timestamptz default now()
);
create index if not exists exam_tests_cat on exam_tests(category_id);

-- ---------- 4. प्रश्न (उत्तर अलग टेबल में — student को नहीं दिखते) ----------
create table if not exists exam_questions (
  id uuid primary key default gen_random_uuid(),
  test_id uuid not null references exam_tests(id) on delete cascade,
  q_order int not null default 0,
  q_kind text not null default 'mcq' check (q_kind in ('mcq','subjective')),
  section text default '',
  question_text text not null,
  options jsonb not null default '[]'::jsonb,
  marks numeric,                 -- खाली = टेस्ट के marks_per_question
  word_limit int,
  created_at timestamptz default now()
);
create index if not exists exam_questions_test on exam_questions(test_id, q_order);

create table if not exists exam_answer_keys (
  question_id uuid primary key references exam_questions(id) on delete cascade,
  correct_index int,             -- 0=A, 1=B, 2=C, 3=D
  explanation text default ''
);

-- ---------- 5. प्रयास / परिणाम ----------
create table if not exists exam_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references members(id) on delete cascade,
  test_id uuid not null references exam_tests(id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,     -- {question_id: 0..3 या "लिखित उत्तर"}
  score numeric default 0,
  max_score numeric default 0,
  correct int default 0,
  wrong int default 0,
  skipped int default 0,
  time_taken_sec int default 0,
  status text not null default 'submitted' check (status in ('submitted','pending_review','checked')),
  subjective_marks jsonb default '{}'::jsonb,     -- {question_id: अंक}
  admin_feedback text default '',
  created_at timestamptz default now()
);
create index if not exists exam_attempts_user on exam_attempts(user_id);
create index if not exists exam_attempts_test on exam_attempts(test_id);

-- ---------- 6. अपडेट्स: भर्ती, करेंट अफेयर्स, नोट्स ----------
create table if not exists site_posts (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('job','current_affairs','notes')),
  title text not null,
  body text default '',
  link text default '',
  category_id uuid references exam_categories(id) on delete set null,
  is_published boolean default true,
  created_at timestamptz default now()
);

-- ---------- 7. पास प्लान व भुगतान ----------
create table if not exists pass_plans (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  price_rupees int not null,
  duration_days int not null,
  features text default '',
  is_active boolean default true,
  sort_order int default 0
);
insert into pass_plans (name, price_rupees, duration_days, features, sort_order)
select * from (values
  ('मासिक पास', 49, 30, 'सभी पेड टेस्ट • लाइव टेस्ट • पूर्ण समाधान', 1),
  ('वार्षिक पास', 299, 365, 'पूरे साल सभी टेस्ट • सबसे किफ़ायती', 2)
) v where not exists (select 1 from pass_plans);

create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references members(id) on delete set null,
  plan_id uuid references pass_plans(id) on delete set null,
  amount_rupees int not null,
  razorpay_order_id text unique,
  razorpay_payment_id text,
  status text not null default 'created' check (status in ('created','paid','failed')),
  created_at timestamptz default now()
);

-- ---------- 8. साइट सेटिंग्स (एक ही पंक्ति) ----------
create table if not exists app_settings (
  id int primary key default 1 check (id = 1),
  brand_name text default 'CG Exam Pro',
  tagline text default 'वास्तविक परीक्षा पर आधारित अभ्यास प्रश्न',
  ticker_text text default '',
  show_ads boolean default false,
  ad_html text default '',
  razorpay_key_id text default '',
  support_email text default '',
  features jsonb default '{"current_affairs":true,"jobs":true,"notes":true,"leaderboard":true,"payments":true}'::jsonb,
  updated_at timestamptz default now()
);
insert into app_settings (id) values (1) on conflict (id) do nothing;

-- =====================================================================
--  सुरक्षा नियम (RLS) — student केवल अपना और प्रकाशित डेटा देख सकता है
-- =====================================================================
alter table members enable row level security;
alter table exam_categories enable row level security;
alter table exam_tests enable row level security;
alter table exam_questions enable row level security;
alter table exam_answer_keys enable row level security;
alter table exam_attempts enable row level security;
alter table site_posts enable row level security;
alter table pass_plans enable row level security;
alter table payments enable row level security;
alter table app_settings enable row level security;

do $$ declare r record; begin
  for r in select policyname, tablename from pg_policies where schemaname='public'
    and tablename in ('members','exam_categories','exam_tests','exam_questions','exam_answer_keys',
                      'exam_attempts','site_posts','pass_plans','payments','app_settings')
  loop execute format('drop policy %I on %I', r.policyname, r.tablename); end loop;
end $$;

create policy m_self_read on members for select using (id = auth.uid() or is_admin());
create policy m_self_upd on members for update using (id = auth.uid() or is_admin());
create policy m_admin_del on members for delete using (is_admin());

create policy c_read on exam_categories for select using (is_active or is_admin());
create policy c_admin on exam_categories for all using (is_admin()) with check (is_admin());

create policy t_read on exam_tests for select using (is_published or is_admin());
create policy t_admin on exam_tests for all using (is_admin()) with check (is_admin());

-- प्रश्न: फ्री टेस्ट हर लॉगिन यूज़र को, पेड टेस्ट केवल पास वालों को
create policy q_read on exam_questions for select using (
  is_admin() or (auth.uid() is not null and exists (
    select 1 from exam_tests t where t.id = test_id and t.is_published
      and (t.is_free or has_pass())
      and (t.live_start is null or t.live_start <= now()))));
create policy q_admin on exam_questions for all using (is_admin()) with check (is_admin());

create policy k_admin on exam_answer_keys for all using (is_admin()) with check (is_admin());

create policy a_read on exam_attempts for select using (user_id = auth.uid() or is_admin());
create policy a_admin on exam_attempts for all using (is_admin()) with check (is_admin());

create policy p_read on site_posts for select using (is_published or is_admin());
create policy p_admin on site_posts for all using (is_admin()) with check (is_admin());

create policy pl_read on pass_plans for select using (is_active or is_admin());
create policy pl_admin on pass_plans for all using (is_admin()) with check (is_admin());

create policy pay_read on payments for select using (user_id = auth.uid() or is_admin());

create policy s_read on app_settings for select using (true);
create policy s_admin on app_settings for all using (is_admin()) with check (is_admin());

-- =====================================================================
--  सर्वर-साइड जाँच: टेस्ट सबमिट (उत्तर कुंजी कभी ब्राउज़र में नहीं जाती)
-- =====================================================================
create or replace function submit_attempt(p_test_id uuid, p_answers jsonb, p_time int)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  t exam_tests; q record; v_score numeric := 0; v_max numeric := 0;
  v_c int := 0; v_w int := 0; v_s int := 0; v_has_subj boolean := false;
  v_mark numeric; v_ans jsonb; v_id uuid;
begin
  if auth.uid() is null then raise exception 'login required'; end if;
  select * into t from exam_tests where id = p_test_id and is_published;
  if not found then raise exception 'test not found'; end if;
  if not t.is_free and not has_pass() then raise exception 'pass required'; end if;

  for q in select eq.*, k.correct_index from exam_questions eq
           left join exam_answer_keys k on k.question_id = eq.id
           where eq.test_id = p_test_id loop
    v_mark := coalesce(q.marks, t.marks_per_question);
    v_max := v_max + v_mark;
    v_ans := p_answers -> q.id::text;
    if q.q_kind = 'subjective' then
      v_has_subj := true;
      if v_ans is null or v_ans = '""'::jsonb then v_s := v_s + 1; end if;
    elsif v_ans is null or jsonb_typeof(v_ans) <> 'number' then
      v_s := v_s + 1;
    elsif (v_ans)::int = q.correct_index then
      v_c := v_c + 1; v_score := v_score + v_mark;
    else
      v_w := v_w + 1; v_score := v_score - t.negative_marks;
    end if;
  end loop;

  insert into exam_attempts (user_id, test_id, answers, score, max_score, correct, wrong, skipped,
                             time_taken_sec, status)
  values (auth.uid(), p_test_id, p_answers, round(v_score, 2), v_max, v_c, v_w, v_s, p_time,
          case when v_has_subj then 'pending_review' else 'submitted' end)
  returning id into v_id;
  return v_id;
end $$;

-- परिणाम के बाद ही उत्तर-कुंजी व व्याख्या मिले
create or replace function get_solutions(p_attempt_id uuid)
returns table (question_id uuid, correct_index int, explanation text)
language sql stable security definer set search_path = public as $$
  select k.question_id, k.correct_index, k.explanation
  from exam_attempts a
  join exam_questions q on q.test_id = a.test_id
  join exam_answer_keys k on k.question_id = q.id
  where a.id = p_attempt_id and (a.user_id = auth.uid() or is_admin());
$$;

-- लीडरबोर्ड (हर टेस्ट का पहला प्रयास)
create or replace function test_leaderboard(p_test_id uuid)
returns table (full_name text, score numeric, max_score numeric, time_taken_sec int)
language sql stable security definer set search_path = public as $$
  select coalesce(nullif(m.full_name,''), 'विद्यार्थी'), a.score, a.max_score, a.time_taken_sec
  from (select distinct on (user_id) * from exam_attempts where test_id = p_test_id
        order by user_id, created_at) a
  join members m on m.id = a.user_id
  order by a.score desc, a.time_taken_sec asc limit 50;
$$;

-- एडमिन डैशबोर्ड आँकड़े
create or replace function admin_stats()
returns json language sql stable security definer set search_path = public as $$
  select case when is_admin() then json_build_object(
    'students', (select count(*) from members where role='student'),
    'paid', (select count(*) from members where pass_until > now()),
    'tests', (select count(*) from exam_tests),
    'questions', (select count(*) from exam_questions),
    'attempts', (select count(*) from exam_attempts),
    'pending', (select count(*) from exam_attempts where status='pending_review'),
    'revenue', (select coalesce(sum(amount_rupees),0) from payments where status='paid'),
    'revenue_month', (select coalesce(sum(amount_rupees),0) from payments
                      where status='paid' and created_at > date_trunc('month', now()))
  ) end;
$$;

-- =====================================================================
--  अंतिम चरण: अपना ईमेल डालकर खुद को Admin बनाएँ (वेबसाइट पर एक बार लॉगिन करने के बाद)
--  update members set role = 'admin' where email = 'aapka-email@gmail.com';
-- =====================================================================
