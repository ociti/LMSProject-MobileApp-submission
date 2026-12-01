<?php
require_once "api_common.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    apiRespond(405, "Only POST requests are allowed.");
}
apiRequireAdmin($conn);
$data = apiReadJson();
$action = (string)($data["action"] ?? "");
$entity = (string)($data["entity"] ?? "");
$id = filter_var($data["id"] ?? null, FILTER_VALIDATE_INT);
$allowedEntities = ["class", "subject", "course", "term"];
if (!in_array($entity, $allowedEntities, true) ||
    !in_array($action, ["create", "update", "delete"], true) ||
    ($action !== "create" && !$id)) {
    apiRespond(400, "The academic action or record is invalid.");
}

if ($action === "delete") {
    if ($entity === "course") {
        $stmt = apiStatement(
            $conn,
            "UPDATE courses SET status = 'Archived' WHERE course_id = ?",
            "i",
            [$id]
        );
        $changed = $stmt->affected_rows;
        $stmt->close();
        if ($changed < 1 && !apiFetchRows($conn, "SELECT course_id FROM courses WHERE course_id = ? LIMIT 1", "i", $id)) {
            apiRespond(404, "Course not found.");
        }
        apiRespond(200, "Course archived. Enrolment and learning history were preserved.");
    }

    $references = [
        "class" => "SELECT 1 FROM courses WHERE class_id = ? UNION SELECT 1 FROM students WHERE class_id = ? LIMIT 1",
        "subject" => "SELECT 1 FROM courses WHERE subject_id = ? LIMIT 1",
        "term" => "SELECT 1 FROM courses WHERE term_id = ? LIMIT 1"
    ];
    $refRows = $entity === "class"
        ? apiFetchRowsWithParams($conn, $references[$entity], "ii", [$id, $id])
        : apiFetchRows($conn, $references[$entity], "i", $id);
    if ($refRows) {
        apiRespond(409, "This record is in use and cannot be deleted.");
    }
    $tableByEntity = ["class" => "classes", "subject" => "subjects", "term" => "terms"];
    $idColumn = ["class" => "class_id", "subject" => "subject_id", "term" => "term_id"];
    $stmt = apiStatement(
        $conn,
        "DELETE FROM " . $tableByEntity[$entity] . " WHERE " . $idColumn[$entity] . " = ?",
        "i",
        [$id]
    );
    $deleted = $stmt->affected_rows;
    $stmt->close();
    if ($deleted < 1) {
        apiRespond(404, "Academic record not found.");
    }
    apiRespond(200, "Academic record deleted.");
}

if ($entity === "class") {
    $name = trim((string)($data["name"] ?? ""));
    $level = (string)($data["level"] ?? "");
    $stream = trim((string)($data["stream"] ?? ""));
    $capacityRaw = trim((string)($data["capacity"] ?? ""));
    $teacherRaw = trim((string)($data["teacher_id"] ?? ""));
    $capacity = $capacityRaw === "" ? null : filter_var($capacityRaw, FILTER_VALIDATE_INT);
    $teacherId = $teacherRaw === "" ? null : filter_var($teacherRaw, FILTER_VALIDATE_INT);
    if ($name === "" || strlen($name) > 30 || strlen($stream) > 20 ||
        !in_array($level, ["Nursery", "Primary", "Secondary"], true) ||
        ($capacityRaw !== "" && (!$capacity || $capacity < 1 || $capacity > 10000)) ||
        ($teacherRaw !== "" && !$teacherId)) {
        apiRespond(400, "Enter a valid class name, school level, stream, capacity, and class teacher.");
    }
    if ($teacherId) {
        $teachers = apiFetchRowsWithParams(
            $conn,
            "SELECT staff_id FROM staff WHERE staff_id = ? AND staff_type = 'Teaching' AND status = 'Active' LIMIT 1",
            "i",
            [$teacherId]
        );
        if (!$teachers) {
            apiRespond(400, "The selected class teacher is not active teaching staff.");
        }
    }
    if ($action === "create") {
        $stmt = apiStatement(
            $conn,
            "INSERT INTO classes (class_name, school_level, stream, capacity, class_teacher_id)
             VALUES (?, ?, ?, ?, ?)",
            "sssii",
            [$name, $level, $stream === "" ? null : $stream, $capacity, $teacherId]
        );
        $recordId = (int)$stmt->insert_id;
        $stmt->close();
    } else {
        $stmt = apiStatement(
            $conn,
            "UPDATE classes SET class_name = ?, school_level = ?, stream = ?, capacity = ?, class_teacher_id = ?
             WHERE class_id = ?",
            "sssiii",
            [$name, $level, $stream === "" ? null : $stream, $capacity, $teacherId, $id]
        );
        $changed = $stmt->affected_rows;
        $stmt->close();
        if ($changed < 1 && !apiFetchRows($conn, "SELECT class_id FROM classes WHERE class_id = ? LIMIT 1", "i", $id)) {
            apiRespond(404, "Class not found.");
        }
        $recordId = $id;
    }
    apiRespond(200, "Class saved.", ["id" => $recordId]);
}

