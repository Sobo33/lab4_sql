const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

const db = new Database('lab4_advanced.db', {
    verbose: console.log
});

function show(sql, ...params) {
    console.table(db.prepare(sql).all(...params));
}

try {
    const migration = fs.readFileSync(
        path.join(__dirname, 'init_db.sql'),
        'utf8'
    );

    db.exec(migration);

    db.exec('BEGIN');

    db.exec('DELETE FROM hotels');
    db.exec('DELETE FROM cities');

    const insertCity = db.prepare(`
        INSERT INTO cities (name)
        VALUES (?)
    `);

    const mournhold = insertCity.run('Mournhold');
    const riften = insertCity.run('Riften');
    const vivec = insertCity.run('Vivec');
    const solitude = insertCity.run('Solitude');
    const sadrith = insertCity.run('Sadrith Mora');

    const insertHotel = db.prepare(`
        INSERT INTO hotels (name, stars, city_id)
        VALUES (?, ?, ?)
    `);

    const redoran = insertHotel.run(
        'Hotel Redoran', 3, mournhold.lastInsertRowid
    );

    insertHotel.run(
        'Hotel Nord', 5, riften.lastInsertRowid
    );

    const khadjiit = insertHotel.run(
        'Hotel Khadjiit', 2, vivec.lastInsertRowid
    );

    insertHotel.run(
        'Hotel Imperial', 4, solitude.lastInsertRowid
    );

    insertHotel.run(
        'Hotel Telvanni', 5, sadrith.lastInsertRowid
    );

    insertHotel.run(
        'Hotel Grand', 5, mournhold.lastInsertRowid
    );

    insertHotel.run(
        'Hotel Bee', 3, riften.lastInsertRowid
    );

    console.log('\n--- Все города ---');

    show('SELECT * FROM cities');

    console.log('\n--- Все отели ---');

    show('SELECT * FROM hotels');

    console.log('\n--- Пятизвёздочные отели ---');

    show('SELECT * FROM hotels WHERE stars = ?', 5);

    const updated = db.prepare(`
        UPDATE hotels
        SET stars = ?
        WHERE id = ?
    `).run(4, redoran.lastInsertRowid);

    console.log('Обновлено записей:', updated.changes);

    const deleted = db.prepare(`
        DELETE FROM hotels
        WHERE id = ?
    `).run(khadjiit.lastInsertRowid);

    console.log('Удалено записей:', deleted.changes);

    db.exec('COMMIT');

    console.log('Транзакция успешно завершена');

    show('SELECT * FROM hotels ORDER BY name ASC');

    show('SELECT * FROM hotels ORDER BY name DESC');

    // Сортировка по количеству звёзд
    show('SELECT * FROM hotels ORDER BY stars ASC, id');

    show('SELECT * FROM hotels ORDER BY stars DESC, id');

    const limit = 3;

    for (let page = 1; page <= 2; page++) {

        const offset = (page - 1) * limit;

        console.log('Страница', page);

        show(`
            SELECT * FROM hotels
            ORDER BY id
            LIMIT ? OFFSET ?
        `, limit, offset);
    }

    show(`
        SELECT * FROM hotels
        WHERE name LIKE ?
    `, '%or%');

    show(`
        SELECT * FROM hotels
        WHERE stars BETWEEN ? AND ?
    `, 3, 4);

    show(`
        SELECT * FROM hotels
        WHERE city_id IN (?, ?)
    `, riften.lastInsertRowid, solitude.lastInsertRowid);

    show(`
        SELECT
            COUNT(*) AS total,
            ROUND(AVG(stars), 2) AS avgStars,
            MAX(stars) AS maxStars,
            MIN(stars) AS minStars,
            SUM(stars) AS sumStars
        FROM hotels
    `);

    show(`
        SELECT
            city_id,
            COUNT(*) AS hotelCount
        FROM hotels
        GROUP BY city_id
    `);

    console.log('\n--- Отели с названиями городов ---');

    show(`
        SELECT
            h.id,
            h.name AS hotel,
            h.stars,
            c.name AS city
        FROM hotels AS h
        INNER JOIN cities AS c
        ON h.city_id = c.id
    `);

    console.log('\n--- Все города, включая города без отелей ---');

    show(`
        SELECT
            c.name AS city,
            h.name AS hotel,
            h.stars
        FROM cities AS c
        LEFT JOIN hotels AS h
        ON c.id = h.city_id
    `);

    console.log('\n--- Города с двумя и более отелями ---');

    show(`
        SELECT
            c.name AS city,
            COUNT(h.id) AS hotelCount
        FROM cities AS c
        INNER JOIN hotels AS h
        ON c.id = h.city_id
        GROUP BY c.id, c.name
        HAVING COUNT(h.id) >= 2
    `);

    console.log('\n--- Отели со звёздностью выше средней ---');

    show(`
        SELECT * FROM hotels
        WHERE stars > (
            SELECT AVG(stars)
            FROM hotels
        )
    `);

    console.log('\n--- Отели города Mournhold ---');

    show(`
        SELECT * FROM hotels
        WHERE city_id = ?
    `, mournhold.lastInsertRowid);

    db.exec('BEGIN');

    db.prepare(`
        UPDATE hotels
        SET stars = ?
        WHERE id = ?
    `).run(5, redoran.lastInsertRowid);

    console.log('\n--- До отмены изменений ---');

    show(`
        SELECT * FROM hotels
        WHERE id = ?
    `, redoran.lastInsertRowid);

    db.exec('ROLLBACK');

    console.log('\n--- После отмены изменений ---');

    show(`
        SELECT * FROM hotels
        WHERE id = ?
    `, redoran.lastInsertRowid);


} catch (error) {

    if (db.inTransaction) {
        db.exec('ROLLBACK');
    }

    console.error('Ошибка:', error.message);

} finally {

    db.close();
}