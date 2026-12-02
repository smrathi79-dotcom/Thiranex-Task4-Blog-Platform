import { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

const API_URL = 'http://localhost:5000/api';

function App() {
  const [token, setToken] = useState(localStorage.getItem('blog_token') || '');
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('blog_user')) || null);
  const [view, setView] = useState('feed'); // 'feed' | 'write' | 'auth'

  // Auth States
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authData, setAuthData] = useState({ name: '', email: '', password: '' });

  // Blog & Filter States
  const [posts, setPosts] = useState([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  // Create / Edit Post State
  const [editingPostId, setEditingPostId] = useState(null);
  const [postForm, setPostForm] = useState({ title: '', category: 'Technology', content: '' });

  // Comment Input State (keyed by post id)
  const [commentInputs, setCommentInputs] = useState({});

  const authHeader = { headers: { Authorization: `Bearer ${token}` } };

  // Fetch All Blog Posts
  const fetchPosts = async () => {
    try {
      const res = await axios.get(`${API_URL}/posts`);
      setPosts(res.data);
    } catch (err) {
      console.error('Error fetching posts');
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  // Register / Login Handler
  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      if (isLogin) {
        const res = await axios.post(`${API_URL}/auth/login`, {
          email: authData.email,
          password: authData.password,
        });
        localStorage.setItem('blog_token', res.data.token);
        localStorage.setItem('blog_user', JSON.stringify(res.data.user));
        setToken(res.data.token);
        setUser(res.data.user);
        setView('feed');
      } else {
        await axios.post(`${API_URL}/auth/register`, authData);
        setIsLogin(true);
        alert('Registration successful! Please login.');
      }
      setAuthData({ name: '', email: '', password: '' });
    } catch (err) {
      if (!err.response) {
        setAuthError('Backend server is not running! Run "node index.js" in server folder.');
      } else {
        setAuthError(err.response.data?.message || 'Authentication failed');
      }
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('blog_token');
    localStorage.removeItem('blog_user');
    setToken('');
    setUser(null);
    setView('feed');
  };

  // Create or Update Post
  const handlePostSubmit = async (e) => {
    e.preventDefault();
    if (!token) {
      alert('Please login first to publish a post!');
      setView('auth');
      return;
    }
    try {
      if (editingPostId) {
        await axios.put(`${API_URL}/posts/${editingPostId}`, postForm, authHeader);
        alert('Post updated!');
      } else {
        await axios.post(`${API_URL}/posts`, postForm, authHeader);
        alert('Post published!');
      }
      setPostForm({ title: '', category: 'Technology', content: '' });
      setEditingPostId(null);
      fetchPosts();
      setView('feed');
    } catch (err) {
      if (err.response?.status === 401 || err.response?.status === 400) handleLogout();
      else alert(err.response?.data?.message || 'Error saving post');
    }
  };

  // Open Edit Mode
  const startEditPost = (post) => {
    setEditingPostId(post.id);
    setPostForm({ title: post.title, category: post.category, content: post.content });
    setView('write');
  };

  // Delete Post
  const handleDeletePost = async (id) => {
    if (!window.confirm('Are you sure you want to delete this blog post?')) return;
    try {
      await axios.delete(`${API_URL}/posts/${id}`, authHeader);
      fetchPosts();
    } catch (err) {
      alert(err.response?.data?.message || 'Error deleting post');
    }
  };

  // Add Comment
  const handleAddComment = async (e, postId) => {
    e.preventDefault();
    if (!token) {
      alert('Please login to comment on posts!');
      setView('auth');
      return;
    }
    const text = commentInputs[postId];
    if (!text?.trim()) return;

    try {
      await axios.post(`${API_URL}/posts/${postId}/comments`, { comment_text: text }, authHeader);
      setCommentInputs({ ...commentInputs, [postId]: '' });
      fetchPosts();
    } catch (err) {
      alert('Error adding comment');
    }
  };

  // Delete Comment
  const handleDeleteComment = async (commentId) => {
    try {
      await axios.delete(`${API_URL}/comments/${commentId}`, authHeader);
      fetchPosts();
    } catch (err) {
      alert('Error deleting comment');
    }
  };

  // Filter Posts
  const categories = ['All', 'Technology', 'Lifestyle', 'Education', 'Career', 'General'];
  const filteredPosts = posts.filter((p) => {
    const matchesCat = categoryFilter === 'All' || p.category === categoryFilter;
    const matchesSearch =
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.content.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <div className="blog-app">
      {/* NAVBAR */}
      <header className="navbar">
        <div
          className="brand"
          onClick={() => {
            setEditingPostId(null);
            setView('feed');
          }}
        >
          ✍️ Thiranex<span>Blog</span>
        </div>

        <nav className="nav-links">
          <button
            className={view === 'feed' ? 'active' : ''}
            onClick={() => {
              setEditingPostId(null);
              setView('feed');
            }}
          >
            All Blogs
          </button>

          <button
            className={view === 'write' ? 'active write-btn' : 'write-btn'}
            onClick={() => {
              if (!token) {
                setView('auth');
              } else {
                setEditingPostId(null);
                setPostForm({ title: '', category: 'Technology', content: '' });
                setView('write');
              }
            }}
          >
            + Write Post
          </button>

          {!token ? (
            <button className="btn-login" onClick={() => setView('auth')}>
              Login / Register
            </button>
          ) : (
            <div className="user-pill">
              <span>Hi, {user?.name}</span>
              <button onClick={handleLogout} className="btn-logout">
                Logout
              </button>
            </div>
          )}
        </nav>
      </header>

      {/* 1. AUTH VIEW */}
      {view === 'auth' && (
        <div className="auth-wrapper">
          <div className="auth-card">
            <h2>{isLogin ? 'Welcome Back' : 'Join ThiranexBlog'}</h2>
            <p className="subtitle">Share ideas, stories, and discussions</p>
            {authError && <div className="error-msg">{authError}</div>}
            <form onSubmit={handleAuthSubmit}>
              {!isLogin && (
                <input
                  type="text"
                  placeholder="Enter your full name"
                  value={authData.name}
                  onChange={(e) => setAuthData({ ...authData, name: e.target.value })}
                  required
                />
              )}
              <input
                type="email"
                placeholder="Enter your email address"
                value={authData.email}
                onChange={(e) => setAuthData({ ...authData, email: e.target.value })}
                required
              />
              <div className="password-box">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder={isLogin ? 'Enter your password' : 'Create a password'}
                  value={authData.password}
                  onChange={(e) => setAuthData({ ...authData, password: e.target.value })}
                  required
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)}>
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <button type="submit" className="btn-primary">
                {isLogin ? 'Login' : 'Register'}
              </button>
            </form>
            <p className="toggle-text">
              {isLogin ? "Don't have an account? " : 'Already have an account? '}
              <span
                onClick={() => {
                  setIsLogin(!isLogin);
                  setAuthError('');
                }}
              >
                {isLogin ? 'Register' : 'Login'}
              </span>
            </p>
          </div>
        </div>
      )}

      {/* 2. CREATE / EDIT POST VIEW */}
      {view === 'write' && (
        <main className="container">
          <div className="editor-card">
            <h2>{editingPostId ? 'Edit Blog Post' : 'Create a New Blog Post'}</h2>
            <form onSubmit={handlePostSubmit}>
              <input
                type="text"
                placeholder="Post Title *"
                value={postForm.title}
                onChange={(e) => setPostForm({ ...postForm, title: e.target.value })}
                required
              />
              <select
                value={postForm.category}
                onChange={(e) => setPostForm({ ...postForm, category: e.target.value })}
              >
                <option value="Technology">Technology</option>
                <option value="Lifestyle">Lifestyle</option>
                <option value="Education">Education</option>
                <option value="Career">Career</option>
                <option value="General">General</option>
              </select>
              <textarea
                rows="8"
                placeholder="Write your blog content here... *"
                value={postForm.content}
                onChange={(e) => setPostForm({ ...postForm, content: e.target.value })}
                required
              />
              <div className="editor-actions">
                <button type="submit" className="btn-primary">
                  {editingPostId ? 'Update Post' : 'Publish Post'}
                </button>
                <button
                  type="button"
                  className="btn-cancel"
                  onClick={() => {
                    setEditingPostId(null);
                    setView('feed');
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </main>
      )}

      {/* 3. BLOG FEED & COMMENTS VIEW */}
      {view === 'feed' && (
        <main className="container">
          <div className="feed-controls">
            <div className="category-tabs">
              {categories.map((cat) => (
                <button
                  key={cat}
                  className={categoryFilter === cat ? 'active' : ''}
                  onClick={() => setCategoryFilter(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
            <input
              type="text"
              className="search-bar"
              placeholder="Search articles..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {filteredPosts.length === 0 ? (
            <div className="empty-box">
              <p>No blog posts found. Be the first to write one!</p>
              <button
                className="btn-primary"
                onClick={() => setView(token ? 'write' : 'auth')}
              >
                Write First Post
              </button>
            </div>
          ) : (
            <div className="posts-feed">
              {filteredPosts.map((post) => (
                <article key={post.id} className="post-card">
                  <div className="post-header">
                    <div>
                      <span className="cat-badge">{post.category}</span>
                      <h2>{post.title}</h2>
                      <p className="post-meta">
                        By <strong>{post.author_name}</strong> •{' '}
                        {new Date(post.created_at).toLocaleDateString()}
                      </p>
                    </div>

                    {/* Author-Only Edit & Delete Controls */}
                    {user && user.id === post.user_id && (
                      <div className="post-actions">
                        <button onClick={() => startEditPost(post)} className="btn-edit">
                          Edit
                        </button>
                        <button onClick={() => handleDeletePost(post.id)} className="btn-delete">
                          Delete
                        </button>
                      </div>
                    )}
                  </div>

                  <p className="post-content">{post.content}</p>

                  {/* COMMENTS SECTION */}
                  <div className="comments-section">
                    <h4>Comments ({post.comments?.length || 0})</h4>

                    {post.comments && post.comments.length > 0 && (
                      <div className="comment-list">
                        {post.comments.map((c) => (
                          <div key={c.id} className="comment-item">
                            <div>
                              <strong>{c.commenter_name}: </strong>
                              <span>{c.comment_text}</span>
                            </div>
                            {user && user.id === c.user_id && (
                              <button
                                onClick={() => handleDeleteComment(c.id)}
                                className="btn-del-comment"
                                title="Delete comment"
                              >
                                ×
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    <form
                      className="comment-form"
                      onSubmit={(e) => handleAddComment(e, post.id)}
                    >
                      <input
                        type="text"
                        placeholder={token ? 'Write a comment...' : 'Login to write a comment...'}
                        value={commentInputs[post.id] || ''}
                        onChange={(e) =>
                          setCommentInputs({ ...commentInputs, [post.id]: e.target.value })
                        }
                      />
                      <button type="submit" className="btn-comment">
                        Post
                      </button>
                    </form>
                  </div>
                </article>
              ))}
            </div>
          )}
        </main>
      )}
    </div>
  );
}

export default App;