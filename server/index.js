const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

// Middleware: Verify JWT Token
const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Access Denied' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    res.status(400).json({ message: 'Invalid Token' });
  }
};

// 1. User Register
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body;
  try {
    const hashed = await bcrypt.hash(password, 10);
    await db.query(
      'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
      [name, email, hashed]
    );
    res.status(201).json({ message: 'Registered successfully' });
  } catch (err) {
    res.status(400).json({ message: 'Email already exists or registration failed' });
  }
});

// 2. User Login
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    if (rows.length === 0) return res.status(404).json({ message: 'User not found' });

    const user = rows[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ message: 'Invalid credentials' });

    const token = jwt.sign(
      { id: user.id, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );
    res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// 3. Get All Blog Posts (with Author Name & Comments)
app.get('/api/posts', async (req, res) => {
  try {
    const [posts] = await db.query(`
      SELECT posts.*, users.name AS author_name 
      FROM posts 
      JOIN users ON posts.user_id = users.id 
      ORDER BY posts.created_at DESC
    `);

    const [comments] = await db.query(`
      SELECT comments.*, users.name AS commenter_name 
      FROM comments 
      JOIN users ON comments.user_id = users.id 
      ORDER BY comments.created_at ASC
    `);

    const postsWithComments = posts.map((post) => ({
      ...post,
      comments: comments.filter((c) => c.post_id === post.id),
    }));

    res.json(postsWithComments);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching posts' });
  }
});

// 4. Create Blog Post
app.post('/api/posts', verifyToken, async (req, res) => {
  const { title, category, content } = req.body;
  try {
    const [result] = await db.query(
      'INSERT INTO posts (user_id, title, category, content) VALUES (?, ?, ?, ?)',
      [req.user.id, title, category || 'General', content]
    );
    res.status(201).json({ id: result.insertId, message: 'Post published' });
  } catch (err) {
    res.status(500).json({ message: 'Error creating post' });
  }
});

// 5. Edit Blog Post (Author Only)
app.put('/api/posts/:id', verifyToken, async (req, res) => {
  const { title, category, content } = req.body;
  try {
    const [rows] = await db.query('SELECT user_id FROM posts WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Post not found' });
    if (rows[0].user_id !== req.user.id) {
      return res.status(403).json({ message: 'You can only edit your own posts' });
    }

    await db.query(
      'UPDATE posts SET title = ?, category = ?, content = ? WHERE id = ?',
      [title, category, content, req.params.id]
    );
    res.json({ message: 'Post updated' });
  } catch (err) {
    res.status(500).json({ message: 'Error updating post' });
  }
});

// 6. Delete Blog Post (Author Only)
app.delete('/api/posts/:id', verifyToken, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT user_id FROM posts WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Post not found' });
    if (rows[0].user_id !== req.user.id) {
      return res.status(403).json({ message: 'You can only delete your own posts' });
    }

    await db.query('DELETE FROM posts WHERE id = ?', [req.params.id]);
    res.json({ message: 'Post deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Error deleting post' });
  }
});

// 7. Add Comment to a Post
app.post('/api/posts/:id/comments', verifyToken, async (req, res) => {
  const { comment_text } = req.body;
  if (!comment_text?.trim()) return res.status(400).json({ message: 'Comment cannot be empty' });
  try {
    await db.query(
      'INSERT INTO comments (post_id, user_id, comment_text) VALUES (?, ?, ?)',
      [req.params.id, req.user.id, comment_text]
    );
    res.status(201).json({ message: 'Comment added' });
  } catch (err) {
    res.status(500).json({ message: 'Error adding comment' });
  }
});

// 8. Delete Comment (Comment Author Only)
app.delete('/api/comments/:id', verifyToken, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT user_id FROM comments WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Comment not found' });
    if (rows[0].user_id !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    await db.query('DELETE FROM comments WHERE id = ?', [req.params.id]);
    res.json({ message: 'Comment deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Error deleting comment' });
  }
});

app.listen(process.env.PORT || 5000, () => console.log('Blog Server running on port 5000'));