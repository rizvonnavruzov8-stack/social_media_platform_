/**
 * ============================================================================
 * SocialSphere - Frontend Application (Integrated with Spring Boot Backend)
 * ============================================================================
 */

const API_BASE = '/api';

const DEFAULT_STATE = {
    currentUser: null,
    activeChatId: null
};

let state = { ...DEFAULT_STATE };
let postCache = {};

function sanitize(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.appendChild(document.createTextNode(String(str)));
    return div.innerHTML;
}

async function apiCall(endpoint, method = 'GET', body = null) {
    const options = {
        method,
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include'
    };
    if (body) options.body = JSON.stringify(body);

    const response = await fetch(`${API_BASE}${endpoint}`, options);
    if (!response.ok) {
        const errText = await response.text();
        throw new Error(errText || response.statusText);
    }
    const text = await response.text();
    if (!text) return null;
    try { return JSON.parse(text); } catch { return text; }
}

// DOM Elements
const views = {
    feed: document.getElementById('feed-view'),
    explore: document.getElementById('explore-view'),
    profile: document.getElementById('profile-view'),
    messages: document.getElementById('messages-view'),
    notifications: document.getElementById('notifications-view')
};
const navLinks = {
    feed: document.getElementById('nav-feed'),
    explore: document.getElementById('nav-users'),
    profile: document.getElementById('nav-profile'),
    messages: document.getElementById('nav-messages'),
    notifications: document.getElementById('nav-notifications')
};
const feedContainer = document.getElementById('feed');
const usersList = document.getElementById('users-list');
const profileHeader = document.getElementById('profile-header-content');
const profilePosts = document.getElementById('profile-posts');
const notificationsList = document.getElementById('notifications-list');
const globalSearch = document.getElementById('global-search');
const contactSearch = document.getElementById('contact-search');
const logoutBtn = document.getElementById('logout-btn');
const newPostBtnHeader = document.getElementById('new-post-btn-header');
const sidebarUserCard = document.getElementById('sidebar-user-card');
const sidebarAuthButtons = document.getElementById('sidebar-auth-buttons');
const postForm = document.getElementById('post-form');
const postImageInput = document.getElementById('post-image-input');
const postImagePreview = document.getElementById('post-image-preview');
const postImgPreviewEl = document.getElementById('post-img-preview-el');
const removePostImgBtn = document.getElementById('remove-post-img');
const modalPostForm = document.getElementById('modal-post-form');
const modalPostImageInput = document.getElementById('modal-post-image-input');
const modalPostImagePreview = document.getElementById('modal-post-image-preview');
const modalPostImgPreviewEl = document.getElementById('modal-post-img-preview-el');
const modalRemovePostImgBtn = document.getElementById('modal-remove-post-img');
const regAvatarInput = document.getElementById('reg-avatar-input');
const regAvatarPreview = document.getElementById('reg-avatar-preview');
const modals = {
    register: document.getElementById('user-modal'),
    login: document.getElementById('login-modal'),
    post: document.getElementById('post-modal'),
    comment: document.getElementById('comment-modal'),
    repost: document.getElementById('repost-modal')
};

function switchView(viewName, isOwnProfile = false) {
    Object.keys(views).forEach(v => {
        if (views[v]) views[v].style.display = v === viewName ? 'block' : 'none';
        if (navLinks[v]) {
            let shouldActive = (v === viewName);
            if (v === 'profile' && viewName === 'profile' && !isOwnProfile) shouldActive = false;
            if (v === 'explore' && viewName === 'profile' && !isOwnProfile) shouldActive = true;
            navLinks[v].parentElement.classList.toggle('active', shouldActive);
        }
    });
    if (viewName === 'feed') renderFeed();
    if (viewName === 'explore') renderExplore();
    if (viewName === 'notifications') renderNotifications();
    if (viewName === 'messages') renderMessages();
}

