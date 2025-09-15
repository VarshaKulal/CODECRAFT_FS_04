// frontend/chat.js
(async () => {
  const token = localStorage.getItem('token');
  if (!token) {
    window.location.href = 'login.html';
    return;
  }

  const SOCKET_URL = 'http://localhost:3000';
  const socket = io(SOCKET_URL, { auth: { token } });

  const roomInput = document.getElementById('roomInput');
  const joinBtn = document.getElementById('joinBtn');
  const messagesEl = document.getElementById('messages');
  const msgForm = document.getElementById('msgForm');
  const msgInput = document.getElementById('msgInput');
  const roomTitle = document.getElementById('roomTitle');
  const usersList = document.getElementById('usersList');
  const logoutBtn = document.getElementById('logoutBtn');

  let currentRoom = null;

  // handle socket auth errors
  socket.on('connect_error', (err) => {
    console.error('Socket error', err.message);
    if (err.message.includes('Authentication')) {
      localStorage.removeItem('token');
      window.location.href = 'login.html';
    }
  });

  // online users list (now array of { id, username })
  socket.on('onlineUsers', (arr) => {
    usersList.innerHTML = '';
    arr.forEach(user => {
      const li = document.createElement('li');
      li.textContent = user.username;
      li.dataset.id = user.id;

      // click username to send private message
      li.addEventListener('click', async () => {
        const msg = prompt(`Send private message to ${user.username}:`);
        if (!msg) return;
        socket.emit('sendMessage', { content: msg, to: user.id, isPrivate: true });
      });

      usersList.appendChild(li);
    });
  });

  socket.on('roomHistory', (msgs) => {
    messagesEl.innerHTML = '';
    msgs.forEach((m) => appendMessage(m, false));
  });

  socket.on('newMessage', (m) => appendMessage(m, false));

  socket.on('newPrivateMessage', (m) => {
    appendMessage(m, true);
  });

  function appendMessage(m, isPrivate = false) {
    const div = document.createElement('div');
    div.classList.add('message');
    if (isPrivate) div.classList.add('private');

    const user = m.sender?.username || 'unknown';
    const time = new Date(m.createdAt).toLocaleTimeString();
    div.innerHTML = `
      <strong>${user}${isPrivate ? ' (private)' : ''}</strong> 
      <small>${time}</small>
      <div>${escapeHtml(m.content)}</div>
    `;

    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function escapeHtml(text) {
    return text.replace(/[&<>"]/g, (s) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[s]
    ));
  }

  joinBtn.addEventListener('click', () => {
    const room = roomInput.value.trim();
    if (!room) return alert('Enter room');
    currentRoom = room;
    roomTitle.textContent = 'Room: ' + room;
    socket.emit('joinRoom', { roomId: room });
  });

  msgForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = msgInput.value.trim();
    if (!text) return;
    if (!currentRoom) return alert('Join a room first');
    socket.emit('sendMessage', { roomId: currentRoom, content: text, isPrivate: false });
    msgInput.value = '';
  });

  logoutBtn.addEventListener('click', () => {
    localStorage.removeItem('token');
    window.location.href = 'login.html';
  });
})();
