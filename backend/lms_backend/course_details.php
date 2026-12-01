<?php
require_once "api_common.php";

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    apiRespond(405, "Only GET requests are allowed.");
}

$user = apiRequireUser($conn);
$courseId = filter_var($_GET["course_id"] ?? null, FILTER_VALIDATE_INT);
if (!$courseId) {
    apiRespond(400, "A valid course is required.");
}
if (!apiCanAccessCourse($conn, $user, $courseId)) {
    apiRespond(403, "You cannot access this course.");
}

$courses = apiFetchRows(
    $conn,
    "SELECT c.course_id, c.course_code, c.course_title, c.description, c.status AS course_status,
            sb.subject_name, cl.class_name, cl.school_level
     FROM courses c
     JOIN subjects sb ON sb.subject_id = c.subject_id
     JOIN classes cl ON cl.class_id = c.class_id
     WHERE c.course_id = ? LIMIT 1",
    "i",
    $courseId
);
if (!$courses) {
    apiRespond(404, "Course not found.");
}

$topics = apiFetchRows(
    $conn,
    "SELECT topic_id, topic_title, sequence_no, objectives
     FROM topics
     WHERE course_id = ? AND is_published = 1
     ORDER BY sequence_no, topic_id",
    "i",
    $courseId
);
foreach ($topics as &$topic) {
    $topic["topic_id"] = (int)$topic["topic_id"];
    $topic["resources"] = apiFetchRows(
        $conn,
        "SELECT resource_id, title, resource_type, file_path, external_url, file_size_kb
         FROM resources WHERE topic_id = ? ORDER BY resource_id",
        "i",
        $topic["topic_id"]
    );
    foreach ($topic["resources"] as &$resource) {
        $resource["resource_id"] = (int)$resource["resource_id"];
        $resource["file_size_kb"] = $resource["file_size_kb"] === null ? null : (int)$resource["file_size_kb"];
    }
    unset($resource);
}
unset($topic);

apiRespond(200, "Course details loaded.", ["course" => $courses[0], "topics" => $topics]);
?>
