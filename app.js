// Firebase Configuration
const firebaseConfig = {
    databaseURL: "https://neonapp-a05b0-default-rtdb.firebaseio.com/"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const database = firebase.database();

// Check Firebase connection
database.ref('.info/connected').on('value', (snapshot) => {
    if (snapshot.val() === true) {
        console.log('✅ Connected to Firebase');
    } else {
        console.log('❌ Disconnected from Firebase');
    }
});

// App State
let currentUser = null;
let currentTab = 'feed';
let posts = [];
let users = [];
let messages = [];

// DOM Elements
const splashScreen = document.getElementById('splash-screen');
const mainApp = document.getElementById('main-app');
const registrationScreen = document.getElementById('registration-screen');
const loginScreen = document.getElementById('login-screen');

// Registration elements
const registrationUsername = document.getElementById('registration-username');
const registrationName = document.getElementById('registration-name');
const registrationPassword = document.getElementById('registration-password');
const registrationSubmit = document.getElementById('registration-submit');
const registrationError = document.getElementById('registration-error');

// Login elements
const loginUsername = document.getElementById('login-username');
const loginPassword = document.getElementById('login-password');
const loginSubmit = document.getElementById('login-submit');
const loginError = document.getElementById('login-error');

// Switch elements
const switchToLogin = document.getElementById('switch-to-login');
const switchToRegister = document.getElementById('switch-to-register');

// Tab elements
const tabItems = document.querySelectorAll('.tab-item');
const sections = document.querySelectorAll('.section');

// Profile elements
const profileAvatar = document.getElementById('profile-avatar');
const profileInitial = document.getElementById('profile-initial');
const profileUsername = document.getElementById('profile-username');
const profileNameInput = document.getElementById('profile-name-input');
const profileId = document.getElementById('profile-id');
const statPosts = document.getElementById('stat-posts');
const statMessages = document.getElementById('stat-messages');
const statOnline = document.getElementById('stat-online');
const saveProfileBtn = document.getElementById('save-profile-btn');
const logoutBtn = document.getElementById('logout-btn');
const clearDataBtn = document.getElementById('clear-data-btn');

// Profile menu elements
const profileMenuBtn = document.getElementById('profile-menu-btn');
const profileMenuModal = document.getElementById('profile-menu-modal');
const profileMenuBackdrop = document.getElementById('profile-menu-backdrop');
const profileMenuClose = document.getElementById('profile-menu-close');

// Chat elements for Telegram features
const chatStatus = document.getElementById('chat-status');
const typingIndicator = document.getElementById('typing-indicator');
const typingTimeouts = new Map();

// Emoji panel elements
const emojiPanel = document.getElementById('emoji-panel');
const emojiPanelClose = document.getElementById('emoji-panel-close');
const emojiGrid = document.getElementById('emoji-grid');
const emojiCategories = document.querySelectorAll('.emoji-category');

// Chat fullscreen elements
const chatExitBtn = document.getElementById('chat-exit-btn');
const telegramChat = document.querySelector('.telegram-chat');
const bottomTabBar = document.querySelector('.bottom-tab-bar');

// Avatar upload elements
const avatarInput = document.getElementById('avatar-input');
const profileAvatarImg = document.getElementById('profile-avatar-img');

// Sound elements
const messageSentSound = document.getElementById('message-sent-sound');
const messageReceivedSound = document.getElementById('message-received-sound');

// Initialize App
function initApp() {
    console.log('🚀 initApp called');
    
    // Hide splash screen immediately
    splashScreen.classList.add('hidden');
    
    // Check for saved session
    const savedSession = localStorage.getItem('neonapp_session');
    console.log('📱 Saved session:', savedSession);
    
    if (savedSession) {
        try {
            const session = JSON.parse(savedSession);
            console.log('🔑 Found saved session for:', session.username);
            loginUser(session.username, session.password, true);
        } catch (e) {
            console.error('❌ Invalid session:', e);
            localStorage.removeItem('neonapp_session');
            showLogin();
        }
    } else {
        showLogin();
    }
}

// Show Login Screen
function showLogin() {
    console.log('🔓 Showing login screen');
    splashScreen.classList.add('hidden');
    registrationScreen.classList.add('hidden');
    loginScreen.classList.remove('hidden');
    loginUsername.focus();
}

// Show Registration Screen
function showRegistration() {
    console.log('📝 Showing registration screen');
    splashScreen.classList.add('hidden');
    loginScreen.classList.add('hidden');
    registrationScreen.classList.remove('hidden');
    registrationUsername.focus();
}

// Handle Registration
function handleRegistration() {
    const username = registrationUsername.value.trim().toLowerCase();
    const name = registrationName.value.trim();
    const password = registrationPassword.value;
    
    console.log('📝 Registration attempt:', username, name);
    
    // Validation
    if (!username || username.length < 3) {
        registrationError.textContent = 'Имя пользователя должно содержать минимум 3 символа';
        registrationError.classList.remove('hidden');
        return;
    }
    
    if (!name || name.length < 2) {
        registrationError.textContent = 'Имя должно содержать минимум 2 символа';
        registrationError.classList.remove('hidden');
        return;
    }
    
    if (!password || password.length < 4) {
        registrationError.textContent = 'Пароль должен содержать минимум 4 символа';
        registrationError.classList.remove('hidden');
        return;
    }
    
    // Check if username already exists
    database.ref(`users/${username}`).once('value', (snapshot) => {
        if (snapshot.exists()) {
            registrationError.textContent = 'Имя пользователя уже занято';
            registrationError.classList.remove('hidden');
            return;
        }
        
        // Create user
        currentUser = {
            id: username,
            username: username,
            name: name,
            avatar: name[0].toUpperCase(),
            password: password,
            stats: {
                posts: 0,
                messages: 0
            }
        };
        
        console.log('👤 Creating user:', currentUser);
        
        // Save to Firebase
        database.ref(`users/${username}`).set(currentUser)
            .then(() => {
                console.log('✅ User saved to Firebase');
                // Save session
                localStorage.setItem('neonapp_session', JSON.stringify({
                    username: username,
                    password: password
                }));
                
                // Hide registration and show main app
                registrationScreen.classList.add('hidden');
                loadAppData();
            })
            .catch((error) => {
                console.error('❌ Error saving user:', error);
                registrationError.textContent = 'Ошибка при регистрации: ' + error.message;
                registrationError.classList.remove('hidden');
            });
    });
}

// Handle Login
function handleLogin() {
    const username = loginUsername.value.trim().toLowerCase();
    const password = loginPassword.value;
    
    console.log('🔑 Login attempt:', username);
    
    if (!username || !password) {
        loginError.textContent = 'Введите имя пользователя и пароль';
        loginError.classList.remove('hidden');
        return;
    }
    
    loginUser(username, password, false);
}

// Login user
function loginUser(username, password, isAutoLogin = false) {
    console.log('🔐 loginUser called:', username, 'auto:', isAutoLogin);
    
    database.ref(`users/${username}`).once('value', (snapshot) => {
        if (!snapshot.exists()) {
            console.log('❌ User does not exist');
            if (!isAutoLogin) {
                loginError.textContent = 'Неверное имя пользователя или пароль';
                loginError.classList.remove('hidden');
            } else {
                localStorage.removeItem('neonapp_session');
                showLogin();
            }
            return;
        }
        
        const userData = snapshot.val();
        console.log('👤 User data found:', userData);
        
        // Skip password check for auto-login
        if (!isAutoLogin && userData.password !== password) {
            console.log('❌ Password mismatch');
            loginError.textContent = 'Неверное имя пользователя или пароль';
            loginError.classList.remove('hidden');
            return;
        }
        
        // Login successful
        console.log('✅ Login successful');
        currentUser = userData;
        
        // Save session for manual login
        if (!isAutoLogin) {
            localStorage.setItem('neonapp_session', JSON.stringify({
                username: username,
                password: password
            }));
        }
        
        // Hide login and show main app
        loginScreen.classList.add('hidden');
        loadAppData();
    });
}

// Load App Data
function loadAppData() {
    console.log('📊 Loading app data...');
    
    if (!currentUser) {
        console.error('❌ No current user in loadAppData');
        showLogin();
        return;
    }
    
    // Show main app
    mainApp.classList.remove('hidden');
    
    // Initialize UI elements
    updateUserInfo();
    
    // Start Firebase listeners - they will work continuously
    startFirebaseListeners();
    
    // Set user online
    setUserOnline();
    
    // Setup Telegram features
    setupTypingListeners();
    markMessagesAsRead();
    
    // Initialize proper tab state - start with feed
    currentTab = 'feed';
    switchTab('feed');
    
    // Ensure all UI elements are properly initialized
    setTimeout(() => {
        // Update all renders to ensure everything is displayed
        renderPosts();
        renderUsers();
        renderMessages();
        
        // Update profile display
        updateUserInfo();
        
        console.log('✅ App initialization complete');
    }, 500);
}

// Start all Firebase listeners
function startFirebaseListeners() {
    console.log('🔥 Starting Firebase listeners...');
    
    // Load user data
    loadUserData();
    
    // Load posts with continuous listener
    database.ref('posts').orderByChild('timestamp').limitToLast(50).on('value', (snapshot) => {
        console.log('📝 Posts updated from Firebase');
        posts = [];
        snapshot.forEach((childSnapshot) => {
            posts.push({
                id: childSnapshot.key,
                ...childSnapshot.val()
            });
        });
        posts.reverse(); // Show newest first
        renderPosts();
    });
    
    // Load users with continuous listener
    database.ref('users').on('value', (snapshot) => {
        console.log('👥 Users updated from Firebase');
        const usersData = snapshot.val() || {};
        users = Object.keys(usersData).map(id => ({
            id,
            ...usersData[id]
        }));
        renderUsers();
        updateOnlineCount();
    });
    
    // Load messages with continuous listener
    database.ref('messages').orderByChild('timestamp').limitToLast(100).on('value', (snapshot) => {
        console.log('💬 Messages updated from Firebase');
        messages = [];
        snapshot.forEach((childSnapshot) => {
            messages.push({
                id: childSnapshot.key,
                ...childSnapshot.val()
            });
        });
        renderMessages();
    });
}

// Update User Info
function updateUserInfo() {
    console.log('👤 Updating user info display...');
    if (!currentUser) {
        console.log('⚠️ Cannot update profile: No currentUser');
        return;
    }
    
    // Update profile elements with safe checks
    const profileInitial = document.getElementById('profile-initial');
    const profileAvatarImg = document.getElementById('profile-avatar-img');
    const profileUsername = document.getElementById('profile-username');
    const profileNameInput = document.getElementById('profile-name-input');
    const profileId = document.getElementById('profile-id');
    const profileDisplayName = document.getElementById('profile-display-name');
    
    // Update text elements
    if (profileUsername) profileUsername.textContent = `@${currentUser.username || 'username'}`;
    if (profileNameInput) profileNameInput.value = currentUser.name || '';
    if (profileId) profileId.textContent = `ID: ${currentUser.id || '---'}`;
    if (profileDisplayName) profileDisplayName.textContent = currentUser.name || 'Пользователь';
    
    // Update stats
    const statPosts = document.getElementById('stat-posts');
    const statMessages = document.getElementById('stat-messages');
    const statOnline = document.getElementById('stat-online');
    
    if (currentUser.stats) {
        if (statPosts) statPosts.textContent = currentUser.stats.posts || 0;
        if (statMessages) statMessages.textContent = currentUser.stats.messages || 0;
    } else {
        if (statPosts) statPosts.textContent = '0';
        if (statMessages) statMessages.textContent = '0';
    }
    
    // Simple online count logic for profile
    if (statOnline) statOnline.textContent = '1'; 
    
    // Update avatar with enhanced display
    if (profileAvatarImg && profileInitial) {
        if (currentUser.avatar && currentUser.avatar.startsWith('data:')) {
            profileAvatarImg.src = currentUser.avatar;
            profileAvatarImg.style.display = 'block';
            profileInitial.style.display = 'none';
        } else if (currentUser.avatar && currentUser.avatar.length > 2) {
            profileInitial.textContent = currentUser.avatar;
            profileInitial.style.display = 'block';
            profileAvatarImg.style.display = 'none';
        } else {
            const firstLetter = (currentUser.name || currentUser.username || 'P').charAt(0).toUpperCase();
            profileInitial.textContent = firstLetter;
            profileInitial.style.display = 'block';
            profileAvatarImg.style.display = 'none';
        }
    }
    console.log('✅ Profile UI updated');
}

// Set User Online
function setUserOnline() {
    if (!currentUser) return;
    
    const userRef = database.ref(`users/${currentUser.id}`);
    userRef.update({
        online: true,
        lastSeen: Date.now()
    });
    
    // Set offline when disconnecting
    database.ref(`users/${currentUser.id}/online`).onDisconnect().set(false);
}

// Load User Data
function loadUserData() {
    if (!currentUser) return;
    
    database.ref(`users/${currentUser.id}`).on('value', (snapshot) => {
        const userData = snapshot.val();
        if (userData) {
            currentUser = userData;
            updateUserInfo();
        }
    });
}


// Render Users
function renderUsers() {
    console.log('👥 Rendering users, total:', users.length);
    const usersList = document.getElementById('users-container');
    if (!usersList) {
        console.error('❌ users-container not found');
        return;
    }
    
    usersList.innerHTML = '';
    
    users.filter(user => user.id !== currentUser.id).forEach(user => {
        const userCard = document.createElement('div');
        userCard.className = 'user-card';
        
        // Handle avatar display
        let avatarHtml;
        if (user.avatar && user.avatar.startsWith('data:')) {
            avatarHtml = `<img src="${user.avatar}" style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover;">`;
        } else if (user.avatar && user.avatar.length > 2) {
            avatarHtml = user.avatar;
        } else {
            avatarHtml = user.name ? user.name.charAt(0).toUpperCase() : '?';
        }
        
        userCard.innerHTML = `
            <div class="user-avatar">${avatarHtml}</div>
            <div class="user-info">
                <div class="user-name">${user.name}</div>
                <div class="user-status ${user.online ? 'online' : 'offline'}">${user.online ? 'В сети' : 'Не в сети'}</div>
            </div>
        `;
        
        userCard.addEventListener('click', () => {
            // Switch to chat and focus
            switchTab('chat');
            document.getElementById('chat-input').focus();
        });
        
        usersList.appendChild(userCard);
    });
}

function renderPosts() {
    console.log('📝 Rendering posts, total:', posts.length);
    const postsContainer = document.getElementById('feed-container');
    if (!postsContainer) {
        console.error('❌ feed-container not found');
        return;
    }
    
    postsContainer.innerHTML = '';
    
    if (posts.length === 0) {
        postsContainer.innerHTML = `
            <div class="empty-posts">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                    <circle cx="8.5" cy="8.5" r="1.5"></circle>
                    <polyline points="21 15 16 10 5 21"></polyline>
                </svg>
                <p>Пока нет постов</p>
            </div>
        `;
        return;
    }
    
    posts.forEach(post => {
        const postCard = document.createElement('div');
        postCard.className = 'post-card';
        
        // Get author info for avatar
        const author = users.find(u => u.id === post.authorId);
        const authorAvatar = author ? author.avatar : post.authorAvatar;
        
        // Handle avatar display
        let avatarHtml;
        if (authorAvatar && authorAvatar.startsWith('data:')) {
            avatarHtml = `<img src="${authorAvatar}" style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover;">`;
        } else if (authorAvatar && authorAvatar.length > 2) {
            avatarHtml = authorAvatar;
        } else {
            avatarHtml = (post.authorName || author?.name || '?').charAt(0).toUpperCase();
        }
        
        const isLiked = post.likedBy && post.likedBy.includes(currentUser.id);
        
        postCard.innerHTML = `
            <div class="post-header">
                <div class="post-avatar">${avatarHtml}</div>
                <div class="post-info">
                    <div class="post-author">${post.authorName || author?.name || 'Anonymous'}</div>
                    <div class="post-time">${formatTime(post.timestamp)}</div>
                </div>
            </div>
            <div class="post-content">
                <p>${escapeHtml(post.content)}</p>
            </div>
            <div class="post-footer">
                <button class="post-action like-btn ${isLiked ? 'liked' : ''}" data-id="${post.id}">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="${isLiked ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                    </svg>
                    <span>${post.likes || 0}</span>
                </button>
                <button class="post-action comment-btn" data-id="${post.id}">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                    </svg>
                    <span>${post.comments || 0}</span>
                </button>
            </div>
        `;
        
        postsContainer.appendChild(postCard);
        
        // Add like button event listener
        const likeBtn = postCard.querySelector('.like-btn');
        if (likeBtn) {
            likeBtn.addEventListener('click', () => toggleLike(post.id));
        }
        
        // Add comment button event listener
        const commentBtn = postCard.querySelector('.comment-btn');
        if (commentBtn) {
            commentBtn.addEventListener('click', () => openCommentsModal(post.id));
        }
    });
}

// Toggle Like Function
function toggleLike(postId) {
    if (!currentUser) return;
    
    const postRef = database.ref(`posts/${postId}`);
    
    postRef.transaction((post) => {
        if (!post) return post;
        
        if (!post.likedBy) {
            post.likedBy = [];
        }
        
        const userIndex = post.likedBy.indexOf(currentUser.id);
        
        if (userIndex === -1) {
            // Add like
            post.likedBy.push(currentUser.id);
            post.likes = (post.likes || 0) + 1;
        } else {
            // Remove like
            post.likedBy.splice(userIndex, 1);
            post.likes = Math.max(0, (post.likes || 0) - 1);
        }
        
        return post;
    });
}

// Comments Modal Functions
let currentPostId = null;

function openCommentsModal(postId) {
    currentPostId = postId;
    const modal = document.getElementById('comments-modal');
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    
    loadComments(postId);
    
    // Focus on comment input
    setTimeout(() => {
        document.getElementById('comment-input').focus();
    }, 300);
}

function closeCommentsModal() {
    const modal = document.getElementById('comments-modal');
    modal.classList.add('hidden');
    document.body.style.overflow = '';
    currentPostId = null;
}

function loadComments(postId) {
    const commentsContainer = document.getElementById('comments-container');
    commentsContainer.innerHTML = '<div class="empty-comments">Загрузка комментариев...</div>';
    
    database.ref(`comments/${postId}`).orderByChild('timestamp').on('value', (snapshot) => {
        const comments = [];
        snapshot.forEach((childSnapshot) => {
            comments.push({
                id: childSnapshot.key,
                ...childSnapshot.val()
            });
        });
        
        renderComments(comments);
    });
}

function renderComments(comments) {
    const commentsContainer = document.getElementById('comments-container');
    if (!commentsContainer) return;
    
    if (comments.length === 0) {
        commentsContainer.innerHTML = `
            <div class="empty-comments">
                <p>Пока нет комментариев. Будьте первым!</p>
            </div>
        `;
        return;
    }
    
    commentsContainer.innerHTML = '';
    
    comments.forEach(comment => {
        const commentElement = document.createElement('div');
        commentElement.className = 'comment-item';
        
        // Find author info
        const author = users.find(u => u.id === comment.userId);
        let avatarHtml;
        
        if (author && author.avatar && author.avatar.startsWith('data:')) {
            avatarHtml = `<img src="${author.avatar}" style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover;">`;
        } else {
            avatarHtml = (comment.authorName || author?.name || '?').charAt(0).toUpperCase();
        }
        
        commentElement.innerHTML = `
            <div class="comment-avatar">${avatarHtml}</div>
            <div class="comment-content">
                <div class="comment-author-row">
                    <span class="comment-author-name">${comment.authorName || author?.name || 'Anonymous'}</span>
                    <span class="comment-time-small">${formatTime(comment.timestamp)}</span>
                </div>
                <div class="comment-text">${escapeHtml(comment.text)}</div>
            </div>
        `;
        
        commentsContainer.appendChild(commentElement);
    });
}

function submitComment() {
    const commentInput = document.getElementById('comment-input');
    if (!commentInput) return;
    
    const text = commentInput.value.trim();
    if (!text || !currentPostId || !currentUser) return;
    
    const commentData = {
        userId: currentUser.id,
        authorName: currentUser.name,
        text: text,
        timestamp: Date.now()
    };
    
    database.ref(`comments/${currentPostId}`).push(commentData);
    
    // Update post comment count
    database.ref(`posts/${currentPostId}`).transaction((post) => {
        if (!post) return post;
        post.comments = (post.comments || 0) + 1;
        return post;
    });
    
    // Clear input
    commentInput.value = '';
    commentInput.style.height = 'auto';
}

// My Posts Functions - Instagram Style
function renderMyPosts() {
    console.log('📸 Rendering my posts...');
    
    if (!currentUser) {
        console.log('❌ No current user for my posts');
        return;
    }
    
    const myPostsGrid = document.getElementById('my-posts-grid');
    const myPostsCount = document.getElementById('my-posts-count');
    
    if (!myPostsGrid) {
        console.error('❌ my-posts-grid not found');
        return;
    }
    
    // Filter posts by current user
    const userPosts = posts.filter(post => post.userId === currentUser.id);
    
    // Update count
    if (myPostsCount) {
        const count = userPosts.length;
        const word = count === 1 ? 'пост' : count < 5 ? 'поста' : 'постов';
        myPostsCount.textContent = `${count} ${word}`;
    }
    
    if (userPosts.length === 0) {
        myPostsGrid.innerHTML = `
            <div class="empty-my-posts">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                    <circle cx="8.5" cy="8.5" r="1.5"></circle>
                    <polyline points="21 15 16 10 5 21"></polyline>
                </svg>
                <p>У вас пока нет постов</p>
                <p class="empty-hint">Создайте свой первый пост!</p>
            </div>
        `;
        return;
    }
    
    myPostsGrid.innerHTML = '';
    
    userPosts.forEach(post => {
        const postItem = document.createElement('div');
        postItem.className = 'my-post-item';
        
        postItem.innerHTML = `
            <div class="my-post-content">
                <div class="my-post-text">${escapeHtml(post.content)}</div>
                <div class="my-post-footer">
                    <div class="my-post-stats">
                        <div class="my-post-stat">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                            </svg>
                            <span>${post.likes || 0}</span>
                        </div>
                        <div class="my-post-stat">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                            </svg>
                            <span>${post.comments || 0}</span>
                        </div>
                    </div>
                    <div class="my-post-time">${formatTime(post.timestamp)}</div>
                </div>
                <div class="my-post-actions">
                    <button class="my-post-delete-btn" data-id="${post.id}" title="Удалить пост">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="3 6 5 6 21 6"></polyline>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        </svg>
                    </button>
                </div>
            </div>
        `;
        
        // Add click to open comments
        postItem.addEventListener('click', (e) => {
            if (!e.target.closest('.my-post-delete-btn')) {
                openCommentsModal(post.id);
            }
        });
        
        myPostsGrid.appendChild(postItem);
    });
    
    // Add delete button listeners
    document.querySelectorAll('.my-post-delete-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const postId = btn.dataset.id;
            deleteMyPost(postId);
        });
    });
}