function updateUI() {
    if (state.currentUser) {
        sidebarUserCard.style.display = 'flex';
        sidebarAuthButtons.style.display = 'none';
        newPostBtnHeader.style.display = 'inline-flex';
        logoutBtn.style.display = 'inline-flex';
        document.getElementById('sidebar-username').innerText = `@${state.currentUser.username}`;
        document.getElementById('create-post-inline').style.display = 'block';
        document.getElementById('feed-login-prompt').style.display = 'none';
        const avatarHtml = state.currentUser.profilePicUrl ? `<img src="${state.currentUser.profilePicUrl}">` : '';
        document.getElementById('sidebar-avatar').innerHTML = avatarHtml;
        document.getElementById('feed-user-avatar').innerHTML = avatarHtml;
        refreshBadges();
    } else {
        sidebarUserCard.style.display = 'none';
        sidebarAuthButtons.style.display = 'flex';
        newPostBtnHeader.style.display = 'none';
        logoutBtn.style.display = 'none';
        document.getElementById('create-post-inline').style.display = 'none';
        document.getElementById('feed-login-prompt').style.display = 'block';
    }
}

async function refreshBadges() {
    if (!state.currentUser) return;
    try {
        const notifs = await apiCall('/notifications');
        if (notifs) {
            const unreadCount = notifs.filter(n => n.status === 'unread').length;
            const badge = document.getElementById('notif-badge');
            if (badge) { badge.innerText = unreadCount; badge.style.display = unreadCount > 0 ? 'inline-block' : 'none'; }
        }
    } catch(e) {}
    try {
        const data = await apiCall('/messages/unread-count');
        const msgBadge = document.getElementById('msg-badge');
        if (msgBadge) {
            const count = data && data.count > 0 ? data.count : 0;
            msgBadge.innerText = count;
            msgBadge.style.display = count > 0 ? 'inline-block' : 'none';
        }
    } catch(e) {}
}

// Auth
async function register(e) {
    e.preventDefault();
    const username = document.getElementById('reg-username').value;
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-password').value;
    const bio = document.getElementById('reg-bio').value;
    const profilePicUrl = regAvatarPreview.querySelector('img') ? regAvatarPreview.querySelector('img').src : null;
    try {
        await apiCall('/auth/register', 'POST', { username, email, password, bio, profilePicUrl });
        alert('Registration successful! Please login.');
        modals.register.style.display = 'none';
        modals.login.style.display = 'flex';
    } catch(err) {
        alert('Registration failed: ' + err.message);
    }
}

async function login(e) {
    e.preventDefault();
    const username = document.getElementById('login-username').value;
    const password = document.getElementById('login-password').value;
    try {
        const res = await apiCall('/auth/login', 'POST', { username, password });
        state.currentUser = res.user;
        modals.login.style.display = 'none';
        updateUI();
        switchView('feed');
    } catch(err) {
        alert('Invalid credentials!');
    }
}

async function logout() {
    try { await apiCall('/auth/logout', 'POST'); } catch(err) {}
    state.currentUser = null;
    updateUI();
    switchView('feed');
}

async function checkSession() {
    try {
        const user = await apiCall('/auth/me');
        if (user && user.id) { state.currentUser = user; updateUI(); }
    } catch(e) {}
}

// Posts
async function handlePost(content, image, isModal = false) {
    if (!state.currentUser) return;
    try {
        await apiCall('/posts', 'POST', { content, imageUrl: image });
        if (isModal) {
            modals.post.style.display = 'none';
            modalPostForm.reset();
            modalPostImagePreview.style.display = 'none';
        } else {
            postForm.reset();
            postImagePreview.style.display = 'none';
        }
        renderFeed();
    } catch(e) {
        alert('Failed to post: ' + e.message);
    }
}

