<?php
require_once "api_common.php";

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    apiRespond(405, "Only GET requests are allowed.");
}

$user = apiRequireUser($conn);
$courseId = null;

if (isset($_GET["course_id"])) {
    $courseId = filter_var($_GET["course_id"], FILTER_VALIDATE_INT);
    if ($courseId === false || $courseId < 1) {
        apiRespond(400, "Invalid course.");
    }
}

$where = ["1 = 1"];
$types = null;
$value = null;
$linkedId = (int)$user["linked_id"];

if ($user["role"] === "Student") {
    if ($linkedId < 1) {
        apiRespond(200, "Forums loaded.", ["forums" => []]);
    }
    $where[] = "EXISTS (
        SELECT 1 FROM course_enrolments e
        WHERE e.course_id = f.course_id AND e.student_id = ?
          AND e.status IN ('Active', 'Completed')
    )";
    $types = "i";
    $value = $linkedId;
} elseif (in_array($user["role"], ["Teacher", "Head Teacher", "Staff"], true)) {
    if ($linkedId < 1) {
        apiRespond(403, "This account is not linked to a staff profile.");
    }
    $where[] = "c.teacher_id = ?";
    $types = "i";
    $value = $linkedId;
} elseif ($user["role"] !== "Administrator") {
    apiRespond(403, "This account cannot access discussion forums.");
}

if ($courseId !== null) {
    $where[] = "f.course_id = " . (int)$courseId;
}

$forums = apiFetchRows(
    $conn,
    "SELECT f.thread_id, f.title, f.opened_on, f.is_closed,
            c.course_title, COUNT(p.post_id) AS post_count
     FROM discussion_forums f
     JOIN courses c ON c.course_id = f.course_id
     LEFT JOIN forum_posts p
       ON p.thread_id = f.thread_id AND p.is_flagged = 0
     WHERE " . implode(" AND ", $where) . "
     GROUP BY f.thread_id, f.title, f.opened_on, f.is_closed, c.course_title
     ORDER BY f.opened_on DESC, f.thread_id DESC",
    $types,
    $value
);

apiRespond(200, "Forums loaded.", ["forums" => $forums]);
?>
