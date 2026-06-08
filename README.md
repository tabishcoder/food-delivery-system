# Food Delivery System

A full-stack MERN food delivery platform consisting of a customer-facing web application, an admin dashboard, and a RESTful backend API.

The platform enables customers to browse menus, place orders, apply coupons, manage profiles, and submit reviews, while administrators can manage menus, orders, users, delivery settings, and business operations through a dedicated dashboard.

---

## 🎥 Project Demo

> **Watch the complete project walkthrough showcasing customer ordering, authentication, coupon management, admin dashboard, order processing, and delivery management.**

🔗 **Demo Video:**
https://drive.google.com/drive/folders/1y3r1X4mXD9VurpBAS2xos7lr6FeBgcVY?usp=sharing

---

## 🚀 Highlights

* Full-stack MERN architecture
* Customer and Admin portals
* JWT-based authentication and authorization
* OTP verification and password recovery
* Coupon and billing management
* Area-based delivery controls
* Order tracking and management
* Customer reviews and feedback system
* Admin analytics dashboard
* RESTful API architecture

## 🏗️ Architecture

```text
food-delivery-system/
├── backend/          # Express.js REST API
├── frontend/         # Customer Application
└── admin-frontend/   # Admin Dashboard
```

## ✨ Features

### Customer Features

* User registration and login
* OTP-based account verification
* Password reset via OTP
* Browse lunch and dinner menus
* Shopping cart management
* Coupon application
* Place and track orders
* Order history and cancellation
* Profile and address management
* Review and feedback submission

### Admin Features

* Dashboard analytics
* User management
* Menu and category management
* Drag-and-drop menu ordering
* Coupon management
* Order status management
* Bulk order updates
* Delivery area management
* Announcement and configuration controls

## 🛠️ Tech Stack

| Layer           | Technologies                                |
| --------------- | ------------------------------------------- |
| Frontend        | React.js, Vite, Redux Toolkit, React Router |
| Admin Dashboard | React.js, Chart.js, React Beautiful DnD     |
| Backend         | Node.js, Express.js                         |
| Database        | MongoDB, Mongoose                           |
| Authentication  | JWT, bcrypt                                 |
| Communication   | Nodemailer                                  |
| API Client      | Axios                                       |

## ⚙️ Getting Started

### Backend

```bash
cd backend
npm install
npm run dev
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

### Admin Dashboard

```bash
cd admin-frontend
npm install
npm run dev
```

## 🔐 Environment Variables

### Backend

```env
MONGO_URL=
JWT_SECRET=
EMAIL_USER=
EMAIL_PASS=
PORT=4000
```

### Frontend

```env
VITE_API_URL=
```

### Admin Dashboard

```env
VITE_BACKEND_URL=
VITE_CLOUDINARY_CLOUD_NAME=
VITE_CLOUDINARY_UPLOAD_PRESET=
```

## 📚 Key Learnings

* Designing scalable REST APIs
* JWT authentication and authorization
* MongoDB schema design
* Role-based access control
* Coupon and billing workflows
* Order lifecycle management
* Multi-application MERN architecture

## 🔮 Future Improvements

* Docker support
* Automated testing
* API documentation
* Payment gateway integration