function deleteMyPost(postId) {
    if (!currentUser || !postId) return;
    
    if (!confirm('Вы уверены, что хотите удалить этот пост?')) return;
    
    console.log(`🗑️ Deleting post ${postId}`);
    
    // Delete post from Firebase
    database.ref(`posts/${postId}`).remove()
        .then(() => {
            // Delete all comments for this post
            database.ref(`comments/${postId}`).remove();
            
            console.log('✅ Post deleted successfully');
            
            // Re-render my posts
            renderMyPosts();
            
            // Show success message (optional)
            showNotification('Пост удален');
        })
        .catch((error) => {
            console.error('❌ Error deleting post:', error);
            showNotification('Ошибка при удалении поста', 'error');
        });
}

function showNotification(message, type = 'success') {
    // Simple notification implementation
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 1rem 1.5rem;
        background: ${type === 'success' ? 'linear-gradient(135deg, #10b981, #059669)' : 'linear-gradient(135deg, #ef4444, #dc2626)'};
        color: white;
        border-radius: 12px;
        font-weight: 500;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        z-index: 10000;
        animation: slideInRight 0.3s ease;
    `;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Update Online Count
function updateOnlineCount() {
    const onlineUsers = Object.values(users).filter(user => user.online).length;
    const totalUsers = Object.keys(users).length;
    
    if (statOnline) {
        statOnline.textContent = onlineUsers;
    }
    if (chatStatus) {
        if (totalUsers > 1) {
            chatStatus.textContent = `${onlineUsers} из ${totalUsers} онлайн`;
        } else {
            chatStatus.textContent = 'Только вы в сети';
        }
    }
}


// Render Messages for Telegram Style
function renderMessages() {
    const chatMessages = document.getElementById('chat-messages');
    if (!chatMessages) return;
    
    if (messages.length === 0) {
        chatMessages.innerHTML = `
            <div class="telegram-welcome">
                <div class="telegram-welcome-icon">�</div>
                <h4>Добро пожаловать в Go Gap!</h4>
                <p>Начните общение с друзьями</p>
            </div>
        `;
        return;
    }
    
    // Group messages by date
    const today = new Date().toDateString();
    const groupedMessages = {};
    
    messages.forEach(msg => {
        const msgDate = new Date(msg.timestamp).toDateString();
        if (!groupedMessages[msgDate]) {
            groupedMessages[msgDate] = [];
        }
        groupedMessages[msgDate].push(msg);
    });
    
    let html = '';
    
    Object.keys(groupedMessages).forEach(date => {
        const isToday = date === today;
        const dateLabel = isToday ? 'Сегодня' : new Date(date).toLocaleDateString('ru-RU');
        
        html += `
            <div class="telegram-date-divider">
                <span>${dateLabel}</span>
            </div>
        `;
        
        groupedMessages[date].forEach(msg => {
            const isOwn = msg.userId === currentUser.id;
            
            // Get user avatar from users array or message
            const user = users.find(u => u.id === msg.userId);
            const userAvatar = user ? user.avatar : msg.avatar;
            
            let avatarHtml;
            if (userAvatar && userAvatar.startsWith('data:')) {
                avatarHtml = `<img src="${userAvatar}" style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover;">`;
            } else if (userAvatar && userAvatar.length > 2) {
                // If it's an emoji avatar
                avatarHtml = userAvatar;
            } else {
                // Default avatar with user initial
                const initial = (msg.username || user?.name || 'Anonymous').charAt(0).toUpperCase();
                avatarHtml = initial;
            }
            
            html += `
                <div class="telegram-message ${isOwn ? 'own' : ''}">
                    <div class="telegram-message-avatar">${avatarHtml}</div>
                    <div class="telegram-message-content">
                        ${!isOwn ? `<div class="telegram-message-author">${escapeHtml(msg.username || user?.name || 'Anonymous')}</div>` : ''}
                        <div class="telegram-message-bubble">
                            <div class="telegram-message-text">${escapeHtml(msg.text)}</div>
                            <div class="telegram-message-time">${formatTime(msg.timestamp)}</div>
                        </div>
                    </div>
                </div>
            `;
        });
    });
    
    chatMessages.innerHTML = html;
    
    // Play received sound for new messages (not own)
    const lastMessage = messages[messages.length - 1];
    if (lastMessage && lastMessage.userId !== currentUser.id) {
        playMessageReceivedSound();
    }
    
    // Scroll to bottom with smooth animation
    setTimeout(() => {
        if (chatMessages && chatMessages.scrollHeight > chatMessages.clientHeight) {
            chatMessages.scrollTo({
                top: chatMessages.scrollHeight,
                behavior: 'smooth'
            });
        }
    }, 100);
}