if ($entity === "subject") {
    $name = trim((string)($data["name"] ?? ""));
    $code = strtoupper(trim((string)($data["code"] ?? "")));
    $level = (string)($data["level"] ?? "");
    $isCore = filter_var($data["is_core"] ?? true, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
    if ($name === "" || strlen($name) > 60 || !preg_match('/^[A-Z0-9_-]{1,15}$/', $code) ||
        !in_array($level, ["Nursery", "Primary", "Secondary"], true) || $isCore === null) {
        apiRespond(400, "Enter a valid subject name, code, school level, and subject type.");
    }
    $duplicate = apiFetchRowsWithParams(
        $conn,
        "SELECT subject_id FROM subjects WHERE subject_code = ? AND subject_id <> ? LIMIT 1",
        "si",
        [$code, $action === "update" ? $id : 0]
    );
    if ($duplicate) {
        apiRespond(409, "That subject code is already in use.");
    }
    if ($action === "create") {
        $stmt = apiStatement(
            $conn,
            "INSERT INTO subjects (subject_code, subject_name, school_level, is_core) VALUES (?, ?, ?, ?)",
            "sssi",
            [$code, $name, $level, $isCore ? 1 : 0]
        );
        $recordId = (int)$stmt->insert_id;
        $stmt->close();
    } else {
        $stmt = apiStatement(
            $conn,
            "UPDATE subjects SET subject_code = ?, subject_name = ?, school_level = ?, is_core = ?
             WHERE subject_id = ?",
            "sssii",
            [$code, $name, $level, $isCore ? 1 : 0, $id]
        );
        $changed = $stmt->affected_rows;
        $stmt->close();
        if ($changed < 1 && !apiFetchRows($conn, "SELECT subject_id FROM subjects WHERE subject_id = ? LIMIT 1", "i", $id)) {
            apiRespond(404, "Subject not found.");
        }
        $recordId = $id;
    }
    apiRespond(200, "Subject saved.", ["id" => $recordId]);
}

if ($entity === "term") {
    $name = (string)($data["name"] ?? "");
    $year = trim((string)($data["academic_year"] ?? ""));
    $startDate = trim((string)($data["start_date"] ?? ""));
    $endDate = trim((string)($data["end_date"] ?? ""));
    $validDate = function ($value) {
        if (!preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $value, $parts)) {
            return false;
        }
        return checkdate((int)$parts[2], (int)$parts[3], (int)$parts[1]);
    };
    if (!in_array($name, ["Term 1", "Term 2", "Term 3"], true) ||
        !preg_match('/^\d{4}-\d{4}$/', $year) ||
        !$validDate($startDate) || !$validDate($endDate) || $endDate < $startDate) {
        apiRespond(400, "Enter a valid term, academic year, start date, and end date.");
    }
    if ($action === "create") {
        $stmt = apiStatement(
            $conn,
            "INSERT INTO terms (academic_year, term_name, start_date, end_date, is_current)
             VALUES (?, ?, ?, ?, 0)",
            "ssss",
            [$year, $name, $startDate, $endDate]
        );
        $recordId = (int)$stmt->insert_id;
        $stmt->close();
    } else {
        $stmt = apiStatement(
            $conn,
            "UPDATE terms SET academic_year = ?, term_name = ?, start_date = ?, end_date = ?
             WHERE term_id = ?",
            "ssssi",
            [$year, $name, $startDate, $endDate, $id]
        );
        $changed = $stmt->affected_rows;
        $stmt->close();
        if ($changed < 1 && !apiFetchRows($conn, "SELECT term_id FROM terms WHERE term_id = ? LIMIT 1", "i", $id)) {
            apiRespond(404, "Academic term not found.");
        }
        $recordId = $id;
    }
    apiRespond(200, "Academic term saved.", ["id" => $recordId]);
}

