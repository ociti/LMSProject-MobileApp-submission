<?php
require_once "api_common.php";

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    apiRespond(405, "Only GET requests are allowed.");
}

$user = apiRequireStudent($conn);
$assignments = apiFetchRows(
    $conn,
    "SELECT a.assignment_id, a.course_id, a.title, a.instructions, a.due_date,
            a.max_score, a.allow_late, c.course_title,
            sub.status AS submission_status, sub.submitted_at, sub.score, sub.feedback
     FROM online_assignments a
     JOIN courses c ON c.course_id = a.course_id
     JOIN course_enrolments e ON e.course_id = c.course_id
     LEFT JOIN assignment_submissions sub
       ON sub.assignment_id = a.assignment_id AND sub.student_id = e.student_id
     WHERE e.student_id = ? AND e.status IN ('Active', 'Completed')
       AND c.status = 'Published'
     ORDER BY a.due_date, a.assignment_id",
    "i",
    (int)$user["linked_id"]
);
foreach ($assignments as &$assignment) {
    $assignment["assignment_id"] = (int)$assignment["assignment_id"];
    $assignment["course_id"] = (int)$assignment["course_id"];
    $assignment["max_score"] = (float)$assignment["max_score"];
    $assignment["allow_late"] = (int)$assignment["allow_late"];
}
unset($assignment);

apiRespond(200, "Assignments loaded.", ["assignments" => $assignments]);
?>
