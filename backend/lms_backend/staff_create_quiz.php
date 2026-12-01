<?php
require_once "api_common.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    apiRespond(405, "Only POST requests are allowed.");
}
$user = apiRequireTeacher($conn);
$data = apiReadJson();
$courseId = filter_var($data["course_id"] ?? null, FILTER_VALIDATE_INT);
$title = trim((string)($data["title"] ?? ""));
$openRaw = trim((string)($data["open_time"] ?? ""));
$closeRaw = trim((string)($data["close_time"] ?? ""));
$durationRaw = trim((string)($data["duration_minutes"] ?? ""));
$attemptsAllowed = filter_var($data["attempts_allowed"] ?? 1, FILTER_VALIDATE_INT);
$questions = $data["questions"] ?? null;
$parseDate = function ($value) {
    if ($value === "") {
        return null;
    }
    if (!preg_match('/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/', $value)) {
        return false;
    }
    $timestamp = strtotime($value);
    return $timestamp === false ? false : date("Y-m-d H:i:s", $timestamp);
};
$openTime = $parseDate($openRaw);
$closeTime = $parseDate($closeRaw);
$duration = $durationRaw === "" ? null : filter_var($durationRaw, FILTER_VALIDATE_INT);

if (!$courseId || $title === "" || strlen($title) > 120 ||
    $openTime === false || $closeTime === false ||
    ($openTime !== null && $closeTime !== null && $closeTime <= $openTime) ||
    ($durationRaw !== "" && (!$duration || $duration < 1)) ||
    !$attemptsAllowed || $attemptsAllowed < 1 || $attemptsAllowed > 127 ||
    !is_array($questions) || count($questions) < 1 || count($questions) > 50) {
    apiRespond(400, "Enter a valid quiz title, schedule, duration, attempt limit, and at least one question.");
}
$courses = apiFetchRowsWithParams(
    $conn,
    "SELECT course_id FROM courses
     WHERE course_id = ? AND teacher_id = ? AND status = 'Published' LIMIT 1",
    "ii",
    [$courseId, (int)$user["linked_id"]]
);
if (!$courses) {
    apiRespond(403, "You can only create quizzes for your published courses.");
}

$totalMarks = 0.0;
$normalizedQuestions = [];
foreach ($questions as $question) {
    if (!is_array($question)) {
        apiRespond(400, "A quiz question has an invalid format.");
    }
    $questionText = trim((string)($question["question_text"] ?? ""));
    $questionType = (string)($question["question_type"] ?? "");
    $marks = filter_var($question["marks"] ?? null, FILTER_VALIDATE_FLOAT);
    $options = $question["options"] ?? null;
    if ($questionText === "" || strlen($questionText) > 65535 ||
        !in_array($questionType, ["Multiple Choice", "True or False"], true) ||
        !$marks || $marks < 0.01 || $marks > 999.99 ||
        !is_array($options) || count($options) < 2 || count($options) > 6) {
        apiRespond(400, "Each question needs text, a supported type, marks, and 2-6 answer options.");
    }
    $normalizedOptions = [];
    $correctCount = 0;
    foreach ($options as $option) {
        if (!is_array($option)) {
            apiRespond(400, "A quiz answer option has an invalid format.");
        }
        $optionText = trim((string)($option["option_text"] ?? ""));
        $isCorrect = filter_var($option["is_correct"] ?? false, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
        if ($optionText === "" || strlen($optionText) > 255 || $isCorrect === null) {
            apiRespond(400, "Each answer option must contain valid text and a correct-answer selection.");
        }
        if ($isCorrect) {
            $correctCount++;
        }
        $normalizedOptions[] = ["text" => $optionText, "correct" => $isCorrect];
    }
    if ($correctCount !== 1 || ($questionType === "True or False" && count($normalizedOptions) !== 2)) {
        apiRespond(400, "Each question must have exactly one correct answer; true/false questions need two options.");
    }
    $totalMarks += (float)$marks;
    $normalizedQuestions[] = [
        "text" => $questionText,
        "type" => $questionType,
        "marks" => (float)$marks,
        "options" => $normalizedOptions
    ];
}
if ($totalMarks > 999.99) {
    apiRespond(400, "The total quiz marks exceed the supported maximum.");
}

$conn->begin_transaction();
$quizStmt = apiStatement(
    $conn,
    "INSERT INTO quizzes
     (course_id, title, open_time, close_time, duration_minutes, total_marks, attempts_allowed)
     VALUES (?, ?, ?, ?, ?, ?, ?)",
    "isssidi",
    [$courseId, $title, $openTime, $closeTime, $duration, $totalMarks, $attemptsAllowed]
);
$quizId = (int)$quizStmt->insert_id;
$quizStmt->close();

foreach ($normalizedQuestions as $index => $question) {
    $questionStmt = apiStatement(
        $conn,
        "INSERT INTO quiz_questions (quiz_id, question_text, question_type, marks, sequence_no)
         VALUES (?, ?, ?, ?, ?)",
        "issdi",
        [$quizId, $question["text"], $question["type"], $question["marks"], $index + 1]
    );
    $questionId = (int)$questionStmt->insert_id;
    $questionStmt->close();
    foreach ($question["options"] as $option) {
        apiStatement(
            $conn,
            "INSERT INTO question_options (question_id, option_text, is_correct)
             VALUES (?, ?, ?)",
            "isi",
            [$questionId, $option["text"], $option["correct"] ? 1 : 0]
        )->close();
    }
}
$conn->commit();
apiRespond(201, "Quiz created.", ["quiz_id" => $quizId, "total_marks" => $totalMarks]);
?>
