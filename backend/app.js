const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const db = require("./db");
const path = require("path");

const app = express();
const JWT_SECRET = "secretKey"; // В продакшене вынести в .env

// ===== Статика =====
// app.use(express.static(path.join(__dirname, "..", "frontend")));
// пока выключено, теперь на vue работает
app.use(express.static(path.join(__dirname, "..", "image")));
app.use(express.json());

// ===== JWT Middleware =====
function verifyToken(req, res, next) {
    const authHeader = req.headers["authorization"];
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ message: "Токен не предоставлен" });
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.admin = decoded;
        next();
    } catch (error) {
        return res.status(401).json({ message: "Недействительный или просроченный токен" });
    }
}

// ============================================================
//  СУЩЕСТВУЮЩИЕ МАРШРУТЫ (без изменений)
// ============================================================

app.get("/items", (req, res) => {
    db.query(
        "SELECT i.id_item, i.name, i.price, c.name 'category_name', i.photo FROM items i JOIN categories c ON c.id_category = i.id_category",
        (err, results) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }
            res.json(results);
        }
    );
});

app.post("/createAppMini", async (req, res) => {
    const { first_name, phone } = req.body;
    if (!first_name || !phone) {
        return res.status(400).json({ message: "Необходимо заполнить все поля" });
    }
    try {
        await db.promise().query(
            "INSERT INTO applications (first_name, phone) VALUES (?, ?)",
            [first_name, phone]
        );
        return res.status(201).json({ message: "Заявка успешно создана" });
    } catch (error) {
        console.error("Ошибка при вставке в БД:", error);
        return res.status(500).json({ message: "Внутренняя ошибка сервера" });
    }
});

// ============================================================
//  АДМИН-ПАНЕЛЬ: Авторизация
// ============================================================

// Регистрация администратора
app.post("/admin/register", async (req, res) => {
    const { name, password, email, description } = req.body;

    // Валидация
    if (!name || !password) {
        return res.status(400).json({ message: "Имя и пароль обязательны" });
    }

    if (password.length < 4) {
        return res.status(400).json({ message: "Пароль должен быть не менее 4 символов" });
    }

    try {
        // Проверяем, существует ли уже такой админ
        const [existing] = await db.promise().query(
            "SELECT * FROM admin_panel WHERE name = ?",
            [name]
        );

        if (existing.length > 0) {
            return res.status(400).json({ message: "Администратор с таким именем уже существует" });
        }

        // Хешируем пароль (bcrypt, 10 раундов)
        const hashedPassword = await bcrypt.hash(password, 10);

        await db.promise().query(
            "INSERT INTO admin_panel (name, password, email, description) VALUES (?, ?, ?, ?)",
            [name, hashedPassword, email || "Нет почты", description || null]
        );

        res.status(201).json({ message: "Администратор зарегистрирован" });
    } catch (error) {
        console.error("Ошибка регистрации:", error);
        res.status(500).json({ message: "Ошибка сервера" });
    }
});

// Авторизация администратора
app.post("/admin/login", async (req, res) => {
    const { name, password } = req.body;

    if (!name || !password) {
        return res.status(400).json({ message: "Заполните все поля" });
    }

    try {
        const [admins] = await db.promise().query(
            "SELECT * FROM admin_panel WHERE name = ?",
            [name]
        );

        if (admins.length === 0) {
            return res.status(404).json({ message: "Администратор не найден" });
        }

        const admin = admins[0];

        // Сравниваем пароль с хешем
        const match = await bcrypt.compare(password, admin.password);

        if (!match) {
            return res.status(400).json({ message: "Неверный пароль" });
        }

        // Создаём JWT-токен (время жизни — 1 час)
        const token = jwt.sign(
            { id: admin.id_admin, name: admin.name },
            JWT_SECRET,
            { expiresIn: "1h" }
        );

        res.json({
            message: "Авторизация успешна",
            token: token,
            adminName: admin.name
        });
    } catch (error) {
        console.error("Ошибка авторизации:", error);
        res.status(500).json({ message: "Ошибка сервера" });
    }
});

// ============================================================
//  АДМИН-ПАНЕЛЬ: CRUD товаров (защищённые маршруты)
// ============================================================

// GET — все товары (с названиями категорий и поставщиков)
app.get("/admin/items", verifyToken, async (req, res) => {
    try {
        const [items] = await db.promise().query(
            `SELECT i.id_item, i.name, i.price, i.stock_balance,
                    i.id_category, c.name AS category_name,
                    i.id_supplier, s.name AS supplier_name,
                    i.photo
             FROM items i
             JOIN categories c ON c.id_category = i.id_category
             JOIN suppliers s ON s.id_supplier = i.id_supplier
             ORDER BY i.id_item`
        );
        res.json(items);
    } catch (error) {
        console.error("Ошибка получения товаров:", error);
        res.status(500).json({ message: "Ошибка сервера" });
    }
});