function renderPosts(container, postsToRender) {
    container.innerHTML = '';
    if (!postsToRender || postsToRender.length === 0) {
        container.innerHTML = '<div class="loading">No posts yet.</div>';
        return;
    }
    postsToRender.forEach(post => {
        postCache[post.id] = post;
        const author = post.user;
        const card = document.createElement('article');
        card.className = 'post-card';
        card.innerHTML = `
            ${post.parentPost ? `<div class="repost-badge">🔄 Reposted from @${sanitize(post.parentPost.user.username)}</div>` : ''}
            <div class="post-header">
                <div class="post-avatar">
                    ${author.profilePicUrl ? `<img src="${sanitize(author.profilePicUrl)}">` : ''}
                </div>
                <div>
                    <div class="post-author" onclick="renderProfile(${author.id})">@${sanitize(author.username)}</div>
                    <div class="post-time">${new Date(post.createdAt).toLocaleString()}</div>
                </div>
            </div>
            <div class="post-content">${sanitize(post.content)}</div>
            ${post.imageUrl ? `<img src="${sanitize(post.imageUrl)}" class="post-image">` : ''}
            <div class="post-stats">
                <div class="stat-item" onclick="toggleLike(${post.id})">
                    <span id="like-btn-${post.id}">🤍</span> <span id="like-count-${post.id}">0</span>
                </div>
                <div class="stat-item" onclick="openComments(${post.id})">💬 Comment</div>
                <div class="stat-item" onclick="openRepost(${post.id})">🔄 Repost</div>
                <div class="stat-item" onclick="sharePost(${post.id})">🔗 Share</div>
            </div>
        `;
        container.appendChild(card);
        apiCall(`/posts/${post.id}/likes/status`).then(data => {
            const btn = document.getElementById(`like-btn-${post.id}`);
            const cnt = document.getElementById(`like-count-${post.id}`);
            if (btn) btn.innerHTML = data.liked ? '❤️' : '🤍';
            if (cnt) cnt.textContent = data.count;
        }).catch(() => {});
    });
}

async function renderFeed() {
    feedContainer.innerHTML = '<div class="loading">Loading feed...</div>';
    try {
        const endpoint = state.currentUser ? '/posts/feed' : '/posts';
        const posts = await apiCall(endpoint);
        const query = globalSearch.value.toLowerCase();
        const filtered = posts.filter(p =>
            p.content.toLowerCase().includes(query) ||
            (p.user && p.user.username.toLowerCase().includes(query))
        );
        if (filtered.length === 0 && state.currentUser) {
            feedContainer.innerHTML = '<div class="loading">Follow some users to see their posts here! Browse users in Explore.</div>';
        } else {
            renderPosts(feedContainer, filtered);
        }
    } catch(e) {
        feedContainer.innerHTML = '<div class="loading">Failed to load posts.</div>';
    }
}

async function renderProfile(userId) {
    switchView('profile', state.currentUser && state.currentUser.id === userId);
    profileHeader.innerHTML = '<div class="loading">Loading profile...</div>';
    try {
        const [user, userPosts, stats] = await Promise.all([
            apiCall(`/users/${userId}`),
            apiCall(`/posts/user/${userId}`),
            apiCall(`/users/${userId}/stats`)
        ]);

        profileHeader.innerHTML = `
            <div class="profile-avatar-large">
                ${user.profilePicUrl ? `<img src="${sanitize(user.profilePicUrl)}">` : ''}
            </div>
            <div class="profile-info">
                <h1 id="profile-username">@${sanitize(user.username)}</h1>
                <p class="bio">${sanitize(user.bio || 'Hello, I am using SocialSphere!')}</p>
                <div class="profile-stats">
                    <div class="profile-stat-item"><b>${userPosts.length}</b><span>Posts</span></div>
                    <div class="profile-stat-item"><b id="profile-followers-count">${stats ? stats.followers : 0}</b><span>Followers</span></div>
                    <div class="profile-stat-item"><b id="profile-following-count">${stats ? stats.following : 0}</b><span>Following</span></div>
                </div>
            </div>
        `;

        const profileActions = document.getElementById('profile-actions');
        const followBtn = document.getElementById('profile-follow-btn');
        if (state.currentUser && state.currentUser.id !== userId) {
            profileActions.style.display = 'flex';
            const followStatus = stats ? stats.followStatus : 'none';
            if (followStatus === 'accepted') { followBtn.textContent = 'Following'; followBtn.className = 'btn secondary'; }
            else if (followStatus === 'pending') { followBtn.textContent = 'Requested'; followBtn.className = 'btn secondary'; }
            else { followBtn.textContent = 'Follow'; followBtn.className = 'btn primary'; }
            followBtn.onclick = () => toggleFollow(userId);
            document.getElementById('profile-message-btn').onclick = () => { switchView('messages'); openChat(user); };
        } else {
            profileActions.style.display = 'none';
        }
        renderPosts(profilePosts, userPosts);
    } catch(e) {
        profileHeader.innerHTML = '<div class="loading">User not found</div>';
    }
}