$title = trim((string)($data["title"] ?? ""));
$code = strtoupper(trim((string)($data["code"] ?? "")));
$description = trim((string)($data["description"] ?? ""));
$classId = filter_var($data["class_id"] ?? null, FILTER_VALIDATE_INT);
$subjectId = filter_var($data["subject_id"] ?? null, FILTER_VALIDATE_INT);
$termId = filter_var($data["term_id"] ?? null, FILTER_VALIDATE_INT);
$teacherId = filter_var($data["teacher_id"] ?? null, FILTER_VALIDATE_INT);
$status = (string)($data["status"] ?? "Draft");
if ($title === "" || strlen($title) > 120 || !preg_match('/^[A-Z0-9_-]{1,20}$/', $code) ||
    !$classId || !$subjectId || !$termId || !$teacherId ||
    !in_array($status, ["Draft", "Published", "Archived"], true)) {
    apiRespond(400, "Enter a title, unique code, class, subject, term, instructor, and valid course status.");
}
$courseSetup = apiFetchRowsWithParams(
    $conn,
    "SELECT cl.school_level AS class_level, sb.school_level AS subject_level,
            t.term_id, s.staff_id
     FROM classes cl
     JOIN subjects sb ON sb.subject_id = ?
     JOIN terms t ON t.term_id = ?
     JOIN staff s ON s.staff_id = ? AND s.staff_type = 'Teaching' AND s.status = 'Active'
     WHERE cl.class_id = ? LIMIT 1",
    "iiii",
    [$subjectId, $termId, $teacherId, $classId]
);
if (!$courseSetup || $courseSetup[0]["class_level"] !== $courseSetup[0]["subject_level"]) {
    apiRespond(400, "Choose a subject and instructor valid for the selected class.");
}
$duplicate = apiFetchRowsWithParams(
    $conn,
    "SELECT course_id FROM courses WHERE course_code = ? AND course_id <> ? LIMIT 1",
    "si",
    [$code, $action === "update" ? $id : 0]
);
if ($duplicate) {
    apiRespond(409, "That course code is already in use.");
}
if ($action === "create") {
    $stmt = apiStatement(
        $conn,
        "INSERT INTO courses
         (course_code, course_title, class_id, subject_id, term_id, teacher_id, description, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        "ssiiiiss",
        [$code, $title, $classId, $subjectId, $termId, $teacherId, $description, $status]
    );
    $recordId = (int)$stmt->insert_id;
    $stmt->close();
} else {
    $stmt = apiStatement(
        $conn,
        "UPDATE courses SET course_code = ?, course_title = ?, class_id = ?, subject_id = ?,
            term_id = ?, teacher_id = ?, description = ?, status = ?
         WHERE course_id = ?",
        "ssiiiissi",
        [$code, $title, $classId, $subjectId, $termId, $teacherId, $description, $status, $id]
    );
    $changed = $stmt->affected_rows;
    $stmt->close();
    if ($changed < 1 && !apiFetchRows($conn, "SELECT course_id FROM courses WHERE course_id = ? LIMIT 1", "i", $id)) {
        apiRespond(404, "Course not found.");
    }
    $recordId = $id;
}
apiRespond(200, "Course saved.", ["id" => $recordId]);
?>
