<?php
/**
 * V79 Admin Auth + Config API (PHP)
 * Đăng nhập quản trị bằng session + password_hash, lưu cấu hình vào admin_data.json
 * Mặc định: admin / V79@admin2026
 */
session_start();
header('Content-Type: application/json; charset=utf-8');

const DATA_FILE = __DIR__ . '/admin_data.json';
const DEFAULT_USER = 'admin';

function load_data() {
    $defaults = [
        'passwordHash' => password_hash('V79@admin2026', PASSWORD_DEFAULT),
        'settings' => [
            'siteName' => 'V79',
            'hotline' => '07-17-27',
            'bannerText' => 'TẤT CẢ 1.1.1.1 THẺ CÀO 1V2 ĐỀ CHƯƠNG LỰC LỚN GIẢM GIÁ',
            'jackpot' => '2 3 5 0 4 5 7 2',
        ],
    ];
    if (!file_exists(DATA_FILE)) return $defaults;
    $json = json_decode(file_get_contents(DATA_FILE), true);
    return is_array($json) ? array_merge($defaults, $json) : $defaults;
}

function save_data($data) {
    file_put_contents(DATA_FILE, json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), LOCK_EX);
}

function fail($msg, $code = 401) {
    http_response_code($code);
    echo json_encode(['error' => $msg], JSON_UNESCAPED_UNICODE);
    exit;
}

$action = $_GET['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'];
$body = json_decode(file_get_contents('php://input') ?: '{}', true) ?: [];
$data = load_data();

if ($action === 'health') {
    echo json_encode(['ok' => true, 'service' => 'v79-cmsnt-php']);
    exit;
}
if ($action === 'data') {
    echo json_encode(['admin' => !empty($_SESSION['v79_admin']), 'settings' => $data['settings']], JSON_UNESCAPED_UNICODE);
    exit;
}
if ($action === 'login' && $method === 'POST') {
    $u = trim((string)($body['username'] ?? ''));
    $p = (string)($body['password'] ?? '');
    if ($u !== DEFAULT_USER || !password_verify($p, $data['passwordHash'])) fail('Tài khoản hoặc mật khẩu không đúng');
    session_regenerate_id(true);
    $_SESSION['v79_admin'] = true;
    echo json_encode(['ok' => true, 'user' => DEFAULT_USER]);
    exit;
}
if ($action === 'logout' && $method === 'POST') {
    $_SESSION['v79_admin'] = false;
    echo json_encode(['ok' => true]);
    exit;
}
if (empty($_SESSION['v79_admin'])) fail('Chưa đăng nhập quản trị');

if ($action === 'session') {
    echo json_encode(['ok' => true, 'user' => DEFAULT_USER]);
    exit;
}
if ($action === 'section' && $method === 'POST') {
    $section = $body['section'] ?? '';
    if ($section !== 'settings' || !is_array($body['data'] ?? null)) fail('Dữ liệu không hợp lệ', 400);
    $data['settings'] = array_merge($data['settings'], $body['data']);
    save_data($data);
    echo json_encode(['ok' => true, 'data' => $data['settings']], JSON_UNESCAPED_UNICODE);
    exit;
}
if ($action === 'password' && $method === 'POST') {
    $new = (string)($body['newPassword'] ?? '');
    if (strlen($new) < 6) fail('Mật khẩu mới phải có ít nhất 6 ký tự', 400);
    if (!empty($body['currentPassword']) && !password_verify($body['currentPassword'], $data['passwordHash'])) fail('Mật khẩu hiện tại không đúng', 400);
    $data['passwordHash'] = password_hash($new, PASSWORD_DEFAULT);
    save_data($data);
    echo json_encode(['ok' => true]);
    exit;
}
fail('Không tìm thấy endpoint', 404);
