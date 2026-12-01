<?php
require_once "api_common.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    apiRespond(405, "Only POST requests are allowed.");
}

$user = apiRequireStudent($conn);
$data = apiReadJson();
$attemptId = filter_var($data["attempt_id"] ?? null, FILTER_VALIDATE_INT);
$answers = $data["answers"] ?? null;
if (!$attemptId || !is_array($answers)) {
    apiRespond(400, "A valid attempt and answer list are required.");
}

$conn->begin_transaction();
$attempts = apiFetchRowsWithParams(
    $conn,
    "SELECT qa.attempt_id, qa.quiz_id, qa.status, q.course_id
     FROM quiz_attempts qa
     JOIN quizzes q ON q.quiz_id = qa.quiz_id
     WHERE qa.attempt_id = ? AND qa.student_id = ? LIMIT 1 FOR UPDATE",
    "ii",
    [$attemptId, (int)$user["linked_id"]]
);
if (!$attempts || !apiCanAccessCourse($conn, $user, $attempts[0]["course_id"])) {
    apiRespond(404, "Quiz attempt not found.");
}
if ($attempts[0]["status"] !== "In Progress") {
    apiRespond(409, "This quiz attempt has already been submitted.");
}

$questions = apiFetchRows(
    $conn,
    "SELECT question_id, marks FROM quiz_questions WHERE quiz_id = ? ORDER BY sequence_no, question_id",
    "i",
    (int)$attempts[0]["quiz_id"]
);
$questionMap = [];
foreach ($questions as $question) {
    $questionMap[(int)$question["question_id"]] = (float)$question["marks"];
}

$normalizedAnswers = [];
foreach ($answers as $answer) {
    if (!is_array($answer)) {
        apiRespond(400, "The answer list contains an invalid entry.");
    }
    $questionId = filter_var($answer["question_id"] ?? null, FILTER_VALIDATE_INT);
    $optionId = filter_var($answer["option_id"] ?? null, FILTER_VALIDATE_INT);
    if (!$questionId || !$optionId || !array_key_exists($questionId, $questionMap) ||
        isset($normalizedAnswers[$questionId])) {
        apiRespond(400, "The answer list contains an invalid or repeated question.");
    }
    $options = apiFetchRowsWithParams(
        $conn,
        "SELECT is_correct FROM question_options
         WHERE question_id = ? AND option_id = ? LIMIT 1",
        "ii",
        [$questionId, $optionId]
    );
    if (!$options) {
        apiRespond(400, "An answer does not belong to its question.");
    }
    $normalizedAnswers[$questionId] = [
        "option_id" => $optionId,
        "marks" => (int)$options[0]["is_correct"] === 1 ? $questionMap[$questionId] : 0.0
    ];
}

$score = array_sum(array_column($normalizedAnswers, "marks"));
apiStatement($conn, "DELETE FROM attempt_answers WHERE attempt_id = ?", "i", [$attemptId])->close();
foreach ($normalizedAnswers as $questionId => $answer) {
    apiStatement(
        $conn,
        "INSERT INTO attempt_answers (attempt_id, question_id, option_id, marks_awarded)
         VALUES (?, ?, ?, ?)",
        "iiid",
        [$attemptId, (int)$questionId, (int)$answer["option_id"], (float)$answer["marks"]]
    )->close();
}
$update = apiStatement(
    $conn,
    "UPDATE quiz_attempts SET submitted_at = CURRENT_TIMESTAMP, score = ?, status = 'Submitted'
     WHERE attempt_id = ? AND student_id = ? AND status = 'In Progress'",
    "dii",
    [$score, $attemptId, (int)$user["linked_id"]]
);
$updated = $update->affected_rows;
$update->close();
if ($updated < 1) {
    $conn->rollback();
    apiRespond(409, "This quiz attempt has already been submitted.");
}
$conn->commit();

apiRespond(200, "Quiz submitted successfully.", [
    "attempt_id" => (int)$attemptId,
    "score" => $score,
    "message" => "Your answers have been saved."
]);
?>