// Profile Menu Functions
function openProfileMenu() {
    profileMenuModal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeProfileMenu() {
    profileMenuModal.classList.remove('active');
    document.body.style.overflow = '';
}

// Send Message with Telegram features
function sendMessage() {
    const chatInput = document.getElementById('chat-input');
    const message = chatInput.value.trim();
    
    if (!message || !currentUser) return;
    
    // Stop typing indicator
    stopTyping();
    
    const messageData = {
        id: Date.now().toString(),
        userId: currentUser.id,
        username: currentUser.name,
        avatar: currentUser.avatar,
        text: message,
        timestamp: Date.now(),
        status: 'sent',
        read: false
    };
    
    database.ref('messages').push(messageData);
    chatInput.value = '';
    
    // Reset textarea height
    chatInput.style.height = '24px';
    
    // Play sent sound
    playMessageSentSound();
    
    // Update message count
    if (currentUser.stats) {
        currentUser.stats.messages = (currentUser.stats.messages || 0) + 1;
        database.ref(`users/${currentUser.id}/stats/messages`).set(currentUser.stats.messages);
    }
    
    // Add sent animation
    animateMessageSend();
}

// Telegram Typing Indicator
function startTyping() {
    if (!currentUser) return;
    
    const typingRef = database.ref('typing/' + currentUser.id);
    typingRef.set({
        username: currentUser.name,
        timestamp: Date.now()
    });
    
    // Clear existing timeout
    if (typingTimeouts.has(currentUser.id)) {
        clearTimeout(typingTimeouts.get(currentUser.id));
    }
    
    // Set timeout to stop typing after 3 seconds
    const timeout = setTimeout(() => {
        stopTyping();
    }, 3000);
    
    typingTimeouts.set(currentUser.id, timeout);
}

function stopTyping() {
    if (!currentUser) return;
    
    const typingRef = database.ref('typing/' + currentUser.id);
    typingRef.remove();
    
    if (typingTimeouts.has(currentUser.id)) {
        clearTimeout(typingTimeouts.get(currentUser.id));
        typingTimeouts.delete(currentUser.id);
    }
}

// Listen for typing indicators
function setupTypingListeners() {
    database.ref('typing').on('value', (snapshot) => {
        const typingUsers = snapshot.val() || {};
        const typingList = Object.values(typingUsers).filter(user => 
            user.username !== currentUser.name && 
            Date.now() - user.timestamp < 3000
        );
        
        if (typingList.length > 0) {
            showTypingIndicator(typingList);
        } else {
            hideTypingIndicator();
        }
    });
}

function showTypingIndicator(typingUsers) {
    const names = typingUsers.map(u => u.name).join(', ');
    const typingText = names + (typingUsers.length === 1 ? ' печатает' : ' печатают');
    
    const typingTextElement = typingIndicator.querySelector('.telegram-typing-text');
    if (typingTextElement) {
        typingTextElement.textContent = typingText;
    }
    typingIndicator.classList.add('active');
}

function hideTypingIndicator() {
    typingIndicator.classList.remove('active');
}

// Message animations
function animateMessageSend() {
    const sendBtn = document.getElementById('send-btn');
    sendBtn.style.transform = 'scale(0.8)';
    setTimeout(() => {
        sendBtn.style.transform = '';
    }, 200);
}

// Telegram message status
function updateMessageStatus(messageId, status) {
    database.ref(`messages/${messageId}/status`).set(status);
}

// Mark messages as read
function markMessagesAsRead() {
    if (!currentUser) return;
    
    database.ref('messages').once('value', (snapshot) => {
        snapshot.forEach((childSnapshot) => {
            const message = childSnapshot.val();
            if (message.userId !== currentUser.id && !message.read) {
                database.ref(`messages/${childSnapshot.key}/read`).set(true);
            }
        });
    });
}

// Emoji Panel Functions
function toggleEmojiPanel() {
    emojiPanel.classList.toggle('active');
    if (emojiPanel.classList.contains('active')) {
        loadEmojis('smileys');
    }
}

function closeEmojiPanel() {
    emojiPanel.classList.remove('active');
}

function loadEmojis(category) {
    const emojis = {
        smileys: ['😀', '😃', '😄', '😁', '😅', '😂', '🤣', '😊', '😇', '🙂', '😉', '😌', '😍', '🥰', '😘', '😗', '😙', '😚', '😋', '😛', '😜', '🤪', '😝', '🤑', '🤗', '🤭', '🤫', '🤔', '🤐', '🤨', '😐', '😑', '😶', '😏', '😒', '🙄', '😬', '🤥', '😌', '😔', '😪', '🤤', '😴', '😷', '🤒', '🤕', '🤢', '🤮', '🤧', '🥵', '🥶', '🥴', '😵', '🤯', '🤠', '🥳', '😎', '🤓', '🧐'],
        people: ['👋', '🤚', '🖐', '✋', '🖖', '👌', '🤌', '🤏', '✌️', '🤞', '🤟', '🤘', '🤙', '👈', '👉', '👆', '🖕', '👇', '☝️', '👍', '👎', '✊', '👊', '🤛', '🤜', '👏', '🙌', '👐', '🤲', '🤝', '🙏', '💪', '🦾', '🦿', '🦵', '🦶', '👂', '🦻', '👃', '🧠', '🫀', '🫁', '🦷', '🦴', '👀', '👁', '👅', '👄'],
        animals: ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐽', '🐸', '🐵', '🙈', '🙉', '🙊', '🐒', '🐔', '🐧', '🐦', '🐤', '🐣', '🐥', '🦆', '🦅', '🦉', '🦇', '🐺', '🐗', '🐴', '🦄', '🐝', '🐛', '🦋', '🐌', '🐞', '🐜', '🦟', '🦗', '🕷', '🕸', '🦂', '🐢', '🐍', '🦎', '🦖', '🦕', '🐙', '🦑', '🦐', '🦞', '🦀', '🐡', '🐠', '🐟', '🐬', '🐳', '🐋', '🦈'],
        food: ['🍏', '🍎', '🍐', '🍊', '🍋', '🍌', '🍉', '🍇', '🍓', '🫐', '🍈', '🍒', '🍑', '🥭', '🍍', '🥥', '🥝', '🍅', '🍆', '🥑', '🥦', '🥬', '🥒', '🌶', '🫑', '🌽', '🥕', '🫒', '🧄', '🧅', '🥔', '🍠', '🥐', '🍞', '🥖', '🥨', '🧀', '🥚', '🍳', '🧈', '🥞', '🧇', '🥓', '🥩', '🍗', '🍖', '🦴', '🌭', '🍔', '🍟', '🍕', '🫓', '🥪', '🥙', '🧆', '🌮', '🌯', '🫔', '🥗', '🥘', '🫕'],
        activities: ['⚽', '🏀', '🏈', '⚾', '🥎', '🎾', '🏐', '🏉', '🥏', '🎱', '🪀', '🏓', '🏸', '🏒', '🏑', '🥍', '🏏', '🪃', '🥅', '⛳', '🪁', '🏹', '🎣', '🤿', '🥊', '🥋', '🎽', '🛹', '🛷', '⛸', '🥌', '🎿', '⛷', '🏂', '🪂', '🏋️', '🤼', '🤸', '⛹️', '🤺', '🧘', '🏇', '🏄', '🏊', '🤽', '🚣', '🧗', '🚵', '🚴', '🏆', '🥇', '🥈', '🥉', '🏅', '🎖', '🏵', '🎗', '🎫', '🎟', '🎁', '🎀', '🎊', '🎉', '🎈', '🎌', '🎀', '🎎', '🏮', '🎐', '🧧'],
        travel: ['🚗', '🚕', '🚙', '🚌', '🚎', '🏎', '🚓', '🚑', '🚒', '🚐', '🛻', '🚚', '🚛', '🚜', '🏍', '🛵', '🚲', '🛴', '🚲', '🛹', '🛼', '🚁', '🛸', '🚂', '🚃', '🚄', '🚅', '🚆', '🚇', '🚈', '🚉', '🚊', '🚝', '🚞', '🚋', '🚌', '🚍', '🚎', '🚏', '🚐', '🚑', '🚒', '🚓', '🚔', '🚕', '🚖', '🚗', '🚘', '🚙', '🚚', '🚛', '🚜', '🚝', '🚞', '🚟', '🚠', '🚡', '🚢', '🚣', '🚤', '🚥', '🚦', '🚧', '🚨', '🚩', '🚪', '🚫', '🚬', '🚭', '🚮', '🚯', '🚰', '🚱', '🚲', '🚳', '🚴', '🚵', '🚶', '🚷', '🚸', '🚹', '🚺', '🚻'],
        objects: ['⌚', '📱', '📲', '💻', '⌨️', '🖥', '🖨', '🖱', '🖲', '🕹', '🗜', '💽', '💾', '💿', '📀', '📼', '📷', '📸', '📹', '🎥', '📽', '🎞', '📞', '☎️', '📟', '📠', '📺', '📻', '🎙', '🎚', '🎛', '🧭', '⏱', '⏲', '⏰', '🕰', '⌛', '⏳', '📡', '🔋', '🔌', '💡', '🔦', '🕯', '🪔', '🧯', '🛢', '💸', '💵', '💴', '💶', '💷', '🪙', '💰', '💳', '💎', '⚖️', '🧰', '🔧', '🔨', '⚒️', '🛠', '⛏️', '🔩', '⚙️', '🧱', '⛓️', '🧲', '🔫', '💣', '🧨', '🪓', '🔪', '🗡', '⚔️', '🛡', '🚬'],
        symbols: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '❤️‍🔥', '❤️‍🩹', '❤️‍👩‍❤️‍👨', '❤️‍👩‍👩', '❤️‍👨‍👨', '💑', '👩‍❤️‍👩', '👨‍❤️‍👨', '💏', '👩‍❤️‍💋‍👨', '👨‍❤️‍💋‍👨', '👩‍❤️‍💋‍👩', '👨‍❤️‍💋‍👨', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '❤️‍🔥', '❤️‍🩹', '❤️‍👩‍❤️‍👨', '❤️‍👩‍👩', '❤️‍👨‍👨', '💑', '👩‍❤️‍👩', '👨‍❤️‍👨', '💏', '👩‍❤️‍💋‍👨', '👨‍❤️‍💋‍👨', '👩‍❤️‍💋‍👩', '👨‍❤️‍💋‍👨']
    };
    
    const selectedEmojis = emojis[category] || emojis.smileys;
    
    emojiGrid.innerHTML = selectedEmojis.map(emoji => 
        `<button class="emoji-item" data-emoji="${emoji}">${emoji}</button>`
    ).join('');
    
    // Add click handlers to emoji items
    document.querySelectorAll('.emoji-item').forEach(item => {
        item.addEventListener('click', () => {
            insertEmoji(item.dataset.emoji);
        });
    });
}

