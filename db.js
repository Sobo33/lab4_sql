const Database = require('better-sqlite3');

const db = new Database('lab4.db');

try {
    db.exec(`
        CREATE TABLE IF NOT EXISTS cities (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            population INTEGER,
            country TEXT DEFAULT 'Россия',
            area REAL
        )
    `);

    console.log('\n--- Структура таблицы cities ---');

    console.table(db.pragma('table_info(cities)'));

    db.exec('DELETE FROM cities');

    const insert = db.prepare(`
        INSERT INTO cities (name, population, country, area)
        VALUES (?, ?, ?, ?)
    `);

    const moscow = insert.run('Москва', 13000000, 'Россия', 2561);

    insert.run('Санкт-Петербург', 5600000, 'Россия', 1439);
    insert.run('Новосибирск', 1600000, 'Россия', 505);
    insert.run('Екатеринбург', 1500000, 'Россия', 1112);
    insert.run('Казань', 1250000, 'Россия', 425);

    const almaty = insert.run('Алматы', 2000000, 'Казахстан', 682);

    console.log('\nДанные успешно добавлены');

    console.log('\n--- Все города ---');

    const all = db.prepare(`
        SELECT * FROM cities
        ORDER BY id
    `).all();

    console.table(all);

    console.log('\n--- Города с населением более 1.5 млн ---');

    const big = db.prepare(`
        SELECT * FROM cities
        WHERE population > ?
        ORDER BY id
    `).all(1500000);

    console.table(big);

    console.log('\n--- Сортировка по населению (убывание) ---');

    const sorted = db.prepare(`
        SELECT * FROM cities
        ORDER BY population DESC
    `).all();

    console.table(sorted);

    console.log('\n--- Первые 3 города ---');

    const limited = db.prepare(`
        SELECT * FROM cities
        ORDER BY id
        LIMIT 3
    `).all();

    console.table(limited);

    const updated = db.prepare(`
        UPDATE cities
        SET population = ?
        WHERE id = ?
    `).run(13500000, moscow.lastInsertRowid);

    console.log('\nОбновлено записей (Москва):', updated.changes);

    const deleted = db.prepare(`
        DELETE FROM cities
        WHERE id = ?
    `).run(almaty.lastInsertRowid);

    console.log('Удалено записей (Алматы):', deleted.changes);

    console.log('\n--- Города после обновления и удаления ---');

    const result = db.prepare(`
        SELECT * FROM cities
        ORDER BY id
    `).all();

    console.table(result);

    console.log('\n--- Статистика ---');

    const stats = db.prepare(`
        SELECT
            COUNT(*) AS total,
            SUM(population) AS totalPopulation,
            AVG(population) AS avgPopulation,
            MAX(population) AS maxPopulation,
            MIN(population) AS minPopulation
        FROM cities
    `).get();

    console.log(stats);

    console.log('\n--- Поиск по подстроке "бург" ---');

    const search = db.prepare(`
        SELECT * FROM cities
        WHERE name LIKE ?
        ORDER BY id
    `).all('%бург%');

    console.table(search);

} finally {

    db.close();

    console.log('\nСоединение с базой данных закрыто');
}