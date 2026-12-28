ALTER TABLE orders ADD COLUMN model TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN comment TEXT NOT NULL DEFAULT '';

UPDATE kv SET value = json_set(value, '$.faq', (
  SELECT json_group_array(json(item)) FROM (
    SELECT -2 AS pos, json_object('q', 'Czy pierzesz tapicerkę?', 'a', 'Nie. Wykonuję lekkie, suche czyszczenie. Nie wykonuję prania ekstrakcyjnego tapicerki, kanap ani materacy. Tapicerka nie będzie mokra. Głębokich plam i trudnych zapachów nie usuwam.') AS item
    UNION ALL
    SELECT -1, json_object('q', 'Ile kosztuje czyszczenie kanapy i materaca?', 'a', 'Cena zależy od rozmiaru i widzisz ją przy zamówieniu. Mebel jest większy? Wyślij zdjęcie na WhatsApp. Cenę potwierdzam wiadomością przed przyjazdem.')
    UNION ALL
    SELECT key, value FROM json_each(kv.value, '$.faq')
    ORDER BY pos
  )
)) WHERE key = 'settings' AND json_type(value, '$.faq') = 'array';

DELETE FROM kv WHERE key = 'page';
