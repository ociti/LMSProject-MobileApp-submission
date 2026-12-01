<?php
require_once "api_common.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    apiRespond(405, "Only POST requests are allowed.");
}

$user = apiRequireUser($conn);
$data = json_decode(file_get_contents("php://input"), true);

if (
    !is_array($data) ||
    !isset($data["thread_id"], $data["message"]) ||
    !is_numeric($data["thread_id"]) ||
    !is_string($data["message"])
) {
    apiRespond(400, "A discussion and message are required.");
}

$threadId = (int)$data["thread_id"];
$message = trim($data["message"]);

if ($threadId < 1 || $message === "" || strlen($message) > 40000) {
    apiRespond(400, "Enter a valid message.");
}

if (
    $user["role"] !== "Student" &&
    !in_array($user["role"], ["Teacher", "Head Teacher", "Staff"], true)
) {
    apiRespond(403, "This account cannot post in discussion forums.");
}

$authorId = (int)$user["linked_id"];
if ($authorId < 1) {
    apiRespond(403, "This account is not linked to a student or staff profile.");
}

$forum = apiRequireForumAccess($conn, $user, $threadId);
if ((int)$forum["is_closed"] === 1) {
    apiRespond(409, "This discussion is closed.");
}

if ($user["role"] === "Student") {
    $stmt = $conn->prepare(
        "INSERT INTO forum_posts (thread_id, student_id, message)
         VALUES (?, ?, ?)"
    );
} else {
    $stmt = $conn->prepare(
        "INSERT INTO forum_posts (thread_id, staff_id, message)
         VALUES (?, ?, ?)"
    );
}

if (!$stmt) {
    error_log("LMS forum post prepare error: " . $conn->error);
    apiRespond(500, "Your message could not be posted.");
}

$stmt->bind_param("iis", $threadId, $authorId, $message);

if (!$stmt->execute()) {
    error_log("LMS forum post insert error: " . $stmt->error);
    $stmt->close();
    apiRespond(500, "Your message could not be posted.");
}

$postId = $conn->insert_id;
$stmt->close();

apiRespond(201, "Message posted.", ["post_id" => $postId]);
?>
