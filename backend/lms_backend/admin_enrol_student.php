<?php
require_once "api_common.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    apiRespond(405, "Only POST requests are allowed.");
}
apiRequireAdmin($conn);
$data = apiReadJson();
$studentId = filter_var($data["student_id"] ?? null, FILTER_VALIDATE_INT);
$classId = filter_var($data["class_id"] ?? null, FILTER_VALIDATE_INT);
$courseId = filter_var($data["course_id"] ?? null, FILTER_VALIDATE_INT);
if (!$studentId || !$classId || !$courseId) {
    apiRespond(400, "Select a student, class, and course.");
}

$records = apiFetchRowsWithParams(
    $conn,
    "SELECT s.school_level AS student_level, cl.school_level AS class_level,
            c.class_id AS course_class_id, c.status AS course_status
     FROM students s
     JOIN classes cl ON cl.class_id = ?
     JOIN courses c ON c.course_id = ?
     WHERE s.student_id = ? LIMIT 1",
    "iii",
    [$classId, $courseId, $studentId]
);
if (!$records) {
    apiRespond(404, "Student, class, or course not found.");
}
$record = $records[0];
if ($record["student_level"] !== $record["class_level"] ||
    (int)$record["course_class_id"] !== $classId ||
    $record["course_status"] !== "Published") {
    apiRespond(400, "The selected course is not published for the student's class level.");
}

$existing = apiFetchRowsWithParams(
    $conn,
    "SELECT enrolment_id, status FROM course_enrolments WHERE student_id = ? AND course_id = ? LIMIT 1",
    "ii",
    [$studentId, $courseId]
);
if ($existing && in_array($existing[0]["status"], ["Active", "Completed"], true)) {
    apiRespond(409, "This student is already enrolled in the selected course.");
}

$conn->begin_transaction();
apiStatement($conn, "UPDATE students SET class_id = ? WHERE student_id = ?", "ii", [$classId, $studentId])->close();
if ($existing) {
    apiStatement(
        $conn,
        "UPDATE course_enrolments SET status = 'Active', enrol_date = CURRENT_DATE
         WHERE enrolment_id = ?",
        "i",
        [(int)$existing[0]["enrolment_id"]]
    )->close();
} else {
    apiStatement(
        $conn,
        "INSERT INTO course_enrolments (course_id, student_id, enrol_date, progress_percent, status)
         VALUES (?, ?, CURRENT_DATE, 0, 'Active')",
        "ii",
        [$courseId, $studentId]
    )->close();
}
$conn->commit();
apiRespond(200, "Student enrolled in the selected course.");
?>
