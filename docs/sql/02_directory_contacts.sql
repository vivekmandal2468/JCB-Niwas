-- JCB Niwas — Step 6: Live Directory Contacts Table & RLS Policies
-- Run this once in your Supabase Dashboard -> SQL Editor.

create table if not exists public.directory_contacts (
  id text primary key default gen_random_uuid()::text,
  category text not null check (
    category in ('STUDENT_COUNCIL', 'MAINTENANCE', 'ATTENDANT', 'ADMINISTRATION')
  ),
  role_title text not null,
  person_name text not null,
  phone_number text not null default '',
  shift_or_room text not null default '',
  sort_order integer not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists directory_contacts_category_order_idx
  on public.directory_contacts (category, sort_order, created_at);

create or replace function public.set_directory_contacts_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_directory_contacts_updated_at on public.directory_contacts;
create trigger trg_directory_contacts_updated_at
  before update on public.directory_contacts
  for each row
  execute function public.set_directory_contacts_updated_at();

alter table public.directory_contacts enable row level security;

drop policy if exists "Anyone can read directory contacts" on public.directory_contacts;
create policy "Anyone can read directory contacts"
  on public.directory_contacts
  for select
  using (true);

drop policy if exists "Admins can insert directory contacts" on public.directory_contacts;
create policy "Admins can insert directory contacts"
  on public.directory_contacts
  for insert
  with check (
    exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.role in ('admin', 'super_admin')
    )
  );

drop policy if exists "Admins can update directory contacts" on public.directory_contacts;
create policy "Admins can update directory contacts"
  on public.directory_contacts
  for update
  using (
    exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.role in ('admin', 'super_admin')
    )
  );

drop policy if exists "Admins can delete directory contacts" on public.directory_contacts;
create policy "Admins can delete directory contacts"
  on public.directory_contacts
  for delete
  using (
    exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.role in ('admin', 'super_admin')
    )
  );

-- Idempotent seed matching src/lib/hostel-data.js
insert into public.directory_contacts
  (id, category, role_title, person_name, phone_number, shift_or_room, sort_order)
values
  ('1',  'ADMINISTRATION',  'Warden, JCB Hostel',                                     'Dr. Rohit Kumar',       '',           'Hostel Office',                  10),
  ('2',  'ATTENDANT',       'Morning Attendant',                                      'Sumit Kumar',           '9873441365', '8:00 AM – 4:00 PM (Rest: Sun)',   20),
  ('3',  'ATTENDANT',       'Day Reliever',                                           'Manoj Hooda',           '9953142128', '8:00 AM – 4:00 PM',               30),
  ('4',  'ATTENDANT',       'Night Attendant',                                        'J.P. Pandey',           '8587087148', '4:00 PM – 12:00 AM (Rest: Tue)',  40),
  ('5',  'ATTENDANT',       'Night Reliever',                                         'Surender Sharma',       '8527872896', 'Night Shift',                     50),

  ('6',  'MAINTENANCE',     'Electrical Complaint Line',                              'General Electrical',    '9717493649', '24/7 Helpline',                   10),
  ('7',  'MAINTENANCE',     'Electrician (Day)',                                      'Muktadar Ali',          '7660360361', '9:00 AM – 5:00 PM (Rest: Sat)',   20),
  ('8',  'MAINTENANCE',     'Electrician (Night)',                                    'Ramdas',                '7503534743', '10:00 PM – 6:00 AM (Rest: Tue)',  30),
  ('9',  'MAINTENANCE',     'Plumber',                                                'Ranbir Singh',          '8800360511', 'Plumbing Maintenance',            40),
  ('10', 'MAINTENANCE',     'Water Cooler Technician',                                'Sandeep Kumar',         '9212262726', 'RO & Coolers',                    50),
  ('11', 'MAINTENANCE',     'Wi-Fi / CT Cable',                                       'Internet Support',      '8585978383', 'Network & LAN',                   60),
  ('12', 'MAINTENANCE',     'Emergency / Monkey Control',                             'Campus Control',        '8448704087', 'Emergency Response',              70),

  ('13', 'STUDENT_COUNCIL', 'President',                                              'Mr. Dheeraj',           '9760964865', 'Room 210 • 24/CS/160',            10),
  ('14', 'STUDENT_COUNCIL', 'Vice-President',                                         'Mr. Piyush',            '8000470958', 'Room 338 • 24/BT/48',             20),
  ('15', 'STUDENT_COUNCIL', 'General Secretary',                                      'Mr. Jatin Gupta',       '9034602219', 'Room 208 • 24/EE/123',            30),
  ('16', 'STUDENT_COUNCIL', 'Mess Secretary',                                         'Mr. Ayush Thakur',      '7838004887', 'Room 225 • 24/CS/128',            40),
  ('17', 'STUDENT_COUNCIL', 'Cultural and Soft Skills Secretary',                     'Mr. Lokesh Sharma',     '9704457475', 'Room 328 • 24/EP/057',            50),
  ('18', 'STUDENT_COUNCIL', 'Sports Secretary',                                       'Mr. Harshit Yadav',     '7701868227', 'Room 314 • 24/CS/203',            60),
  ('19', 'STUDENT_COUNCIL', 'Academic and Career Secretary',                          'Mr. Kishlay',           '8368139841', 'Room 331 • 24/EE/136',            70),
  ('20', 'STUDENT_COUNCIL', 'Technical Events Secretary',                             'Mr. Pratyaksh Semwal',  '7906925732', 'Room 129 • 25/CS/317',            80),
  ('21', 'STUDENT_COUNCIL', 'Environment and Sustainability Secretary',               'Mr. Harshit Kumar',     '9065848200', 'Room 207 • 24/EN/025',            90),
  ('22', 'STUDENT_COUNCIL', 'Social Media Publication and Communications Secretary',  'Mr. Animesh Aggarwal',  '8800406466', 'Room 238 • 25/CS/043',           100)
on conflict (id) do nothing;
