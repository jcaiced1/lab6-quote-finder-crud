import "dotenv/config";
import express from "express";
import mysql from "mysql2/promise";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT || 3000;

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.static("public"));
app.use("/img", express.static(path.join(__dirname, "img")));

//for Express to get values using POST method
app.use(express.urlencoded({ extended: true }));

//setting up database connection pool
const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "q_quotes",
  connectionLimit: 10,
  waitForConnections: true
});

function formatDate(value) {
  if (!value) {
    return "";
  }

  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }

  const text = String(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return text;
  }

  const parsed = new Date(text);
  if (Number.isNaN(parsed.getTime())) {
    return "";
  }

  return parsed.toISOString().slice(0, 10);
}

app.locals.formatDate = formatDate;

app.get("/dbTest", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT CURDATE()");
    res.send(rows);
  } catch (err) {
    console.error("Database error:", err);
    res.status(500).send("Database error");
  }
});

app.get("/", async (req, res) => {
  const [authors] = await pool.query(`
    SELECT authorId, firstName, lastName
    FROM q_authors
    ORDER BY lastName
  `);

  const [categories] = await pool.query(`
    SELECT DISTINCT category
    FROM q_quotes
    ORDER BY category
  `);

  res.render("index", { authors, categories });
});

app.get("/searchByKeyword", async (req, res) => {
  const keyword = req.query.keyword;
  const sql = `
    SELECT authorId, firstName, lastName, quote
    FROM q_quotes
    NATURAL JOIN q_authors
    WHERE quote LIKE ?
  `;
  const sqlParams = [`%${keyword}%`];
  const [rows] = await pool.query(sql, sqlParams);
  res.render("results", { quotes: rows });
});

app.get("/searchByAuthor", async (req, res) => {
  const authorId = req.query.authorId;
  const sql = `
    SELECT authorId, firstName, lastName, quote
    FROM q_quotes
    NATURAL JOIN q_authors
    WHERE authorId = ?
  `;
  const sqlParams = [authorId];
  const [rows] = await pool.query(sql, sqlParams);
  res.render("results", { quotes: rows });
});

app.get("/searchByCategory", async (req, res) => {
  const category = req.query.category;
  const sql = `
    SELECT authorId, firstName, lastName, quote
    FROM q_quotes
    NATURAL JOIN q_authors
    WHERE category = ?
  `;
  const sqlParams = [category];
  const [rows] = await pool.query(sql, sqlParams);
  res.render("results", { quotes: rows });
});

app.get("/searchByLikes", async (req, res) => {
  const minLikes = Number(req.query.minLikes);
  const maxLikes = Number(req.query.maxLikes);
  const sql = `
    SELECT authorId, firstName, lastName, quote
    FROM q_quotes
    NATURAL JOIN q_authors
    WHERE likes >= ? AND likes <= ?
    ORDER BY likes
  `;
  const sqlParams = [minLikes, maxLikes];
  const [rows] = await pool.query(sql, sqlParams);
  res.render("results", { quotes: rows });
});

app.get("/api/author/:id", async (req, res) => {
  const authorId = req.params.id;
  const sql = `
    SELECT *
    FROM q_authors
    WHERE authorId = ?
  `;
  const [rows] = await pool.query(sql, [authorId]);
  res.send(rows);
});

app.get("/author/new", (req, res) => {
  res.render("newAuthor");
});

