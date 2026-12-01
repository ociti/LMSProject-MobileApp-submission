<?php
require_once "api_common.php";

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    apiRespond(405, "Only GET requests are allowed.");
}

$user = apiRequireStudent($conn);
$students = apiFetchRows(
    $conn,
    "SELECT school_level, class_id FROM students WHERE student_id = ? LIMIT 1",
    "i",
    (int)$user["linked_id"]
);
if (!$students) {
    apiRespond(403, "This account is not linked to a student profile.");
}

$student = $students[0];
$classSql = "SELECT DISTINCT cl.class_id, cl.class_name, cl.stream, cl.school_level
             FROM classes cl
             JOIN courses c ON c.class_id = cl.class_id
             WHERE c.status = 'Published' AND cl.school_level = ?";
$classValues = [$student["school_level"]];
$classTypes = "s";
if ($student["class_id"] !== null) {
    $classSql .= " AND cl.class_id = ?";
    $classTypes .= "i";
    $classValues[] = (int)$student["class_id"];
}
$classSql .= " ORDER BY cl.class_name, cl.stream";
$classes = apiFetchRowsWithParams($conn, $classSql, $classTypes, $classValues);

foreach ($classes as &$schoolClass) {
    $schoolClass["class_id"] = (int)$schoolClass["class_id"];
    $schoolClass["subjects"] = apiFetchRows(
        $conn,
        "SELECT DISTINCT sb.subject_id, sb.subject_name
         FROM courses c
         JOIN subjects sb ON sb.subject_id = c.subject_id
         WHERE c.class_id = ? AND c.status = 'Published'
         ORDER BY sb.subject_name",
        "i",
        $schoolClass["class_id"]
    );
    foreach ($schoolClass["subjects"] as &$subject) {
        $subject["subject_id"] = (int)$subject["subject_id"];
    }
    unset($subject);
}
unset($schoolClass);

apiRespond(200, "Course classes loaded.", ["classes" => $classes]);
?>
