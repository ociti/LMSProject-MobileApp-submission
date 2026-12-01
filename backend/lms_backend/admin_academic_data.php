<?php
require_once "api_common.php";

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    apiRespond(405, "Only GET requests are allowed.");
}
apiRequireAdmin($conn);

$staff = apiFetchRows(
    $conn,
    "SELECT staff_id, first_name, last_name
     FROM staff WHERE staff_type = 'Teaching' AND status = 'Active'
     ORDER BY last_name, first_name"
);
$courses = apiFetchRows(
    $conn,
    "SELECT c.course_id, c.course_code, c.course_title, c.description,
            c.class_id, c.subject_id, c.term_id, c.teacher_id, c.status AS course_status,
            cl.class_name, cl.stream, sb.subject_name, t.term_name, t.academic_year
     FROM courses c
     JOIN classes cl ON cl.class_id = c.class_id
     JOIN subjects sb ON sb.subject_id = c.subject_id
     JOIN terms t ON t.term_id = c.term_id
     ORDER BY c.course_title"
);
$classes = apiFetchRows(
    $conn,
    "SELECT class_id, class_name, school_level, stream, class_teacher_id, capacity
     FROM classes ORDER BY school_level, class_name, stream"
);
$subjects = apiFetchRows(
    $conn,
    "SELECT subject_id, subject_code, subject_name, school_level, is_core
     FROM subjects ORDER BY school_level, subject_name"
);
$terms = apiFetchRows(
    $conn,
    "SELECT term_id, academic_year, term_name, start_date, end_date, is_current
     FROM terms ORDER BY academic_year DESC, term_id DESC"
);

foreach ($staff as &$member) {
    $member["staff_id"] = (int)$member["staff_id"];
}
unset($member);
foreach ($courses as &$course) {
    foreach (["course_id", "class_id", "subject_id", "term_id", "teacher_id"] as $field) {
        $course[$field] = $course[$field] === null ? null : (int)$course[$field];
    }
}
unset($course);
foreach ($classes as &$schoolClass) {
    foreach (["class_id", "class_teacher_id", "capacity"] as $field) {
        $schoolClass[$field] = $schoolClass[$field] === null ? null : (int)$schoolClass[$field];
    }
}
unset($schoolClass);
foreach ($subjects as &$subject) {
    $subject["subject_id"] = (int)$subject["subject_id"];
    $subject["is_core"] = (int)$subject["is_core"];
}
unset($subject);
foreach ($terms as &$term) {
    $term["term_id"] = (int)$term["term_id"];
    $term["is_current"] = (int)$term["is_current"];
}
unset($term);

apiRespond(200, "Academic data loaded.", [
    "staff" => $staff,
    "courses" => $courses,
    "classes" => $classes,
    "subjects" => $subjects,
    "terms" => $terms,
    "term_dates_supported" => true
]);
?>