function insertEmoji(emoji) {
    const chatInput = document.getElementById('chat-input');
    const start = chatInput.selectionStart;
    const end = chatInput.selectionEnd;
    const text = chatInput.value;
    
    chatInput.value = text.substring(0, start) + emoji + text.substring(end);
    chatInput.selectionStart = chatInput.selectionEnd = start + emoji.length;
    chatInput.focus();
    
    // Auto-resize after inserting emoji
    chatInput.style.height = 'auto';
    chatInput.style.height = Math.min(chatInput.scrollHeight, 120) + 'px';
    
    closeEmojiPanel();
}

// Avatar Upload Functions
function handleAvatarUpload(event) {
    const file = event.target.files[0];
    if (!file || !currentUser) return;
    
    // Check file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
        alert('Файл слишком большой. Максимальный размер 5MB.');
        return;
    }
    
    // Check file type
    if (!file.type.startsWith('image/')) {
        alert('Пожалуйста, выберите изображение.');
        return;
    }
    
    const reader = new FileReader();
    reader.onload = function(e) {
        const avatarData = e.target.result;
        
        // Update Firebase
        database.ref(`users/${currentUser.id}`).update({
            avatar: avatarData
        });
        
        // Update current user object
        currentUser.avatar = avatarData;
        
        // Update ALL UI elements with new avatar
        updateUserInfo();        // Profile
        renderUsers();           // Users list
        renderMessages();        // Chat messages
        renderPosts();           // Posts with author avatars
        updateChatAvatar();      // Chat header
        
        console.log('✅ Avatar updated successfully in profile and everywhere');
    };
    
    reader.readAsDataURL(file);
}

