<?php
require_once "api_common.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    apiRespond(405, "Only POST requests are allowed.");
}

$_SESSION = [];
$params = session_get_cookie_params();
setcookie(
    session_name(),
    "",
    time() - 3600,
    $params["path"],
    $params["domain"],
    $params["secure"],
    $params["httponly"]
);
session_destroy();
apiRespond(200, "Signed out successfully.");
?>
