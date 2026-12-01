<?php
require_once "api_common.php";

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    apiRespond(405, "Only GET requests are allowed.");
}

$user = apiRequireStudent($conn);
$quizId = filter_var($_GET["quiz_id"] ?? null, FILTER_VALIDATE_INT);
if (!$quizId) {
    apiRespond(400, "A valid quiz is required.");
}
$quizzes = apiFetchRows(
    $conn,
    "SELECT q.quiz_id, q.course_id, q.title, q.total_marks, q.open_time,
            q.close_time, q.duration_minutes, q.attempts_allowed,
            (q.open_time IS NULL OR q.open_time <= NOW()) AS is_open,
            (q.close_time IS NULL OR q.close_time >= NOW()) AS is_within_window
     FROM quizzes q WHERE q.quiz_id = ? LIMIT 1",
    "i",
    $quizId
);
if (!$quizzes || !apiCanAccessCourse($conn, $user, $quizzes[0]["course_id"])) {
    apiRespond(404, "Quiz not found or not available to this account.");
}
if (!(int)$quizzes[0]["is_open"] || !(int)$quizzes[0]["is_within_window"]) {
    apiRespond(403, "This quiz is not currently open.");
}

$questions = apiFetchRows(
    $conn,
    "SELECT question_id, question_text, question_type, marks, sequence_no
     FROM quiz_questions WHERE quiz_id = ? ORDER BY sequence_no, question_id",
    "i",
    $quizId
);
foreach ($questions as &$question) {
    $question["question_id"] = (int)$question["question_id"];
    $question["marks"] = (float)$question["marks"];
    $question["options"] = apiFetchRows(
        $conn,
        "SELECT option_id, option_text FROM question_options
         WHERE question_id = ? ORDER BY option_id",
        "i",
        $question["question_id"]
    );
    foreach ($question["options"] as &$option) {
        $option["option_id"] = (int)$option["option_id"];
    }
    unset($option);
}
unset($question);

apiRespond(200, "Quiz questions loaded.", [
    "quiz" => $quizzes[0],
    "questions" => $questions
]);
?>