function loadUserAvatar() {
    if (!currentUser) return;
    
    if (currentUser.avatar && currentUser.avatar.startsWith('data:')) {
        if (profileAvatarImg) {
            profileAvatarImg.src = currentUser.avatar;
            profileAvatarImg.style.display = 'block';
        }
        if (profileInitial) {
            profileInitial.style.display = 'none';
        }
    } else {
        if (profileAvatarImg) {
            profileAvatarImg.style.display = 'none';
        }
        if (profileInitial) {
            profileInitial.style.display = 'block';
            profileInitial.textContent = currentUser.name ? currentUser.name.charAt(0).toUpperCase() : '?';
        }
    }
    
    // Update chat avatar
    updateChatAvatar();
}

// Sound Functions
function playMessageSentSound() {
    if (messageSentSound) {
        messageSentSound.currentTime = 0;
        messageSentSound.play().catch(e => console.log('Sound play failed:', e));
    }
}

function playMessageReceivedSound() {
    if (messageReceivedSound) {
        messageReceivedSound.currentTime = 0;
        messageReceivedSound.play().catch(e => console.log('Sound play failed:', e));
    }
}

// Fullscreen Chat Functions
function enterFullscreenChat() {
    telegramChat.classList.add('fullscreen');
    bottomTabBar.classList.add('chat-hidden');
    document.body.style.overflow = 'hidden';
    
    // Focus on chat input
    setTimeout(() => {
        document.getElementById('chat-input').focus();
    }, 300);
}

