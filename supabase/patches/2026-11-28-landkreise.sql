-- Landkreise around Munich become selectable areas (codes like LK09184), and public Spark
-- points may now lie anywhere in Munich plus the seven surrounding Landkreise.
alter table public.districts drop constraint if exists districts_code_check;
alter table public.districts add constraint districts_code_check check (code ~ '^[0-9]{2}$' or code ~ '^LK[0-9]{5}$');

alter table public.sparks drop constraint if exists sparks_public_lat_check;
alter table public.sparks drop constraint if exists sparks_public_lng_check;
alter table public.sparks add constraint sparks_public_lat_check check (public_lat between 47.7 and 48.8);
alter table public.sparks add constraint sparks_public_lng_check check (public_lng between 10.9 and 12.4);

begin;
insert into public.sound_profiles (id, name, style, bpm, config) values
('olympiapark', 'Olympiapark', 'energetic sporty electronic', 128, '{"id":"olympiapark","name":"Olympiapark","style":"energetic sporty electronic","bpm":128,"lead":"saw","octave":0,"bass":"synth","drums":"electro","pad":"none","swing":0,"reverb":0.15,"timbre":"synth bass, electronic percussion","color":"#679CBA"}'::jsonb),
('altstadt', 'Altstadt / Marienplatz', 'historic orchestral', 90, '{"id":"altstadt","name":"Altstadt / Marienplatz","style":"historic orchestral","bpm":90,"lead":"bell","octave":0,"bass":"soft","drums":"none","pad":"strings","swing":0,"reverb":0.45,"timbre":"bells, strings","color":"#DDA63D"}'::jsonb),
('englischer-garten', 'Englischer Garten', 'peaceful acoustic', 65, '{"id":"englischer-garten","name":"Englischer Garten","style":"peaceful acoustic","bpm":65,"lead":"flute","octave":1,"bass":"none","drums":"none","pad":"warm","swing":0,"reverb":0.4,"timbre":"flute-like synth, plucked strings","color":"#5E8C61"}'::jsonb),
('isar', 'Isar', 'flowing ambient', 75, '{"id":"isar","name":"Isar","style":"flowing ambient","bpm":75,"lead":"harp","octave":0,"bass":"none","drums":"none","pad":"ambient","swing":0,"reverb":0.6,"timbre":"harp-like pluck, pads","color":"#4F8FA8"}'::jsonb),
('glockenbach', 'Glockenbachviertel', 'indie pop / funk', 120, '{"id":"glockenbach","name":"Glockenbachviertel","style":"indie pop / funk","bpm":120,"lead":"brightkeys","octave":0,"bass":"synth","drums":"funk","pad":"none","swing":0.1,"reverb":0.15,"timbre":"bright keys, bass, percussion","color":"#E08A3C"}'::jsonb),
('maxvorstadt', 'Maxvorstadt', 'minimal modern classical', 100, '{"id":"maxvorstadt","name":"Maxvorstadt","style":"minimal modern classical","bpm":100,"lead":"piano","octave":0,"bass":"none","drums":"none","pad":"strings","swing":0,"reverb":0.35,"timbre":"piano, soft strings","color":"#9B80B6"}'::jsonb),
('schwabing', 'Schwabing-West', 'bohemian jazz', 110, '{"id":"schwabing","name":"Schwabing-West","style":"bohemian jazz","bpm":110,"lead":"epiano","octave":0,"bass":"walking","drums":"brush","pad":"none","swing":0.33,"reverb":0.2,"timbre":"keys, walking bass, brushes","color":"#C47785"}'::jsonb),
('au-haidhausen', 'Au-Haidhausen', 'acoustic guitar', 92, '{"id":"au-haidhausen","name":"Au-Haidhausen","style":"acoustic guitar","bpm":92,"lead":"guitar","octave":0,"bass":"soft","drums":"none","pad":"none","swing":0.15,"reverb":0.3,"timbre":"plucked guitar","color":"#A0703F"}'::jsonb),
('milbertshofen', 'Milbertshofen-Am Hart', 'percussive groove', 104, '{"id":"milbertshofen","name":"Milbertshofen-Am Hart","style":"percussive groove","bpm":104,"lead":"marimba","octave":0,"bass":"soft","drums":"hand","pad":"none","swing":0.12,"reverb":0.2,"timbre":"marimba, hand percussion","color":"#B5654A"}'::jsonb),
('sendling', 'Sendling', 'folk accordion waltz', 108, '{"id":"sendling","name":"Sendling","style":"folk accordion waltz","bpm":108,"lead":"accordion","octave":0,"bass":"soft","drums":"waltz","pad":"none","swing":0,"reverb":0.2,"timbre":"accordion, waltz beat","color":"#8C6D3F"}'::jsonb),
('westpark', 'Sendling-Westpark', 'lo-fi park beats', 82, '{"id":"westpark","name":"Sendling-Westpark","style":"lo-fi park beats","bpm":82,"lead":"kalimba","octave":0,"bass":"soft","drums":"lofi","pad":"warm","swing":0.2,"reverb":0.25,"timbre":"kalimba, lo-fi drums","color":"#6E9E7A"}'::jsonb),
('westend', 'Schwanthalerhöhe', 'global steel-pan groove', 116, '{"id":"westend","name":"Schwanthalerhöhe","style":"global steel-pan groove","bpm":116,"lead":"steelpan","octave":0,"bass":"synth","drums":"hand","pad":"none","swing":0.1,"reverb":0.2,"timbre":"steel pan, hand drums","color":"#D06B4A"}'::jsonb),
('nymphenburg', 'Neuhausen-Nymphenburg', 'baroque music box', 84, '{"id":"nymphenburg","name":"Neuhausen-Nymphenburg","style":"baroque music box","bpm":84,"lead":"musicbox","octave":1,"bass":"none","drums":"none","pad":"strings","swing":0,"reverb":0.45,"timbre":"music box, strings","color":"#B9A06A"}'::jsonb),
('moosach', 'Moosach', 'clarinet swing', 118, '{"id":"moosach","name":"Moosach","style":"clarinet swing","bpm":118,"lead":"clarinet","octave":0,"bass":"walking","drums":"brush","pad":"none","swing":0.3,"reverb":0.2,"timbre":"clarinet, walking bass","color":"#7C8DB5"}'::jsonb),
('freimann', 'Schwabing-Freimann', 'soul organ', 112, '{"id":"freimann","name":"Schwabing-Freimann","style":"soul organ","bpm":112,"lead":"organ","octave":0,"bass":"pulse","drums":"funk","pad":"none","swing":0.15,"reverb":0.2,"timbre":"organ, funk drums","color":"#A65A8C"}'::jsonb),
('bogenhausen', 'Bogenhausen', 'cocktail vibraphone', 88, '{"id":"bogenhausen","name":"Bogenhausen","style":"cocktail vibraphone","bpm":88,"lead":"vibes","octave":0,"bass":"soft","drums":"none","pad":"warm","swing":0.2,"reverb":0.35,"timbre":"vibraphone, warm pad","color":"#5C8FA3"}'::jsonb),
('berg-am-laim', 'Berg am Laim', 'choir hymn', 70, '{"id":"berg-am-laim","name":"Berg am Laim","style":"choir hymn","bpm":70,"lead":"choir","octave":0,"bass":"drone","drums":"none","pad":"ambient","swing":0,"reverb":0.55,"timbre":"choir, drone","color":"#8A7FB8"}'::jsonb),
('trudering', 'Trudering-Riem', 'airy flute and shaker', 104, '{"id":"trudering","name":"Trudering-Riem","style":"airy flute and shaker","bpm":104,"lead":"flute","octave":0,"bass":"pulse","drums":"shaker","pad":"none","swing":0,"reverb":0.25,"timbre":"flute, shaker","color":"#6FAE9A"}'::jsonb),
('perlach', 'Ramersdorf-Perlach', 'boom-bap keys', 90, '{"id":"perlach","name":"Ramersdorf-Perlach","style":"boom-bap keys","bpm":90,"lead":"epiano","octave":0,"bass":"synth","drums":"lofi","pad":"none","swing":0.25,"reverb":0.15,"timbre":"electric piano, boom-bap","color":"#C2864E"}'::jsonb),
('obergiesing', 'Obergiesing-Fasangarten', 'stadium brass march', 120, '{"id":"obergiesing","name":"Obergiesing-Fasangarten","style":"stadium brass march","bpm":120,"lead":"brass","octave":0,"bass":"soft","drums":"march","pad":"none","swing":0,"reverb":0.2,"timbre":"brass, snare march","color":"#B04A4A"}'::jsonb),
('untergiesing', 'Untergiesing-Harlaching', 'riverbank folk pluck', 96, '{"id":"untergiesing","name":"Untergiesing-Harlaching","style":"riverbank folk pluck","bpm":96,"lead":"guitar","octave":1,"bass":"soft","drums":"shaker","pad":"none","swing":0.1,"reverb":0.3,"timbre":"high guitar, shaker","color":"#7FA05A"}'::jsonb),
('solln', 'Thalkirchen-Obersendling-Forstenried-Fürstenried-Solln', 'forest kalimba ambient', 72, '{"id":"solln","name":"Thalkirchen-Obersendling-Forstenried-Fürstenried-Solln","style":"forest kalimba ambient","bpm":72,"lead":"kalimba","octave":0,"bass":"drone","drums":"none","pad":"ambient","swing":0,"reverb":0.5,"timbre":"kalimba, drone","color":"#4E7D5B"}'::jsonb),
('hadern', 'Hadern', 'bright harp pop', 98, '{"id":"hadern","name":"Hadern","style":"bright harp pop","bpm":98,"lead":"harp","octave":0,"bass":"soft","drums":"shaker","pad":"warm","swing":0,"reverb":0.3,"timbre":"harp, shaker","color":"#5FA0B5"}'::jsonb),
('pasing', 'Pasing-Obermenzing', 'classic piano trio', 104, '{"id":"pasing","name":"Pasing-Obermenzing","style":"classic piano trio","bpm":104,"lead":"piano","octave":0,"bass":"walking","drums":"brush","pad":"none","swing":0.3,"reverb":0.2,"timbre":"piano, bass, brushes","color":"#94709E"}'::jsonb),
('aubing', 'Aubing-Lochhausen-Langwied-Freiham', 'new-town synth pop', 124, '{"id":"aubing","name":"Aubing-Lochhausen-Langwied-Freiham","style":"new-town synth pop","bpm":124,"lead":"brightkeys","octave":0,"bass":"pulse","drums":"electro","pad":"none","swing":0,"reverb":0.15,"timbre":"bright synth, electro beat","color":"#E0A23C"}'::jsonb),
('allach', 'Allach-Untermenzing', 'minimal marimba', 112, '{"id":"allach","name":"Allach-Untermenzing","style":"minimal marimba","bpm":112,"lead":"marimba","octave":1,"bass":"pulse","drums":"none","pad":"warm","swing":0,"reverb":0.3,"timbre":"high marimba, pulse bass","color":"#B8794A"}'::jsonb),
('hasenbergl', 'Feldmoching-Hasenbergl', 'fast synth grime', 132, '{"id":"hasenbergl","name":"Feldmoching-Hasenbergl","style":"fast synth grime","bpm":132,"lead":"saw","octave":0,"bass":"synth","drums":"funk","pad":"none","swing":0.1,"reverb":0.1,"timbre":"saw lead, synth bass","color":"#5B6FB0"}'::jsonb),
('laim', 'Laim', 'jazzy vibes', 112, '{"id":"laim","name":"Laim","style":"jazzy vibes","bpm":112,"lead":"vibes","octave":0,"bass":"walking","drums":"brush","pad":"none","swing":0.3,"reverb":0.2,"timbre":"vibraphone, walking bass","color":"#4D9C9C"}'::jsonb),
('lk-09184', 'Landkreis München', 'science-park techno kalimba', 120, '{"id":"lk-09184","name":"Landkreis München","style":"science-park techno kalimba","bpm":120,"lead":"kalimba","octave":0,"bass":"synth","drums":"electro","pad":"none","swing":0,"reverb":0.15,"timbre":"kalimba, electro beat","color":"#3F8C8C"}'::jsonb),
('lk-09178', 'Landkreis Freising', 'cathedral choir waltz', 96, '{"id":"lk-09178","name":"Landkreis Freising","style":"cathedral choir waltz","bpm":96,"lead":"choir","octave":0,"bass":"soft","drums":"waltz","pad":"strings","swing":0,"reverb":0.45,"timbre":"choir, strings, waltz","color":"#9A6FAF"}'::jsonb),
('lk-09174', 'Landkreis Dachau', 'impressionist piano', 66, '{"id":"lk-09174","name":"Landkreis Dachau","style":"impressionist piano","bpm":66,"lead":"piano","octave":1,"bass":"none","drums":"none","pad":"ambient","swing":0,"reverb":0.5,"timbre":"high piano, ambient pad","color":"#C08A5A"}'::jsonb),
('lk-09175', 'Landkreis Ebersberg', 'forest flute', 62, '{"id":"lk-09175","name":"Landkreis Ebersberg","style":"forest flute","bpm":62,"lead":"flute","octave":1,"bass":"drone","drums":"none","pad":"ambient","swing":0,"reverb":0.5,"timbre":"flute, drone","color":"#4F8A5A"}'::jsonb),
('lk-09177', 'Landkreis Erding', 'jet-stream synth', 100, '{"id":"lk-09177","name":"Landkreis Erding","style":"jet-stream synth","bpm":100,"lead":"saw","octave":1,"bass":"pulse","drums":"shaker","pad":"ambient","swing":0,"reverb":0.3,"timbre":"high synth, shaker","color":"#5A8FC0"}'::jsonb),
('lk-09179', 'Landkreis Fürstenfeldbruck', 'abbey organ', 76, '{"id":"lk-09179","name":"Landkreis Fürstenfeldbruck","style":"abbey organ","bpm":76,"lead":"organ","octave":0,"bass":"drone","drums":"none","pad":"strings","swing":0,"reverb":0.5,"timbre":"organ, strings","color":"#8A6A4A"}'::jsonb),
('lk-09188', 'Landkreis Starnberg', 'lakeside harp', 70, '{"id":"lk-09188","name":"Landkreis Starnberg","style":"lakeside harp","bpm":70,"lead":"harp","octave":1,"bass":"none","drums":"none","pad":"warm","swing":0,"reverb":0.55,"timbre":"high harp, warm pad","color":"#4A9AB0"}'::jsonb),
('default', 'Munich', 'warm melodic', 96, '{"id":"default","name":"Munich","style":"warm melodic","bpm":96,"lead":"softkeys","octave":0,"bass":"soft","drums":"none","pad":"warm","swing":0,"reverb":0.3,"timbre":"soft keys","color":"#294D40"}'::jsonb)
on conflict (id) do update set name = excluded.name, style = excluded.style, bpm = excluded.bpm, config = excluded.config;
insert into public.districts (code, name, center_lat, center_lng, profile_id) values
('01', 'Altstadt-Lehel', 48.1409, 11.5868, 'altstadt'),
('02', 'Ludwigsvorstadt-Isarvorstadt', 48.129, 11.5646, 'glockenbach'),
('03', 'Maxvorstadt', 48.1483, 11.5727, 'maxvorstadt'),
('04', 'Schwabing-West', 48.168, 11.5697, 'schwabing'),
('05', 'Au-Haidhausen', 48.1325, 11.5924, 'au-haidhausen'),
('06', 'Sendling', 48.1159, 11.5477, 'sendling'),
('07', 'Sendling-Westpark', 48.1149, 11.5249, 'westpark'),
('08', 'Schwanthalerhöhe', 48.136, 11.5378, 'westend'),
('09', 'Neuhausen-Nymphenburg', 48.1591, 11.5121, 'nymphenburg'),
('10', 'Moosach', 48.1832, 11.5044, 'moosach'),
('11', 'Milbertshofen-Am Hart', 48.1935, 11.5672, 'milbertshofen'),
('12', 'Schwabing-Freimann', 48.1962, 11.6098, 'freimann'),
('13', 'Bogenhausen', 48.1593, 11.6446, 'bogenhausen'),
('14', 'Berg am Laim', 48.13, 11.6304, 'berg-am-laim'),
('15', 'Trudering-Riem', 48.1214, 11.6892, 'trudering'),
('16', 'Ramersdorf-Perlach', 48.0953, 11.6483, 'perlach'),
('17', 'Obergiesing-Fasangarten', 48.1033, 11.5952, 'obergiesing'),
('18', 'Untergiesing-Harlaching', 48.0974, 11.559, 'untergiesing'),
('19', 'Thalkirchen-Obersendling-Forstenried-Fürstenried-Solln', 48.0892, 11.5163, 'solln'),
('20', 'Hadern', 48.1143, 11.4763, 'hadern'),
('21', 'Pasing-Obermenzing', 48.1528, 11.4606, 'pasing'),
('22', 'Aubing-Lochhausen-Langwied-Freiham', 48.1642, 11.4109, 'aubing'),
('23', 'Allach-Untermenzing', 48.1947, 11.4637, 'allach'),
('24', 'Feldmoching-Hasenbergl', 48.2184, 11.5191, 'hasenbergl'),
('25', 'Laim', 48.1393, 11.5151, 'laim'),
('LK09184', 'Landkreis München', 48.0662, 11.6102, 'lk-09184'),
('LK09178', 'Landkreis Freising', 48.4652, 11.7609, 'lk-09178'),
('LK09174', 'Landkreis Dachau', 48.3499, 11.3284, 'lk-09174'),
('LK09175', 'Landkreis Ebersberg', 48.0676, 11.9269, 'lk-09175'),
('LK09177', 'Landkreis Erding', 48.2819, 12.0393, 'lk-09177'),
('LK09179', 'Landkreis Fürstenfeldbruck', 48.1803, 11.1756, 'lk-09179'),
('LK09188', 'Landkreis Starnberg', 47.9754, 11.2695, 'lk-09188')
on conflict (code) do update set name = excluded.name, center_lat = excluded.center_lat, center_lng = excluded.center_lng, profile_id = excluded.profile_id;
commit;
select (select count(*) from public.sound_profiles) as profiles, (select count(*) from public.districts) as areas, (select count(*) from public.districts where code like 'LK%') as landkreise;
