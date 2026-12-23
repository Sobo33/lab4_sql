# Лабораторная работа №4. Основы SQL. Работа с SQLite

**Студент:** Сусло Антон

**Группа:** ПИЖ-б-о-25-2

**Вариант:** 13

**Технология:** Node.js + better-sqlite3

**СУБД:** SQLite

## Содержание

**1. Цель работы.** Научиться создавать и заполнять таблицы SQLite, получать, изменять и удалять записи с помощью SQL. На примере отелей и городов изучить связь «один ко многим», объединение таблиц и управление транзакциями.

**2. Теоретическое обоснование.**

* SQL - язык запросов к реляционным базам данных. Каждая строка таблицы описывает один объект, а столбцы содержат его характеристики. Первичный ключ `PRIMARY KEY` однозначно определяет запись. Внешний ключ `FOREIGN KEY` связывает её с записью другой таблицы.
* SQLite хранит данные в файле и работает без отдельного сервера. Изменения сохраняются после завершения программы. В учебных скриптах старые записи удаляются командой `DELETE` при каждом запуске, чтобы примеры можно было повторять с одинаковыми исходными данными.
* Библиотека `better-sqlite3` позволяет выполнять SQL-запросы из JavaScript. Метод `prepare()` подготавливает запрос. Метод `run()` выполняет изменение данных, `get()` возвращает первую строку результата, а `all()` - массив строк. Значения параметров передаются отдельно от текста запроса через знаки `?`.

**3. Запуск и проверка.** В терминале PowerShell из папки `lab4-sql-basics` установить зависимости проекта.

```powershell
npm install
```

Если проект создаётся с нуля, сначала выполнить `npm init -y` и `npm install better-sqlite3`. Каждый скрипт запускается отдельно и выводит результат в терминал.

Для продвинутого уровня файл `init_db.sql` должен находиться в одной папке с `obj3.js`. Скрипт читает его при запуске. Файлы баз данных создаются автоматически.

## Индивидуальные задания

### Задание 1. Базовый уровень - отели (`obj1.js`)

По варианту 13 необходимо создать таблицу `hotels` с полями `id`, `name`, `stars`, `city`. Добавить пять отелей, вывести все записи и отобрать пятизвёздочные отели. Изменить категорию Hotel Redoran с трёх звёзд до четырёх и удалить Hotel Khadjiit. Ограничение `CHECK` допускает целые значения от 1 до 5.

```javascript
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

    const selectAll = db.prepare('SELECT * FROM hotels ORDER BY id');
    console.log('\n--- Все отели ---');
    console.table(selectAll.all());

    const fiveStars = db.prepare(`
        SELECT * FROM hotels WHERE stars = ? ORDER BY id
    `).all(5);

    console.log('\n--- Пятизвёздочные отели ---');
    console.table(fiveStars);

    const updated = db.prepare(`
        UPDATE hotels SET stars = ? WHERE id = ?
    `).run(4, redoran.lastInsertRowid);

    console.log('\nОбновлено записей:', updated.changes);

    const deleted = db.prepare(`
        DELETE FROM hotels WHERE id = ?
    `).run(khadjiit.lastInsertRowid);

    console.log('Удалено записей:', deleted.changes);

    console.log('\n--- Отели после обновления и удаления ---');
    console.table(selectAll.all());
} finally {
    db.close();
}
```

**Результаты базового уровня**

![Список пяти отелей и выборка пятизвёздочных отелей Hotel Nord и Hotel Telvanni](screenshots/01_hotels_select.png)

*Рисунок 1 - Список пяти отелей и выборка пятизвёздочных отелей Hotel Nord и Hotel Telvanni*

![Результат UPDATE и DELETE. У Hotel Redoran четыре звезды, после удаления Hotel Khadjiit осталось четыре отеля](screenshots/02_hotels_changes.png)

*Рисунок 2 - Результат UPDATE и DELETE. У Hotel Redoran четыре звезды, после удаления Hotel Khadjiit осталось четыре отеля*

### Задание 2. Средний уровень - сортировка, поиск и группировка (`obj2.js`)