function exitFullscreenChat() {
    console.log('📱 Exiting fullscreen chat');
    
    // Remove fullscreen classes safely
    if (telegramChat) telegramChat.classList.remove('fullscreen');
    if (bottomTabBar) bottomTabBar.classList.remove('chat-hidden');
    
    // Reset body overflow
    document.body.style.overflow = '';
}

// Create Post
function createPost() {
    const postContent = document.getElementById('post-content');
    const content = postContent.value.trim();
    
    if (!content || !currentUser) return;
    
    const postData = {
        authorId: currentUser.id,
        authorName: currentUser.name,
        authorAvatar: currentUser.avatar,
        content: content,
        timestamp: Date.now(),
        likes: 0
    };
    
    database.ref('posts').push(postData);
    postContent.value = '';
    
    // Show success notification
    showNotification('Пост опубликован!');
    
    // Update my posts if we're on that tab
    if (currentTab === 'my-posts') {
        renderMyPosts();
    }
    
    // Switch to feed and focus
    switchTab('feed');
    document.getElementById('chat-input').focus();
    
    // Update post count
    if (currentUser.stats) {
        currentUser.stats.posts = (currentUser.stats.posts || 0) + 1;
        database.ref(`users/${currentUser.id}/stats/posts`).set(currentUser.stats.posts);
    }
}

