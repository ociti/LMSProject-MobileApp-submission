# My LMS

My LMS is a mobile-first school learning management system. The app is built with
Expo and React Native, and uses a PHP API hosted by XAMPP with a MariaDB
database. It provides separate workflows for students, teaching staff, and
administrators.

> **Backend note:** The React Native app is in this project folder. Its PHP API
> is currently deployed separately at `C:\xampp\htdocs\lms_backend`; the PHP
> files are not included in this repository. A fresh setup needs the API files
> deployed in XAMPP as well as the app and database.

## Features

### Students

- Register and sign in.
- View enrolled courses, progress, course details, topics, and learning
  resources.
- Browse and enrol in available courses.
- View assignments and take online quizzes.
- Read and post in course discussion forums.
- View and update account details and password.

### Teaching staff

- View a teaching dashboard with assigned classes, courses, students, quizzes,
  assignments, and recent quiz results.
- Add courses to an existing class, subject, and academic term.
- Create assignments and quizzes for published courses.
- Review quiz marks and use course discussion forums.

Course creation and other teaching tools require an active teaching staff
profile. The selected class, subject, and academic term must already exist in
the database.

### Administrators

- View and manage student and staff accounts.
- Manage academic setup, including classes, subjects, courses, and terms.
- Enrol and remove students from courses.
- Change account status.

## Technology

- Expo SDK 58 and React Native 0.88
- React Navigation native stack
- PHP 8 API running on Apache
- MariaDB (the supplied database dump was exported from MariaDB 10.4)
- PHP session cookies for authenticated API requests

## Project layout

```text
LMSProject/
├── App.js                       # Navigation stack and authentication provider
├── app.json                     # Expo app and platform settings
├── components/
│   ├── DashboardShell.js        # Shared dashboard layout and logout controls
│   ├── LmsUI.js                 # Shared buttons, cards, and status components
│   └── lmsTheme.js              # Shared UI colors and role palettes
├── screens/
│   ├── HomeScreen.js
│   ├── LoginScreen.js
│   ├── RegisterScreen.js
│   ├── InformationScreen.js
│   ├── AdminDashboardScreen.js
│   ├── TeacherDashboardScreen.js
│   ├── StaffWorkspaceScreen.js
│   ├── StudentDashboardScreen.js
│   ├── StudentCourseScreens.js
│   ├── StudentActivityScreens.js
│   └── StudentScreens.js         # Re-exports student course/activity screens
├── services/
│   ├── AuthContext.js           # Signed-in user state
│   └── lmsApi.js                # HTTP client and API base URL
└── assets/                      # App icons and splash assets
```

The app uses React Navigation (not Expo Router). `AuthContext` holds the
currently signed-in user in app memory; PHP session cookies authenticate API
requests.

## Requirements

- Node.js and npm
- XAMPP with Apache, PHP, and MariaDB/MySQL
- A phone with Expo Go for LAN development, or an Android emulator
- The project database dump: `..\school_lms_db.sql` (currently located in the
  parent `ReactPro` folder)

## Set up the database

The database dump is named `school_lms_db.sql` and contains the schema and sample
records. It defines the `school_lms_db` database tables but does not create the
database itself.

1. Start **Apache** and **MySQL** in the XAMPP Control Panel.
2. Open `http://localhost/phpmyadmin`.
3. Create a database named `school_lms_db` using the `utf8mb4` character set.
4. Select that database, choose **Import**, and import
   `C:\Users\WOKOZPRO\Desktop\ReactPro\school_lms_db.sql`.
5. Confirm that tables such as `users`, `students`, `staff`, `classes`,
   `courses`, `course_enrolments`, `online_assignments`, `quizzes`, and
   `discussion_forums` are present.

The schema includes 21 tables:
`assignment_submissions`, `attempt_answers`, `audit_log`, `classes`, `courses`,
`course_enrolments`, `discussion_forums`, `forum_posts`, `online_assignments`,
`question_options`, `quizzes`, `quiz_attempts`, `quiz_questions`, `resources`,
`resource_access`, `staff`, `students`, `subjects`, `terms`, `topics`, and
`users`.

The dump includes sample data. Treat it as sensitive and avoid publishing it or
any database credentials.

## Set up the PHP API in XAMPP

1. Place the API PHP files in:

   ```text
   C:\xampp\htdocs\lms_backend
   ```

   The deployed API includes shared files such as `api_common.php` and
   `db_connect.php`, plus endpoints for login, student courses, staff tools,
   administration, quizzes, and forums.

2. Configure `db_connect.php` to use the local database:

   - Host: `localhost`
   - Database: `school_lms_db`
   - Username and password: the credentials configured for your local MariaDB
     installation

   Do not publish database credentials or commit them to source control.

