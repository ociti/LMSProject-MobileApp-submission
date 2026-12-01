# Learning Management System (LMS) – Mobile Application

## 1. Project Overview

The Learning Management System (LMS) is a mobile application developed to support teaching and learning in Nursery, Primary and Secondary schools.

The application provides a platform where learners can access learning materials, courses, quizzes, assignments and discussion forums.

The system is designed to work with a PHP backend and a MySQL database.

## 2. Technologies Used

### Mobile Application
- React Native
- Expo SDK 58
- JavaScript
- React Navigation

### Backend
- PHP
- MySQL
- XAMPP (Apache and MySQL)

### Development Tools
- Visual Studio Code
- Node.js and npm
- Expo Go
- phpMyAdmin

## 3. Main Application Features

The mobile application includes:

- **Home Screen:** Provides access to the main LMS features.
- **User Registration:** Allows students to create accounts.
- **User Login:** Provides an interface for users to access their accounts.
- **My Courses:** Provides access to courses and learning topics.
- **Learning Materials:** Provides access to notes and other educational resources.
- **Quizzes and Assignments:** Provides an interface for learning assessments.
- **Discussion Forums:** Provides a platform for student discussions.
- **About Us and Contact Us:** Provides general information about the system.

Some features are still under development and will be connected to the backend as development progresses.

## 4. Project Structure

The project is organized as follows:

```text
LMSProject/
│
├── assets/
│
├── components/
│
├── screens/
│   ├── HomeScreen.js
│   ├── LoginScreen.js
│   ├── RegisterScreen.js
│   └── InformationScreen.js
│
├── App.js
├── app.json
├── package.json
├── package-lock.json
├── .gitignore
└── README.md
```

*Note: The folder structure may vary slightly depending on the current project files.*

## 5. System Requirements

To run the application, the following software is required:

- Node.js and npm
- Visual Studio Code
- Expo Go or a compatible web browser
- XAMPP
- MySQL database

## 6. Installation and Setup

### Step 1: Open the Project

Open the LMSProject folder in Visual Studio Code.

### Step 2: Install Dependencies

Open the terminal inside the project folder and run:

```bash
npm install
```

### Step 3: Start the Application

Run:

```bash
npx expo start
```

Scan the displayed QR code using Expo Go to run the application on a mobile device.

### Step 4: Run on a Web Browser

To run the application in a browser, use:

```bash
npx expo start --web
```

## 7. Backend and Database Configuration

The application uses a PHP backend connected to a MySQL database.

The backend is hosted locally using XAMPP.

### Database Details

- Database Name: `school_lms_db`
- Database Management: phpMyAdmin
- Database Server: MySQL
- Backend Language: PHP

### Backend Setup

1. Install and open XAMPP.
2. Start Apache and MySQL.
3. Place the backend folder inside the XAMPP `htdocs` directory.
4. Import the provided database SQL file into phpMyAdmin, if supplied.
5. Configure the database connection settings in the backend.
6. Configure the mobile application's API URL to point to the backend server.

**Important:** The database must be configured on the computer running the backend. A local IP address used during development may need to be changed when running the application on another computer.

## 8. Application Status

The mobile application has been set up using React Native and Expo.

The current development work includes:

- Mobile application navigation.
- Home screen and feature sections.
- Login and registration interfaces.
- PHP and MySQL database connectivity.
- Student registration with automatically generated admission numbers.

Further development will connect the remaining learning features to the backend.

## 9. Future Improvements

Planned improvements include:

- Complete user authentication.
- Course and topic management.
- Learning material uploads and access.
- Online quizzes and assignments.
- Student assignment submissions.
- Discussion forum functionality.
- Student learning progress tracking.
- Role-based access for administrators, teachers and students.

## 10. Developer Information

**Project:** Learning Management System (LMS)  
**Application:** Mobile Application  
**Development Environment:** React Native, Expo, PHP and MySQL

---

**End of README**