// Save Profile
function saveProfile() {
    if (!currentUser) return;
    
    const newName = profileNameInput.value.trim();
    if (!newName || newName.length < 2) {
        alert('Имя должно содержать минимум 2 символа');
        return;
    }
    
    currentUser.name = newName;
    currentUser.avatar = newName[0].toUpperCase();
    
    database.ref(`users/${currentUser.id}`).set(currentUser)
        .then(() => {
            console.log('✅ Profile saved');
            updateUserInfo();
        })
        .catch(error => {
            console.error('❌ Error saving profile:', error);
        });
}

// Logout
function logout() {
    if (currentUser) {
        database.ref(`users/${currentUser.id}`).update({
            online: false,
            lastSeen: Date.now()
        });
    }
    
    currentUser = null;
    localStorage.removeItem('neonapp_session');
    
    mainApp.classList.add('hidden');
    showLogin();
}

// Clear All Data
function clearAllData() {
    if (!confirm('⚠️ Это удалит ВСЕ данные (пользователи, посты, сообщения). Вы уверены?')) {
        return;
    }
    
    if (!confirm('🚨 Это действие необратимо! Все данные будут безвозвратно удалены. Продолжить?')) {
        return;
    }
    
    // Clear all data from Firebase
    database.ref('/').set({})
        .then(() => {
            console.log('✅ All data cleared');
            alert('Все данные удалены');
            logout();
        })
        .catch(error => {
            console.error('❌ Error clearing data:', error);
            alert('Ошибка при удалении данных: ' + error.message);
        });
}

// Utility Functions
function formatTime(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    
    if (diff < 60000) return 'только что';
    if (diff < 3600000) return Math.floor(diff / 60000) + ' мин назад';
    if (diff < 86400000) return Math.floor(diff / 3600000) + ' ч назад';
    
    return date.toLocaleDateString('ru-RU');
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Switch Tab
function switchTab(tabName) {
    console.log(`🔄 Switching to tab: ${tabName}`);
    
    // Prevent recursive calls or unnecessary switches
    if (currentTab === tabName && !document.getElementById('profile-section').classList.contains('active')) {
        // Continue if we need to activate the section, otherwise skip
    } else if (currentTab === tabName && tabName !== 'profile') {
        return;
    }

    // Always exit fullscreen when switching FROM chat to something else
    if (tabName !== 'chat') {
        // Manually remove classes instead of calling exitFullscreenChat to avoid loop
        if (telegramChat) telegramChat.classList.remove('fullscreen');
        if (bottomTabBar) bottomTabBar.classList.remove('chat-hidden');
        document.body.style.overflow = '';
    }

    currentTab = tabName;
    
    // Update tab buttons
    tabItems.forEach(item => {
        item.classList.remove('active');
        if (item.dataset.tab === tabName) {
            item.classList.add('active');
        }
    });
    
    // Update sections
    sections.forEach(section => {
        section.classList.remove('active');
        if (section.id === `${tabName}-section`) {
            section.classList.add('active');
        }
    });
    
    // Handle fullscreen chat
    if (tabName === 'chat') {
        enterFullscreenChat();
    }
    
    // Always update profile info when profile tab is selected
    if (tabName === 'profile') {
        const profileSection = document.getElementById('profile-section');
        if (profileSection) {
            profileSection.classList.add('active');
            profileSection.classList.remove('hidden');
        }
        updateUserInfo();
    }
    
    // Render data
    setTimeout(() => {
        if (tabName === 'feed') renderPosts();
        else if (tabName === 'users') renderUsers();
        else if (tabName === 'chat') renderMessages();
        else if (tabName === 'my-posts') renderMyPosts();
    }, 50);
}

// Event Listeners
switchToLogin.addEventListener('click', (e) => {
    e.preventDefault();
    showLogin();
});

switchToRegister.addEventListener('click', (e) => {
    e.preventDefault();
    showRegistration();
});

registrationSubmit.addEventListener('click', handleRegistration);
registrationPassword.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleRegistration();
});

loginSubmit.addEventListener('click', handleLogin);
loginPassword.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleLogin();
});

// Tab switching
tabItems.forEach(tab => {
    tab.addEventListener('click', () => {
        const tabName = tab.getAttribute('data-tab');
        switchTab(tabName);
    });
});