К исходным данным добавлены Hotel Grand и Hotel Bee. После удаления Hotel Khadjiit остаются шесть отелей. Запросы используют оба поля сортировки по варианту 13 - `name` и `stars`. При одинаковой категории отели упорядочиваются по `id`.

Для вывода двух страниц по три записи смещение вычисляется по формуле `offset = (page - 1) * limit`. На первой странице пропускается 0 строк, на второй - 3. Сортировка по `id` определяет порядок записей до применения `LIMIT` и `OFFSET`.

```javascript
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
        INSERT INTO hotels (name, stars, city) VALUES (?, ?, ?)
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

    const update = db.prepare('UPDATE hotels SET stars = ? WHERE id = ?');
    console.log('Обновлено:', update.run(4, redoran.lastInsertRowid).changes);

    const remove = db.prepare('DELETE FROM hotels WHERE id = ?');
    console.log('Удалено:', remove.run(khadjiit.lastInsertRowid).changes);

    show('SELECT * FROM hotels ORDER BY id');

    show('SELECT * FROM hotels ORDER BY name ASC');
    show('SELECT * FROM hotels ORDER BY name DESC');
    show('SELECT * FROM hotels ORDER BY stars ASC, id');
    show('SELECT * FROM hotels ORDER BY stars DESC, id');

    const limit = 3;
    for (let page = 1; page <= 2; page++) {
        const offset = (page - 1) * limit;
        console.log('Страница', page);
        show('SELECT * FROM hotels ORDER BY id LIMIT ? OFFSET ?', limit, offset);
    }

    show('SELECT * FROM hotels WHERE name LIKE ?', '%or%');

    show('SELECT * FROM hotels WHERE stars BETWEEN ? AND ?', 3, 4);

    show('SELECT * FROM hotels WHERE city IN (?, ?)', 'Riften', 'Solitude');

    show(`
        SELECT COUNT(*) AS total,
               ROUND(AVG(stars), 2) AS avgStars,
               MAX(stars) AS maxStars,
               MIN(stars) AS minStars,
               SUM(stars) AS sumStars
        FROM hotels
    `);

    show(`
        SELECT city, COUNT(*) AS hotelCount
        FROM hotels
        GROUP BY city
        ORDER BY hotelCount DESC, city
    `);
} finally {
    db.close();
}
```

**Результаты среднего уровня**

![Сортировка по названию в прямом и обратном алфавитном порядке](screenshots/03_sort_name.png)

*Рисунок 3 - Сортировка по названию в прямом и обратном алфавитном порядке*

![Сортировка по количеству звёзд по возрастанию и убыванию](screenshots/04_sort_stars.png)

*Рисунок 4 - Сортировка по количеству звёзд по возрастанию и убыванию*

![Первая и вторая страницы по три отеля. Смещение составляет 0 и 3 строки](screenshots/05_pages.png)

*Рисунок 5 - Первая и вторая страницы по три отеля. Смещение составляет 0 и 3 строки*

![Поиск по подстроке or, фильтрация по диапазону от 3 до 4 звёзд и по списку городов Riften и Solitude](screenshots/06_filters.png)

*Рисунок 6 - Поиск по подстроке or, фильтрация по диапазону от 3 до 4 звёзд и по списку городов Riften и Solitude*

![Статистика по шести отелям и группировка по городам. Средняя категория составляет 4,33 звезды](screenshots/07_stats.png)

*Рисунок 7 - Статистика по шести отелям и группировка по городам. Средняя категория составляет 4,33 звезды*

### Задание 3. Продвинутый уровень - отели и города (`init_db.sql`, `obj3.js`)

Названия городов вынесены в отдельную таблицу `cities`. Каждый отель связан с одним городом через поле `hotels.city_id`, которое ссылается на `cities.id`. В одном городе может быть несколько отелей. Например, Hotel Redoran и Hotel Grand связаны с одной записью Mournhold.

**Скрипт миграции (`init_db.sql`)**