3. Confirm Apache and MySQL are running. Open
   `http://localhost/lms_backend/test_connection.php` to check the API/database
   connection.

The mobile app sends authenticated requests with cookies. Keep PHP sessions
enabled in the XAMPP PHP configuration.

## Run the app

From PowerShell:

```powershell
Set-Location C:\Users\WOKOZPRO\Desktop\ReactPro\LMSProject
npm.cmd install
npm.cmd start
```

Expo starts Metro and displays a QR code. Install Expo Go on the phone and scan
the code. The phone and computer must be on the same Wi-Fi network. The project
also has these npm scripts:

```powershell
npm.cmd run android
npm.cmd run ios
npm.cmd run web
```

For an Android production-style JavaScript bundle check:

```powershell
npx expo export --platform android
```

## LAN API configuration

The API base URL is defined in
[`services/lmsApi.js`](./services/lmsApi.js). For native iOS and Android clients,
it currently uses:

```text
http://172.31.214.213/lms_backend
```

If the computer's LAN IP changes, update the native `API_HOST` in that file to
the current IPv4 address. Obtain it with `ipconfig`. For web, the client uses
the browser's hostname.

For phone access, make sure:

- The phone and computer are connected to the same network.
- Apache is running and reachable on the computer's LAN address (HTTP port 80).
- Windows Firewall allows inbound connections to Apache on the private network.
- The Expo development server is reachable from the phone (Metro normally uses
  port 8081).

The app uses plain HTTP for local development (`usesCleartextTraffic` is enabled
in `app.json`). Use HTTPS and a production-ready server configuration before
deploying outside a trusted development network.

## API overview

The client calls PHP endpoints under `/lms_backend`. The main endpoint groups
are:

| Area | Endpoints |
| --- | --- |
| Authentication and account | `login.php`, `register.php`, `logout.php`, `account_profile.php`, `update_profile.php`, `change_password.php`, `test_connection.php` |
| Student courses and learning | `my_courses.php`, `browse_courses.php`, `available_courses.php`, `course_details.php`, `enrol_course.php` |
| Assignments and quizzes | `assignments.php`, `quizzes.php`, `quiz_questions.php`, `start_quiz.php`, `submit_quiz.php` |
| Forums | `forums.php`, `forum_posts.php`, `post_forum_message.php` |
| Staff tools | `staff_dashboard.php`, `staff_course_options.php`, `staff_create_course.php`, `staff_create_assignment.php`, `staff_create_quiz.php` |
| Administration | `admin_students.php`, `admin_staff.php`, `admin_enrolments.php`, `admin_academic_data.php`, `admin_enrolment_classes.php`, `admin_available_courses.php`, `admin_manage_academic.php`, `admin_set_account_status.php`, `admin_create_staff.php`, `admin_enrol_student.php`, `admin_deenrol_student.php` |

`api_common.php` contains shared response, database, session, and authorization
helpers. Authenticated endpoints should use the current PHP session instead of
trusting a user ID supplied by the app.

## Troubleshooting

### “Cannot reach the LMS server” on a phone

1. Check that Apache is running in XAMPP.
2. Confirm the phone and computer are on the same Wi-Fi network.
3. Check the computer's current IPv4 address with `ipconfig`; update
   `API_HOST` in `services/lmsApi.js` if it differs from the configured address.
4. Confirm `http://<PC-IP>/lms_backend/test_connection.php` opens from the phone's
   browser.
5. Allow Apache through Windows Firewall on the private network.

### HTTP 404 from an API request

Check that the requested PHP endpoint exists in
`C:\xampp\htdocs\lms_backend` and that the client calls the correct endpoint
name. The client adds `.php` to endpoint names automatically.

### Login works but a screen reports an access error

Check the account's role and linked student/staff record in the database.
Student-only course screens require a student account. Staff course creation
requires an active teaching staff profile and configured classes, subjects, and
terms.

### Course options are empty

The staff course form loads its choices from the existing `classes`, `subjects`,
and `terms` tables. Configure those records from the administrator tools before
adding courses.

## Development checks

`package.json` currently defines start, Android, iOS, and web scripts, but no
dedicated test, lint, or type-check scripts. A useful app bundle check is
`npx expo export --platform android`. PHP files can be syntax checked with:

```powershell
Get-ChildItem C:\xampp\htdocs\lms_backend -Filter *.php |
  ForEach-Object { C:\xampp\php\php.exe -l $_.FullName }
```

## Project files outside the app folder

- Database dump: `C:\Users\WOKOZPRO\Desktop\ReactPro\school_lms_db.sql`
- Live XAMPP API: `C:\xampp\htdocs\lms_backend`

The `.expo` directory is generated by Expo and contains machine-specific
development data; it is not the project documentation or a replacement for
this root README.
