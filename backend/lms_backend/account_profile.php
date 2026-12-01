<?php
require_once "api_common.php";

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    apiRespond(405, "Only GET requests are allowed.");
}

$user = apiRequireUser($conn);
apiRespond(200, "Account profile loaded.", [
    "user" => apiGetAccountProfile($conn, $user["user_id"])
]);
?>