Скрипт включает проверку внешних ключей, создаёт обе таблицы и индекс по полю `city_id`. Ограничение `UNIQUE` исключает повторение названий городов в учебном наборе данных.

```sql
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS cities (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS hotels (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    stars INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5),
    city_id INTEGER NOT NULL,
    FOREIGN KEY (city_id) REFERENCES cities(id)
);

CREATE INDEX IF NOT EXISTS idx_hotels_city
ON hotels(city_id);
```

**Основной скрипт продвинутого уровня (`obj3.js`)**

При заполнении базы сначала создаются города, затем отели. При очистке порядок обратный, поскольку на города ссылаются отели. Первая транзакция сохраняет данные командой `COMMIT`. Во второй транзакции временное изменение категории Hotel Redoran отменяется командой `ROLLBACK`.

```javascript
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
        path.join(__dirname, 'init_db.sql'), 'utf8'
    );
    db.exec(migration);

    db.exec('BEGIN');
    db.exec('DELETE FROM hotels');
    db.exec('DELETE FROM cities');

    const insertCity = db.prepare('INSERT INTO cities (name) VALUES (?)');
    const mournhold = insertCity.run('Mournhold');
    const riften = insertCity.run('Riften');
    const vivec = insertCity.run('Vivec');
    const solitude = insertCity.run('Solitude');
    const sadrith = insertCity.run('Sadrith Mora');

    const insertHotel = db.prepare(`
        INSERT INTO hotels (name, stars, city_id) VALUES (?, ?, ?)
    `);

    const redoran = insertHotel.run('Hotel Redoran', 3, mournhold.lastInsertRowid);
    insertHotel.run('Hotel Nord', 5, riften.lastInsertRowid);
    const khadjiit = insertHotel.run('Hotel Khadjiit', 2, vivec.lastInsertRowid);
    insertHotel.run('Hotel Imperial', 4, solitude.lastInsertRowid);
    insertHotel.run('Hotel Telvanni', 5, sadrith.lastInsertRowid);
    insertHotel.run('Hotel Grand', 5, mournhold.lastInsertRowid);
    insertHotel.run('Hotel Bee', 3, riften.lastInsertRowid);

    console.log('\n--- Все города ---');
    show('SELECT * FROM cities');
    console.log('\n--- Все отели ---');
    show('SELECT * FROM hotels');
    console.log('\n--- Пятизвёздочные отели ---');
    show('SELECT * FROM hotels WHERE stars = ?', 5);

    const updated = db.prepare(`
        UPDATE hotels SET stars = ? WHERE id = ?
    `).run(4, redoran.lastInsertRowid);
    console.log('Обновлено записей:', updated.changes);

    const deleted = db.prepare(`
        DELETE FROM hotels WHERE id = ?
    `).run(khadjiit.lastInsertRowid);
    console.log('Удалено записей:', deleted.changes);

    db.exec('COMMIT');
    console.log('Транзакция успешно завершена');

    show('SELECT * FROM hotels ORDER BY name ASC');
    show('SELECT * FROM hotels ORDER BY name DESC');
    show('SELECT * FROM hotels ORDER BY stars ASC, id');
    show('SELECT * FROM hotels ORDER BY stars DESC, id');

    const limit = 3;
    for (let page = 1; page <= 2; page++) {
        const offset = (page - 1) * limit;
        console.log('Страница', page);
        show('SELECT * FROM hotels ORDER BY id LIMIT ? OFFSET ?', limit, offset);
    }

    show('SELECT * FROM hotels WHERE name LIKE ?', '%or%');
    show('SELECT * FROM hotels WHERE stars BETWEEN ? AND ?', 3, 4);
    show('SELECT * FROM hotels WHERE city_id IN (?, ?)',
        riften.lastInsertRowid, solitude.lastInsertRowid);

    show(`
        SELECT COUNT(*) AS total, ROUND(AVG(stars), 2) AS avgStars,
               MAX(stars) AS maxStars, MIN(stars) AS minStars,
               SUM(stars) AS sumStars
        FROM hotels
    `);

    show(`
        SELECT city_id, COUNT(*) AS hotelCount
        FROM hotels GROUP BY city_id
    `);

    console.log('\n--- Отели с названиями городов ---');
    show(`
        SELECT h.id, h.name AS hotel, h.stars, c.name AS city
        FROM hotels AS h
        INNER JOIN cities AS c ON h.city_id = c.id
    `);

    console.log('\n--- Все города, включая города без отелей ---');
    show(`
        SELECT c.name AS city, h.name AS hotel, h.stars
        FROM cities AS c
        LEFT JOIN hotels AS h ON c.id = h.city_id
    `);

    console.log('\n--- Города с двумя и более отелями ---');
    show(`
        SELECT c.name AS city, COUNT(h.id) AS hotelCount
        FROM cities AS c
        INNER JOIN hotels AS h ON c.id = h.city_id
        GROUP BY c.id, c.name
        HAVING COUNT(h.id) >= 2
    `);

    console.log('\n--- Отели со звёздностью выше средней ---');
    show(`
        SELECT * FROM hotels
        WHERE stars > (SELECT AVG(stars) FROM hotels)
    `);

    console.log('\n--- Отели города Mournhold ---');
    show('SELECT * FROM hotels WHERE city_id = ?', mournhold.lastInsertRowid);

    db.exec('BEGIN');
    db.prepare('UPDATE hotels SET stars = ? WHERE id = ?')
        .run(5, redoran.lastInsertRowid);

    console.log('\n--- До отмены изменений ---');
    show('SELECT * FROM hotels WHERE id = ?', redoran.lastInsertRowid);

    db.exec('ROLLBACK');

    console.log('\n--- После отмены изменений ---');
    show('SELECT * FROM hotels WHERE id = ?', redoran.lastInsertRowid);
} catch (error) {
    if (db.inTransaction) {
        db.exec('ROLLBACK');
    }
    console.error('Ошибка:', error.message);
} finally {
    db.close();
}
```

