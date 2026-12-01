<?php
require_once "api_common.php";

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    apiRespond(405, "Only GET requests are allowed.");
}
$user = apiRequireTeacher($conn);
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

$classes = apiFetchRows(
    $conn,
    "SELECT class_id, class_name, stream, school_level
     FROM classes ORDER BY school_level, class_name, stream"
);
$subjects = apiFetchRows(
    $conn,
    "SELECT subject_id, subject_name, subject_code, school_level
     FROM subjects ORDER BY school_level, subject_name"
);
$terms = apiFetchRows(
    $conn,
    "SELECT term_id, term_name, academic_year, is_current
     FROM terms ORDER BY is_current DESC, academic_year DESC, term_id DESC"
);
foreach ($classes as &$schoolClass) {
    $schoolClass["class_id"] = (int)$schoolClass["class_id"];
}
unset($schoolClass);
foreach ($subjects as &$subject) {
    $subject["subject_id"] = (int)$subject["subject_id"];
}
unset($subject);
foreach ($terms as &$term) {
    $term["term_id"] = (int)$term["term_id"];
    $term["is_current"] = (int)$term["is_current"];
}
unset($term);

apiRespond(200, "Course setup options loaded.", [
    "classes" => $classes,
    "subjects" => $subjects,
    "terms" => $terms
]);
?>