// POST — создать товар
app.post("/admin/items", verifyToken, async (req, res) => {
    const { name, price, stock_balance, id_category, id_supplier, photo } = req.body;

    if (!name || price == null || stock_balance == null || !id_category || !id_supplier) {
        return res.status(400).json({ message: "Заполните все обязательные поля" });
    }

    try {
        const [result] = await db.promise().query(
            "INSERT INTO items (name, price, stock_balance, id_category, id_supplier, photo) VALUES (?, ?, ?, ?, ?, ?)",
            [name, price, stock_balance, id_category, id_supplier, photo || null]
        );

        res.status(201).json({
            message: "Товар добавлен",
            id: result.insertId
        });
    } catch (error) {
        console.error("Ошибка создания товара:", error);
        res.status(500).json({ message: "Ошибка сервера" });
    }
});

// PUT — обновить товар
app.put("/admin/items/:id", verifyToken, async (req, res) => {
    const { name, price, stock_balance, id_category, id_supplier, photo } = req.body;
    const itemId = req.params.id;

    if (!name || price == null || stock_balance == null || !id_category || !id_supplier) {
        return res.status(400).json({ message: "Заполните все обязательные поля" });
    }

    try {
        const [result] = await db.promise().query(
            "UPDATE items SET name=?, price=?, stock_balance=?, id_category=?, id_supplier=?, photo=? WHERE id_item=?",
            [name, price, stock_balance, id_category, id_supplier, photo || null, itemId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Товар не найден" });
        }

        res.json({ message: "Товар обновлён" });
    } catch (error) {
        console.error("Ошибка обновления товара:", error);
        res.status(500).json({ message: "Ошибка сервера" });
    }
});

// DELETE — удалить товар
app.delete("/admin/items/:id", verifyToken, async (req, res) => {
    const itemId = req.params.id;

    try {
        const [result] = await db.promise().query(
            "DELETE FROM items WHERE id_item = ?",
            [itemId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Товар не найден" });
        }

        res.json({ message: "Товар удалён" });
    } catch (error) {
        console.error("Ошибка удаления товара:", error);
        res.status(500).json({ message: "Ошибка сервера" });
    }
});



// Категории
app.get("/admin/categories", verifyToken, async (req, res) => {
    try {
        const [categories] = await db.promise().query(
            "SELECT id_category, name FROM categories ORDER BY name"
        );
        res.json(categories);
    } catch (error) {
        console.error("Ошибка получения категорий:", error);
        res.status(500).json({ message: "Ошибка сервера" });
    }
});

// Поставщики
app.get("/admin/suppliers", verifyToken, async (req, res) => {
    try {
        const [suppliers] = await db.promise().query(
            "SELECT id_supplier, name FROM suppliers ORDER BY name"
        );
        res.json(suppliers);
    } catch (error) {
        console.error("Ошибка получения поставщиков:", error);
        res.status(500).json({ message: "Ошибка сервера" });
    }
});


app.get("/api/categories", (req, res) => {
  db.query(
    "SELECT id_category, name FROM categories ORDER BY name",
    (err, results) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(results);
    }
  );
});

// Публичный: создание заявки (Задание 4)
app.post("/api/requests", async (req, res) => {
  const { first_name, phone, email, id_category, description } = req.body;

  // Серверная валидация
  if (!first_name || !first_name.trim()) {
    return res.status(400).json({ message: "Имя обязательно" });
  }
  if (first_name.trim().length > 25) {
    return res.status(400).json({ message: "Имя не должно превышать 25 символов" });
  }
  if (!phone || !/^\d{11}$/.test(phone)) {
    return res.status(400).json({ message: "Некорректный номер телефона (11 цифр)" });
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ message: "Некорректный email" });
  }
  if (description && description.length > 500) {
    return res.status(400).json({ message: "Сообщение слишком длинное (макс. 500 символов)" });
  }
  if (!id_category) {
    return res.status(400).json({ message: "Выберите категорию" });
  }

  try {
    await db.promise().query(
      "INSERT INTO applications (first_name, phone, email, id_category, description, status) VALUES (?, ?, ?, ?, ?, 'new')",
      [first_name.trim(), phone, email || null, id_category, description || null]
    );
    return res.status(201).json({ message: "Заявка успешно создана" });
  } catch (error) {
    console.error("Ошибка создания заявки:", error);
    return res.status(500).json({ message: "Внутренняя ошибка сервера" });
  }
});

