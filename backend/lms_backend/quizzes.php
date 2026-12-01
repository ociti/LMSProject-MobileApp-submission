<?php
require_once "api_common.php";

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    apiRespond(405, "Only GET requests are allowed.");
}

$user = apiRequireStudent($conn);
$quizzes = apiFetchRows(
    $conn,
    "SELECT q.quiz_id, q.course_id, q.title, q.open_time, q.close_time,
            q.duration_minutes, q.total_marks, q.attempts_allowed, c.course_title
     FROM quizzes q
     JOIN courses c ON c.course_id = q.course_id
     JOIN course_enrolments e ON e.course_id = c.course_id
     WHERE e.student_id = ? AND e.status IN ('Active', 'Completed')
       AND c.status = 'Published'
     ORDER BY q.open_time IS NULL DESC, q.open_time, q.quiz_id",
    "i",
    (int)$user["linked_id"]
);
foreach ($quizzes as &$quiz) {
    $quiz["quiz_id"] = (int)$quiz["quiz_id"];
    $quiz["course_id"] = (int)$quiz["course_id"];
    $quiz["duration_minutes"] = $quiz["duration_minutes"] === null ? null : (int)$quiz["duration_minutes"];
    $quiz["total_marks"] = (float)$quiz["total_marks"];
    $quiz["attempts_allowed"] = (int)$quiz["attempts_allowed"];
}
unset($quiz);

apiRespond(200, "Quizzes loaded.", ["quizzes" => $quizzes]);
?>
