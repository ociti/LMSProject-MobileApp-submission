<?php
require_once "api_common.php";

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    apiRespond(405, "Only GET requests are allowed.");
}
apiRequireAdmin($conn);

$students = apiFetchRows(
    $conn,
    "SELECT s.student_id, s.admission_no, s.first_name, s.last_name, s.date_of_birth,
            s.gender, s.school_level, s.class_id, s.status AS student_status,
            u.user_id, u.username, u.is_active AS account_is_active
     FROM students s
     LEFT JOIN users u ON u.linked_id = s.student_id AND u.role = 'Student'
     ORDER BY s.last_name, s.first_name, s.student_id"
);
foreach ($students as &$student) {
    $student["student_id"] = (int)$student["student_id"];
    $student["class_id"] = $student["class_id"] === null ? null : (int)$student["class_id"];
    $student["user_id"] = $student["user_id"] === null ? null : (int)$student["user_id"];
    $student["account_is_active"] = $student["account_is_active"] === null ? 0 : (int)$student["account_is_active"];
}
unset($student);
apiRespond(200, "Students loaded.", ["students" => $students]);
?>
