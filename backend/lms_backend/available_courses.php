<?php
require_once "api_common.php";

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    apiRespond(405, "Only GET requests are allowed.");
}

$user = apiRequireStudent($conn);
$classId = filter_var($_GET["class_id"] ?? null, FILTER_VALIDATE_INT);
$subjectId = filter_var($_GET["subject_id"] ?? null, FILTER_VALIDATE_INT);
if (!$classId || !$subjectId) {
    apiRespond(400, "A valid class and subject are required.");
}

$students = apiFetchRows(
    $conn,
    "SELECT school_level, class_id FROM students WHERE student_id = ? LIMIT 1",
    "i",
    (int)$user["linked_id"]
);
$classes = apiFetchRows(
    $conn,
    "SELECT class_id, school_level FROM classes WHERE class_id = ? LIMIT 1",
    "i",
    $classId
);
if (!$students || !$classes ||
    $students[0]["school_level"] !== $classes[0]["school_level"] ||
    ($students[0]["class_id"] !== null && (int)$students[0]["class_id"] !== $classId)) {
    apiRespond(403, "This class is not available to your student account.");
}

$courses = apiFetchRowsWithParams(
    $conn,
    "SELECT c.course_id, c.course_code, c.course_title, c.description,
            sb.subject_name,
            EXISTS(
                SELECT 1 FROM course_enrolments e
                WHERE e.course_id = c.course_id AND e.student_id = ?
                  AND e.status IN ('Active', 'Completed')
            ) AS is_enrolled
     FROM courses c
     JOIN subjects sb ON sb.subject_id = c.subject_id
     WHERE c.class_id = ? AND c.subject_id = ? AND c.status = 'Published'
     ORDER BY c.course_title",
    "iii",
    [(int)$user["linked_id"], $classId, $subjectId]
);
foreach ($courses as &$course) {
    $course["course_id"] = (int)$course["course_id"];
    $course["is_enrolled"] = (int)$course["is_enrolled"];
}
unset($course);

apiRespond(200, "Available courses loaded.", ["courses" => $courses]);
?>
