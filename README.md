# ThiranexBlog – Full-Stack Blog Platform with Comments

A full-stack **Blog Platform with Comments** built using **React.js, Node.js, Express.js, and MySQL** as part of **Thiranex Internship – Task 4**.

## ✨ Key Features
- **User Authentication:** Secure registration and login using `bcryptjs` password hashing and `JWT` authorization.
- **Blog Post CRUD:** Create, read, edit, and delete blog posts with author-only edit/delete permissions.
- **Category Filtering & Search:** Filter articles by topic (*Technology, Lifestyle, Education, Career, General*) and search posts in real time.
- **Interactive Comment Section:** Logged-in users can post comments on articles and delete their own comments.

## 🛠️ Tech Stack
- **Frontend:** React.js (Vite), HTML5, CSS3, JavaScript (ES6+), Axios
- **Backend:** Node.js, Express.js, JWT, bcryptjs
- **Database:** MySQL

## 🚀 Run Locally
1. Execute the SQL schema in MySQL (`thiranex_blog_db`).
2. Navigate to `server/`, run `npm install`, configure `.env`, and start with `node index.js`.
3. Navigate to `client/`, run `npm install`, and start with `npm run dev`.