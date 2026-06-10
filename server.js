const express = require("express");
const sqlite3 = require("sqlite3").verbose();

const app = express();
const PORT = 3000;

app.use(express.json());

// Database Connection
const db = new sqlite3.Database("./database.db", (err) => {
    if (err) {
        console.error(err.message);
    } else {
        console.log("Connected to SQLite Database");
    }
});

// Create Table
db.serialize(() => {
    db.run(`
        CREATE TABLE IF NOT EXISTS customers (
            id INTEGER PRIMARY KEY,
            name TEXT,
            city TEXT,
            created_at TEXT
        )
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY,
            name TEXT,
            category TEXT,
            price REAL
        )
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY,
            customer_id INTEGER,
            product_id INTEGER,
            quantity INTEGER,
            order_date TEXT
        )
    `);

    // Sample Data
    db.run(`INSERT OR IGNORE INTO customers VALUES
    (1,'Ravi','Chennai','2024-01-10'),
    (2,'Priya','Bangalore','2024-02-15'),
    (3,'Arun','Chennai','2024-03-20')`);

    db.run(`INSERT OR IGNORE INTO products VALUES
    (1,'Laptop','Electronics',50000),
    (2,'Phone','Electronics',25000),
    (3,'Shoes','Fashion',2000)`);

    db.run(`INSERT OR IGNORE INTO orders VALUES
    (1,1,1,2,'2024-05-01'),
    (2,2,2,1,'2024-05-05'),
    (3,3,3,5,'2024-05-10')`);
});

// AI Logic
function generateSQL(question) {

    question = question.toLowerCase();

    // Customers
    if (question.includes("all customers")) {
        return {
            sql: "SELECT * FROM customers",
            explanation: "Fetch all customers"
        };
    }

    if (question.includes("customers from chennai")) {
        return {
            sql: "SELECT * FROM customers WHERE city='Chennai'",
            explanation: "Get customers from Chennai"
        };
    }

    if (question.includes("customers from bangalore")) {
        return {
            sql: "SELECT * FROM customers WHERE city='Bangalore'",
            explanation: "Get customers from Bangalore"
        };
    }

    // Products
    if (question.includes("all products")) {
        return {
            sql: "SELECT * FROM products",
            explanation: "Fetch all products"
        };
    }

    if (question.includes("electronics products")) {
        return {
            sql: "SELECT * FROM products WHERE category='Electronics'",
            explanation: "Get electronics products"
        };
    }

    if (question.includes("products above")) {

        const match = question.match(/\d+/);

        if (match) {
            return {
                sql: `SELECT * FROM products WHERE price > ${match[0]}`,
                explanation: `Products above ${match[0]}`
            };
        }
    }

    // Orders
    if (question.includes("all orders")) {
        return {
            sql: "SELECT * FROM orders",
            explanation: "Fetch all orders"
        };
    }

    if (question.includes("total orders")) {
        return {
            sql: "SELECT COUNT(*) AS total_orders FROM orders",
            explanation: "Count total orders"
        };
    }

    // Join Query
    if (
        question.includes("customer orders") ||
        question.includes("show customer orders")
    ) {
        return {
            sql: `
            SELECT
            customers.name,
            products.name AS product,
            orders.quantity,
            orders.order_date
            FROM orders
            JOIN customers
            ON orders.customer_id = customers.id
            JOIN products
            ON orders.product_id = products.id
            `,
            explanation: "Display customer order details"
        };
    }

    return null;
}

// Home Route
app.get("/", (req, res) => {
    res.send("AI SQL Assistant Running");
});

// Query Route
app.post("/query", (req, res) => {

    try {

        const { question } = req.body;

        if (!question) {
            return res.status(400).json({
                error: "Question is required"
            });
        }

        const result = generateSQL(question);

        if (!result) {
            return res.status(400).json({
                error: "Unable to understand question"
            });
        }

        db.all(result.sql, [], (err, rows) => {

            if (err) {
                return res.status(500).json({
                    error: err.message
                });
            }

            res.json({
                sql: result.sql,
                results: rows,
                explanation: result.explanation
            });
        });

    } catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});