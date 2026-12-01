<?php
require_once "api_common.php";

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    apiRespond(405, "Only GET requests are allowed.");
}
apiRequireAdmin($conn);
$studentId = filter_var($_GET["student_id"] ?? null, FILTER_VALIDATE_INT);
if (!$studentId) {
    apiRespond(400, "A valid student is required.");
}
$students = apiFetchRows(
    $conn,
    "SELECT school_level FROM students WHERE student_id = ? LIMIT 1",
    "i",
    $studentId
);
if (!$students) {
    apiRespond(404, "Student not found.");
}
$classes = apiFetchRows(
    $conn,
    "SELECT class_id, class_name, stream, school_level
     FROM classes WHERE school_level = ?
     ORDER BY class_name, stream",
    "s",
    $students[0]["school_level"]
);
foreach ($classes as &$schoolClass) {
    $schoolClass["class_id"] = (int)$schoolClass["class_id"];
}
unset($schoolClass);
apiRespond(200, "Available classes loaded.", ["classes" => $classes]);
?>