async function renderExplore() {
    usersList.innerHTML = '<div class="loading">Loading users...</div>';
    try {
        const users = await apiCall('/users');
        usersList.innerHTML = '';
        const query = globalSearch.value.toLowerCase();
        users.filter(u => u.username.toLowerCase().includes(query)).forEach(u => {
            const card = document.createElement('div');
            card.className = 'user-card';
            card.onclick = () => renderProfile(u.id);
            card.innerHTML = `
                <div class="user-card-avatar">${u.profilePicUrl ? `<img src="${sanitize(u.profilePicUrl)}">` : ''}</div>
                <h3>@${sanitize(u.username)}</h3>
                <p>${sanitize(u.bio || 'Digital citizen')}</p>
            `;
            usersList.appendChild(card);
        });
    } catch(e) {
        usersList.innerHTML = '<div class="loading">Failed to load users.</div>';
    }
}

async function renderNotifications() {
    notificationsList.innerHTML = '<div class="loading">Loading notifications...</div>';
    if (!state.currentUser) { notificationsList.innerHTML = '<div class="loading">Please login to see notifications.</div>'; return; }
    try {
        const notifs = await apiCall('/notifications');
        if (!notifs || notifs.length === 0) { notificationsList.innerHTML = '<div class="loading">No notifications yet.</div>'; return; }
        notificationsList.innerHTML = '';
        notifs.forEach(n => {
            const item = document.createElement('div');
            item.style.cssText = `padding:1rem;border-bottom:1px solid var(--border);${n.status === 'unread' ? '' : 'opacity:0.6;'}`;
            const sender = n.fromUser ? `@${sanitize(n.fromUser.username)}` : 'Someone';
            const typeLabels = {
                'follow_request': `${sender} sent you a follow request`,
                'post_like': `${sender} liked your post`,
                'comment': `${sender} commented on your post`,
                'repost': `${sender} reposted your post`
            };
            const isFollowRequest = n.type === 'follow_request' && n.status === 'unread';
            item.innerHTML = `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:1rem;">
                    <div>
                        <span>${sanitize(typeLabels[n.type] || n.type)}</span>
                        <div style="font-size:0.75rem;opacity:0.5;margin-top:0.2rem;">${new Date(n.createdAt).toLocaleString()}</div>
                    </div>
                    ${isFollowRequest ? `
                        <div style="display:flex;gap:0.5rem;flex-shrink:0;">
                            <button class="btn primary" style="padding:0.3rem 0.8rem;font-size:0.8rem;"
                                onclick="handleFollowAction(${n.fromUser.id}, ${n.id}, 'accept')">Accept</button>
                            <button class="btn secondary" style="padding:0.3rem 0.8rem;font-size:0.8rem;"
                                onclick="handleFollowAction(${n.fromUser.id}, ${n.id}, 'reject')">Reject</button>
                        </div>
                    ` : n.status === 'unread' ? `<span style="color:var(--primary);font-size:0.8rem;">● New</span>` : ''}
                </div>
            `;
            if (n.status === 'unread' && !isFollowRequest) {
                item.style.cursor = 'pointer';
                item.onclick = async () => { try { await apiCall(`/notifications/${n.id}/read`, 'POST'); renderNotifications(); } catch(e) {} };
            }
            notificationsList.appendChild(item);
        });
        const badge = document.getElementById('notif-badge');
        if (badge) badge.style.display = 'none';
    } catch(e) {
        notificationsList.innerHTML = '<div class="loading">Failed to load notifications.</div>';
    }
}

async function handleFollowAction(fromUserId, notifId, action) {
    try {
        await apiCall(`/users/${fromUserId}/follow/${action}`, 'POST');
        await apiCall(`/notifications/${notifId}/read`, 'POST');
        renderNotifications();
    } catch(e) {
        alert(`Failed to ${action} follow request`);
    }
}

let chatPollTimer = null;