**Результаты продвинутого уровня**

![Создание таблиц cities и hotels, внешнего ключа и индекса idx_hotels_city](screenshots/08_init.png)

*Рисунок 8 - Создание таблиц cities и hotels, внешнего ключа и индекса idx_hotels_city*

![Записи в таблицах cities и hotels. Поле city_id указывает на идентификатор города](screenshots/09_tables.png)

*Рисунок 9 - Записи в таблицах cities и hotels. Поле city_id указывает на идентификатор города*

![Сравнение INNER JOIN и LEFT JOIN. Во второй выборке город Vivec сохранён, а поля отеля содержат NULL](screenshots/10_joins.png)

*Рисунок 10 - Сравнение INNER JOIN и LEFT JOIN. Во второй выборке город Vivec сохранён, а поля отеля содержат NULL*

![Города с двумя и более отелями и выборка отелей с числом звёзд выше среднего](screenshots/11_subquery.png)

*Рисунок 11 - Города с двумя и более отелями и выборка отелей с числом звёзд выше среднего*

![Отмена изменения категории Hotel Redoran. До ROLLBACK у отеля пять звёзд, после отмены - четыре](screenshots/12_rollback.png)

*Рисунок 12 - Отмена изменения категории Hotel Redoran. До ROLLBACK у отеля пять звёзд, после отмены - четыре*

## Ответы на контрольные вопросы

1. *Что такое SQL? Для чего он используется?*

   SQL - язык работы с реляционными базами данных. С его помощью создают таблицы, добавляют, выбирают, изменяют и удаляют записи.

2. *Что такое SQLite? Чем он отличается от PostgreSQL и MySQL?*

   SQLite - встраиваемая СУБД. Приложение обращается к файлу базы напрямую через библиотеку. PostgreSQL и MySQL обычно работают как отдельные серверы, к которым подключаются клиенты.

3. *Какие основные типы данных есть в SQLite?*

   SQLite использует пять классов хранения. `NULL` означает отсутствие значения, `INTEGER` хранит целые числа, `REAL` - вещественные числа, `TEXT` - строки, `BLOB` - двоичные данные.

