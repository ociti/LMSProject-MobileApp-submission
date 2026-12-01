<?php
session_start();
header("Content-Type: application/json; charset=utf-8");

require_once "db_connect.php";

function respond($status, $message, $extra = []) {
    http_response_code($status);
    echo json_encode(array_merge([
        "success" => $status >= 200 && $status < 300,
        "message" => $message
    ], $extra));
    exit;
}

function fetchStaffRows($conn, $sql, $staffId) {
    $stmt = $conn->prepare($sql);

    if (!$stmt) {
        error_log("LMS staff dashboard prepare error: " . $conn->error);
        respond(500, "The staff dashboard could not be loaded.");
    }

    $stmt->bind_param("i", $staffId);

    if (!$stmt->execute()) {
        error_log("LMS staff dashboard query error: " . $stmt->error);
        $stmt->close();
        respond(500, "The staff dashboard could not be loaded.");
    }

    $result = $stmt->get_result();
    if (!$result) {
        error_log("LMS staff dashboard result error: " . $stmt->error);
        $stmt->close();
        respond(500, "The staff dashboard could not be loaded.");
    }

    $rows = $result->fetch_all(MYSQLI_ASSOC);
    $stmt->close();

    return $rows;
}

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    respond(405, "Only GET requests are allowed.");
}

if (!isset($_SESSION["user_id"])) {
    respond(401, "Please sign in again.");
}

$userStmt = $conn->prepare(
    "SELECT role, linked_id
     FROM users
     WHERE user_id = ? AND is_active = 1
     LIMIT 1"
);

if (!$userStmt) {
    error_log("LMS staff dashboard auth prepare error: " . $conn->error);
    respond(500, "The staff dashboard could not be loaded.");
}

$userStmt->bind_param("i", $_SESSION["user_id"]);

if (!$userStmt->execute()) {
    error_log("LMS staff dashboard auth query error: " . $userStmt->error);
    $userStmt->close();
    respond(500, "The staff dashboard could not be loaded.");
}

$userResult = $userStmt->get_result();
$user = $userResult ? $userResult->fetch_assoc() : null;
$userStmt->close();

if (!$user || !in_array($user["role"], ["Teacher", "Head Teacher", "Staff"], true)) {
    respond(403, "This account cannot access the staff dashboard.");
}

$staffId = (int)$user["linked_id"];

if ($staffId < 1) {
    respond(403, "This account is not linked to a staff profile.");
}

$courses = fetchStaffRows(
    $conn,
    "SELECT c.course_id, c.course_code, c.course_title, c.class_id,
            c.status AS course_status, 1 AS can_manage,
            cl.class_name, cl.stream, cl.school_level, cl.capacity,
            sb.subject_name, t.academic_year, t.term_name
     FROM courses c
     JOIN classes cl ON cl.class_id = c.class_id
     JOIN subjects sb ON sb.subject_id = c.subject_id
     JOIN terms t ON t.term_id = c.term_id
     WHERE c.teacher_id = ?
     ORDER BY c.course_title",
    $staffId
);

$classes = fetchStaffRows(
    $conn,
    "SELECT DISTINCT cl.class_id, cl.class_name, cl.stream, cl.school_level, cl.capacity
     FROM courses c
     JOIN classes cl ON cl.class_id = c.class_id
     WHERE c.teacher_id = ?
     ORDER BY cl.class_name, cl.stream",
    $staffId
);

$students = fetchStaffRows(
    $conn,
    "SELECT DISTINCT s.student_id, s.admission_no, s.first_name, s.last_name,
            c.class_id, s.school_level, cl.class_name, cl.stream, u.username
     FROM course_enrolments e
     JOIN courses c ON c.course_id = e.course_id
     JOIN students s ON s.student_id = e.student_id
     JOIN classes cl ON cl.class_id = c.class_id
     LEFT JOIN users u ON u.linked_id = s.student_id AND u.role = 'Student'
     WHERE c.teacher_id = ? AND e.status = 'Active'
     ORDER BY s.last_name, s.first_name, s.student_id",
    $staffId
);
$enrolments = fetchStaffRows(
    $conn,
    "SELECT e.enrolment_id, e.enrol_date, e.progress_percent,
            e.status AS enrolment_status, s.student_id, s.admission_no,
            s.first_name, s.last_name, c.course_title, c.course_code,
            cl.class_name, cl.stream
     FROM course_enrolments e
     JOIN courses c ON c.course_id = e.course_id
     JOIN students s ON s.student_id = e.student_id
     JOIN classes cl ON cl.class_id = c.class_id
     WHERE c.teacher_id = ?
     ORDER BY e.enrol_date DESC, e.enrolment_id DESC",
    $staffId
);
$quizzes = fetchStaffRows(
    $conn,
    "SELECT q.quiz_id, q.title, q.total_marks,
            (SELECT COUNT(*) FROM quiz_questions qq WHERE qq.quiz_id = q.quiz_id) AS question_count
     FROM quizzes q
     JOIN courses c ON c.course_id = q.course_id
     WHERE c.teacher_id = ?
     ORDER BY q.title",
    $staffId
);

$assignments = fetchStaffRows(
    $conn,
    "SELECT a.assignment_id, a.title, a.due_date, a.max_score, a.allow_late, c.course_title
     FROM online_assignments a
     JOIN courses c ON c.course_id = a.course_id
     WHERE c.teacher_id = ?
     ORDER BY a.due_date",
    $staffId
);

$quizResults = fetchStaffRows(
    $conn,
    "SELECT qa.attempt_id, s.first_name, s.last_name, q.title AS quiz_title,
            qa.score, q.total_marks, qa.status AS attempt_status,
            qa.attempt_no, qa.submitted_at, c.course_title
     FROM quiz_attempts qa
     JOIN quizzes q ON q.quiz_id = qa.quiz_id
     JOIN courses c ON c.course_id = q.course_id
     JOIN students s ON s.student_id = qa.student_id
     WHERE c.teacher_id = ? AND qa.status IN ('Submitted', 'Graded')
     ORDER BY qa.submitted_at DESC, qa.attempt_id DESC
     LIMIT 10",
    $staffId
);

respond(200, "Staff dashboard loaded.", [
    "classes" => $classes,
    "courses" => $courses,
    "students" => $students,
    "enrolments" => $enrolments,
    "quizzes" => $quizzes,
    "assignments" => $assignments,
    "quiz_results" => $quizResults
]);
?>