async function renderMessages() {
    if (!state.currentUser) return;
    const contactsList = document.getElementById('contacts-list');
    contactsList.innerHTML = '<div class="loading">Loading...</div>';
    try {
        const searchQuery = (contactSearch.value || '').toLowerCase();
        let conversations = [];
        try { conversations = await apiCall('/messages/conversations'); } catch(e) {}
        const allUsers = await apiCall('/users');
        const contactedIds = new Set(conversations.map(c => c.user.id));
        contactsList.innerHTML = '';

        conversations.filter(c => !searchQuery || c.user.username.toLowerCase().includes(searchQuery)).forEach(conv => {
            const item = document.createElement('div');
            item.style.cssText = 'display:flex;align-items:center;gap:0.75rem;padding:0.75rem 1rem;cursor:pointer;border-bottom:1px solid var(--border);position:relative;';
            const unreadHtml = conv.unreadCount > 0
                ? `<span style="background:var(--primary);color:#fff;border-radius:50%;width:18px;height:18px;font-size:0.7rem;display:flex;align-items:center;justify-content:center;position:absolute;right:1rem;top:50%;transform:translateY(-50%);">${conv.unreadCount}</span>`
                : '';
            const lastMsg = conv.lastMessage ? sanitize(conv.lastMessage).substring(0, 28) + (conv.lastMessage.length > 28 ? '...' : '') : '';
            const lastTime = conv.lastMessageTime ? new Date(conv.lastMessageTime).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}) : '';
            item.innerHTML = `
                <div style="width:40px;height:40px;border-radius:50%;background:var(--surface);overflow:hidden;flex-shrink:0;">
                    ${conv.user.profilePicUrl ? `<img src="${sanitize(conv.user.profilePicUrl)}" style="width:100%;height:100%;object-fit:cover;">` : ''}
                </div>
                <div style="flex:1;min-width:0;">
                    <div style="font-weight:600;">@${sanitize(conv.user.username)}</div>
                    <div style="font-size:0.78rem;opacity:0.6;overflow:hidden;white-space:nowrap;">${lastMsg}</div>
                </div>
                <div style="font-size:0.7rem;opacity:0.5;flex-shrink:0;">${lastTime}</div>
                ${unreadHtml}
            `;
            item.onclick = () => openChat(conv.user);
            contactsList.appendChild(item);
        });

        allUsers.filter(u => u.id !== state.currentUser.id && !contactedIds.has(u.id) && (!searchQuery || u.username.toLowerCase().includes(searchQuery))).forEach(u => {
            const item = document.createElement('div');
            item.style.cssText = 'display:flex;align-items:center;gap:0.75rem;padding:0.75rem 1rem;cursor:pointer;border-bottom:1px solid var(--border);opacity:0.7;';
            item.innerHTML = `
                <div style="width:40px;height:40px;border-radius:50%;background:var(--surface);overflow:hidden;flex-shrink:0;">
                    ${u.profilePicUrl ? `<img src="${sanitize(u.profilePicUrl)}" style="width:100%;height:100%;object-fit:cover;">` : ''}
                </div>
                <span>@${sanitize(u.username)}</span>
            `;
            item.onclick = () => openChat(u);
            contactsList.appendChild(item);
        });
    } catch(e) {
        contactsList.innerHTML = '<div class="loading">Failed to load.</div>';
    }
}

async function openChat(user) {
    const chatHeader = document.getElementById('chat-header');
    const chatHistory = document.getElementById('chat-history');
    const messageForm = document.getElementById('message-form');
    if (chatPollTimer) { clearInterval(chatPollTimer); chatPollTimer = null; }
    state.activeChatId = user.id;
    chatHeader.style.display = 'block';
    chatHeader.innerHTML = `<strong>@${sanitize(user.username)}</strong>`;
    chatHistory.innerHTML = '<div class="loading" style="padding:2rem;text-align:center;">Loading...</div>';
    messageForm.style.display = 'flex';
    await loadChat(user.id);
    renderMessages();
    refreshBadges();
    chatPollTimer = setInterval(async () => {
        if (state.activeChatId !== user.id) { clearInterval(chatPollTimer); return; }
        await loadChat(user.id, true);
    }, 3000);
    messageForm.onsubmit = async (e) => {
        e.preventDefault();
        const input = document.getElementById('message-text');
        const content = input.value.trim();
        if (!content) return;
        input.value = '';
        try { await apiCall(`/messages/${user.id}`, 'POST', { content }); await loadChat(user.id); renderMessages(); } catch(err) {}
    };
}