4. *Как создать таблицу? Что такое PRIMARY KEY?*

   Таблицу создают командой `CREATE TABLE`. Первичный ключ однозначно определяет строку. В таблице отелей это поле `id`.

5. *Как вставить данные? Что делает INSERT?*

   `INSERT INTO` добавляет строки в таблицу. В запросе `INSERT INTO hotels (name, stars, city) VALUES (?, ?, ?)` значения передаются в порядке перечисления столбцов.

6. *Как выбрать все данные из таблицы?*

   Запрос `SELECT * FROM hotels` возвращает все столбцы и строки таблицы отелей.

7. *Как выбрать данные с условием? Что такое WHERE?*

   `WHERE` задаёт условие отбора строк. Запрос `SELECT * FROM hotels WHERE stars = 5` возвращает пятизвёздочные отели.

8. *Как обновить данные? Что делает UPDATE?*

   `UPDATE` изменяет существующие строки. В запросе `UPDATE hotels SET stars = ? WHERE id = ?` первое значение задаёт новую категорию, второе определяет отель.

9. *Как удалить данные? Что делает DELETE?*

   Команда `DELETE FROM hotels WHERE id = ?` удаляет запись с указанным идентификатором. Без `WHERE` удаляются все строки, а структура таблицы сохраняется.

10. *Что такое AUTOINCREMENT?*

    В SQLite это свойство поля `INTEGER PRIMARY KEY`, при котором автоматически назначаемые идентификаторы не повторяют ранее использованные и зафиксированные значения. После очистки таблицы нумерация может продолжиться.

11. *Как отсортировать данные? Что такое ORDER BY?*

    `ORDER BY` задаёт порядок строк. `ASC` означает сортировку по возрастанию, `DESC` - по убыванию. В запросе `ORDER BY stars DESC, id` отели одной категории выводятся по возрастанию идентификатора.

12. *Как ограничить количество строк? Что такое LIMIT и OFFSET?*

    `LIMIT` задаёт максимальное число строк в результате, а `OFFSET` - число пропускаемых строк в начале выборки.

13. *Как выполнить поиск по подстроке? Что такое LIKE?*

    `LIKE` сравнивает значение с шаблоном. В условии `name LIKE '%or%'` знак `%` допускает любое количество символов до и после искомой части слова.

14. *Как выбрать данные в диапазоне? Что такое BETWEEN?*

    `BETWEEN` задаёт диапазон с включёнными границами. Условие `stars BETWEEN 3 AND 4` выбирает отели с тремя или четырьмя звёздами.

15. *Как выбрать данные из списка? Что такое IN?*

    `IN` проверяет совпадение с одним из значений списка. Условие `city IN ('Riften', 'Solitude')` отбирает отели двух городов.

16. *Какие агрегатные функции вы знаете?*

    `COUNT(*)` подсчитывает строки, `SUM` вычисляет сумму, `AVG` - среднее, `MAX` и `MIN` - наибольшее и наименьшее значения.

17. *Что такое GROUP BY? Для чего он используется?*

    `GROUP BY` объединяет строки с одинаковыми значениями выбранных полей. В работе `GROUP BY city` позволяет подсчитать отели отдельно для каждого города.

18. *Чем отличается WHERE от HAVING?*

    `WHERE` фильтрует строки до группировки. `HAVING` отбирает группы после подсчёта. Условие `HAVING COUNT(h.id) >= 2` оставляет города, в которых есть хотя бы два отеля.

19. *Как реализовать пагинацию через SQL?*

    Записи упорядочивают по уникальному ключу и задают `LIMIT` и `OFFSET`. Смещение равно `(page - 1) * limit`. Для второй страницы по три записи запрос `ORDER BY id LIMIT 3 OFFSET 3` пропускает три строки и возвращает следующие три.

20. *Как избежать SQL-инъекций? Что такое параметризованные запросы?*

    Значения передают отдельно от текста SQL. Например, в вызове `db.prepare('SELECT * FROM hotels WHERE stars = ?').all(5)` библиотека связывает число 5 с параметром `?`. Названия столбцов и направления сортировки при динамическом выборе берут из заранее заданного списка.

