// script.js - Updated with Logout & Stories

/* ---------- Storage keys & state ---------- */
const STORAGE_USERS = 'socialapp_users';
const STORAGE_POSTS = 'socialapp_posts';
const STORAGE_LOGGED = 'socialapp_loggedInUser';
const STORAGE_COMMENTS = 'socialapp_comments';
const STORAGE_FOLLOWS = 'socialapp_follows';
const STORAGE_NOTIFS = 'socialapp_notifications';
const STORAGE_MESSAGES = 'socialapp_messages';
const STORAGE_STORIES = 'socialapp_stories'; // New Key

let loggedInUser = null;
let currentSort = 'latest';
let currentTheme = localStorage.getItem('theme') || 'light';

// Modal state
let editingPostId = null;
let commentingPostId = null;

/* ---------- Utility helpers ---------- */
function getData(key, defaultVal){
  const v = localStorage.getItem(key);
  try { return v ? JSON.parse(v) : defaultVal; }
  catch(e){ return defaultVal; }
}
function saveData(key, data){ localStorage.setItem(key, JSON.stringify(data)); }

function showToast(msg, type='success'){
  const t = document.createElement('div');
  t.className = 'toast' + (type==='error' ? ' error' : '');
  t.textContent = msg;
  t.style.position = 'fixed';
  t.style.right = '18px';
  t.style.bottom = '18px';
  t.style.padding = '10px 14px';
  t.style.borderRadius = '8px';
  t.style.boxShadow = '0 6px 20px rgba(0,0,0,0.12)';
  t.style.background = type === 'error' ? 'var(--error)' : 'var(--primary)';
  t.style.color = '#fff';
  t.style.zIndex = 99999;
  document.body.appendChild(t);
  setTimeout(()=> {
    t.style.opacity = '0';
    setTimeout(()=> t.remove(), 300);
  }, 2200);
}

function formatTime(ts){
  const d = new Date(ts);
  return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});
}

