create type public.app_role as enum ('admin', 'student');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "Read own role or admin reads all" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  role public.app_role not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
grant all on public.invitations to service_role;
alter table public.invitations enable row level security;

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique,
  display_name text,
  email text,
  created_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Read own profile or admin reads all" on public.profiles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Insert own profile" on public.profiles for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "Update own profile" on public.profiles for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create table public.materials (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  title text not null,
  content text not null,
  created_at timestamptz not null default now()
);
create index materials_subject_id_idx on public.materials (subject_id);
create table public.quizzes (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  title text not null,
  duration_minutes integer not null default 10 check (duration_minutes > 0),
  created_at timestamptz not null default now()
);
create index quizzes_subject_id_idx on public.quizzes (subject_id);
create table public.questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  question_text text not null,
  option_a text not null,
  option_b text not null,
  option_c text not null,
  option_d text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index questions_quiz_id_idx on public.questions (quiz_id, sort_order);
create table public.question_answers (
  question_id uuid primary key references public.questions(id) on delete cascade,
  correct_option text not null check (correct_option in ('a','b','c','d'))
);
create table public.quiz_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  quiz_id uuid references public.quizzes(id) on delete set null,
  student_name text not null default '',
  subject_name text not null default '',
  quiz_title text not null default '',
  score integer not null,
  correct_count integer not null,
  total_questions integer not null,
  answers jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index quiz_results_user_idx on public.quiz_results (user_id, created_at desc);
create index quiz_results_quiz_idx on public.quiz_results (quiz_id);
create index quiz_results_created_idx on public.quiz_results (created_at desc);

grant select, insert, update, delete on public.subjects, public.materials, public.quizzes, public.questions, public.question_answers to authenticated;
grant select on public.quiz_results to authenticated;
grant all on public.subjects, public.materials, public.quizzes, public.questions, public.question_answers, public.quiz_results to service_role;

alter table public.subjects enable row level security;
alter table public.materials enable row level security;
alter table public.quizzes enable row level security;
alter table public.questions enable row level security;
alter table public.question_answers enable row level security;
alter table public.quiz_results enable row level security;

create policy "Signed-in read subjects" on public.subjects for select to authenticated using (true);
create policy "Admin insert subjects" on public.subjects for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin update subjects" on public.subjects for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin delete subjects" on public.subjects for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create policy "Signed-in read materials" on public.materials for select to authenticated using (true);
create policy "Admin insert materials" on public.materials for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin update materials" on public.materials for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin delete materials" on public.materials for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create policy "Signed-in read quizzes" on public.quizzes for select to authenticated using (true);
create policy "Admin insert quizzes" on public.quizzes for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin update quizzes" on public.quizzes for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin delete quizzes" on public.quizzes for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create policy "Signed-in read questions" on public.questions for select to authenticated using (true);
create policy "Admin insert questions" on public.questions for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin update questions" on public.questions for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin delete questions" on public.questions for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create policy "Admin manages answer keys" on public.question_answers for all to authenticated
  using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));