async function loadChat(userId, silent = false) {
    const chatHistory = document.getElementById('chat-history');
    try {
        const messages = await apiCall(`/messages/${userId}`);
        if (!messages || messages.length === 0) {
            if (!silent) chatHistory.innerHTML = '<div class="loading" style="padding:2rem;text-align:center;">No messages yet. Say hello!</div>';
            return;
        }
        const wasAtBottom = chatHistory.scrollHeight - chatHistory.scrollTop <= chatHistory.clientHeight + 40;
        chatHistory.innerHTML = '';
        messages.forEach(m => {
            const isMine = state.currentUser && m.sender.id === state.currentUser.id;
            const bubble = document.createElement('div');
            bubble.style.cssText = `display:flex;justify-content:${isMine ? 'flex-end' : 'flex-start'};margin:0.4rem 0;`;
            const readTick = isMine ? (m.isRead ? ' ✓✓' : ' ✓') : '';
            bubble.innerHTML = `
                <div style="max-width:70%;padding:0.6rem 1rem;border-radius:18px;background:${isMine ? 'var(--primary)' : 'var(--surface)'};color:${isMine ? '#fff' : 'inherit'};">
                    ${sanitize(m.content)}
                    <div style="font-size:0.7rem;opacity:0.6;margin-top:0.2rem;">${new Date(m.createdAt).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}${readTick}</div>
                </div>
            `;
            chatHistory.appendChild(bubble);
        });
        if (wasAtBottom || !silent) chatHistory.scrollTop = chatHistory.scrollHeight;
    } catch(e) {
        if (!silent) chatHistory.innerHTML = '<div class="loading">Failed to load messages.</div>';
    }
}

async function openComments(postId) {
    if (!state.currentUser) { modals.login.style.display = 'flex'; return; }
    document.getElementById('comment-post-id').value = postId;
    const list = document.getElementById('comments-display-list');
    list.innerHTML = '<div class="loading">Loading...</div>';
    modals.comment.style.display = 'flex';
    try {
        const comments = await apiCall(`/posts/${postId}/comments`);
        list.innerHTML = '';
        if (!comments || comments.length === 0) {
            list.innerHTML = '<div class="loading">No comments yet. Be the first!</div>';
        } else {
            comments.forEach(c => {
                const item = document.createElement('div');
                item.style.cssText = 'padding:0.75rem 0;border-bottom:1px solid var(--border);';
                item.innerHTML = `<strong>@${sanitize(c.user.username)}</strong><p style="margin:0.25rem 0;">${sanitize(c.content)}</p><span style="font-size:0.75rem;opacity:0.5;">${new Date(c.createdAt).toLocaleString()}</span>`;
                list.appendChild(item);
            });
        }
    } catch(e) { list.innerHTML = '<div class="loading">Failed to load comments.</div>'; }
}

async function openRepost(postId) {
    if (!state.currentUser) { modals.login.style.display = 'flex'; return; }
    const post = postCache[postId];
    document.getElementById('repost-post-id').value = postId;
    document.getElementById('repost-preview-text').textContent = post ? post.content : '';
    modals.repost.style.display = 'flex';
}

function sharePost(postId) {
    const url = `${window.location.origin}?post=${postId}`;
    navigator.clipboard.writeText(url).then(() => alert('Link copied to clipboard!')).catch(() => alert(`Share this link: ${url}`));
}

async function toggleLike(postId) {
    if (!state.currentUser) { modals.login.style.display = 'flex'; return; }
    try {
        const data = await apiCall(`/posts/${postId}/like`, 'POST');
        const btn = document.getElementById(`like-btn-${postId}`);
        const cnt = document.getElementById(`like-count-${postId}`);
        if (btn) btn.innerHTML = data.liked ? '❤️' : '🤍';
        if (cnt) cnt.textContent = data.count;
    } catch(e) { console.error('Like failed:', e); }
}

async function toggleFollow(userId) {
    if (!state.currentUser) { modals.login.style.display = 'flex'; return; }
    const btn = document.getElementById('profile-follow-btn');
    if (btn) { btn.disabled = true; btn.textContent = '...'; }
    try {
        const res = await apiCall(`/users/${userId}/follow`, 'POST');
        if (btn) {
            btn.disabled = false;
            if (res.action === 'followed') { btn.textContent = 'Requested'; btn.className = 'btn secondary'; }
            else { btn.textContent = 'Follow'; btn.className = 'btn primary'; }
        }
        const stats = await apiCall(`/users/${userId}/stats`);
        const followersEl = document.getElementById('profile-followers-count');
        const followingEl = document.getElementById('profile-following-count');
        if (followersEl && stats) followersEl.textContent = stats.followers;
        if (followingEl && stats) followingEl.textContent = stats.following;
        if (views.feed.style.display === 'block') renderFeed();
    } catch(e) {
        console.error('Follow failed:', e);
        if (btn) { btn.disabled = false; btn.textContent = 'Follow'; }
    }
}

