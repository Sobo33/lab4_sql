const Database = require('better-sqlite3');

const db = new Database('lab4_medium.db', {
    verbose: console.log
});

function show(sql, ...params) {
    console.table(db.prepare(sql).all(...params));
}

try {

    db.exec(`
        CREATE TABLE IF NOT EXISTS hotels (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            stars INTEGER NOT NULL CHECK (stars IN (1, 2, 3, 4, 5)),
            city TEXT NOT NULL
        );

        DELETE FROM hotels;
    `);

    const insert = db.prepare(`
        INSERT INTO hotels (name, stars, city)
        VALUES (?, ?, ?)
    `);

    const redoran = insert.run('Hotel Redoran', 3, 'Mournhold');

    insert.run('Hotel Nord', 5, 'Riften');

    const khadjiit = insert.run('Hotel Khadjiit', 2, 'Vivec');

    insert.run('Hotel Imperial', 4, 'Solitude');
    insert.run('Hotel Telvanni', 5, 'Sadrith Mora');
    insert.run('Hotel Grand', 5, 'Mournhold');
    insert.run('Hotel Bee', 3, 'Riften');

    show('SELECT * FROM hotels ORDER BY id');

    show('SELECT * FROM hotels WHERE stars = ?', 5);

    const update = db.prepare(`
        UPDATE hotels
        SET stars = ?
        WHERE id = ?
    `);

    console.log('Обновлено:',
        update.run(4, redoran.lastInsertRowid).changes);

    const remove = db.prepare(`
        DELETE FROM hotels
        WHERE id = ?
    `);

    console.log('Удалено:',
        remove.run(khadjiit.lastInsertRowid).changes);


    show('SELECT * FROM hotels ORDER BY id');

    show('SELECT * FROM hotels ORDER BY name ASC');

    show('SELECT * FROM hotels ORDER BY name DESC');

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
        WHERE city IN (?, ?)
    `, 'Riften', 'Solitude');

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
            city,
            COUNT(*) AS hotelCount
        FROM hotels
        GROUP BY city
        ORDER BY hotelCount DESC, city
    `);

} finally {

    db.close();
}