// Защищённый: список всех заявок (Задание 4, 5)
app.get("/api/requests", verifyToken, async (req, res) => {
  try {
    const [requests] = await db.promise().query(
      `SELECT a.id_application, a.first_name, a.phone, a.email, a.description,
              a.status, a.admin_comment, a.created_at, a.id_category,
              c.name AS category_name
       FROM applications a
       JOIN categories c ON c.id_category = a.id_category
       ORDER BY a.created_at DESC`
    );
    res.json(requests);
  } catch (error) {
    console.error("Ошибка получения заявок:", error);
    res.status(500).json({ message: "Ошибка сервера" });
  }
});

// Защищённый: одна заявка
app.get("/api/requests/:id", verifyToken, async (req, res) => {
  try {
    const [requests] = await db.promise().query(
      `SELECT a.*, c.name AS category_name
       FROM applications a
       JOIN categories c ON c.id_category = a.id_category
       WHERE a.id_application = ?`,
      [req.params.id]
    );
    if (requests.length === 0) return res.status(404).json({ message: "Заявка не найдена" });
    res.json(requests[0]);
  } catch (error) {
    res.status(500).json({ message: "Ошибка сервера" });
  }
});

// Защищённый: редактирование заявки (Задание 4, 5)
app.put("/api/requests/:id", verifyToken, async (req, res) => {
  const { first_name, phone, email, description, status, admin_comment } = req.body;
  const validStatuses = ['new', 'in_progress', 'accepted', 'rejected', 'completed'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ message: "Некорректный статус" });
  }
  try {
    const [result] = await db.promise().query(
      "UPDATE applications SET first_name=?, phone=?, email=?, description=?, status=?, admin_comment=? WHERE id_application=?",
      [first_name, phone, email || null, description || null, status, admin_comment || null, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ message: "Заявка не найдена" });
    res.json({ message: "Заявка обновлена" });
  } catch (error) {
    res.status(500).json({ message: "Ошибка сервера" });
  }
});

// Защищённый: быстрое изменение статуса (Задание 5)
app.patch("/api/requests/:id/status", verifyToken, async (req, res) => {
  const { status, admin_comment } = req.body;
  const validStatuses = ['new', 'in_progress', 'accepted', 'rejected', 'completed'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ message: "Некорректный статус" });
  }
  try {
    const [result] = await db.promise().query(
      "UPDATE applications SET status=?, admin_comment=? WHERE id_application=?",
      [status, admin_comment !== undefined ? admin_comment : null, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ message: "Заявка не найдена" });
    res.json({ message: "Статус обновлён" });
  } catch (error) {
    res.status(500).json({ message: "Ошибка сервера" });
  }
});

// Защищённый: удаление заявки (Задание 5)
app.delete("/api/requests/:id", verifyToken, async (req, res) => {
  try {
    const [result] = await db.promise().query(
      "DELETE FROM applications WHERE id_application = ?",
      [req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ message: "Заявка не найдена" });
    res.json({ message: "Заявка удалена" });
  } catch (error) {
    res.status(500).json({ message: "Ошибка сервера" });
  }
});

