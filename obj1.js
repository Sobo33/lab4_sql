const Database = require('better-sqlite3');

const db = new Database('lab4_hotels.db');

try {

    db.exec(`
        CREATE TABLE IF NOT EXISTS hotels (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            stars INTEGER NOT NULL CHECK (stars IN (1, 2, 3, 4, 5)),
            city TEXT NOT NULL
        )
    `);

    db.exec('DELETE FROM hotels');

    const insert = db.prepare(`
        INSERT INTO hotels (name, stars, city)
        VALUES (?, ?, ?)
    `);

    const redoran = insert.run('Hotel Redoran', 3, 'Mournhold');

    insert.run('Hotel Nord', 5, 'Riften');

    const khadjiit = insert.run('Hotel Khadjiit', 2, 'Vivec');

    insert.run('Hotel Imperial', 4, 'Solitude');

    insert.run('Hotel Telvanni', 5, 'Sadrith Mora');

    const selectAll = db.prepare(`
        SELECT * FROM hotels
        ORDER BY id
    `);

    console.log('\n--- Все отели ---');

    console.table(selectAll.all());

    const fiveStars = db.prepare(`
        SELECT * FROM hotels
        WHERE stars = ?
        ORDER BY id
    `).all(5);

    console.log('\n--- Пятизвёздочные отели ---');

    console.table(fiveStars);

    const updated = db.prepare(`
        UPDATE hotels
        SET stars = ?
        WHERE id = ?
    `).run(4, redoran.lastInsertRowid);

    console.log('\nОбновлено записей:', updated.changes);

    const deleted = db.prepare(`
        DELETE FROM hotels
        WHERE id = ?
    `).run(khadjiit.lastInsertRowid);

    console.log('Удалено записей:', deleted.changes);

    console.log('\n--- Отели после обновления и удаления ---');

    console.table(selectAll.all());

} finally {

    db.close();
}