create policy "Read own results or admin reads all" on public.quiz_results for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create or replace function public.submit_quiz(_quiz_id uuid, _answers jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  _uid uuid := auth.uid();
  _total integer;
  _correct integer;
  _title text;
  _subject text;
  _name text;
  _id uuid;
begin
  if _uid is null then raise exception 'Belum masuk'; end if;
  select q.title, s.name into _title, _subject
    from public.quizzes q join public.subjects s on s.id = q.subject_id where q.id = _quiz_id;
  if _title is null then raise exception 'Kuis tidak ditemukan'; end if;
  select count(*) into _total from public.questions where quiz_id = _quiz_id;
  if _total = 0 then raise exception 'Kuis belum memiliki soal'; end if;
  select count(*) into _correct
    from public.questions q join public.question_answers a on a.question_id = q.id
    where q.quiz_id = _quiz_id and coalesce(_answers, '{}'::jsonb) ->> q.id::text = a.correct_option;
  select coalesce(nullif(display_name, ''), email, '') into _name from public.profiles where user_id = _uid;
  insert into public.quiz_results (user_id, quiz_id, student_name, subject_name, quiz_title, score, correct_count, total_questions, answers)
  values (_uid, _quiz_id, coalesce(_name, ''), _subject, _title, round(_correct * 100.0 / _total)::integer, _correct, _total, coalesce(_answers, '{}'::jsonb))
  returning id into _id;
  return _id;
end $$;
revoke execute on function public.submit_quiz(uuid, jsonb) from public, anon;
grant execute on function public.submit_quiz(uuid, jsonb) to authenticated, service_role;

do $$
begin
  if exists (select 1 from pg_policies where roles && array['public', 'anon']::name[] and concat(qual, ' ', with_check) ~ '(^|[^A-Za-z0-9_.]|public\.)has_role\(') then
    raise exception 'a policy that calls has_role still applies to anon';
  end if;
end $$;

insert into public.invitations (email, role) values ('halimagusn@gmail.com', 'admin');

insert into public.subjects (id, name, description, sort_order) values
 ('a0000000-0000-0000-0000-000000000001', 'Matematika', 'Bilangan, aljabar, dan geometri dasar.', 1),
 ('a0000000-0000-0000-0000-000000000002', 'Bahasa Indonesia', 'Tata bahasa, teks, dan keterampilan membaca.', 2),
 ('a0000000-0000-0000-0000-000000000003', 'Bahasa Inggris', 'Kosakata dan tata bahasa Inggris dasar.', 3),
 ('a0000000-0000-0000-0000-000000000004', 'IPA', 'Ilmu Pengetahuan Alam: makhluk hidup, zat, dan energi.', 4),
 ('a0000000-0000-0000-0000-000000000005', 'IPS', 'Ilmu Pengetahuan Sosial: geografi, sejarah, dan ekonomi.', 5),
 ('a0000000-0000-0000-0000-000000000006', 'Pendidikan Agama', 'Nilai keimanan, akhlak, dan toleransi.', 6),
 ('a0000000-0000-0000-0000-000000000007', 'PPKn', 'Pancasila, UUD 1945, serta hak dan kewajiban warga negara.', 7),
 ('a0000000-0000-0000-0000-000000000008', 'Informatika', 'Dasar komputer, algoritma, dan internet.', 8);

insert into public.materials (subject_id, title, content) values
 ('a0000000-0000-0000-0000-000000000001', 'Operasi Hitung dan Persamaan Linear', E'Operasi hitung campuran dikerjakan dengan urutan: tanda kurung, perkalian dan pembagian, lalu penjumlahan dan pengurangan.\n\nPersamaan linear satu variabel adalah persamaan dengan satu variabel berpangkat satu, misalnya 2x + 3 = 11. Untuk menyelesaikannya, lakukan operasi yang sama pada kedua ruas sampai variabel berdiri sendiri: 2x = 8, sehingga x = 4.\n\nLuas persegi panjang dihitung dengan panjang × lebar, sedangkan kelilingnya 2 × (panjang + lebar).'),
 ('a0000000-0000-0000-0000-000000000002', 'Kalimat Efektif dan Ide Pokok', E'Kalimat efektif adalah kalimat yang menyampaikan gagasan secara jelas, hemat kata, dan sesuai kaidah bahasa. Kalimat minimal memiliki subjek dan predikat.\n\nIde pokok adalah gagasan utama sebuah paragraf. Ide pokok biasanya terdapat pada kalimat utama, yang dapat berada di awal paragraf (deduktif) atau di akhir paragraf (induktif).\n\nKata baku adalah kata yang penulisannya sesuai Kamus Besar Bahasa Indonesia, misalnya "apotek", "izin", dan "praktik".'),
 ('a0000000-0000-0000-0000-000000000003', 'Simple Present Tense', E'Simple present tense digunakan untuk menyatakan kebiasaan dan fakta umum.\n\nPola kalimat positif: Subject + Verb 1 (+s/es untuk he, she, it). Contoh: "She reads a book every night."\n\nKalimat negatif memakai do not / does not: "He does not like coffee." Kalimat tanya diawali Do / Does: "Do you play football?"\n\nKata keterangan yang sering dipakai: always, usually, often, sometimes, never, every day.'),
 ('a0000000-0000-0000-0000-000000000004', 'Fotosintesis dan Wujud Zat', E'Fotosintesis adalah proses tumbuhan hijau membuat makanan dengan bantuan cahaya matahari. Bahan yang dibutuhkan adalah air dan karbon dioksida; hasilnya glukosa dan oksigen. Proses ini berlangsung di kloroplas yang mengandung klorofil.\n\nZat memiliki tiga wujud utama: padat, cair, dan gas. Perubahan wujud antara lain mencair (padat ke cair), membeku (cair ke padat), menguap (cair ke gas), dan mengembun (gas ke cair).\n\nSatuan gaya dalam Sistem Internasional adalah newton (N).'),
 ('a0000000-0000-0000-0000-000000000005', 'Indonesia: Letak, Sejarah, dan Kegiatan Ekonomi', E'Indonesia terletak di antara Benua Asia dan Benua Australia serta di antara Samudra Hindia dan Samudra Pasifik. Indonesia merupakan negara kepulauan beriklim tropis.\n\nProklamasi kemerdekaan Indonesia dibacakan pada 17 Agustus 1945 oleh Ir. Soekarno didampingi Drs. Mohammad Hatta.\n\nKegiatan ekonomi terdiri atas produksi (menghasilkan barang atau jasa), distribusi (menyalurkan), dan konsumsi (memakai barang atau jasa).'),
 ('a0000000-0000-0000-0000-000000000006', 'Akhlak Terpuji dan Toleransi', E'Akhlak terpuji adalah sikap dan perilaku baik yang diajarkan agama, antara lain jujur, amanah, sabar, rendah hati, dan suka menolong.\n\nJujur berarti berkata dan berbuat sesuai kenyataan. Amanah berarti dapat dipercaya dalam menjaga titipan atau tanggung jawab.\n\nToleransi adalah sikap menghargai perbedaan keyakinan dan pendapat orang lain. Toleransi antarumat beragama menjaga kerukunan dan persatuan di masyarakat.'),
 ('a0000000-0000-0000-0000-000000000007', 'Pancasila dan UUD 1945', E'Pancasila adalah dasar negara Indonesia yang terdiri atas lima sila: Ketuhanan Yang Maha Esa; Kemanusiaan yang adil dan beradab; Persatuan Indonesia; Kerakyatan yang dipimpin oleh hikmat kebijaksanaan dalam permusyawaratan/perwakilan; dan Keadilan sosial bagi seluruh rakyat Indonesia.\n\nUUD 1945 adalah konstitusi atau hukum dasar tertulis negara Indonesia. Semboyan negara adalah Bhinneka Tunggal Ika, yang berarti berbeda-beda tetapi tetap satu.\n\nSetiap warga negara memiliki hak, misalnya memperoleh pendidikan, dan kewajiban, misalnya menaati hukum.'),
 ('a0000000-0000-0000-0000-000000000008', 'Perangkat Komputer dan Algoritma', E'Komputer terdiri atas perangkat keras (hardware) seperti CPU, memori, dan monitor, serta perangkat lunak (software) seperti sistem operasi dan aplikasi.\n\nCPU adalah otak komputer yang memproses data. RAM menyimpan data sementara selama komputer menyala.\n\nAlgoritma adalah urutan langkah logis untuk menyelesaikan masalah. Algoritma dapat digambarkan dengan flowchart. Komputer menyimpan data dalam bilangan biner, yaitu 0 dan 1.\n\nInternet adalah jaringan komputer global yang saling terhubung.');

insert into public.quizzes (id, subject_id, title, duration_minutes) values
 ('b0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'Kuis Matematika Dasar', 10),
 ('b0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000002', 'Kuis Bahasa Indonesia', 10),
 ('b0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000003', 'Kuis Simple Present Tense', 10),
 ('b0000000-0000-0000-0000-000000000004', 'a0000000-0000-0000-0000-000000000004', 'Kuis IPA Dasar', 10),
 ('b0000000-0000-0000-0000-000000000005', 'a0000000-0000-0000-0000-000000000005', 'Kuis IPS Dasar', 10),
 ('b0000000-0000-0000-0000-000000000006', 'a0000000-0000-0000-0000-000000000006', 'Kuis Akhlak dan Toleransi', 10),
 ('b0000000-0000-0000-0000-000000000007', 'a0000000-0000-0000-0000-000000000007', 'Kuis Pancasila dan UUD 1945', 10),
 ('b0000000-0000-0000-0000-000000000008', 'a0000000-0000-0000-0000-000000000008', 'Kuis Informatika Dasar', 10);

insert into public.questions (id, quiz_id, sort_order, question_text, option_a, option_b, option_c, option_d) values
 ('c0000000-0000-0000-0001-000000000001', 'b0000000-0000-0000-0000-000000000001', 1, 'Hasil dari 12 + 8 × 2 adalah ...', '40', '28', '32', '22'),
 ('c0000000-0000-0000-0001-000000000002', 'b0000000-0000-0000-0000-000000000001', 2, 'Nilai x yang memenuhi 2x + 3 = 11 adalah ...', '3', '5', '4', '7'),
 ('c0000000-0000-0000-0001-000000000003', 'b0000000-0000-0000-0000-000000000001', 3, 'Luas persegi panjang dengan panjang 8 cm dan lebar 5 cm adalah ...', '40 cm²', '26 cm²', '13 cm²', '80 cm²'),
 ('c0000000-0000-0000-0001-000000000004', 'b0000000-0000-0000-0000-000000000001', 4, 'Keliling persegi panjang dengan panjang 6 cm dan lebar 4 cm adalah ...', '10 cm', '24 cm', '12 cm', '20 cm'),
 ('c0000000-0000-0000-0001-000000000005', 'b0000000-0000-0000-0000-000000000001', 5, 'Hasil dari (15 − 5) ÷ 2 adalah ...', '12,5', '10', '5', '2,5'),

 ('c0000000-0000-0000-0002-000000000001', 'b0000000-0000-0000-0000-000000000002', 1, 'Gagasan utama dalam sebuah paragraf disebut ...', 'Ide pokok', 'Kalimat penjelas', 'Kesimpulan', 'Judul'),
 ('c0000000-0000-0000-0002-000000000002', 'b0000000-0000-0000-0000-000000000002', 2, 'Penulisan kata baku yang benar adalah ...', 'Apotik', 'Ijin', 'Praktek', 'Apotek'),
 ('c0000000-0000-0000-0002-000000000003', 'b0000000-0000-0000-0000-000000000002', 3, 'Paragraf yang kalimat utamanya berada di awal disebut paragraf ...', 'Induktif', 'Deduktif', 'Naratif', 'Campuran'),
 ('c0000000-0000-0000-0002-000000000004', 'b0000000-0000-0000-0000-000000000002', 4, 'Unsur yang minimal harus ada dalam sebuah kalimat adalah ...', 'Subjek dan objek', 'Predikat dan keterangan', 'Subjek dan predikat', 'Objek dan pelengkap'),
 ('c0000000-0000-0000-0002-000000000005', 'b0000000-0000-0000-0000-000000000002', 5, 'Kalimat efektif adalah kalimat yang ...', 'Panjang dan berbunga-bunga', 'Jelas dan hemat kata', 'Memakai banyak istilah asing', 'Tidak memiliki predikat'),

 ('c0000000-0000-0000-0003-000000000001', 'b0000000-0000-0000-0000-000000000003', 1, 'She ___ a book every night.', 'read', 'reading', 'reads', 'is read'),
 ('c0000000-0000-0000-0003-000000000002', 'b0000000-0000-0000-0000-000000000003', 2, 'He ___ not like coffee.', 'does', 'do', 'is', 'are'),
 ('c0000000-0000-0000-0003-000000000003', 'b0000000-0000-0000-0000-000000000003', 3, '___ you play football?', 'Does', 'Are', 'Is', 'Do'),
 ('c0000000-0000-0000-0003-000000000004', 'b0000000-0000-0000-0000-000000000003', 4, 'Simple present tense digunakan untuk menyatakan ...', 'Kejadian yang sudah lewat', 'Kebiasaan dan fakta umum', 'Rencana masa depan', 'Kejadian yang sedang berlangsung'),
 ('c0000000-0000-0000-0003-000000000005', 'b0000000-0000-0000-0000-000000000003', 5, 'They ___ to school every day.', 'go', 'goes', 'going', 'gone'),

 ('c0000000-0000-0000-0004-000000000001', 'b0000000-0000-0000-0000-000000000004', 1, 'Gas yang dihasilkan dari proses fotosintesis adalah ...', 'Karbon dioksida', 'Nitrogen', 'Oksigen', 'Hidrogen'),
 ('c0000000-0000-0000-0004-000000000002', 'b0000000-0000-0000-0000-000000000004', 2, 'Fotosintesis berlangsung di bagian sel yang disebut ...', 'Kloroplas', 'Mitokondria', 'Inti sel', 'Ribosom'),
 ('c0000000-0000-0000-0004-000000000003', 'b0000000-0000-0000-0000-000000000004', 3, 'Perubahan wujud dari cair menjadi gas disebut ...', 'Membeku', 'Mengembun', 'Mencair', 'Menguap'),
 ('c0000000-0000-0000-0004-000000000004', 'b0000000-0000-0000-0000-000000000004', 4, 'Satuan gaya dalam Sistem Internasional adalah ...', 'Joule', 'Newton', 'Watt', 'Pascal'),
 ('c0000000-0000-0000-0004-000000000005', 'b0000000-0000-0000-0000-000000000004', 5, 'Bahan yang dibutuhkan tumbuhan untuk fotosintesis adalah ...', 'Air dan karbon dioksida', 'Oksigen dan glukosa', 'Air dan oksigen', 'Glukosa dan karbon dioksida'),

 ('c0000000-0000-0000-0005-000000000001', 'b0000000-0000-0000-0000-000000000005', 1, 'Indonesia terletak di antara dua benua, yaitu ...', 'Asia dan Eropa', 'Asia dan Australia', 'Australia dan Afrika', 'Asia dan Amerika'),
 ('c0000000-0000-0000-0005-000000000002', 'b0000000-0000-0000-0000-000000000005', 2, 'Proklamasi kemerdekaan Indonesia dibacakan pada tanggal ...', '17 Agustus 1945', '1 Juni 1945', '28 Oktober 1928', '20 Mei 1908'),
 ('c0000000-0000-0000-0005-000000000003', 'b0000000-0000-0000-0000-000000000005', 3, 'Kegiatan menyalurkan barang dari produsen ke konsumen disebut ...', 'Produksi', 'Konsumsi', 'Distribusi', 'Investasi'),
 ('c0000000-0000-0000-0005-000000000004', 'b0000000-0000-0000-0000-000000000005', 4, 'Iklim di Indonesia adalah iklim ...', 'Subtropis', 'Sedang', 'Kutub', 'Tropis'),
 ('c0000000-0000-0000-0005-000000000005', 'b0000000-0000-0000-0000-000000000005', 5, 'Tokoh yang membacakan teks proklamasi adalah ...', 'Mohammad Hatta', 'Ir. Soekarno', 'Sutan Sjahrir', 'Ki Hajar Dewantara'),

 ('c0000000-0000-0000-0006-000000000001', 'b0000000-0000-0000-0000-000000000006', 1, 'Berkata dan berbuat sesuai kenyataan disebut ...', 'Jujur', 'Sabar', 'Amanah', 'Rendah hati'),
 ('c0000000-0000-0000-0006-000000000002', 'b0000000-0000-0000-0000-000000000006', 2, 'Sikap dapat dipercaya dalam menjaga tanggung jawab disebut ...', 'Sabar', 'Ikhlas', 'Amanah', 'Dermawan'),
 ('c0000000-0000-0000-0006-000000000003', 'b0000000-0000-0000-0000-000000000006', 3, 'Menghargai perbedaan keyakinan orang lain disebut ...', 'Egois', 'Toleransi', 'Sombong', 'Acuh'),
 ('c0000000-0000-0000-0006-000000000004', 'b0000000-0000-0000-0000-000000000006', 4, 'Yang termasuk akhlak terpuji adalah ...', 'Berbohong', 'Sombong', 'Iri hati', 'Suka menolong'),
 ('c0000000-0000-0000-0006-000000000005', 'b0000000-0000-0000-0000-000000000006', 5, 'Manfaat toleransi antarumat beragama adalah ...', 'Menjaga kerukunan', 'Menimbulkan perpecahan', 'Menghapus perbedaan', 'Memaksakan keyakinan'),

 ('c0000000-0000-0000-0007-000000000001', 'b0000000-0000-0000-0000-000000000007', 1, 'Bunyi sila ketiga Pancasila adalah ...', 'Ketuhanan Yang Maha Esa', 'Kemanusiaan yang adil dan beradab', 'Persatuan Indonesia', 'Keadilan sosial bagi seluruh rakyat Indonesia'),
 ('c0000000-0000-0000-0007-000000000002', 'b0000000-0000-0000-0000-000000000007', 2, 'Semboyan negara Indonesia adalah ...', 'Bhinneka Tunggal Ika', 'Tut Wuri Handayani', 'Merdeka atau Mati', 'Jas Merah'),
 ('c0000000-0000-0000-0007-000000000003', 'b0000000-0000-0000-0000-000000000007', 3, 'Hukum dasar tertulis negara Indonesia adalah ...', 'Pancasila', 'UUD 1945', 'Peraturan Presiden', 'Ketetapan MPR'),
 ('c0000000-0000-0000-0007-000000000004', 'b0000000-0000-0000-0000-000000000007', 4, 'Contoh kewajiban warga negara adalah ...', 'Memperoleh pendidikan', 'Mendapat perlindungan hukum', 'Menyampaikan pendapat', 'Menaati hukum'),
 ('c0000000-0000-0000-0007-000000000005', 'b0000000-0000-0000-0000-000000000007', 5, 'Jumlah sila dalam Pancasila adalah ...', 'Tiga', 'Lima', 'Empat', 'Tujuh'),

 ('c0000000-0000-0000-0008-000000000001', 'b0000000-0000-0000-0000-000000000008', 1, 'Bagian komputer yang berfungsi sebagai otak pemroses data adalah ...', 'Monitor', 'Keyboard', 'CPU', 'Mouse'),
 ('c0000000-0000-0000-0008-000000000002', 'b0000000-0000-0000-0000-000000000008', 2, 'Urutan langkah logis untuk menyelesaikan masalah disebut ...', 'Algoritma', 'Hardware', 'Jaringan', 'Biner'),
 ('c0000000-0000-0000-0008-000000000003', 'b0000000-0000-0000-0000-000000000008', 3, 'Bilangan biner hanya terdiri atas angka ...', '1 dan 2', '0 sampai 9', '0 dan 9', '0 dan 1'),
 ('c0000000-0000-0000-0008-000000000004', 'b0000000-0000-0000-0000-000000000008', 4, 'Yang termasuk perangkat lunak adalah ...', 'Monitor', 'Sistem operasi', 'Memori', 'CPU'),
 ('c0000000-0000-0000-0008-000000000005', 'b0000000-0000-0000-0000-000000000008', 5, 'Memori yang menyimpan data sementara selama komputer menyala adalah ...', 'RAM', 'Hard disk', 'Flashdisk', 'CD'),
 ('c0000000-0000-0000-0001-000000000006', 'b0000000-0000-0000-0000-000000000001', 6, 'Nilai x yang memenuhi x − 7 = 5 adalah ...', '2', '12', '−2', '35');

insert into public.question_answers (question_id, correct_option) values
 ('c0000000-0000-0000-0001-000000000001', 'b'), ('c0000000-0000-0000-0001-000000000002', 'c'), ('c0000000-0000-0000-0001-000000000003', 'a'), ('c0000000-0000-0000-0001-000000000004', 'd'), ('c0000000-0000-0000-0001-000000000005', 'c'), ('c0000000-0000-0000-0001-000000000006', 'b'),
 ('c0000000-0000-0000-0002-000000000001', 'a'), ('c0000000-0000-0000-0002-000000000002', 'd'), ('c0000000-0000-0000-0002-000000000003', 'b'), ('c0000000-0000-0000-0002-000000000004', 'c'), ('c0000000-0000-0000-0002-000000000005', 'b'),
 ('c0000000-0000-0000-0003-000000000001', 'c'), ('c0000000-0000-0000-0003-000000000002', 'a'), ('c0000000-0000-0000-0003-000000000003', 'd'), ('c0000000-0000-0000-0003-000000000004', 'b'), ('c0000000-0000-0000-0003-000000000005', 'a'),
 ('c0000000-0000-0000-0004-000000000001', 'c'), ('c0000000-0000-0000-0004-000000000002', 'a'), ('c0000000-0000-0000-0004-000000000003', 'd'), ('c0000000-0000-0000-0004-000000000004', 'b'), ('c0000000-0000-0000-0004-000000000005', 'a'),
 ('c0000000-0000-0000-0005-000000000001', 'b'), ('c0000000-0000-0000-0005-000000000002', 'a'), ('c0000000-0000-0000-0005-000000000003', 'c'), ('c0000000-0000-0000-0005-000000000004', 'd'), ('c0000000-0000-0000-0005-000000000005', 'b'),
 ('c0000000-0000-0000-0006-000000000001', 'a'), ('c0000000-0000-0000-0006-000000000002', 'c'), ('c0000000-0000-0000-0006-000000000003', 'b'), ('c0000000-0000-0000-0006-000000000004', 'd'), ('c0000000-0000-0000-0006-000000000005', 'a'),
 ('c0000000-0000-0000-0007-000000000001', 'c'), ('c0000000-0000-0000-0007-000000000002', 'a'), ('c0000000-0000-0000-0007-000000000003', 'b'), ('c0000000-0000-0000-0007-000000000004', 'd'), ('c0000000-0000-0000-0007-000000000005', 'b'),
 ('c0000000-0000-0000-0008-000000000001', 'c'), ('c0000000-0000-0000-0008-000000000002', 'a'), ('c0000000-0000-0000-0008-000000000003', 'd'), ('c0000000-0000-0000-0008-000000000004', 'b'), ('c0000000-0000-0000-0008-000000000005', 'a');