### Real-Time Chat Application

This project is a real-time chat application built using Node.js, Express, Socket.IO, and MongoDB with a HTML, CSS, JavaScript frontend.
It enables multiple users to chat instantly with message persistence.

### Features

User registration and login

Real-time messaging with Socket.IO

Group and private chat support

Messages stored in MongoDB

Responsive and minimal frontend


### Project Structure

CODECRAFT_FS_04/
├── backend/
│ ├── middleware/
│ │ └── verifyToken.js
│ ├── models/
│ │ ├── Message.js
│ │ └── User.js
│ ├── node_modules/
│ ├── routes/
│ ├── .env
│ ├── .gitignore
│ ├── package-lock.json
│ ├── package.json
│ └── server.js
│
├── frontend/
│ ├── css/
│ │ └── style.css
│ ├── js/
│ │ └── chat.js
│ ├── chat.html
│ ├── login.html
│ └── register.html


## 🛠 Setup Instructions
### Backend
1. Go inside backend folder 
   ```bash
   cd backend
   npm install
   node server.js
### MongoDB 
1. Database Name: realtime-chat
2. Collection Name: messages
                    users
   

### Tech Stack

Backend: Node.js, Express, Socket.IO, MongoDB

Frontend: HTML, CSS, JavaScript

Database: MongoDB