// Chat with Telegram features
const chatInput = document.getElementById('chat-input');
const sendBtn = document.getElementById('send-btn');
if (chatInput && sendBtn) {
    sendBtn.addEventListener('click', sendMessage);
    
    // Auto-resize textarea
    function autoResizeTextarea() {
        chatInput.style.height = 'auto';
        chatInput.style.height = Math.min(chatInput.scrollHeight, 120) + 'px';
    }
    
    // Handle Enter key for sending (Shift+Enter for new line)
    chatInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
        
        // Auto-resize on input
        autoResizeTextarea();
    });
    
    // Telegram typing indicator
    chatInput.addEventListener('input', () => {
        autoResizeTextarea();
        
        if (chatInput.value.trim().length > 0) {
            startTyping();
        }
    });
    
    // Stop typing when input loses focus
    chatInput.addEventListener('blur', () => {
        setTimeout(stopTyping, 1000);
    });
    
    // Prevent zoom on focus
    chatInput.addEventListener('touchstart', (e) => {
        e.preventDefault();
        chatInput.focus();
    });
    
    // Prevent zoom on focus
    chatInput.addEventListener('focus', (e) => {
        e.preventDefault();
        // Force font size to prevent zoom
        chatInput.style.fontSize = '16px';
        chatInput.style.transform = 'scale(1)';
    });
    
    // Prevent pinch zoom
    chatInput.addEventListener('gesturestart', (e) => {
        e.preventDefault();
    });
    
    // Prevent double tap zoom
    chatInput.addEventListener('touchend', (e) => {
        e.preventDefault();
    });
    
    // Initial auto-resize
    autoResizeTextarea();
}

// Emoji Panel Event Listeners
if (document.getElementById('emoji-btn')) {
    document.getElementById('emoji-btn').addEventListener('click', toggleEmojiPanel);
}

if (emojiPanelClose) {
    emojiPanelClose.addEventListener('click', closeEmojiPanel);
}

// Emoji categories
emojiCategories.forEach(category => {
    category.addEventListener('click', () => {
        // Remove active class from all categories
        emojiCategories.forEach(cat => cat.classList.remove('active'));
        // Add active class to clicked category
        category.classList.add('active');
        // Load emojis for selected category
        loadEmojis(category.dataset.category);
    });
});

// Close emoji panel when clicking outside
document.addEventListener('click', (e) => {
    if (emojiPanel && !emojiPanel.contains(e.target) && !e.target.closest('#emoji-btn')) {
        closeEmojiPanel();
    }
});

// Chat exit button
if (chatExitBtn) {
    chatExitBtn.addEventListener('click', () => {
        console.log('🏠 Exit button clicked, returning to feed');
        switchTab('feed');
    });
}

// Avatar upload event listener
if (avatarInput) {
    avatarInput.addEventListener('change', handleAvatarUpload);
}

// Handle back button in fullscreen mode
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && telegramChat.classList.contains('fullscreen')) {
        exitFullscreenChat();
    }
});

// Global prevent zoom
document.addEventListener('gesturestart', (e) => {
    e.preventDefault();
});

document.addEventListener('gesturechange', (e) => {
    e.preventDefault();
});

document.addEventListener('gestureend', (e) => {
    e.preventDefault();
});

// Prevent double tap zoom
let lastTouchEnd = 0;
document.addEventListener('touchend', (e) => {
    const now = Date.now();
    if (now - lastTouchEnd <= 300) {
        e.preventDefault();
    }
    lastTouchEnd = now;
});

// Prevent pinch zoom on input elements
document.addEventListener('touchmove', (e) => {
    if (e.touches.length > 1) {
        e.preventDefault();
    }
}, { passive: false });

// Create post
const createPostBtn = document.getElementById('create-post-btn');
const submitPostBtn = document.getElementById('submit-post-btn');
if (createPostBtn) {
    createPostBtn.addEventListener('click', () => {
        const modal = document.getElementById('create-post-modal');
        if (modal) {
            modal.classList.remove('hidden');
            document.getElementById('post-content').focus();
        }
    });
}
if (submitPostBtn) {
    submitPostBtn.addEventListener('click', createPost);
}

// Profile Menu Event Listeners
if (profileMenuBtn) profileMenuBtn.addEventListener('click', openProfileMenu);
if (profileMenuClose) profileMenuClose.addEventListener('click', closeProfileMenu);
if (profileMenuBackdrop) profileMenuBackdrop.addEventListener('click', closeProfileMenu);

// Profile
if (saveProfileBtn) saveProfileBtn.addEventListener('click', saveProfile);
if (logoutBtn) logoutBtn.addEventListener('click', () => {
    closeProfileMenu();
    logout();
});
if (clearDataBtn) clearDataBtn.addEventListener('click', () => {
    closeProfileMenu();
    clearAllData();
});

// Close modal
const closeModalBtn = document.getElementById('close-modal-btn');
if (closeModalBtn) {
    closeModalBtn.addEventListener('click', () => {
        const modal = document.getElementById('create-post-modal');
        if (modal) modal.classList.add('hidden');
    });
}

// Comments modal event listeners
const closeCommentsBtn = document.getElementById('close-comments-btn');
if (closeCommentsBtn) {
    closeCommentsBtn.addEventListener('click', closeCommentsModal);
}

const submitCommentBtn = document.getElementById('submit-comment-btn');
if (submitCommentBtn) {
    submitCommentBtn.addEventListener('click', submitComment);
}

const commentInput = document.getElementById('comment-input');
if (commentInput) {
    commentInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            submitComment();
        }
    });
    
    // Auto resize textarea
    commentInput.addEventListener('input', () => {
        commentInput.style.height = 'auto';
        commentInput.style.height = commentInput.scrollHeight + 'px';
    });
}

// Close comments modal when clicking backdrop
const commentsModal = document.getElementById('comments-modal');
if (commentsModal) {
    commentsModal.addEventListener('click', (e) => {
        if (e.target === commentsModal) {
            closeCommentsModal();
        }
    });
}

// Profile Menu
const profileDropdown = document.getElementById('profile-dropdown');

if (profileMenuBtn && profileDropdown) {
    profileMenuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        profileDropdown.classList.toggle('show');
    });

    // Close dropdown when clicking outside
    document.addEventListener('click', () => {
        profileDropdown.classList.remove('show');
    });
}

// Menu Actions
const saveProfileBtnMenu = document.getElementById('save-profile-btn-menu');
if (saveProfileBtnMenu) {
    saveProfileBtnMenu.addEventListener('click', saveProfile);
}

const logoutBtnMenu = document.getElementById('logout-btn-menu');
if (logoutBtnMenu) {
    logoutBtnMenu.addEventListener('click', logout);
}

const clearDataBtnMenu = document.getElementById('clear-data-btn-menu');
if (clearDataBtnMenu) {
    clearDataBtnMenu.addEventListener('click', clearAllData);
}

// Initialize
document.addEventListener('DOMContentLoaded', initApp);
