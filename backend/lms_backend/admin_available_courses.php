<?php
require_once "api_common.php";

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    apiRespond(405, "Only GET requests are allowed.");
}
apiRequireAdmin($conn);
$studentId = filter_var($_GET["student_id"] ?? null, FILTER_VALIDATE_INT);
$classId = filter_var($_GET["class_id"] ?? null, FILTER_VALIDATE_INT);
if (!$studentId || !$classId) {
    apiRespond(400, "A valid student and class are required.");
}
$students = apiFetchRows(
    $conn,
    "SELECT school_level FROM students WHERE student_id = ? LIMIT 1",
    "i",
    $studentId
);
$classes = apiFetchRows(
    $conn,
    "SELECT school_level FROM classes WHERE class_id = ? LIMIT 1",
    "i",
    $classId
);
if (!$students || !$classes || $students[0]["school_level"] !== $classes[0]["school_level"]) {
    apiRespond(403, "The selected class is not available for this student.");
}
$courses = apiFetchRowsWithParams(
    $conn,
    "SELECT c.course_id, c.course_title, c.course_code, sb.subject_name,
            EXISTS(
                SELECT 1 FROM course_enrolments e
                WHERE e.course_id = c.course_id AND e.student_id = ?
                  AND e.status IN ('Active', 'Completed')
            ) AS is_enrolled
     FROM courses c
     JOIN subjects sb ON sb.subject_id = c.subject_id
     WHERE c.class_id = ? AND c.status = 'Published'
     ORDER BY sb.subject_name, c.course_title",
    "ii",
    [$studentId, $classId]
);
foreach ($courses as &$course) {
    $course["course_id"] = (int)$course["course_id"];
    $course["is_enrolled"] = (int)$course["is_enrolled"];
}
unset($course);
apiRespond(200, "Available courses loaded.", ["courses" => $courses]);
?>
