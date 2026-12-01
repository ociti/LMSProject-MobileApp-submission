<?php
require_once "api_common.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    apiRespond(405, "Only POST requests are allowed.");
}

$user = apiRequireStudent($conn);
$data = apiReadJson();
$quizId = filter_var($data["quiz_id"] ?? null, FILTER_VALIDATE_INT);
if (!$quizId) {
    apiRespond(400, "A valid quiz is required.");
}

$conn->begin_transaction();
$quizzes = apiFetchRows(
    $conn,
    "SELECT q.quiz_id, q.course_id, q.duration_minutes, q.attempts_allowed,
            (q.open_time IS NULL OR q.open_time <= NOW()) AS is_open,
            (q.close_time IS NULL OR q.close_time >= NOW()) AS is_within_window
     FROM quizzes q WHERE q.quiz_id = ? LIMIT 1 FOR UPDATE",
    "i",
    $quizId
);
if (!$quizzes || !apiCanAccessCourse($conn, $user, $quizzes[0]["course_id"])) {
    apiRespond(404, "Quiz not found or not available to this account.");
}
$quiz = $quizzes[0];
if (!(int)$quiz["is_open"] || !(int)$quiz["is_within_window"]) {
    apiRespond(403, "This quiz is not currently open.");
}

$attempts = apiFetchRowsWithParams(
    $conn,
    "SELECT attempt_id, attempt_no, status
     FROM quiz_attempts WHERE quiz_id = ? AND student_id = ?
     ORDER BY attempt_no DESC, attempt_id DESC",
    "ii",
    [$quizId, (int)$user["linked_id"]]
);
foreach ($attempts as $existingAttempt) {
    if ($existingAttempt["status"] === "In Progress") {
        $conn->commit();
        apiRespond(200, "Your quiz attempt is ready.", [
            "attempt_id" => (int)$existingAttempt["attempt_id"],
            "attempt_no" => (int)$existingAttempt["attempt_no"],
            "duration_minutes" => $quiz["duration_minutes"] === null ? null : (int)$quiz["duration_minutes"]
        ]);
    }
}
if (count($attempts) >= (int)$quiz["attempts_allowed"]) {
    $conn->rollback();
    apiRespond(409, "You have used all allowed attempts for this quiz.");
}

$attemptNo = count($attempts) + 1;
$stmt = apiStatement(
    $conn,
    "INSERT INTO quiz_attempts (quiz_id, student_id, attempt_no, started_at, status)
     VALUES (?, ?, ?, CURRENT_TIMESTAMP, 'In Progress')",
    "iii",
    [$quizId, (int)$user["linked_id"], $attemptNo]
);
$attemptId = (int)$stmt->insert_id;
$stmt->close();
$conn->commit();

apiRespond(200, "Quiz attempt started.", [
    "attempt_id" => $attemptId,
    "attempt_no" => $attemptNo,
    "duration_minutes" => $quiz["duration_minutes"] === null ? null : (int)$quiz["duration_minutes"]
]);
?>