21. *Что такое FOREIGN KEY? Зачем он нужен?*

    Внешний ключ связывает запись с ключом другой таблицы. При включённой проверке внешних ключей поле `hotels.city_id` должно указывать на существующую строку `cities`.

22. *Что такое JOIN? Какие виды JOIN вы знаете?*

    `JOIN` объединяет строки таблиц. Используются `INNER JOIN`, `LEFT JOIN`, `RIGHT JOIN`, `FULL OUTER JOIN` и `CROSS JOIN`. В работе условием связи служит равенство `h.city_id = c.id`.

23. *Чем отличается INNER JOIN от LEFT JOIN?*

    `INNER JOIN` возвращает совпавшие пары строк. `LEFT JOIN` сохраняет все строки левой таблицы. После удаления единственного отеля город Vivec остаётся в выборке `cities LEFT JOIN hotels`, а поля отеля получают значение `NULL`.

24. *Что такое подзапрос? Приведите пример.*

    Подзапрос - запрос внутри другого запроса. В выражении `SELECT * FROM hotels WHERE stars > (SELECT AVG(stars) FROM hotels)` внутренний запрос вычисляет среднее, а внешний выбирает отели с категорией выше этого значения.

25. *Что такое транзакция? Что делают BEGIN, COMMIT и ROLLBACK?*

    Транзакция объединяет несколько операций в одно целое. `BEGIN` начинает её, `COMMIT` сохраняет изменения, `ROLLBACK` отменяет их с момента начала текущей транзакции.

26. *Что такое индекс? Зачем нужен? Как создать?*

    Индекс - дополнительная структура данных, которая может ускорить поиск. Команда `CREATE INDEX idx_hotels_city ON hotels(city_id)` создаёт индекс для поиска отелей по идентификатору города.

27. *Как организовать миграции БД?*

    Изменения структуры базы оформляют в виде упорядоченных SQL-скриптов. В этой работе начальную структуру создаёт `init_db.sql`. Для последующих изменений можно использовать нумерованные файлы и хранить номера применённых миграций в отдельной таблице.

28. *Что такое нормализация? Зачем она нужна?*

    Нормализация - организация данных по связанным таблицам для сокращения повторов и предотвращения противоречий. В продвинутом задании название города хранится в одной записи `cities`. При переименовании города достаточно изменить эту запись.

29. *Как оптимизировать SQL-запросы?*

    Выбирать только нужные поля, ограничивать объём результата, использовать подходящие индексы и анализировать план запроса. При выборе индексов учитывают затраты на их обновление при изменении данных.

30. *Что такое EXPLAIN? Как использовать его для анализа запросов?*

    В SQLite `EXPLAIN` показывает инструкции выполнения запроса, а `EXPLAIN QUERY PLAN` - краткий план доступа к данным. Команда `EXPLAIN QUERY PLAN SELECT * FROM hotels WHERE city_id = 1` позволяет узнать, выбрала ли СУБД индекс или просмотр таблицы.

## Выводы

В индивидуальном задании по варианту 13 реализованы фильтрация, сортировка и постраничный вывод отелей. После удаления одной записи шесть отелей распределяются по двум страницам. Группировка показывает, что в Mournhold и Riften находится по два отеля.

Разделение данных на две таблицы позволило сохранить сведения о городе даже после удаления его последнего отеля. На примере Vivec показано различие между внутренним и левым объединением. Применение `ROLLBACK` возвращает Hotel Redoran сохранённую категорию в четыре звезды.

### Использованные источники

1. Методические указания к лабораторной работе №4 «Основы SQL. Работа с SQLite». Индивидуальные задания, вариант 13.
2. [SQLite - синтаксис языка SQL](https://www.sqlite.org/lang.html)
3. [SQLite - внешние ключи](https://www.sqlite.org/foreignkeys.html)
4. [SQLite - транзакции](https://www.sqlite.org/lang_transaction.html)
5. [better-sqlite3 - документация библиотеки](https://github.com/WiseLibs/better-sqlite3/blob/master/docs/api.md)
