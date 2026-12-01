<?php
require_once "api_common.php";

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    apiRespond(405, "Only GET requests are allowed.");
}
apiRequireAdmin($conn);

$enrolments = apiFetchRows(
    $conn,
    "SELECT e.enrolment_id, e.student_id, e.course_id, e.enrol_date,
            e.progress_percent, e.status AS enrolment_status,
            s.admission_no, s.first_name, s.last_name, u.username,
            c.course_title, c.course_code, c.term_id, sb.subject_name,
            cl.class_name, cl.stream, t.term_name, t.academic_year,
            CONCAT_WS(' ', teacher.first_name, teacher.last_name) AS teacher_name
     FROM course_enrolments e
     JOIN students s ON s.student_id = e.student_id
     LEFT JOIN users u ON u.linked_id = s.student_id AND u.role = 'Student'
     JOIN courses c ON c.course_id = e.course_id
     JOIN subjects sb ON sb.subject_id = c.subject_id
     JOIN classes cl ON cl.class_id = c.class_id
     JOIN terms t ON t.term_id = c.term_id
     LEFT JOIN staff teacher ON teacher.staff_id = c.teacher_id
     ORDER BY t.academic_year DESC, t.term_id DESC, s.last_name, s.first_name"
);
foreach ($enrolments as &$item) {
    $item["enrolment_id"] = (int)$item["enrolment_id"];
    $item["student_id"] = (int)$item["student_id"];
    $item["course_id"] = (int)$item["course_id"];
    $item["term_id"] = (int)$item["term_id"];
    $item["progress_percent"] = (float)$item["progress_percent"];
}
unset($item);
apiRespond(200, "Enrolments loaded.", ["enrolments" => $enrolments]);
?>