// Event Listeners
navLinks.feed.onclick = () => switchView('feed');
navLinks.explore.onclick = () => switchView('explore');
navLinks.profile.onclick = () => { if (state.currentUser) renderProfile(state.currentUser.id); else modals.login.style.display = 'flex'; };
navLinks.messages.onclick = () => { if (state.currentUser) switchView('messages'); else modals.login.style.display = 'flex'; };
navLinks.notifications.onclick = () => { if (state.currentUser) switchView('notifications'); else modals.login.style.display = 'flex'; };

globalSearch.oninput = () => {
    if (views.feed.style.display === 'block') renderFeed();
    if (views.explore.style.display === 'block') renderExplore();
};
contactSearch.oninput = () => { if (views.messages.style.display === 'block') renderMessages(); };

newPostBtnHeader.onclick = () => modals.post.style.display = 'flex';
document.getElementById('user-form').onsubmit = register;
document.getElementById('login-form').onsubmit = login;
logoutBtn.onclick = logout;
document.getElementById('login-btn-sidebar').onclick = () => modals.login.style.display = 'flex';
document.getElementById('register-btn-sidebar').onclick = () => modals.register.style.display = 'flex';
document.getElementById('switch-to-register').onclick = () => { modals.login.style.display = 'none'; modals.register.style.display = 'flex'; };

document.querySelectorAll('.close-modal-btn').forEach(btn => {
    btn.onclick = () => { Object.values(modals).forEach(m => m.style.display = 'none'); };
});

function setupPhotoPreview(input, preview, imgEl, removeBtn) {
    input.onchange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (re) => { imgEl.src = re.target.result; preview.style.display = 'block'; };
            reader.readAsDataURL(file);
        }
    };
    removeBtn.onclick = () => { input.value = ''; preview.style.display = 'none'; imgEl.src = ''; };
}

setupPhotoPreview(postImageInput, postImagePreview, postImgPreviewEl, removePostImgBtn);
setupPhotoPreview(modalPostImageInput, modalPostImagePreview, modalPostImgPreviewEl, modalRemovePostImgBtn);

regAvatarInput.onchange = (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (re) => { regAvatarPreview.innerHTML = `<img src="${re.target.result}">`; };
        reader.readAsDataURL(file);
    }
};

postForm.onsubmit = (e) => {
    e.preventDefault();
    const img = postImgPreviewEl.src;
    handlePost(document.getElementById('post-content').value, img && img.startsWith('data:') ? img : null);
};

modalPostForm.onsubmit = (e) => {
    e.preventDefault();
    const img = modalPostImgPreviewEl.src;
    handlePost(document.getElementById('modal-post-content').value, img && img.startsWith('data:') ? img : null, true);
};

document.getElementById('comment-form').onsubmit = async (e) => {
    e.preventDefault();
    const postId = document.getElementById('comment-post-id').value;
    const content = document.getElementById('comment-text').value.trim();
    if (!content) return;
    try {
        await apiCall(`/posts/${postId}/comments`, 'POST', { content });
        document.getElementById('comment-text').value = '';
        await openComments(postId);
    } catch(err) { alert('Failed to post comment'); }
};

document.getElementById('repost-form').onsubmit = async (e) => {
    e.preventDefault();
    const postId = document.getElementById('repost-post-id').value;
    const content = document.getElementById('repost-comment').value.trim() || '🔄';
    try {
        await apiCall('/posts', 'POST', { content, parentPostId: parseInt(postId) });
        modals.repost.style.display = 'none';
        document.getElementById('repost-comment').value = '';
        renderFeed();
    } catch(err) { alert('Failed to repost'); }
};

// Init
checkSession().then(() => {
    updateUI();
    renderFeed();
    setInterval(() => refreshBadges(), 5000);
});
