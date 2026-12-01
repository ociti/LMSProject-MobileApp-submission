<?php
require_once "api_common.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    apiRespond(405, "Only POST requests are allowed.");
}
$user = apiRequireTeacher($conn);
$data = apiReadJson();
$title = trim((string)($data["course_title"] ?? ""));
$code = strtoupper(trim((string)($data["course_code"] ?? "")));
$description = trim((string)($data["description"] ?? ""));
$classId = filter_var($data["class_id"] ?? null, FILTER_VALIDATE_INT);
$subjectId = filter_var($data["subject_id"] ?? null, FILTER_VALIDATE_INT);
$termId = filter_var($data["term_id"] ?? null, FILTER_VALIDATE_INT);
$status = (string)($data["status"] ?? "Published");

if ($title === "" || strlen($title) > 120 ||
    !preg_match('/^[A-Z0-9_-]{1,20}$/', $code) ||
    strlen($description) > 65535 ||
    !$classId || !$subjectId || !$termId ||
    !in_array($status, ["Draft", "Published"], true)) {
    apiRespond(400, "Enter a valid course title, code, class, subject, term, and course status.");
}

$staff = apiFetchRows(
    $conn,
    "SELECT staff_id FROM staff
     WHERE staff_id = ? AND staff_type = 'Teaching' AND status = 'Active'
     LIMIT 1",
    "i",
    (int)$user["linked_id"]
);
if (!$staff) {
    apiRespond(403, "An active teaching staff profile is required to add courses.");
}

$options = apiFetchRowsWithParams(
    $conn,
    "SELECT cl.school_level AS class_level, sb.school_level AS subject_level
     FROM classes cl
     JOIN subjects sb ON sb.subject_id = ?
     JOIN terms t ON t.term_id = ?
     WHERE cl.class_id = ? LIMIT 1",
    "iii",
    [$subjectId, $termId, $classId]
);
if (!$options) {
    apiRespond(400, "Choose an existing class, subject, and academic term.");
}
if ($options[0]["class_level"] !== $options[0]["subject_level"]) {
    apiRespond(400, "The selected subject is not available for this class level.");
}
$duplicates = apiFetchRowsWithParams(
    $conn,
    "SELECT course_id FROM courses WHERE course_code = ? LIMIT 1",
    "s",
    [$code]
);
if ($duplicates) {
    apiRespond(409, "That course code is already in use.");
}

$stmt = apiStatement(
    $conn,
    "INSERT INTO courses
     (course_code, course_title, subject_id, class_id, term_id, teacher_id, description, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    "ssiiiiss",
    [
        $code,
        $title,
        $subjectId,
        $classId,
        $termId,
        (int)$user["linked_id"],
        $description === "" ? null : $description,
        $status
    ]
);
$courseId = (int)$stmt->insert_id;
$stmt->close();

apiRespond(201, "Course added successfully.", ["course_id" => $courseId]);
?>
