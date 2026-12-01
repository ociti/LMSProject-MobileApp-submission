<?php
require_once "api_common.php";

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    apiRespond(405, "Only GET requests are allowed.");
}

$user = apiRequireUser($conn);
$threadId = filter_input(INPUT_GET, "thread_id", FILTER_VALIDATE_INT);

if (!$threadId || $threadId < 1) {
    apiRespond(400, "Invalid discussion forum.");
}

apiRequireForumAccess($conn, $user, $threadId);

$posts = apiFetchRows(
    $conn,
    "SELECT p.post_id, p.student_id AS author_student_id,
            p.staff_id AS author_staff_id, p.message, p.posted_at,
            CASE
                WHEN p.student_id IS NOT NULL
                    THEN CONCAT_WS(' ', s.first_name, s.last_name)
                WHEN p.staff_id IS NOT NULL
                    THEN CONCAT_WS(' ', st.first_name, st.last_name)
                ELSE 'LMS member'
            END AS sender_name,
            CASE WHEN p.student_id IS NOT NULL THEN 'Student' ELSE 'Staff' END AS sender_role
     FROM forum_posts p
     LEFT JOIN students s ON s.student_id = p.student_id
     LEFT JOIN staff st ON st.staff_id = p.staff_id
     WHERE p.thread_id = ? AND p.is_flagged = 0
     ORDER BY p.posted_at, p.post_id",
    "i",
    $threadId
);

$linkedId = (int)$user["linked_id"];
foreach ($posts as &$post) {
    $post["is_mine"] = (int)(
        $user["role"] === "Student"
            ? (int)$post["author_student_id"] === $linkedId
            : (int)$post["author_staff_id"] === $linkedId
    );
    unset($post["author_student_id"], $post["author_staff_id"]);
}
unset($post);

apiRespond(200, "Forum posts loaded.", ["posts" => $posts]);
?>