// ============================================================
//  АНАЛИТИКА: агрегация данных (COUNT / GROUP BY / JOIN / SUM)
// ============================================================
app.get("/api/analytics", verifyToken, async (req, res) => {
  // Валидация параметров через белый список
  const daysRaw = Number(req.query.days);
  const thresholdRaw = Number(req.query.threshold);
  const days = [7, 14, 30].includes(daysRaw) ? daysRaw : 7;
  const threshold = [5, 10, 20].includes(thresholdRaw) ? thresholdRaw : 5;

  // Начальная дата периода (YYYY-MM-DD) — считаем в JS,
  // чтобы не подставлять плейсхолдер внутрь INTERVAL
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - (days - 1));
  const startStr = start.toISOString().slice(0, 10);

  try {
    const p = db.promise();

    const [
      [statusRows],
      [totalRows],
      [lowStockRows],
      [inventoryRows],
      [categoryRows],
      [trendRows],
      [todayRows]
    ] = await Promise.all([
      // 1. Распределение заявок по статусам
      p.query(
        `SELECT status, COUNT(*) AS count
         FROM applications
         GROUP BY status`
      ),
      // 2. Общее количество заявок
      p.query(`SELECT COUNT(*) AS total FROM applications`),
      // 3. Товары, которые заканчиваются
      p.query(
        `SELECT i.id_item, i.name, i.stock_balance, i.price,
                c.name AS category_name
         FROM items i
         JOIN categories c ON c.id_category = i.id_category
         WHERE i.stock_balance < ?
         ORDER BY i.stock_balance ASC, i.name ASC`,
        [threshold]
      ),
      // 4. Сводка по складу
      p.query(
        `SELECT COUNT(*) AS total_items,
                COALESCE(SUM(stock_balance), 0) AS total_units,
                COALESCE(SUM(price * stock_balance), 0) AS stock_value,
                COALESCE(SUM(CASE WHEN stock_balance = 0 THEN 1 ELSE 0 END), 0) AS out_of_stock
         FROM items`
      ),
      // 5. Категории: сколько заявок и сколько товаров
      //    COUNT(DISTINCT ...) — из-за двойного LEFT JOIN
      p.query(
        `SELECT c.id_category, c.name,
                COUNT(DISTINCT a.id_application) AS request_count,
                COUNT(DISTINCT i.id_item)        AS item_count
         FROM categories c
         LEFT JOIN applications a ON a.id_category = c.id_category
         LEFT JOIN items i        ON i.id_category = c.id_category
         GROUP BY c.id_category, c.name
         ORDER BY request_count DESC, c.name ASC`
      ),
      // 6. Динамика заявок за период
      p.query(
        `SELECT DATE(created_at) AS day, COUNT(*) AS count
         FROM applications
         WHERE created_at >= ?
         GROUP BY DATE(created_at)
         ORDER BY day ASC`,
        [startStr]
      ),
      // 7. Заявки за сегодня
      p.query(
        `SELECT COUNT(*) AS count
         FROM applications
         WHERE DATE(created_at) = CURDATE()`
      )
    ]);

    // --- Статусы: приводим все 5 ключей, отсутствующие = 0 ---
    const STATUS_KEYS = ["new", "in_progress", "accepted", "rejected", "completed"];
    const byStatus = {};
    STATUS_KEYS.forEach(k => { byStatus[k] = 0; });
    statusRows.forEach(r => {
      if (byStatus[r.status] !== undefined) byStatus[r.status] = Number(r.count);
    });

    const totalRequests = Number(totalRows[0]?.total || 0);
    const doneCount = byStatus.accepted + byStatus.completed;
    const conversion = totalRequests > 0
      ? Math.round((doneCount / totalRequests) * 100)
      : 0;

    // --- Тренд: заполняем пропущенные дни нулями ---
    const trendMap = new Map();
    trendRows.forEach(r => {
      const key = r.day instanceof Date
        ? r.day.toISOString().slice(0, 10)
        : String(r.day).slice(0, 10);
      trendMap.set(key, Number(r.count));
    });

    const trend = [];
    for (let i = 0; i < days; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const key = d.toISOString().slice(0, 10);
      trend.push({ date: key, count: trendMap.get(key) || 0 });
    }

    const inv = inventoryRows[0] || {};
    const lowStock = lowStockRows.map(r => ({
      id_item: r.id_item,
      name: r.name,
      stock_balance: Number(r.stock_balance),
      price: Number(r.price),
      category_name: r.category_name
    }));

    const categories = categoryRows.map(r => ({
      id_category: r.id_category,
      name: r.name,
      request_count: Number(r.request_count),
      item_count: Number(r.item_count)
    }));

    res.json({
      generatedAt: new Date().toISOString(),
      params: { days, threshold },
      requests: {
        total: totalRequests,
        byStatus,
        trend,
        todayCount: Number(todayRows[0]?.count || 0),
        avgPerDay: days > 0 ? +(totalRequests / days).toFixed(1) : 0,
        conversion
      },
      inventory: {
        totalItems: Number(inv.total_items || 0),
        totalUnits: Number(inv.total_units || 0),
        stockValue: Number(inv.stock_value || 0),
        outOfStockCount: Number(inv.out_of_stock || 0),
        lowStockCount: lowStock.length,
        lowStock
      },
      categories
    });
  } catch (error) {
    console.error("Ошибка аналитики:", error);
    res.status(500).json({ message: "Ошибка сервера при расчёте аналитики" });
  }
});

// Надо удалить думаю
app.use((req, res, next) => {

  if (req.method !== "GET") return next();

  if (
    req.path.startsWith("/api/") ||
    req.path.startsWith("/admin/") ||
    req.path === "/admin" ||
    req.path === "/items" ||
    req.path.startsWith("/createAppMini")
  ) {
    return next();
  }

  if (/\.\w+$/.test(req.path)) {
    return next();
  }


  const fs = require("fs");
  const distPath = path.join(__dirname, "..", "vapezone-vue", "dist", "index.html");
  const devPath = path.join(__dirname, "..", "vapezone-vue", "index.html");

  if (fs.existsSync(distPath)) {
    return res.sendFile(distPath);
  } else if (fs.existsSync(devPath)) {
    return res.sendFile(devPath);
  } else {
    return res.status(404).send("Frontend не найден. Запустите Vite или соберите проект.");
  }
});

// ===== Запуск сервера =====
app.listen(3000, () => {
    console.log("Сервер запущен");
    console.log("http://localhost:3000/");
    console.log("Админ-панель: http://localhost:3000/admin.html");
});