function escapeHtml(str){
  if(!str) return '';
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

/* ---------- Theme ---------- */
function applyTheme(){
  document.documentElement.setAttribute('data-theme', currentTheme);
  const btn = document.getElementById('theme-toggle');
  if(btn) btn.innerHTML = currentTheme === 'light' ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
  localStorage.setItem('theme', currentTheme);
}
function toggleTheme(){ currentTheme = currentTheme === 'light' ? 'dark' : 'light'; applyTheme(); }
applyTheme();

/* ---------- Initialization ---------- */
window.addEventListener('load', () => {
  // ensure arrays exist
  if(!localStorage.getItem(STORAGE_USERS)) saveData(STORAGE_USERS, []);
  if(!localStorage.getItem(STORAGE_POSTS)) saveData(STORAGE_POSTS, []);
  if(!localStorage.getItem(STORAGE_COMMENTS)) saveData(STORAGE_COMMENTS, []);
  if(!localStorage.getItem(STORAGE_FOLLOWS)) saveData(STORAGE_FOLLOWS, []);
  if(!localStorage.getItem(STORAGE_NOTIFS)) saveData(STORAGE_NOTIFS, []);
  if(!localStorage.getItem(STORAGE_MESSAGES)) saveData(STORAGE_MESSAGES, []);
  if(!localStorage.getItem(STORAGE_STORIES)) saveData(STORAGE_STORIES, []);

  const logged = localStorage.getItem(STORAGE_LOGGED);
  if(logged){
    loggedInUser = logged;
    showFeed();
  } else {
    showAuth();
  }

  // file input display
  const fileInput = document.getElementById('post-image-file');
  const fileNameSpan = document.getElementById('file-name');
  if(fileInput && fileNameSpan){
    fileInput.addEventListener('change', e => {
      if(e.target.files && e.target.files.length>0) fileNameSpan.textContent = e.target.files[0].name;
      else fileNameSpan.textContent = '';
    });
  }

  // search
  const searchInput = document.getElementById('search-input');
  if(searchInput) searchInput.addEventListener('input', handleSearch);

  // Escape key closes modals
  window.addEventListener('keydown', (e) => {
    if(e.key === 'Escape') {
      closeEditModal();
      closeCommentsModal();
      closeNotifications();
      closeMessages();
      closeProfile();
      closeStoryModal();
      closeViewStory();
    }
  });

  // live refresh every 30s for feed (safe)
  setInterval(() => {
    if(loggedInUser){ loadPosts(); loadTrends(); updateBadges(); loadStories(); }
  }, 30000);
});

/* ---------- AUTH ---------- */
function showSignup(e){ if(e) e.preventDefault(); const lf = document.getElementById('login-form'); const sf = document.getElementById('signup-form'); if(lf) lf.style.display='none'; if(sf) sf.style.display='block'; clearErrors(); }
function showLogin(e){ if(e) e.preventDefault(); const lf = document.getElementById('login-form'); const sf = document.getElementById('signup-form'); if(sf) sf.style.display='none'; if(lf) lf.style.display='block'; clearErrors(); }
function clearErrors(){ const le = document.getElementById('login-error'); const se = document.getElementById('signup-error'); if(le) le.textContent=''; if(se) se.textContent=''; }

function handleSignup(){
  const username = (document.getElementById('signup-username').value || '').trim();
  const email = (document.getElementById('signup-email').value || '').trim();
  const pwd = (document.getElementById('signup-password').value || '').trim();
  const err = document.getElementById('signup-error'); if(err) err.textContent='';

  if(!username || !email || !pwd){ if(err) err.textContent='All fields are required.'; return; }
  const users = getData(STORAGE_USERS, []);
  if(users.some(u => u.email === email || u.username === username)){ if(err) err.textContent='User already exists.'; return; }

  users.push({username, email, password:pwd, bio:'', followers:[], following:[]});
  saveData(STORAGE_USERS, users);
  loggedInUser = username;
  localStorage.setItem(STORAGE_LOGGED, username);
  showFeed();
  showToast('Account created');
}

function handleLogin(){
  const email = (document.getElementById('login-email').value || '').trim();
  const pwd = (document.getElementById('login-password').value || '').trim();
  const err = document.getElementById('login-error'); if(err) err.textContent='';
  if(!email || !pwd){ if(err) err.textContent='Email and password required'; return; }
  const users = getData(STORAGE_USERS, []);
  const user = users.find(u => u.email === email && u.password === pwd);
  if(!user){ if(err) err.textContent='Invalid email or password'; return; }
  loggedInUser = user.username;
  localStorage.setItem(STORAGE_LOGGED, loggedInUser);
  showFeed();
  showToast('Welcome back!');
}

function handleLogout(){
  if(!confirm('Are you sure you want to log out?')) return;
  loggedInUser = null;
  localStorage.removeItem(STORAGE_LOGGED);
  showAuth();
  showToast('Logged out successfully');
}

function showAuth(){ const av = document.getElementById('auth-view'); const fv = document.getElementById('feed-view'); if(av) av.style.display='flex'; if(fv) fv.style.display='none'; }
function showFeed(){ 
  const av = document.getElementById('auth-view'); 
  const fv = document.getElementById('feed-view'); 
  
  if(av) av.style.display='none'; 
  if(fv) fv.style.display='block'; 
  
  // Existing logic to update sort bar
  const cu = document.getElementById('current-user'); 
  if(cu) cu.textContent = loggedInUser; 

  // NEW: Update the top-right Welcome Message
  const hw = document.getElementById('header-welcome');
  if(hw) hw.textContent = `Welcome, ${loggedInUser}`;

  loadPosts(); 
  loadTrends(); 
  loadStories(); 
  updateBadges(); 
}
/* ---------- Posting ---------- */
function insertEmoji(e){ const ta = document.getElementById('new-post-content'); if(!ta) return; const s = ta.selectionStart || 0; const v = ta.value; ta.value = v.slice(0,s) + e + v.slice(ta.selectionEnd); ta.selectionStart = ta.selectionEnd = s + e.length; ta.focus(); }

function submitPost(){
  const ta = document.getElementById('new-post-content');
  const content = (ta ? ta.value : '').trim();
  const url = (document.getElementById('post-image-url').value || '').trim();
  const fileInput = document.getElementById('post-image-file');
  const privacyEl = document.getElementById('post-privacy');
  const privacy = privacyEl ? privacyEl.value : 'public';

  if(!content && !url && (!fileInput || !fileInput.files || fileInput.files.length===0)){ showToast('Post cannot be empty', 'error'); return; }

  if(fileInput && fileInput.files && fileInput.files.length>0){
    const reader = new FileReader();
    reader.onload = (e) => {
      createPost(content, e.target.result, privacy);
    };
    reader.readAsDataURL(fileInput.files[0]);
  } else {
    createPost(content, url || '', privacy);
  }
  // reset
  if(ta) ta.value='';
  const urlEl = document.getElementById('post-image-url');
  if(urlEl) urlEl.value='';
  if(fileInput) fileInput.value='';
  const fn = document.getElementById('file-name'); if(fn) fn.textContent='';
  showToast('Post published');
}

function createPost(content, imageUrl, privacy){
  const posts = getData(STORAGE_POSTS, []);
  const hashtags = (content.match(/#\w+/g) || []).map(h => h.toLowerCase());
  const newPost = {
    id: Date.now() + Math.floor(Math.random()*1000),
    username: loggedInUser,
    content,
    imageUrl,
    privacy,
    hashtags,
    timestamp: Date.now(),
    likes: 0,
    likedBy: [],
    comments: 0
  };
  posts.unshift(newPost);
  saveData(STORAGE_POSTS, posts);
  loadPosts();
}

/* ---------- Sorting & Searching ---------- */
function sortPosts(type){ currentSort = type; document.querySelectorAll('.sort span').forEach(s => s.classList.remove('active')); const el = document.getElementById('sort-'+type); if(el) el.classList.add('active'); loadPosts(); }

function handleSearch(e){
  loadPosts(); // search value is read in loadPosts to filter
}

/* ---------- Load Posts ---------- */
function loadPosts(){
  const postsRaw = getData(STORAGE_POSTS, []);
  let posts = Array.isArray(postsRaw) ? postsRaw.slice() : [];

  const follows = getData(STORAGE_FOLLOWS, []);
  const userFollows = (follows.filter(f=>f.follower===loggedInUser).map(f=>f.following));
  if(loggedInUser) userFollows.push(loggedInUser);

  // privacy filter: show posts that are public OR from followed users OR own
  posts = posts.filter(p => {
    if(!p) return false;
    if(p.privacy === 'public') return true;
    if(!loggedInUser) return false;
    return userFollows.includes(p.username);
  });

  // search filter
  const q = (document.getElementById('search-input') ? document.getElementById('search-input').value : '').trim().toLowerCase();
  if(q){
    posts = posts.filter(p => (p.content || '').toLowerCase().includes(q) || (p.username || '').toLowerCase().includes(q) || (p.hashtags || []).some(h => h.includes(q)));
  }

  // sorting
  if(currentSort === 'latest') posts.sort((a,b)=>b.timestamp - a.timestamp);
  else if(currentSort === 'oldest') posts.sort((a,b)=>a.timestamp - b.timestamp);
  else if(currentSort === 'popular') posts.sort((a,b)=> (b.likes + b.comments) - (a.likes + a.comments));

  const container = document.getElementById('posts-wrapper');
  if(!container) return;
  container.innerHTML = '';
  if(posts.length===0){ container.innerHTML = '<div class="muted" style="text-align:center;padding:18px">No posts to show.</div>'; return; }

  posts.forEach(post => {
    const card = document.createElement('div');
    card.className = 'post-card';

    const isLiked = post.likedBy && post.likedBy.includes(loggedInUser);
    const safeContent = escapeHtml(post.content);
    const imgHtml = post.imageUrl ? `<img src="${post.imageUrl}" class="post-image" alt="post image" loading="lazy">` : '';

    card.innerHTML = `
      <div class="post-header">
        <div class="avatar" aria-hidden="true">${(post.username||'').charAt(0).toUpperCase()}</div>
        <div style="flex:1">
          <div style="display:flex;gap:8px;align-items:center">
            <div><strong>@${post.username}</strong></div>
            <div class="muted" style="margin-left:auto">${formatTime(post.timestamp)}</div>
          </div>
          <div class="post-time muted">${post.privacy === 'public' ? 'Public' : 'Friends only'}</div>
        </div>
      </div>
      <div class="post-content"><p>${safeContent}</p>${imgHtml}</div>
      <div class="post-actions" aria-hidden="true">
        <div class="action like-btn ${isLiked ? 'liked' : ''}" onclick="toggleLike(${post.id})"><i class="fas fa-heart"></i><span class="muted" style="margin-left:6px">${post.likes}</span></div>
        <div class="action" onclick="openComments(${post.id})"><i class="fas fa-comment"></i><span class="muted" style="margin-left:6px">${post.comments}</span></div>
        <div class="action" onclick="sharePost(${post.id})"><i class="fas fa-share"></i><span class="muted" style="margin-left:6px">Share</span></div>
        ${post.username === loggedInUser ? `<div style="margin-left:auto;display:flex;gap:8px"><div class="action" onclick="openEditModal(${post.id})"><i class="fas fa-edit"></i></div><div class="action" onclick="deletePost(${post.id})"><i class="fas fa-trash"></i></div></div>` : ''}
      </div>
      <div class="post-footer">
        <div class="muted">#${(post.hashtags||[]).map(h=>h.replace(/^#/,'')).slice(0,3).join(' #')}</div>
        <div class="muted">by <strong>@${post.username}</strong></div>
      </div>
    `;
    container.appendChild(card);
  });
}

/* ---------- Like ---------- */
function toggleLike(postId){
  const posts = getData(STORAGE_POSTS, []);
  const i = posts.findIndex(p=>p.id===postId);
  if(i === -1) return;
  const p = posts[i];
  p.likedBy = p.likedBy || [];
  if(p.likedBy.includes(loggedInUser)){
    p.likedBy = p.likedBy.filter(u => u !== loggedInUser);
  } else {
    p.likedBy.push(loggedInUser);
  }
  p.likes = p.likedBy.length;
  saveData(STORAGE_POSTS, posts);
  loadPosts();
}

/* ---------- Comments ---------- */
function openComments(postId){
  commentingPostId = postId;
  const modal = document.getElementById('comments-modal');
  if(modal) modal.style.display='flex';
  loadCommentsFor(postId);
}
function closeCommentsModal(){ commentingPostId = null; const m = document.getElementById('comments-modal'); if(m) m.style.display='none'; const ta = document.getElementById('new-comment-content'); if(ta) ta.value=''; }

function loadCommentsFor(postId){
  const comments = getData(STORAGE_COMMENTS, []);
  const list = (comments || []).filter(c=>c.postId===postId).sort((a,b)=>a.timestamp - b.timestamp);
  const container = document.getElementById('comments-list');
  if(!container) return;
  container.innerHTML = '';
  if(list.length===0) container.innerHTML = '<div class="muted">No comments yet.</div>';
  list.forEach(c => {
    const item = document.createElement('div');
    item.className = 'comment-item';
    item.style.padding='10px';
    item.style.borderBottom='1px solid var(--border-color)';
    item.innerHTML = `<strong>@${c.username}</strong> <span class="muted" style="margin-left:8px;font-size:12px">${formatTime(c.timestamp)}</span><div style="margin-top:6px">${escapeHtml(c.text)}</div>`;
    container.appendChild(item);
  });
}

function submitComment(){
  const textEl = document.getElementById('new-comment-content');
  const text = (textEl ? textEl.value : '').trim();
  if(!text){ showToast('Comment cannot be empty','error'); return; }
  const comments = getData(STORAGE_COMMENTS, []);
  const newC = { id: Date.now() + Math.floor(Math.random()*1000), postId: commentingPostId, username: loggedInUser, text, timestamp: Date.now() };
  comments.push(newC);
  saveData(STORAGE_COMMENTS, comments);

  // update post's comment count
  const posts = getData(STORAGE_POSTS, []);
  const idx = posts.findIndex(p=>p.id===commentingPostId);
  if(idx !== -1){ posts[idx].comments = getData(STORAGE_COMMENTS, []).filter(c=>c.postId===commentingPostId).length; saveData(STORAGE_POSTS, posts); }

  if(textEl) textEl.value = '';
  loadCommentsFor(commentingPostId);
  loadPosts();
  showToast('Comment added');
}

/* ---------- Edit / Delete ---------- */
function openEditModal(postId){
  editingPostId = postId;
  const posts = getData(STORAGE_POSTS, []);
  const post = posts.find(p=>p.id===postId);
  if(!post) return;
  const contentEl = document.getElementById('edit-post-content');
  const imgEl = document.getElementById('edit-post-image-url');
  if(contentEl) contentEl.value = post.content || '';
  if(imgEl) imgEl.value = post.imageUrl || '';
  const modal = document.getElementById('edit-modal');
  if(modal) modal.style.display = 'flex';
}
function closeEditModal(){ editingPostId = null; const m = document.getElementById('edit-modal'); if(m) m.style.display='none'; const err = document.getElementById('edit-error'); if(err) err.textContent=''; }
function saveEditedPost(){
  const content = (document.getElementById('edit-post-content').value || '').trim();
  const url = (document.getElementById('edit-post-image-url').value || '').trim();
  if(!content && !url){ const err = document.getElementById('edit-error'); if(err) err.textContent = 'Post cannot be empty'; return; }
  const posts = getData(STORAGE_POSTS, []);
  const idx = posts.findIndex(p=>p.id===editingPostId);
  if(idx === -1) return closeEditModal();
  posts[idx].content = content;
  posts[idx].imageUrl = url;
  posts[idx].hashtags = (content.match(/#\w+/g) || []).map(h=>h.toLowerCase());
  saveData(STORAGE_POSTS, posts);
  closeEditModal();
  loadPosts();
  showToast('Post updated');
}

function deletePost(postId){
  if(!confirm('Delete this post?')) return;
  let posts = getData(STORAGE_POSTS, []);
  posts = posts.filter(p=>p.id!==postId);
  saveData(STORAGE_POSTS, posts);

  // remove comments for this post
  let comments = getData(STORAGE_COMMENTS, []);
  comments = comments.filter(c => c.postId !== postId);
  saveData(STORAGE_COMMENTS, comments);

  loadPosts();
  showToast('Post deleted');
}

/* ---------- Simple share (placeholder) ---------- */
function sharePost(id){ showToast('Share action (placeholder)'); }

/* ---------- Trends ---------- */
function loadTrends(){
  const posts = getData(STORAGE_POSTS, []) || [];
  const count = {};
  posts.forEach(p => (p.hashtags||[]).forEach(h => count[h] = (count[h] || 0) + 1));
  const arr = Object.keys(count).sort((a,b)=>count[b]-count[a]).slice(0,6);
  const container = document.getElementById('trends-list');
  if(!container) return;
  container.innerHTML = '';
  if(arr.length===0) { container.innerHTML = '<div class="muted">No trends yet.</div>'; return; }
  arr.forEach(h => {
    const div = document.createElement('div');
    div.className = 'trend';
    div.textContent = h.replace(/^#/,'');
    div.onclick = () => {
      const search = document.getElementById('search-input');
      if(search) { search.value = h.replace('#',''); loadPosts(); }
    };
    container.appendChild(div);
  });
}

/* ---------- STORIES (New Functionality) ---------- */
function addStory(){
  // Open the Add Story Modal
  const m = document.getElementById('add-story-modal');
  if(m) m.style.display = 'flex';
  const inp = document.getElementById('story-image-url');
  if(inp) inp.focus();
}

function closeStoryModal(){
  const m = document.getElementById('add-story-modal');
  if(m) m.style.display = 'none';
  const inp = document.getElementById('story-image-url');
  if(inp) inp.value = '';
}

function saveStory(){
  const urlEl = document.getElementById('story-image-url');
  const url = (urlEl ? urlEl.value : '').trim();
  if(!url){ showToast('Please enter an image URL','error'); return; }
  
  const stories = getData(STORAGE_STORIES, []);
  stories.push({
    username: loggedInUser,
    imageUrl: url,
    timestamp: Date.now()
  });
  saveData(STORAGE_STORIES, stories);
  
  closeStoryModal();
  loadStories();
  showToast('Story added to profile');
}

function loadStories(){
  const stories = getData(STORAGE_STORIES, []);
  const container = document.getElementById('stories-list');
  if(!container) return;
  container.innerHTML = '';

  // Filter stories younger than 24 hours
  const now = Date.now();
  const validStories = stories.filter(s => (now - s.timestamp) < 24 * 60 * 60 * 1000);
  
  // Group by user
  const grouped = {};
  validStories.forEach(s => {
    if(!grouped[s.username]) grouped[s.username] = [];
    grouped[s.username].push(s);
  });

  // Display bubbles
  Object.keys(grouped).forEach(user => {
    const userStories = grouped[user].sort((a,b) => b.timestamp - a.timestamp); // newest first
    const latestStory = userStories[0];

    const div = document.createElement('div');
    div.className = 'story';
    div.title = '@' + user;
    // Highlight border if active
    div.style.border = '2px solid var(--accent)';
    div.textContent = user.charAt(0).toUpperCase();
    
    // Click to view
    div.onclick = () => viewStory(latestStory.imageUrl, user);
    
    container.appendChild(div);
  });
}

function viewStory(url, username){
  const m = document.getElementById('view-story-modal');
  const img = document.getElementById('view-story-img');
  if(img) img.src = url;
  if(m) m.style.display = 'flex';
}

function closeViewStory(){
  const m = document.getElementById('view-story-modal');
  if(m) m.style.display = 'none';
  const img = document.getElementById('view-story-img');
  if(img) img.src = '';
}


/* ---------- Notifications / Messages / Profile UI ---------- */
function updateBadges(){
  const notifs = getData(STORAGE_NOTIFS, []) || [];
  const msgs = getData(STORAGE_MESSAGES, []) || [];
  const nb = document.getElementById('notif-badge');
  const mb = document.getElementById('msg-badge');
  if(nb) nb.textContent = notifs.filter(n=>n.to === loggedInUser && !n.read).length || 0;
  if(mb) mb.textContent = msgs.filter(m=>m.to === loggedInUser && !m.read).length || 0;
}

function openNotifications(){
  const modal = document.getElementById('notifications-modal');
  const list = document.getElementById('notifications-list');
  if(list){
    const notifs = getData(STORAGE_NOTIFS, []).filter(n => n.to === loggedInUser).sort((a,b)=>b.timestamp-a.timestamp);
    list.innerHTML = '';
    if(notifs.length===0) list.innerHTML = '<div class="muted">No notifications.</div>';
    notifs.forEach(n => {
      const d = document.createElement('div');
      d.style.padding = '8px';
      d.style.borderBottom = '1px solid var(--border-color)';
      d.innerHTML = `<strong>@${n.from}</strong> <div style="font-size:13px" class="muted">${n.text}</div><div style="font-size:11px" class="muted">${formatTime(n.timestamp)}</div>`;
      list.appendChild(d);
    });
  }
  if(modal) modal.style.display = 'flex';
}
function closeNotifications(){ const m = document.getElementById('notifications-modal'); if(m) m.style.display='none'; }

function openMessages(){
  const modal = document.getElementById('messages-modal');
  const list = document.getElementById('chats-list');
  if(list){
    const msgs = getData(STORAGE_MESSAGES, []).filter(m => m.to === loggedInUser || m.from === loggedInUser).sort((a,b)=>b.timestamp-a.timestamp);
    list.innerHTML = '';
    if(msgs.length===0) list.innerHTML = '<div class="muted">No messages.</div>';
    msgs.forEach(m => {
      const d = document.createElement('div');
      d.style.padding = '8px';
      d.style.borderBottom = '1px solid var(--border-color)';
      d.innerHTML = `<strong>${m.from}</strong> <div style="font-size:13px" class="muted">${m.text}</div><div style="font-size:11px" class="muted">${formatTime(m.timestamp)}</div>`;
      list.appendChild(d);
    });
  }
  if(modal) modal.style.display = 'flex';
}
function closeMessages(){ const m = document.getElementById('messages-modal'); if(m) m.style.display='none'; }

function openProfile(){
  const modal = document.getElementById('profile-modal');
  const usernameEl = document.getElementById('edit-username');
  const bioEl = document.getElementById('edit-bio');
  const users = getData(STORAGE_USERS, []);
  const me = users.find(u => u.username === loggedInUser) || {username: loggedInUser, bio: ''};
  if(usernameEl) usernameEl.value = me.username || '';
  if(bioEl) bioEl.value = me.bio || '';
  if(modal) modal.style.display = 'flex';
}
function closeProfile(){ const m = document.getElementById('profile-modal'); if(m) m.style.display='none'; }

function saveProfileChanges(){
  const username = (document.getElementById('edit-username').value || '').trim();
  const bio = (document.getElementById('edit-bio').value || '').trim();
  if(!username){ showToast('Username cannot be empty','error'); return; }
  const users = getData(STORAGE_USERS, []);
  const idx = users.findIndex(u => u.username === loggedInUser);
  if(idx === -1){ showToast('User not found','error'); return; }
  // ensure unique username if changed
  if(username !== loggedInUser && users.some(u => u.username === username)){ showToast('Username already taken','error'); return; }
  users[idx].username = username;
  users[idx].bio = bio;
  saveData(STORAGE_USERS, users);

  // update posts/comments username references
  const posts = getData(STORAGE_POSTS, []);
  posts.forEach(p => { if(p.username === loggedInUser) p.username = username; });
  saveData(STORAGE_POSTS, posts);

  const comments = getData(STORAGE_COMMENTS, []);
  comments.forEach(c => { if(c.username === loggedInUser) c.username = username; });
  saveData(STORAGE_COMMENTS, comments);

  // update logged in user
  loggedInUser = username;
  localStorage.setItem(STORAGE_LOGGED, username);
  const cu = document.getElementById('current-user'); if(cu) cu.textContent = loggedInUser;

  closeProfile();
  loadPosts();
  showToast('Profile saved');
}