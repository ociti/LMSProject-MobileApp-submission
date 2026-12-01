<?php
require_once "api_common.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    apiRespond(405, "Only POST requests are allowed.");
}
$user = apiRequireTeacher($conn);
$data = apiReadJson();
$courseId = filter_var($data["course_id"] ?? null, FILTER_VALIDATE_INT);
$title = trim((string)($data["title"] ?? ""));
$instructions = trim((string)($data["instructions"] ?? ""));
$dueDate = trim((string)($data["due_date"] ?? ""));
$maxScore = filter_var($data["max_score"] ?? 100, FILTER_VALIDATE_FLOAT);
$allowLate = filter_var($data["allow_late"] ?? false, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);

if (!$courseId || $title === "" || strlen($title) > 120 || strlen($instructions) > 65535 ||
    !$maxScore || $maxScore < 0.01 || $maxScore > 999.99 || $allowLate === null ||
    !preg_match('/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/', $dueDate) ||
    strtotime($dueDate) === false) {
    apiRespond(400, "Enter a valid course, title, due date, and maximum score.");
}
$courses = apiFetchRowsWithParams(
    $conn,
    "SELECT course_id FROM courses
     WHERE course_id = ? AND teacher_id = ? AND status = 'Published' LIMIT 1",
    "ii",
    [$courseId, (int)$user["linked_id"]]
);
if (!$courses) {
    apiRespond(403, "You can only create assignments for your published courses.");
}
$date = date("Y-m-d H:i:s", strtotime($dueDate));
$stmt = apiStatement(
    $conn,
    "INSERT INTO online_assignments
     (course_id, title, instructions, due_date, max_score, allow_late)
     VALUES (?, ?, ?, ?, ?, ?)",
    "isssdi",
    [$courseId, $title, $instructions === "" ? null : $instructions, $date, (float)$maxScore, $allowLate ? 1 : 0]
);
$assignmentId = (int)$stmt->insert_id;
$stmt->close();
apiRespond(201, "Assignment created.", ["assignment_id" => $assignmentId]);
?>
