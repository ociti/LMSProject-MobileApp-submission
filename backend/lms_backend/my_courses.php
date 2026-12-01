<?php
require_once "api_common.php";

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    apiRespond(405, "Only GET requests are allowed.");
}

$user = apiRequireUser($conn);

if ($user["role"] !== "Student") {
    apiRespond(403, "This account cannot access student courses.");
}

$studentId = (int)$user["linked_id"];

if ($studentId < 1) {
    apiRespond(200, "Courses loaded.", ["courses" => []]);
}

$courses = apiFetchRows(
    $conn,
    "SELECT c.course_id, c.course_code, c.course_title,
            sb.subject_name, cl.class_name, cl.stream,
            t.academic_year, t.term_name,
            e.status AS enrolment_status, e.progress_percent
     FROM course_enrolments e
     JOIN courses c ON c.course_id = e.course_id
     JOIN subjects sb ON sb.subject_id = c.subject_id
     JOIN classes cl ON cl.class_id = c.class_id
     JOIN terms t ON t.term_id = c.term_id
     WHERE e.student_id = ?
       AND e.status IN ('Active', 'Completed')
       AND c.status = 'Published'
     ORDER BY t.is_current DESC, t.academic_year DESC, c.course_title",
    "i",
    $studentId
);

apiRespond(200, "Courses loaded.", ["courses" => $courses]);
?>
