<?php
require_once "api_common.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    apiRespond(405, "Only POST requests are allowed.");
}

$user = apiRequireStudent($conn);
$data = apiReadJson();
$courseId = filter_var($data["course_id"] ?? null, FILTER_VALIDATE_INT);
$classId = filter_var($data["class_id"] ?? null, FILTER_VALIDATE_INT);
if (!$courseId || !$classId) {
    apiRespond(400, "A valid class and course are required.");
}

$courseRows = apiFetchRows(
    $conn,
    "SELECT course_id, class_id, status FROM courses WHERE course_id = ? LIMIT 1",
    "i",
    $courseId
);
$studentRows = apiFetchRows(
    $conn,
    "SELECT school_level, class_id FROM students WHERE student_id = ? LIMIT 1",
    "i",
    (int)$user["linked_id"]
);
$classRows = apiFetchRows(
    $conn,
    "SELECT class_id, school_level FROM classes WHERE class_id = ? LIMIT 1",
    "i",
    $classId
);
if (!$courseRows || !$studentRows || !$classRows ||
    (int)$courseRows[0]["class_id"] !== $classId ||
    $courseRows[0]["status"] !== "Published" ||
    $studentRows[0]["school_level"] !== $classRows[0]["school_level"] ||
    ($studentRows[0]["class_id"] !== null && (int)$studentRows[0]["class_id"] !== $classId)) {
    apiRespond(403, "This course is not available to your student account.");
}

$existing = apiFetchRowsWithParams(
    $conn,
    "SELECT enrolment_id, status FROM course_enrolments WHERE student_id = ? AND course_id = ? LIMIT 1",
    "ii",
    [(int)$user["linked_id"], $courseId]
);
if ($existing && in_array($existing[0]["status"], ["Active", "Completed"], true)) {
    apiRespond(200, "You are already enrolled in this course.", ["enrolment_id" => (int)$existing[0]["enrolment_id"]]);
}

$conn->begin_transaction();
if ($studentRows[0]["class_id"] === null) {
    apiStatement(
        $conn,
        "UPDATE students SET class_id = ? WHERE student_id = ?",
        "ii",
        [$classId, (int)$user["linked_id"]]
    );
}
if ($existing) {
    apiStatement(
        $conn,
        "UPDATE course_enrolments SET status = 'Active', enrol_date = CURRENT_DATE
         WHERE enrolment_id = ?",
        "i",
        [(int)$existing[0]["enrolment_id"]]
    );
    $enrolmentId = (int)$existing[0]["enrolment_id"];
} else {
    $stmt = apiStatement(
        $conn,
        "INSERT INTO course_enrolments (course_id, student_id, enrol_date, progress_percent, status)
         VALUES (?, ?, CURRENT_DATE, 0, 'Active')",
        "ii",
        [$courseId, (int)$user["linked_id"]]
    );
    $enrolmentId = (int)$stmt->insert_id;
    $stmt->close();
}
$conn->commit();

apiRespond(200, "You have enrolled in this course.", ["enrolment_id" => $enrolmentId]);
?>