app.post("/author/new", async (req, res) => {
  const sql = `
    INSERT INTO q_authors
      (firstName, lastName, dob, dod, profession, country, sex, portrait, biography)
    VALUES
      (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;
  const params = [
    req.body.fName,
    req.body.lName,
    req.body.birthDate,
    req.body.dateOfDeath || null,
    req.body.profession,
    req.body.country,
    req.body.sex,
    req.body.portrait,
    req.body.biography
  ];

  await pool.query(sql, params);
  res.render("newAuthor", { message: "Author added!" });
});

app.get("/authors", async (req, res) => {
  const sql = `
    SELECT *
    FROM q_authors
    ORDER BY lastName
  `;
  const [rows] = await pool.query(sql);
  res.render("authorList", { authors: rows });
});

app.get("/author/edit", async (req, res) => {
  const authorId = req.query.authorId;
  const sql = `
    SELECT *,
           DATE_FORMAT(dob, '%Y-%m-%d') dobISO,
           DATE_FORMAT(dod, '%Y-%m-%d') dodISO
    FROM q_authors
    WHERE authorId = ?
  `;
  const [rows] = await pool.query(sql, [authorId]);
  if (!rows.length) {
    return res.redirect("/authors");
  }
  res.render("editAuthor", { authorInfo: rows });
});

app.post("/author/edit", async (req, res) => {
  const sql = `
    UPDATE q_authors
    SET firstName = ?,
        lastName = ?,
        dob = ?,
        dod = ?,
        profession = ?,
        country = ?,
        sex = ?,
        portrait = ?,
        biography = ?
    WHERE authorId = ?
  `;
  const params = [
    req.body.fName,
    req.body.lName,
    req.body.dob,
    req.body.dod || null,
    req.body.profession,
    req.body.country,
    req.body.sex,
    req.body.portrait,
    req.body.biography,
    req.body.authorId
  ];

  await pool.query(sql, params);
  res.redirect("/authors");
});

app.get("/author/delete", async (req, res) => {
  const authorId = req.query.authorId;

  await pool.query("DELETE FROM q_quotes WHERE authorId = ?", [authorId]);
  await pool.query("DELETE FROM q_authors WHERE authorId = ?", [authorId]);

  res.redirect("/authors");
});

app.get("/quote/new", async (req, res) => {
  const [authors] = await pool.query(`
    SELECT authorId, firstName, lastName
    FROM q_authors
    ORDER BY lastName, firstName
  `);

  res.render("newQuote", { authors });
});

app.post("/quote/new", async (req, res) => {
  const sql = `
    INSERT INTO q_quotes
      (quote, authorId, category, likes)
    VALUES
      (?, ?, ?, ?)
  `;
  const params = [
    req.body.quote,
    req.body.authorId,
    req.body.category,
    req.body.likes || 0
  ];

  await pool.query(sql, params);

  const [authors] = await pool.query(`
    SELECT authorId, firstName, lastName
    FROM q_authors
    ORDER BY lastName, firstName
  `);

  res.render("newQuote", { authors, message: "Quote added!" });
});

app.get("/quotes", async (req, res) => {
  const sql = `
    SELECT q.quoteId,
           q.quote,
           q.category,
           q.likes,
           q.authorId,
           a.firstName,
           a.lastName
    FROM q_quotes q
    JOIN q_authors a ON q.authorId = a.authorId
    ORDER BY q.quoteId
  `;
  const [rows] = await pool.query(sql);
  res.render("quoteList", { quotes: rows });
});

app.get("/quote/edit", async (req, res) => {
  const quoteId = req.query.quoteId;
  const [quoteInfo] = await pool.query(
    `
      SELECT *
      FROM q_quotes
      WHERE quoteId = ?
    `,
    [quoteId]
  );

  if (!quoteInfo.length) {
    return res.redirect("/quotes");
  }

  const [authors] = await pool.query(`
    SELECT authorId, firstName, lastName
    FROM q_authors
    ORDER BY lastName, firstName
  `);

  res.render("editQuote", { quoteInfo, authors });
});

app.post("/quote/edit", async (req, res) => {
  const sql = `
    UPDATE q_quotes
    SET quote = ?,
        authorId = ?,
        category = ?,
        likes = ?
    WHERE quoteId = ?
  `;
  const params = [
    req.body.quote,
    req.body.authorId,
    req.body.category,
    req.body.likes || 0,
    req.body.quoteId
  ];

  await pool.query(sql, params);
  res.redirect("/quotes");
});

app.get("/quote/delete", async (req, res) => {
  const quoteId = req.query.quoteId;
  await pool.query("DELETE FROM q_quotes WHERE quoteId = ?", [quoteId]);
  res.redirect("/quotes");
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
